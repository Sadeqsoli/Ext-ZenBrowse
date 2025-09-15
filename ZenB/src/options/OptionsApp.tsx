import React, { useState, useEffect } from "react";
import browser from "webextension-polyfill";
import { ExtensionSettings, ExtensionStats } from "@/types/extension";

interface OptionsState {
  settings: ExtensionSettings | null;
  stats: ExtensionStats | null;
  activeSection: string;
  loading: boolean;
  saveMessage: string | null;
  error: string | null;
}

const OptionsApp: React.FC = () => {
  const [state, setState] = useState<OptionsState>({
    settings: null,
    stats: null,
    activeSection: "general",
    loading: true,
    saveMessage: null,
    error: null,
  });

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const response = await browser.runtime.sendMessage({
        type: "GET_SETTINGS",
      });
      setState((prev) => ({
        ...prev,
        settings: response.settings,
        stats: response.stats,
        loading: false,
      }));
    } catch (error) {
      setState((prev) => ({
        ...prev,
        error: "Failed to load settings",
        loading: false,
      }));
    }
  };

  const saveSettings = async (newSettings: Partial<ExtensionSettings>) => {
    try {
      await browser.runtime.sendMessage({
        type: "UPDATE_SETTINGS",
        payload: newSettings,
      });

      setState((prev) => ({
        ...prev,
        settings: prev.settings ? { ...prev.settings, ...newSettings } : null,
        saveMessage: "Settings saved successfully!",
        error: null,
      }));

      // Clear success message after 3 seconds
      setTimeout(() => {
        setState((prev) => ({ ...prev, saveMessage: null }));
      }, 3000);
    } catch (error) {
      setState((prev) => ({
        ...prev,
        error: "Failed to save settings",
      }));
    }
  };

  const handleToggle = (key: keyof ExtensionSettings) => {
    if (!state.settings) return;
    const newValue = !state.settings[key];
    saveSettings({ [key]: newValue });
  };

  const handleNumberChange = (key: keyof ExtensionSettings, value: number) => {
    saveSettings({ [key]: value });
  };

  const resetSettings = async () => {
    if (confirm("Are you sure you want to reset all settings to default?")) {
      const defaultSettings: ExtensionSettings = {
        adBlockingEnabled: true,
        cookieConsentEnabled: true,
        readingModeEnabled: false,
        tabSuspensionEnabled: true,
        tabSuspensionDelay: 10,
        strictPrivacy: true,
        customBlockLists: [],
      };

      await saveSettings(defaultSettings);
    }
  };

  const resetStats = async () => {
    if (confirm("Are you sure you want to reset all statistics?")) {
      try {
        await browser.storage.sync.set({
          stats: {
            adsBlocked: 0,
            trackersBlocked: 0,
            cookieBannersHandled: 0,
            tabsSuspended: 0,
            bytesBlocked: 0,
          },
        });

        setState((prev) => ({
          ...prev,
          stats: {
            adsBlocked: 0,
            trackersBlocked: 0,
            cookieBannersHandled: 0,
            tabsSuspended: 0,
            bytesBlocked: 0,
          },
          saveMessage: "Statistics reset successfully!",
        }));
      } catch (error) {
        setState((prev) => ({
          ...prev,
          error: "Failed to reset statistics",
        }));
      }
    }
  };

  if (state.loading) {
    return (
      <div className="options-container">
        <div className="loading">Loading settings...</div>
      </div>
    );
  }

  const { settings, stats } = state;

  return (
    <div className="options-container">
      <div className="options-header">
        <h1>ZenBrowse Settings</h1>
        <p>Configure your browsing experience</p>
      </div>

      <div className="options-content">
        <div className="sidebar">
          <ul className="sidebar-nav">
            <li>
              <button
                className={state.activeSection === "general" ? "active" : ""}
                onClick={() =>
                  setState((prev) => ({ ...prev, activeSection: "general" }))
                }
              >
                General
              </button>
            </li>
            <li>
              <button
                className={state.activeSection === "blocking" ? "active" : ""}
                onClick={() =>
                  setState((prev) => ({ ...prev, activeSection: "blocking" }))
                }
              >
                Ad Blocking
              </button>
            </li>
            <li>
              <button
                className={state.activeSection === "privacy" ? "active" : ""}
                onClick={() =>
                  setState((prev) => ({ ...prev, activeSection: "privacy" }))
                }
              >
                Privacy
              </button>
            </li>
            <li>
              <button
                className={
                  state.activeSection === "performance" ? "active" : ""
                }
                onClick={() =>
                  setState((prev) => ({
                    ...prev,
                    activeSection: "performance",
                  }))
                }
              >
                Performance
              </button>
            </li>
            <li>
              <button
                className={state.activeSection === "statistics" ? "active" : ""}
                onClick={() =>
                  setState((prev) => ({ ...prev, activeSection: "statistics" }))
                }
              >
                Statistics
              </button>
            </li>
          </ul>
        </div>

        <div className="main-content">
          {state.saveMessage && (
            <div className="success-message">{state.saveMessage}</div>
          )}

          {state.error && <div className="error-message">{state.error}</div>}

          {/* General Section */}
          <div
            className={`section ${
              state.activeSection === "general" ? "active" : ""
            }`}
          >
            <h2 className="section-title">General Settings</h2>

            <div className="setting-group">
              <h3 className="setting-group-title">Core Features</h3>

              <div className="setting-item">
                <div className="setting-info">
                  <div className="setting-label">Ad Blocking</div>
                  <div className="setting-description">
                    Block advertisements, pop-ups, and sponsored content across
                    all websites
                  </div>
                </div>
                <div className="setting-control">
                  <label className="toggle-switch">
                    <input
                      type="checkbox"
                      checked={settings?.adBlockingEnabled || false}
                      onChange={() => handleToggle("adBlockingEnabled")}
                    />
                    <span className="toggle-slider"></span>
                  </label>
                </div>
              </div>

              <div className="setting-item">
                <div className="setting-info">
                  <div className="setting-label">Cookie Consent Manager</div>
                  <div className="setting-description">
                    Automatically handle cookie consent banners and choose
                    privacy-friendly options
                  </div>
                </div>
                <div className="setting-control">
                  <label className="toggle-switch">
                    <input
                      type="checkbox"
                      checked={settings?.cookieConsentEnabled || false}
                      onChange={() => handleToggle("cookieConsentEnabled")}
                    />
                    <span className="toggle-slider"></span>
                  </label>
                </div>
              </div>

              <div className="setting-item">
                <div className="setting-info">
                  <div className="setting-label">Reading Mode</div>
                  <div className="setting-description">
                    Enable distraction-free reading mode by default on article
                    pages
                  </div>
                </div>
                <div className="setting-control">
                  <label className="toggle-switch">
                    <input
                      type="checkbox"
                      checked={settings?.readingModeEnabled || false}
                      onChange={() => handleToggle("readingModeEnabled")}
                    />
                    <span className="toggle-slider"></span>
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* Ad Blocking Section */}
          <div
            className={`section ${
              state.activeSection === "blocking" ? "active" : ""
            }`}
          >
            <h2 className="section-title">Ad Blocking Settings</h2>

            <div className="setting-group">
              <h3 className="setting-group-title">Blocking Options</h3>

              <div className="setting-item">
                <div className="setting-info">
                  <div className="setting-label">Block Video Ads</div>
                  <div className="setting-description">
                    Block video advertisements and auto-playing promotional
                    content
                  </div>
                </div>
                <div className="setting-control">
                  <label className="toggle-switch">
                    <input type="checkbox" defaultChecked />
                    <span className="toggle-slider"></span>
                  </label>
                </div>
              </div>

              <div className="setting-item">
                <div className="setting-info">
                  <div className="setting-label">
                    Block Social Media Widgets
                  </div>
                  <div className="setting-description">
                    Remove social media buttons and embedded widgets that can
                    track you
                  </div>
                </div>
                <div className="setting-control">
                  <label className="toggle-switch">
                    <input type="checkbox" defaultChecked />
                    <span className="toggle-slider"></span>
                  </label>
                </div>
              </div>

              <div className="setting-item">
                <div className="setting-info">
                  <div className="setting-label">Custom Block Lists</div>
                  <div className="setting-description">
                    Add custom URLs or domains to block (one per line)
                  </div>
                </div>
              </div>
              <textarea
                className="textarea"
                placeholder="Enter URLs or domains to block..."
                defaultValue={settings?.customBlockLists?.join("\n") || ""}
              />
            </div>
          </div>

          {/* Privacy Section */}
          <div
            className={`section ${
              state.activeSection === "privacy" ? "active" : ""
            }`}
          >
            <h2 className="section-title">Privacy Settings</h2>

            <div className="setting-group">
              <h3 className="setting-group-title">Tracking Protection</h3>

              <div className="setting-item">
                <div className="setting-info">
                  <div className="setting-label">Strict Privacy Mode</div>
                  <div className="setting-description">
                    Enhanced tracking protection and stricter privacy settings
                  </div>
                </div>
                <div className="setting-control">
                  <label className="toggle-switch">
                    <input
                      type="checkbox"
                      checked={settings?.strictPrivacy || false}
                      onChange={() => handleToggle("strictPrivacy")}
                    />
                    <span className="toggle-slider"></span>
                  </label>
                </div>
              </div>

              <div className="setting-item">
                <div className="setting-info">
                  <div className="setting-label">Block Analytics</div>
                  <div className="setting-description">
                    Block Google Analytics and other tracking scripts
                  </div>
                </div>
                <div className="setting-control">
                  <label className="toggle-switch">
                    <input type="checkbox" defaultChecked />
                    <span className="toggle-slider"></span>
                  </label>
                </div>
              </div>

              <div className="setting-item">
                <div className="setting-info">
                  <div className="setting-label">Block Fingerprinting</div>
                  <div className="setting-description">
                    Prevent websites from creating a unique fingerprint of your
                    browser
                  </div>
                </div>
                <div className="setting-control">
                  <label className="toggle-switch">
                    <input type="checkbox" defaultChecked />
                    <span className="toggle-slider"></span>
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* Performance Section */}
          <div
            className={`section ${
              state.activeSection === "performance" ? "active" : ""
            }`}
          >
            <h2 className="section-title">Performance Settings</h2>

            <div className="setting-group">
              <h3 className="setting-group-title">Tab Management</h3>

              <div className="setting-item">
                <div className="setting-info">
                  <div className="setting-label">Tab Suspension</div>
                  <div className="setting-description">
                    Automatically suspend inactive tabs to save memory and
                    improve performance
                  </div>
                </div>
                <div className="setting-control">
                  <label className="toggle-switch">
                    <input
                      type="checkbox"
                      checked={settings?.tabSuspensionEnabled || false}
                      onChange={() => handleToggle("tabSuspensionEnabled")}
                    />
                    <span className="toggle-slider"></span>
                  </label>
                </div>
              </div>

              <div className="setting-item">
                <div className="setting-info">
                  <div className="setting-label">Suspension Delay</div>
                  <div className="setting-description">
                    Time in minutes before inactive tabs are suspended
                  </div>
                </div>
                <div className="setting-control">
                  <input
                    type="number"
                    className="number-input"
                    min="1"
                    max="120"
                    value={settings?.tabSuspensionDelay || 10}
                    onChange={(e) =>
                      handleNumberChange(
                        "tabSuspensionDelay",
                        parseInt(e.target.value)
                      )
                    }
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Statistics Section */}
          <div
            className={`section ${
              state.activeSection === "statistics" ? "active" : ""
            }`}
          >
            <h2 className="section-title">Statistics</h2>

            <div className="stats-grid">
              <div className="stat-card">
                <span className="stat-number">{stats?.adsBlocked || 0}</span>
                <span className="stat-label">Ads Blocked</span>
              </div>
              <div className="stat-card">
                <span className="stat-number">
                  {stats?.trackersBlocked || 0}
                </span>
                <span className="stat-label">Trackers Blocked</span>
              </div>
              <div className="stat-card">
                <span className="stat-number">
                  {stats?.cookieBannersHandled || 0}
                </span>
                <span className="stat-label">Cookie Banners Handled</span>
              </div>
              <div className="stat-card">
                <span className="stat-number">{stats?.tabsSuspended || 0}</span>
                <span className="stat-label">Tabs Suspended</span>
              </div>
            </div>

            <div className="action-buttons">
              <button className="btn btn-secondary" onClick={loadSettings}>
                Refresh Stats
              </button>
              <button className="btn btn-danger" onClick={resetStats}>
                Reset Statistics
              </button>
            </div>
          </div>

          <div className="action-buttons">
            <button className="btn btn-primary" onClick={() => loadSettings()}>
              Reload Settings
            </button>
            <button className="btn btn-secondary" onClick={resetSettings}>
              Reset to Defaults
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OptionsApp;
