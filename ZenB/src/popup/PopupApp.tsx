import React, { useState, useEffect } from "react";
import browser from "webextension-polyfill";
import { ExtensionSettings, ExtensionStats } from "@/types/extension";
import { getCurrentTab } from "@/utils/common";

interface PopupState {
  settings: ExtensionSettings | null;
  stats: ExtensionStats | null;
  readingModeEnabled: boolean;
  currentTab: browser.Tabs.Tab | null;
  loading: boolean;
  error: string | null;
}

const PopupApp: React.FC = () => {
  const [state, setState] = useState<PopupState>({
    settings: null,
    stats: null,
    readingModeEnabled: false,
    currentTab: null,
    loading: true,
    error: null,
  });

  useEffect(() => {
    initializePopup();
  }, []);

  const initializePopup = async () => {
    try {
      // Get current tab
      const tab = await getCurrentTab();

      // Get settings and stats from background script
      const response = await browser.runtime.sendMessage({
        type: "GET_SETTINGS",
      });

      setState((prev) => ({
        ...prev,
        settings: response.settings,
        stats: response.stats,
        currentTab: tab,
        loading: false,
      }));
    } catch (error) {
      setState((prev) => ({
        ...prev,
        error: "Failed to load extension data",
        loading: false,
      }));
    }
  };

  const toggleSetting = async (key: keyof ExtensionSettings, value: any) => {
    if (!state.settings) return;

    try {
      const updatedSettings = {
        ...state.settings,
        [key]: value,
      };

      await browser.runtime.sendMessage({
        type: "UPDATE_SETTINGS",
        payload: { [key]: value },
      });

      setState((prev) => ({
        ...prev,
        settings: updatedSettings,
      }));
    } catch (error) {
      setState((prev) => ({
        ...prev,
        error: "Failed to update settings",
      }));
    }
  };

  const toggleReadingMode = async () => {
    if (!state.currentTab?.id) return;

    try {
      await browser.runtime.sendMessage({
        type: "TOGGLE_READING_MODE",
        tabId: state.currentTab.id,
      });

      setState((prev) => ({
        ...prev,
        readingModeEnabled: !prev.readingModeEnabled,
      }));
    } catch (error) {
      setState((prev) => ({
        ...prev,
        error: "Failed to toggle reading mode",
      }));
    }
  };

  const openOptionsPage = () => {
    browser.runtime.openOptionsPage();
    window.close();
  };

  const refreshStats = async () => {
    try {
      const response = await browser.runtime.sendMessage({ type: "GET_STATS" });
      setState((prev) => ({
        ...prev,
        stats: response.stats,
      }));
    } catch (error) {
      console.error("Failed to refresh stats:", error);
    }
  };

  if (state.loading) {
    return (
      <div className="popup-container">
        <div className="loading">Loading ZenBrowse...</div>
      </div>
    );
  }

  if (state.error) {
    return (
      <div className="popup-container">
        <div className="popup-header">
          <h1>ZenBrowse</h1>
        </div>
        <div className="popup-content">
          <div className="error">{state.error}</div>
        </div>
      </div>
    );
  }

  const { settings, stats } = state;

  return (
    <div className="popup-container">
      <div className="popup-header">
        <h1>ZenBrowse</h1>
        <p>Cleaner, Faster, More Private</p>
        <div className="status-indicator">
          <span
            className={`status-dot ${
              settings?.adBlockingEnabled ? "" : "inactive"
            }`}
          ></span>
          <span>Extension Active</span>
        </div>
      </div>

      <div className="popup-content">
        {/* Stats Section */}
        <div className="stats-section">
          <div className="section-title">Today's Protection</div>
          <div className="stats-grid">
            <div className="stat-card">
              <span className="stat-number">{stats?.adsBlocked || 0}</span>
              <span className="stat-label">Ads Blocked</span>
            </div>
            <div className="stat-card">
              <span className="stat-number">{stats?.trackersBlocked || 0}</span>
              <span className="stat-label">Trackers Blocked</span>
            </div>
            <div className="stat-card">
              <span className="stat-number">
                {stats?.cookieBannersHandled || 0}
              </span>
              <span className="stat-label">Cookie Banners</span>
            </div>
            <div className="stat-card">
              <span className="stat-number">{stats?.tabsSuspended || 0}</span>
              <span className="stat-label">Tabs Suspended</span>
            </div>
          </div>
        </div>

        {/* Reading Mode Toggle */}
        <div className="reading-mode-toggle">
          <button
            className={`reading-mode-button ${
              state.readingModeEnabled ? "active" : ""
            }`}
            onClick={toggleReadingMode}
          >
            {state.readingModeEnabled
              ? "Exit Reading Mode"
              : "Enter Reading Mode"}
          </button>
        </div>

        {/* Quick Controls */}
        <div className="controls-section">
          <div className="section-title">Quick Controls</div>

          <div className="control-item">
            <div className="control-label">
              <div className="control-title">Ad Blocking</div>
              <div className="control-description">
                Block ads and unwanted content
              </div>
            </div>
            <label className="toggle-switch">
              <input
                type="checkbox"
                checked={settings?.adBlockingEnabled || false}
                onChange={(e) =>
                  toggleSetting("adBlockingEnabled", e.target.checked)
                }
              />
              <span className="toggle-slider"></span>
            </label>
          </div>

          <div className="control-item">
            <div className="control-label">
              <div className="control-title">Cookie Consent</div>
              <div className="control-description">
                Auto-handle cookie banners
              </div>
            </div>
            <label className="toggle-switch">
              <input
                type="checkbox"
                checked={settings?.cookieConsentEnabled || false}
                onChange={(e) =>
                  toggleSetting("cookieConsentEnabled", e.target.checked)
                }
              />
              <span className="toggle-slider"></span>
            </label>
          </div>

          <div className="control-item">
            <div className="control-label">
              <div className="control-title">Tab Suspension</div>
              <div className="control-description">
                Suspend inactive tabs to save memory
              </div>
            </div>
            <label className="toggle-switch">
              <input
                type="checkbox"
                checked={settings?.tabSuspensionEnabled || false}
                onChange={(e) =>
                  toggleSetting("tabSuspensionEnabled", e.target.checked)
                }
              />
              <span className="toggle-slider"></span>
            </label>
          </div>

          <div className="control-item">
            <div className="control-label">
              <div className="control-title">Strict Privacy</div>
              <div className="control-description">
                Enhanced tracking protection
              </div>
            </div>
            <label className="toggle-switch">
              <input
                type="checkbox"
                checked={settings?.strictPrivacy || false}
                onChange={(e) =>
                  toggleSetting("strictPrivacy", e.target.checked)
                }
              />
              <span className="toggle-slider"></span>
            </label>
          </div>
        </div>
      </div>

      <div className="footer-actions">
        <button className="footer-button" onClick={refreshStats}>
          Refresh
        </button>
        <button className="footer-button" onClick={openOptionsPage}>
          Settings
        </button>
      </div>
    </div>
  );
};

export default PopupApp;
