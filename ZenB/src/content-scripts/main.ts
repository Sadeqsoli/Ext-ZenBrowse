import browser from "webextension-polyfill";
import { ExtensionMessage } from "@/types/extension";

class ContentScriptManager {
  private readingModeEnabled = false;

  constructor() {
    this.init();
  }

  private init() {
    // Listen for messages from background script
    browser.runtime.onMessage.addListener((message: ExtensionMessage) => {
      this.handleMessage(message);
    });

    // Initial setup
    this.setupInitialState();
  }

  private async setupInitialState() {
    try {
      const response = await browser.runtime.sendMessage({
        type: "GET_SETTINGS",
      });
      if (response?.settings) {
        // Apply initial settings
        console.log("ZenBrowse content script initialized");
      }
    } catch (error) {
      console.error("Failed to get initial settings:", error);
    }
  }

  private handleMessage(message: ExtensionMessage) {
    switch (message.type) {
      case "TOGGLE_READING_MODE":
        this.toggleReadingMode(message.payload?.enabled);
        break;
    }
  }

  private toggleReadingMode(enabled?: boolean) {
    this.readingModeEnabled = enabled ?? !this.readingModeEnabled;

    if (this.readingModeEnabled) {
      this.enableReadingMode();
    } else {
      this.disableReadingMode();
    }
  }

  private enableReadingMode() {
    // Reading mode CSS to hide distracting elements
    const readingModeCSS = `
      /* Hide common distraction elements */
      .zen-reading-mode-hidden {
        display: none !important;
      }
      
      /* Simplify layout */
      body.zen-reading-mode {
        background: #fefefe !important;
        color: #333 !important;
        font-family: Georgia, 'Times New Roman', serif !important;
        line-height: 1.6 !important;
        max-width: 800px !important;
        margin: 0 auto !important;
        padding: 20px !important;
      }
      
      body.zen-reading-mode * {
        max-width: 100% !important;
      }
      
      /* Style main content */
      body.zen-reading-mode h1,
      body.zen-reading-mode h2,
      body.zen-reading-mode h3,
      body.zen-reading-mode h4,
      body.zen-reading-mode h5,
      body.zen-reading-mode h6 {
        color: #222 !important;
        font-weight: bold !important;
        margin: 1.5em 0 0.5em 0 !important;
      }
      
      body.zen-reading-mode p {
        margin: 1em 0 !important;
        text-align: justify !important;
      }
      
      body.zen-reading-mode img {
        max-width: 100% !important;
        height: auto !important;
        margin: 1em 0 !important;
      }
    `;

    // Inject reading mode styles
    const styleElement = document.createElement("style");
    styleElement.id = "zen-reading-mode-styles";
    styleElement.textContent = readingModeCSS;
    document.head.appendChild(styleElement);

    // Add reading mode class to body
    document.body.classList.add("zen-reading-mode");

    // Hide distracting elements
    this.hideDistractingElements();
  }

  private hideDistractingElements() {
    const distractingSelectors = [
      // Navigation and sidebars
      "nav",
      ".nav",
      ".navigation",
      ".navbar",
      ".sidebar",
      ".menu",

      // Ads and promotional content
      ".ad",
      ".ads",
      ".advertisement",
      ".promo",
      ".promotion",
      '[class*="ad-"]',
      '[id*="ad-"]',
      '[class*="ads-"]',
      '[id*="ads-"]',

      // Social media and sharing
      ".social",
      ".share",
      ".sharing",
      ".social-media",
      ".social-buttons",
      ".facebook",
      ".twitter",
      ".instagram",
      ".linkedin",

      // Comments and related content
      ".comments",
      ".comment-section",
      ".related",
      ".recommended",
      ".suggestions",
      ".more-stories",

      // Headers and footers (non-essential)
      'header:not([role="banner"])',
      "footer",

      // Pop-ups and overlays
      ".popup",
      ".modal",
      ".overlay",
      ".lightbox",
      ".newsletter-signup",

      // Video players (except main content)
      ".video-player:not(.main-video)",
      ".video-ad",
    ];

    distractingSelectors.forEach((selector) => {
      const elements = document.querySelectorAll(selector);
      elements.forEach((element) => {
        if (!this.isMainContent(element)) {
          element.classList.add("zen-reading-mode-hidden");
        }
      });
    });
  }

  private isMainContent(element: Element): boolean {
    // Simple heuristic to determine if element contains main content
    const mainContentSelectors = [
      "main",
      '[role="main"]',
      ".main-content",
      ".article-content",
      ".post-content",
      ".entry-content",
      ".content",
      "article",
    ];

    // Check if element or its parent is main content
    return mainContentSelectors.some(
      (selector) => element.matches(selector) || element.closest(selector)
    );
  }

  private disableReadingMode() {
    // Remove reading mode styles
    const styleElement = document.getElementById("zen-reading-mode-styles");
    if (styleElement) {
      styleElement.remove();
    }

    // Remove reading mode class
    document.body.classList.remove("zen-reading-mode");

    // Show hidden elements
    const hiddenElements = document.querySelectorAll(
      ".zen-reading-mode-hidden"
    );
    hiddenElements.forEach((element) => {
      element.classList.remove("zen-reading-mode-hidden");
    });
  }
}

// Initialize the content script
new ContentScriptManager();
