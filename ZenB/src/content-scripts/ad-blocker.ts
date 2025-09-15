import { getDomain } from "@/utils/common";

class AdBlocker {
  private blockedElements: Set<Element> = new Set();
  private observer: MutationObserver;

  // Common ad selectors
  private adSelectors = [
    // Generic ad selectors
    ".ad",
    ".ads",
    ".advertisement",
    ".advert",
    ".ad-container",
    '[class*="ad-"]',
    '[id*="ad-"]',
    '[class*="ads-"]',
    '[id*="ads-"]',
    ".google-ad",
    ".adsystem",
    ".adsbygoogle",

    // Video ads
    ".video-ad",
    ".preroll",
    ".midroll",
    ".postroll",
    ".ad-overlay",
    ".skip-ad",

    // Social media ads
    '[data-testid*="ad"]',
    '[aria-label*="Sponsored"]',
    ".sponsored",
    ".promoted",
    '[data-promoted="true"]',

    // Pop-ups and overlays
    ".popup-ad",
    ".interstitial",
    ".overlay-ad",
    ".newsletter-popup",
    ".subscription-popup",

    // Tracking pixels and beacons
    'img[width="1"][height="1"]',
    'img[width="0"][height="0"]',
  ];

  // Known ad domains
  private adDomains = [
    "doubleclick.net",
    "googleadservices.com",
    "googlesyndication.com",
    "facebook.com/tr",
    "google-analytics.com",
    "googletagmanager.com",
    "adsystem.amazon.com",
    "amazon-adsystem.com",
    "outbrain.com",
    "taboola.com",
    "content.ad",
  ];

  constructor() {
    this.init();
    this.observer = new MutationObserver(this.handleMutations.bind(this));
  }

  private init() {
    // Start observing for new elements
    this.observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["src", "href", "class", "id"],
    });

    // Initial blocking
    this.blockExistingAds();

    // Block resources
    this.interceptRequests();
  }

  private blockExistingAds() {
    // Block elements by selector
    this.adSelectors.forEach((selector) => {
      try {
        const elements = document.querySelectorAll(selector);
        elements.forEach((element) => this.blockElement(element));
      } catch (error) {
        // Ignore invalid selectors
      }
    });

    // Block iframes with ad sources
    const iframes = document.querySelectorAll("iframe");
    iframes.forEach((iframe) => {
      const src = iframe.src || iframe.getAttribute("data-src");
      if (src && this.isAdUrl(src)) {
        this.blockElement(iframe);
      }
    });

    // Block images and scripts from ad domains
    const resources = document.querySelectorAll("img, script, link");
    resources.forEach((resource) => {
      const src = resource.getAttribute("src") || resource.getAttribute("href");
      if (src && this.isAdUrl(src)) {
        this.blockElement(resource);
      }
    });
  }

  private handleMutations(mutations: MutationRecord[]) {
    mutations.forEach((mutation) => {
      // Check added nodes
      mutation.addedNodes.forEach((node) => {
        if (node.nodeType === Node.ELEMENT_NODE) {
          const element = node as Element;
          this.checkElementForAds(element);

          // Check children too
          const children = element.querySelectorAll("*");
          children.forEach((child) => this.checkElementForAds(child));
        }
      });

      // Check attribute changes
      if (
        mutation.type === "attributes" &&
        mutation.target.nodeType === Node.ELEMENT_NODE
      ) {
        this.checkElementForAds(mutation.target as Element);
      }
    });
  }

  private checkElementForAds(element: Element) {
    // Check if element matches ad selectors
    const matchesAdSelector = this.adSelectors.some((selector) => {
      try {
        return element.matches(selector);
      } catch {
        return false;
      }
    });

    if (matchesAdSelector) {
      this.blockElement(element);
      return;
    }

    // Check for ad URLs
    const src =
      element.getAttribute("src") ||
      element.getAttribute("href") ||
      element.getAttribute("data-src");

    if (src && this.isAdUrl(src)) {
      this.blockElement(element);
      return;
    }

    // Check for video ads
    if (element.tagName === "VIDEO") {
      this.handleVideoElement(element as HTMLVideoElement);
    }

    // Check for suspicious content
    if (this.hasAdKeywords(element)) {
      this.blockElement(element);
    }
  }

  private isAdUrl(url: string): boolean {
    try {
      const domain = getDomain(url);
      return this.adDomains.some(
        (adDomain) => domain.includes(adDomain) || domain.endsWith(adDomain)
      );
    } catch {
      return false;
    }
  }

  private hasAdKeywords(element: Element): boolean {
    const adKeywords = [
      "advertisement",
      "sponsored",
      "promoted",
      "ad-banner",
      "google_ads",
      "doubleclick",
      "adsense",
    ];

    const text = element.textContent?.toLowerCase() || "";
    const className = element.className?.toLowerCase() || "";
    const id = element.id?.toLowerCase() || "";

    return adKeywords.some(
      (keyword) =>
        text.includes(keyword) ||
        className.includes(keyword) ||
        id.includes(keyword)
    );
  }

  private handleVideoElement(video: HTMLVideoElement) {
    // Skip ads in video players
    video.addEventListener("loadedmetadata", () => {
      if (video.duration && video.duration < 60) {
        // Likely a video ad (short duration)
        video.style.display = "none";
        this.blockedElements.add(video);
      }
    });

    // Auto-skip video ads
    video.addEventListener("timeupdate", () => {
      const skipButton = document.querySelector(
        '.ytp-ad-skip-button, .skip-ad, [class*="skip"]'
      );
      if (skipButton && skipButton instanceof HTMLElement) {
        skipButton.click();
      }
    });
  }

  private blockElement(element: Element) {
    if (this.blockedElements.has(element)) return;

    // Hide the element
    const htmlElement = element as HTMLElement;
    htmlElement.style.display = "none !important";
    htmlElement.style.visibility = "hidden !important";
    htmlElement.style.opacity = "0 !important";
    htmlElement.style.height = "0 !important";
    htmlElement.style.width = "0 !important";

    // Add to blocked set
    this.blockedElements.add(element);

    // Notify background script
    this.reportBlockedAd(element);
  }

  private async reportBlockedAd(element: Element) {
    const url =
      element.getAttribute("src") ||
      element.getAttribute("href") ||
      window.location.href;

    try {
      await chrome.runtime.sendMessage({
        type: "AD_BLOCKED",
        payload: {
          url,
          domain: getDomain(url || window.location.href),
          selector: this.getElementSelector(element),
          timestamp: Date.now(),
        },
      });
    } catch (error) {
      // Silently fail if background script is not available
    }
  }

  private getElementSelector(element: Element): string {
    if (element.id) return `#${element.id}`;
    if (element.className) return `.${element.className.split(" ")[0]}`;
    return element.tagName.toLowerCase();
  }

  private interceptRequests() {
    // Override fetch to block ad requests
    const originalFetch = window.fetch;
    window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input.toString();

      if (this.isAdUrl(url)) {
        throw new Error("Blocked by ZenBrowse");
      }

      return originalFetch(input, init);
    };

    // Override XMLHttpRequest
    const originalOpen = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function (
      method: string,
      url: string | URL,
      async: boolean = true,
      username?: string | null,
      password?: string | null
    ) {
      const urlString = typeof url === "string" ? url : url.toString();

      if (new AdBlocker().isAdUrl(urlString)) {
        throw new Error("Blocked by ZenBrowse");
      }

      return originalOpen.apply(this, [method, url, async, username, password]);
    };
  }

  public destroy() {
    this.observer.disconnect();

    // Restore blocked elements
    this.blockedElements.forEach((element) => {
      const htmlElement = element as HTMLElement;
      htmlElement.style.display = "";
      htmlElement.style.visibility = "";
      htmlElement.style.opacity = "";
      htmlElement.style.height = "";
      htmlElement.style.width = "";
    });

    this.blockedElements.clear();
  }
}

// Initialize ad blocker
new AdBlocker();
