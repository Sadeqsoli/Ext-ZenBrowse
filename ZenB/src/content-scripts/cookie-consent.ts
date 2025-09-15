import { sleep } from "@/utils/common";

class CookieConsentManager {
  private handledBanners: Set<Element> = new Set();
  private observer: MutationObserver;

  // Common cookie banner selectors
  private bannerSelectors = [
    // Generic cookie banner selectors
    '[class*="cookie"]',
    '[id*="cookie"]',
    '[class*="consent"]',
    '[id*="consent"]',
    '[class*="gdpr"]',
    '[id*="gdpr"]',
    '[class*="privacy"]',
    '[id*="privacy"]',

    // Specific cookie banner frameworks
    ".cc-banner",
    ".cookie-banner",
    ".consent-banner",
    ".cookienotice",
    ".cookie-notice",
    ".privacy-notice",
    ".gdpr-banner",
    ".privacy-bar",
    ".cookie-bar",

    // OneTrust
    "#onetrust-banner-sdk",
    ".ot-sdk-cookie-policy",
    ".optanon-alert-box-wrapper",

    // Cookiebot
    "#CybotCookiebotDialog",
    ".CybotCookiebotDialog",

    // Quantcast
    ".qc-cmp-ui",
    ".qc-cmp2-container",

    // TrustArc
    "#truste-consent-track",
    ".truste_overlay",

    // Custom implementations
    '[role="dialog"][aria-label*="cookie"]',
    '[role="dialog"][aria-label*="consent"]',
    '[role="dialog"][aria-label*="privacy"]',
  ];

  // Button selectors for declining/accepting
  private declineSelectors = [
    // Generic decline buttons
    '[class*="decline"]',
    '[id*="decline"]',
    '[class*="reject"]',
    '[id*="reject"]',
    '[class*="deny"]',
    '[id*="deny"]',

    // Text-based selectors
    'button:contains("Decline")',
    'button:contains("Reject")',
    'button:contains("Deny")',
    'button:contains("No")',
    'a:contains("Decline")',
    'a:contains("Reject")',

    // Specific frameworks
    ".cc-decline",
    ".cookie-decline",
    ".reject-all",
    "#onetrust-reject-all-handler",
    ".ot-pc-refuse-all-handler",

    // Less cookies / necessary only
    '[class*="necessary"]',
    '[class*="essential"]',
    'button:contains("Necessary")',
    'button:contains("Essential")',
    'button:contains("Required")',
  ];

  private acceptNecessarySelectors = [
    '[class*="necessary"]',
    '[class*="essential"]',
    '[class*="required"]',
    '[class*="functional"]',
    'button:contains("Necessary only")',
    'button:contains("Essential only")',
    'button:contains("Required only")',
    '#onetrust-accept-btn-handler:contains("Accept")',
  ];

  constructor() {
    this.init();
    this.observer = new MutationObserver(this.handleMutations.bind(this));
  }

  private init() {
    // Start observing for cookie banners
    this.observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["class", "id", "style"],
    });

    // Handle existing banners
    this.handleExistingBanners();
  }

  private async handleExistingBanners() {
    // Wait a bit for page to load
    await sleep(1000);

    for (const selector of this.bannerSelectors) {
      try {
        const banners = document.querySelectorAll(selector);
        banners.forEach((banner) => this.handleCookieBanner(banner));
      } catch (error) {
        // Ignore invalid selectors
      }
    }
  }

  private handleMutations(mutations: MutationRecord[]) {
    mutations.forEach((mutation) => {
      // Check added nodes for cookie banners
      mutation.addedNodes.forEach((node) => {
        if (node.nodeType === Node.ELEMENT_NODE) {
          const element = node as Element;
          this.checkForCookieBanner(element);

          // Check children
          const children = element.querySelectorAll("*");
          children.forEach((child) => this.checkForCookieBanner(child));
        }
      });

      // Check for style changes that might reveal banners
      if (
        mutation.type === "attributes" &&
        mutation.attributeName === "style" &&
        mutation.target.nodeType === Node.ELEMENT_NODE
      ) {
        this.checkForCookieBanner(mutation.target as Element);
      }
    });
  }

  private checkForCookieBanner(element: Element) {
    // Check if element matches banner selectors
    const isBanner = this.bannerSelectors.some((selector) => {
      try {
        return element.matches(selector);
      } catch {
        return false;
      }
    });

    if (isBanner && !this.handledBanners.has(element)) {
      this.handleCookieBanner(element);
    }

    // Also check for elements with cookie-related text
    if (this.hasCookieText(element) && !this.handledBanners.has(element)) {
      this.handleCookieBanner(element);
    }
  }

  private hasCookieText(element: Element): boolean {
    const text = element.textContent?.toLowerCase() || "";
    const cookieKeywords = [
      "cookie",
      "cookies",
      "consent",
      "privacy policy",
      "gdpr",
      "tracking",
      "personalized ads",
      "data processing",
    ];

    return (
      cookieKeywords.some((keyword) => text.includes(keyword)) &&
      (text.includes("accept") ||
        text.includes("decline") ||
        text.includes("agree"))
    );
  }

  private async handleCookieBanner(banner: Element) {
    if (this.handledBanners.has(banner)) return;

    this.handledBanners.add(banner);

    try {
      // First, try to find and click decline/reject button
      const declined = await this.tryDeclineAll(banner);

      if (!declined) {
        // If no decline button, try to accept only necessary cookies
        const acceptedNecessary = await this.tryAcceptNecessary(banner);

        if (!acceptedNecessary) {
          // Last resort: try to find settings and configure
          await this.tryConfigureSettings(banner);
        }
      }

      // Hide the banner if still visible
      setTimeout(() => {
        if (banner && banner.parentNode && this.isVisible(banner)) {
          this.hideBanner(banner);
        }
      }, 2000);

      // Report to background script
      this.reportHandledBanner(banner);
    } catch (error) {
      console.error("Error handling cookie banner:", error);
    }
  }

  private async tryDeclineAll(banner: Element): Promise<boolean> {
    for (const selector of this.declineSelectors) {
      try {
        const button = banner.querySelector(selector) as HTMLElement;
        if (button && this.isVisible(button)) {
          button.click();
          await sleep(500);
          return true;
        }
      } catch (error) {
        // Continue to next selector
      }
    }

    // Try text-based search
    const buttons = banner.querySelectorAll('button, a, [role="button"]');
    for (const button of buttons) {
      const text = button.textContent?.toLowerCase() || "";
      const declineWords = ["decline", "reject", "deny", "no thanks", "refuse"];

      if (declineWords.some((word) => text.includes(word))) {
        (button as HTMLElement).click();
        await sleep(500);
        return true;
      }
    }

    return false;
  }

  private async tryAcceptNecessary(banner: Element): Promise<boolean> {
    for (const selector of this.acceptNecessarySelectors) {
      try {
        const button = banner.querySelector(selector) as HTMLElement;
        if (button && this.isVisible(button)) {
          button.click();
          await sleep(500);
          return true;
        }
      } catch (error) {
        // Continue to next selector
      }
    }

    // Try text-based search for necessary/essential buttons
    const buttons = banner.querySelectorAll('button, a, [role="button"]');
    for (const button of buttons) {
      const text = button.textContent?.toLowerCase() || "";
      const necessaryWords = [
        "necessary",
        "essential",
        "required",
        "functional only",
      ];

      if (necessaryWords.some((word) => text.includes(word))) {
        (button as HTMLElement).click();
        await sleep(500);
        return true;
      }
    }

    return false;
  }

  private async tryConfigureSettings(banner: Element): Promise<boolean> {
    // Look for settings/preferences button
    const settingsSelectors = [
      '[class*="settings"]',
      '[class*="preferences"]',
      '[class*="options"]',
      '[class*="manage"]',
      'button:contains("Settings")',
      'button:contains("Preferences")',
      'button:contains("Manage")',
      'button:contains("Options")',
    ];

    for (const selector of settingsSelectors) {
      try {
        const button = banner.querySelector(selector) as HTMLElement;
        if (button && this.isVisible(button)) {
          button.click();
          await sleep(1000);

          // Try to configure minimal settings
          await this.configureMinimalSettings();
          return true;
        }
      } catch (error) {
        // Continue to next selector
      }
    }

    return false;
  }

  private async configureMinimalSettings() {
    // Wait for settings modal to appear
    await sleep(1000);

    // Try to turn off all non-essential cookies
    const toggles = document.querySelectorAll(
      'input[type="checkbox"], .toggle, [role="switch"]'
    );

    toggles.forEach((toggle) => {
      const label = this.getAssociatedLabel(toggle);
      const text = label?.toLowerCase() || "";

      // Keep only necessary/essential cookies
      if (
        !text.includes("necessary") &&
        !text.includes("essential") &&
        !text.includes("required") &&
        !text.includes("functional")
      ) {
        if (toggle instanceof HTMLInputElement && toggle.checked) {
          toggle.click();
        } else if (
          toggle.classList.contains("active") ||
          toggle.getAttribute("aria-checked") === "true"
        ) {
          (toggle as HTMLElement).click();
        }
      }
    });

    // Look for save/confirm button
    await sleep(500);
    const saveButtons = document.querySelectorAll(
      'button:contains("Save"), button:contains("Confirm"), button:contains("Apply")'
    );

    if (saveButtons.length > 0) {
      (saveButtons[0] as HTMLElement).click();
    }
  }

  private getAssociatedLabel(element: Element): string {
    // Try to find associated label text
    const id = element.id;
    if (id) {
      const label = document.querySelector(`label[for="${id}"]`);
      if (label) return label.textContent || "";
    }

    // Check parent elements for text
    let parent = element.parentElement;
    while (parent && parent !== document.body) {
      const text = parent.textContent || "";
      if (text.length > 0 && text.length < 200) {
        return text;
      }
      parent = parent.parentElement;
    }

    return "";
  }

  private isVisible(element: Element): boolean {
    const style = window.getComputedStyle(element);
    return (
      style.display !== "none" &&
      style.visibility !== "hidden" &&
      style.opacity !== "0" &&
      (element as HTMLElement).offsetWidth > 0 &&
      (element as HTMLElement).offsetHeight > 0
    );
  }

  private hideBanner(banner: Element) {
    const htmlElement = banner as HTMLElement;
    htmlElement.style.display = "none !important";
    htmlElement.style.visibility = "hidden !important";
    htmlElement.style.opacity = "0 !important";
  }

  private async reportHandledBanner(_banner: Element) {
    try {
      await chrome.runtime.sendMessage({
        type: "COOKIE_BANNER_HANDLED",
        payload: {
          domain: window.location.hostname,
          timestamp: Date.now(),
          method: "automated",
        },
      });
    } catch (error) {
      // Silently fail if background script is not available
    }
  }

  public destroy() {
    this.observer.disconnect();
    this.handledBanners.clear();
  }
}

// Initialize cookie consent manager
new CookieConsentManager();
