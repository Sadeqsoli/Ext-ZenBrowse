import browser from "webextension-polyfill";
import {
  ExtensionSettings,
  TabState,
  ExtensionMessage,
  ExtensionStats,
} from "@/types/extension";

class ZenBrowseBackground {
  private settings: ExtensionSettings;
  private tabStates: Map<number, TabState> = new Map();
  private stats: ExtensionStats;
  private suspensionTimer: NodeJS.Timeout | null = null;

  constructor() {
    this.settings = this.getDefaultSettings();
    this.stats = this.getDefaultStats();
    this.init();
  }

  private getDefaultSettings(): ExtensionSettings {
    return {
      adBlockingEnabled: true,
      cookieConsentEnabled: true,
      readingModeEnabled: false,
      tabSuspensionEnabled: true,
      tabSuspensionDelay: 10, // 10 minutes
      strictPrivacy: true,
      customBlockLists: [],
    };
  }

  private getDefaultStats(): ExtensionStats {
    return {
      adsBlocked: 0,
      trackersBlocked: 0,
      cookieBannersHandled: 0,
      tabsSuspended: 0,
      bytesBlocked: 0,
    };
  }

  private async init() {
    // Load settings from storage
    await this.loadSettings();

    // Set up event listeners
    this.setupEventListeners();

    // Start tab suspension monitoring
    this.startTabSuspensionMonitoring();

    console.log("ZenBrowse background script initialized");
  }

  private async loadSettings() {
    try {
      const stored = await browser.storage.sync.get(["settings", "stats"]);
      this.settings = { ...this.settings, ...stored.settings };
      this.stats = { ...this.stats, ...stored.stats };
    } catch (error) {
      console.error("Failed to load settings:", error);
    }
  }

  private async saveSettings() {
    try {
      await browser.storage.sync.set({
        settings: this.settings,
        stats: this.stats,
      });
    } catch (error) {
      console.error("Failed to save settings:", error);
    }
  }

  private setupEventListeners() {
    // Tab events
    browser.tabs.onActivated.addListener((activeInfo) => {
      this.onTabActivated(activeInfo.tabId);
    });

    browser.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
      if (changeInfo.status === "complete" && tab.url) {
        this.onTabUpdated(tabId, tab);
      }
    });

    browser.tabs.onRemoved.addListener((tabId) => {
      this.tabStates.delete(tabId);
    });

    // Message handling
    browser.runtime.onMessage.addListener(
      (message: ExtensionMessage, sender, sendResponse) => {
        this.handleMessage(message, sender, sendResponse);
        return true; // Will respond asynchronously
      }
    );

    // Install/startup events
    browser.runtime.onInstalled.addListener(() => {
      this.onInstalled();
    });
  }

  private onTabActivated(tabId: number) {
    const tabState = this.tabStates.get(tabId);
    if (tabState) {
      tabState.lastAccessed = Date.now();

      // If tab was suspended, reactivate it
      if (tabState.suspended) {
        this.reactivateTab(tabId);
      }
    }
  }

  private onTabUpdated(tabId: number, tab: browser.Tabs.Tab) {
    if (!tab.url || !tab.title) return;

    const existingState = this.tabStates.get(tabId);
    const tabState: TabState = {
      id: tabId,
      url: tab.url,
      title: tab.title,
      lastAccessed: existingState?.lastAccessed || Date.now(),
      suspended: existingState?.suspended || false,
      readingMode: existingState?.readingMode || false,
    };

    this.tabStates.set(tabId, tabState);
  }

  private async handleMessage(
    message: ExtensionMessage,
    sender: any,
    sendResponse: Function
  ) {
    switch (message.type) {
      case "GET_SETTINGS":
        sendResponse({ settings: this.settings, stats: this.stats });
        break;

      case "UPDATE_SETTINGS":
        this.settings = { ...this.settings, ...message.payload };
        await this.saveSettings();
        sendResponse({ success: true });
        break;

      case "TOGGLE_READING_MODE":
        await this.toggleReadingMode(message.tabId || sender.tab?.id);
        sendResponse({ success: true });
        break;

      case "SUSPEND_TAB":
        await this.suspendTab(message.tabId!);
        sendResponse({ success: true });
        break;

      case "GET_STATS":
        sendResponse({ stats: this.stats });
        break;

      default:
        sendResponse({ error: "Unknown message type" });
    }
  }

  private async toggleReadingMode(tabId?: number) {
    if (!tabId) return;

    const tabState = this.tabStates.get(tabId);
    if (!tabState) return;

    tabState.readingMode = !tabState.readingMode;

    try {
      await browser.tabs.sendMessage(tabId, {
        type: "TOGGLE_READING_MODE",
        payload: { enabled: tabState.readingMode },
      });
    } catch (error) {
      console.error("Failed to toggle reading mode:", error);
    }
  }

  private startTabSuspensionMonitoring() {
    if (this.suspensionTimer) {
      clearInterval(this.suspensionTimer);
    }

    if (!this.settings.tabSuspensionEnabled) return;

    this.suspensionTimer = setInterval(() => {
      this.checkTabsForSuspension();
    }, 60000); // Check every minute
  }

  private async checkTabsForSuspension() {
    const now = Date.now();
    const suspensionThreshold = this.settings.tabSuspensionDelay * 60 * 1000;

    for (const [tabId, tabState] of this.tabStates) {
      if (tabState.suspended) continue;

      const inactiveTime = now - tabState.lastAccessed;
      if (inactiveTime > suspensionThreshold) {
        await this.suspendTab(tabId);
      }
    }
  }

  private async suspendTab(tabId: number) {
    try {
      const tab = await browser.tabs.get(tabId);
      if (!tab || tab.active) return; // Don't suspend active tabs

      const tabState = this.tabStates.get(tabId);
      if (!tabState || tabState.suspended) return;

      // Store original URL and navigate to suspension page
      await browser.tabs.update(tabId, {
        url:
          browser.runtime.getURL("src/pages/suspended.html") +
          `?url=${encodeURIComponent(tab.url!)}&title=${encodeURIComponent(
            tab.title!
          )}`,
      });

      tabState.suspended = true;
      this.stats.tabsSuspended++;
      await this.saveSettings();

      console.log(`Suspended tab: ${tab.title}`);
    } catch (error) {
      console.error("Failed to suspend tab:", error);
    }
  }

  private async reactivateTab(tabId: number) {
    const tabState = this.tabStates.get(tabId);
    if (!tabState || !tabState.suspended) return;

    try {
      // The suspended page will handle reactivation
      tabState.suspended = false;
      tabState.lastAccessed = Date.now();
    } catch (error) {
      console.error("Failed to reactivate tab:", error);
    }
  }

  private onInstalled() {
    // Set default settings on first install
    browser.storage.sync.set({
      settings: this.settings,
      stats: this.stats,
    });

    // Open options page on install
    browser.runtime.openOptionsPage();
  }

  // Public methods for stats updates
  public incrementStat(stat: keyof ExtensionStats, amount: number = 1) {
    this.stats[stat] += amount;
    this.saveSettings();
  }
}

// Initialize the background script
new ZenBrowseBackground();
