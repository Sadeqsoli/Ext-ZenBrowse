export interface ExtensionSettings {
  adBlockingEnabled: boolean;
  cookieConsentEnabled: boolean;
  readingModeEnabled: boolean;
  tabSuspensionEnabled: boolean;
  tabSuspensionDelay: number; // in minutes
  strictPrivacy: boolean;
  customBlockLists: string[];
}

export interface TabState {
  id: number;
  url: string;
  title: string;
  lastAccessed: number;
  suspended: boolean;
  readingMode: boolean;
}

export interface BlockedItem {
  url: string;
  type: "ad" | "tracker" | "script" | "image";
  timestamp: number;
  domain: string;
}

export interface CookieConsentAction {
  type: "decline_all" | "accept_necessary" | "custom";
  selectors: string[];
  domain: string;
}

export interface ReadingModeConfig {
  removeSelectors: string[];
  preserveSelectors: string[];
  customCSS: string;
}

export interface ExtensionMessage {
  type:
    | "TOGGLE_READING_MODE"
    | "SUSPEND_TAB"
    | "GET_SETTINGS"
    | "UPDATE_SETTINGS"
    | "GET_STATS";
  payload?: any;
  tabId?: number;
}

export interface ExtensionStats {
  adsBlocked: number;
  trackersBlocked: number;
  cookieBannersHandled: number;
  tabsSuspended: number;
  bytesBlocked: number;
}
