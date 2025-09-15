import browser from "webextension-polyfill";
import { ExtensionMessage } from "@/types/extension";

class ReadingModeManager {
  private isEnabled = false;
  private originalStyles: Map<Element, string> = new Map();
  private styleElement: HTMLStyleElement | null = null;
  private mainContent: Element | null = null;

  constructor() {
    this.init();
  }

  private init() {
    // Listen for reading mode toggle messages
    browser.runtime.onMessage.addListener((message: ExtensionMessage) => {
      if (message.type === "TOGGLE_READING_MODE") {
        this.toggle(message.payload?.enabled);
      }
    });

    // Detect main content on page load
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () => {
        this.detectMainContent();
      });
    } else {
      this.detectMainContent();
    }
  }

  private detectMainContent() {
    // Try to find the main content area
    const contentSelectors = [
      "main",
      '[role="main"]',
      "article",
      ".main-content",
      ".article-content",
      ".post-content",
      ".entry-content",
      ".content",
      "#content",
      ".story-body",
      ".article-body",
      ".post-body",
    ];

    for (const selector of contentSelectors) {
      const element = document.querySelector(selector);
      if (element && this.isLikelyMainContent(element)) {
        this.mainContent = element;
        break;
      }
    }

    // Fallback: try to detect main content by heuristics
    if (!this.mainContent) {
      this.mainContent = this.detectMainContentByHeuristics();
    }
  }

  private isLikelyMainContent(element: Element): boolean {
    const text = element.textContent || "";
    const wordCount = text.split(/\s+/).length;

    // Main content should have substantial text
    if (wordCount < 100) return false;

    // Check if it contains paragraphs
    const paragraphs = element.querySelectorAll("p");
    if (paragraphs.length < 3) return false;

    // Check if it's not navigation or sidebar
    const className = element.className.toLowerCase();
    const id = element.id.toLowerCase();
    const excludeTerms = ["nav", "menu", "sidebar", "footer", "header", "ad"];

    if (
      excludeTerms.some((term) => className.includes(term) || id.includes(term))
    ) {
      return false;
    }

    return true;
  }

  private detectMainContentByHeuristics(): Element | null {
    const allElements = document.querySelectorAll("div, section, article");
    let bestCandidate: Element | null = null;
    let bestScore = 0;

    for (const element of allElements) {
      const score = this.calculateContentScore(element);
      if (score > bestScore) {
        bestScore = score;
        bestCandidate = element;
      }
    }

    return bestScore > 50 ? bestCandidate : null;
  }

  private calculateContentScore(element: Element): number {
    let score = 0;
    const text = element.textContent || "";
    const wordCount = text.split(/\s+/).length;

    // Points for text length
    score += Math.min(wordCount / 10, 50);

    // Points for paragraphs
    const paragraphs = element.querySelectorAll("p");
    score += paragraphs.length * 5;

    // Points for headings
    const headings = element.querySelectorAll("h1, h2, h3, h4, h5, h6");
    score += headings.length * 3;

    // Points for images in content
    const images = element.querySelectorAll("img");
    score += Math.min(images.length * 2, 10);

    // Penalty for ads and navigation
    const className = element.className.toLowerCase();
    const id = element.id.toLowerCase();
    const penaltyTerms = ["ad", "nav", "menu", "sidebar", "footer", "header"];

    if (
      penaltyTerms.some((term) => className.includes(term) || id.includes(term))
    ) {
      score -= 20;
    }

    // Penalty for too many links (likely navigation)
    const links = element.querySelectorAll("a");
    const linkRatio = links.length / Math.max(wordCount / 50, 1);
    if (linkRatio > 0.3) {
      score -= 15;
    }

    return Math.max(score, 0);
  }

  public toggle(enabled?: boolean) {
    this.isEnabled = enabled ?? !this.isEnabled;

    if (this.isEnabled) {
      this.enable();
    } else {
      this.disable();
    }
  }

  private enable() {
    this.createReadingModeStyles();
    this.applyReadingMode();
    this.hideNonEssentialElements();
  }

  private disable() {
    this.removeReadingModeStyles();
    this.restoreOriginalStyles();
    this.showHiddenElements();
  }

  private createReadingModeStyles() {
    if (this.styleElement) {
      this.styleElement.remove();
    }

    this.styleElement = document.createElement("style");
    this.styleElement.id = "zen-reading-mode-styles";
    this.styleElement.textContent = `
      /* Reading Mode Base Styles */
      html.zen-reading-mode {
        background: #fefefe !important;
        font-size: 18px !important;
      }

      body.zen-reading-mode {
        background: #fefefe !important;
        color: #2c3e50 !important;
        font-family: 'Georgia', 'Times New Roman', serif !important;
        line-height: 1.7 !important;
        margin: 0 !important;
        padding: 0 !important;
        max-width: none !important;
        width: 100% !important;
      }

      /* Hide everything by default */
      body.zen-reading-mode > * {
        display: none !important;
      }

      /* Show only the main content */
      body.zen-reading-mode .zen-main-content {
        display: block !important;
        max-width: 750px !important;
        margin: 40px auto !important;
        padding: 40px !important;
        background: #ffffff !important;
        box-shadow: 0 0 20px rgba(0,0,0,0.1) !important;
        border-radius: 8px !important;
      }

      /* Typography improvements */
      .zen-main-content h1,
      .zen-main-content h2,
      .zen-main-content h3,
      .zen-main-content h4,
      .zen-main-content h5,
      .zen-main-content h6 {
        color: #2c3e50 !important;
        font-family: 'Georgia', serif !important;
        font-weight: bold !important;
        margin: 1.5em 0 0.5em 0 !important;
        line-height: 1.3 !important;
      }

      .zen-main-content h1 { font-size: 2.2em !important; }
      .zen-main-content h2 { font-size: 1.8em !important; }
      .zen-main-content h3 { font-size: 1.5em !important; }
      .zen-main-content h4 { font-size: 1.3em !important; }
      .zen-main-content h5 { font-size: 1.1em !important; }
      .zen-main-content h6 { font-size: 1em !important; }

      .zen-main-content p {
        margin: 1.2em 0 !important;
        text-align: justify !important;
        color: #444 !important;
        font-size: 1em !important;
        line-height: 1.7 !important;
      }

      .zen-main-content img {
        max-width: 100% !important;
        height: auto !important;
        margin: 1.5em 0 !important;
        border-radius: 4px !important;
        box-shadow: 0 4px 12px rgba(0,0,0,0.1) !important;
      }

      .zen-main-content blockquote {
        border-left: 4px solid #3498db !important;
        margin: 1.5em 0 !important;
        padding: 1em 1.5em !important;
        background: #f8f9fa !important;
        color: #555 !important;
        font-style: italic !important;
      }

      .zen-main-content ul,
      .zen-main-content ol {
        margin: 1em 0 1em 2em !important;
        line-height: 1.6 !important;
      }

      .zen-main-content li {
        margin: 0.5em 0 !important;
      }

      .zen-main-content a {
        color: #3498db !important;
        text-decoration: underline !important;
      }

      .zen-main-content a:hover {
        color: #2980b9 !important;
      }

      .zen-main-content code {
        background: #f1f2f6 !important;
        padding: 2px 6px !important;
        border-radius: 3px !important;
        font-family: 'Monaco', 'Consolas', monospace !important;
        font-size: 0.9em !important;
      }

      .zen-main-content pre {
        background: #f8f9fa !important;
        padding: 1em !important;
        border-radius: 4px !important;
        overflow-x: auto !important;
        margin: 1.5em 0 !important;
      }

      /* Reading mode indicator */
      .zen-reading-mode-indicator {
        position: fixed !important;
        top: 20px !important;
        right: 20px !important;
        background: #3498db !important;
        color: white !important;
        padding: 8px 16px !important;
        border-radius: 20px !important;
        font-size: 14px !important;
        z-index: 999999 !important;
        box-shadow: 0 2px 10px rgba(0,0,0,0.2) !important;
      }
    `;

    document.head.appendChild(this.styleElement);
  }

  private applyReadingMode() {
    // Add reading mode classes
    document.documentElement.classList.add("zen-reading-mode");
    document.body.classList.add("zen-reading-mode");

    // Create main content wrapper
    if (this.mainContent) {
      this.mainContent.classList.add("zen-main-content");
    }

    // Add reading mode indicator
    this.addReadingModeIndicator();
  }

  private addReadingModeIndicator() {
    const existingIndicator = document.querySelector(
      ".zen-reading-mode-indicator"
    );
    if (existingIndicator) {
      existingIndicator.remove();
    }

    const indicator = document.createElement("div");
    indicator.className = "zen-reading-mode-indicator";
    indicator.textContent = "Reading Mode";
    indicator.style.cssText = `
      position: fixed !important;
      top: 20px !important;
      right: 20px !important;
      background: #3498db !important;
      color: white !important;
      padding: 8px 16px !important;
      border-radius: 20px !important;
      font-size: 14px !important;
      z-index: 999999 !important;
      box-shadow: 0 2px 10px rgba(0,0,0,0.2) !important;
      cursor: pointer !important;
    `;

    indicator.addEventListener("click", () => {
      this.toggle(false);
    });

    document.body.appendChild(indicator);
  }

  private hideNonEssentialElements() {
    const elementsToHide = [
      "nav",
      "header",
      "footer",
      "aside",
      ".sidebar",
      ".menu",
      ".advertisement",
      ".ad",
      ".social",
      ".share",
      ".comments",
      ".related",
      ".recommended",
      ".popup",
      ".modal",
    ];

    elementsToHide.forEach((selector) => {
      try {
        const elements = document.querySelectorAll(selector);
        elements.forEach((element) => {
          if (
            element !== this.mainContent &&
            !this.mainContent?.contains(element)
          ) {
            this.saveOriginalStyle(element);
            (element as HTMLElement).style.display = "none";
          }
        });
      } catch (error) {
        // Ignore invalid selectors
      }
    });
  }

  private saveOriginalStyle(element: Element) {
    if (!this.originalStyles.has(element)) {
      const htmlElement = element as HTMLElement;
      this.originalStyles.set(element, htmlElement.style.cssText);
    }
  }

  private removeReadingModeStyles() {
    if (this.styleElement) {
      this.styleElement.remove();
      this.styleElement = null;
    }

    // Remove reading mode indicator
    const indicator = document.querySelector(".zen-reading-mode-indicator");
    if (indicator) {
      indicator.remove();
    }
  }

  private restoreOriginalStyles() {
    // Remove reading mode classes
    document.documentElement.classList.remove("zen-reading-mode");
    document.body.classList.remove("zen-reading-mode");

    // Remove main content class
    if (this.mainContent) {
      this.mainContent.classList.remove("zen-main-content");
    }
  }

  private showHiddenElements() {
    // Restore original styles for hidden elements
    this.originalStyles.forEach((originalStyle, element) => {
      (element as HTMLElement).style.cssText = originalStyle;
    });

    this.originalStyles.clear();
  }

  public isReadingModeEnabled(): boolean {
    return this.isEnabled;
  }
}

// Initialize reading mode manager
new ReadingModeManager();
