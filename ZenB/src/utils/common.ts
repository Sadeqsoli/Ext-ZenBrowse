import browser from "webextension-polyfill";

export const sleep = (ms: number): Promise<void> => {
  return new Promise((resolve) => setTimeout(resolve, ms));
};

export const debounce = <T extends (...args: any[]) => any>(
  func: T,
  wait: number
): ((...args: Parameters<T>) => void) => {
  let timeout: NodeJS.Timeout;
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
};

export const isValidUrl = (url: string): boolean => {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
};

export const getDomain = (url: string): string => {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
};

export const sendMessageToTab = async (
  tabId: number,
  message: any
): Promise<any> => {
  try {
    return await browser.tabs.sendMessage(tabId, message);
  } catch (error) {
    console.error("Failed to send message to tab:", error);
    return null;
  }
};

export const getCurrentTab = async (): Promise<browser.Tabs.Tab | null> => {
  try {
    const [tab] = await browser.tabs.query({
      active: true,
      currentWindow: true,
    });
    return tab || null;
  } catch (error) {
    console.error("Failed to get current tab:", error);
    return null;
  }
};

export const injectCSS = async (tabId: number, css: string): Promise<void> => {
  try {
    await browser.scripting.insertCSS({
      target: { tabId },
      css,
    });
  } catch (error) {
    console.error("Failed to inject CSS:", error);
  }
};

export const removeCSS = async (tabId: number, css: string): Promise<void> => {
  try {
    await browser.scripting.removeCSS({
      target: { tabId },
      css,
    });
  } catch (error) {
    console.error("Failed to remove CSS:", error);
  }
};

export const createElement = (
  tag: string,
  className?: string,
  textContent?: string
): HTMLElement => {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (textContent) element.textContent = textContent;
  return element;
};

export const waitForElement = (
  selector: string,
  timeout: number = 5000
): Promise<Element | null> => {
  return new Promise((resolve) => {
    const element = document.querySelector(selector);
    if (element) {
      resolve(element);
      return;
    }

    const observer = new MutationObserver(() => {
      const element = document.querySelector(selector);
      if (element) {
        observer.disconnect();
        resolve(element);
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });

    setTimeout(() => {
      observer.disconnect();
      resolve(null);
    }, timeout);
  });
};
