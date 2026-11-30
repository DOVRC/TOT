import { checkBackendLive, getBackendStatus, subscribeBackendStatus } from '../api/client';
import { detectLocalModelAvailability, type LocalModelAvailability } from '../inference';

export type BrowserConnectivity = 'online' | 'offline' | 'unknown';

type LocalModelListener = (status: LocalModelAvailability, detail: string) => void;
type BrowserListener = (status: BrowserConnectivity) => void;

let localModelStatus: LocalModelAvailability = 'unknown';
let localModelDetail = 'Not checked yet.';
const localModelListeners = new Set<LocalModelListener>();

let cachedBrowserStatus: BrowserConnectivity =
  typeof navigator === 'undefined' ? 'unknown' : navigator.onLine ? 'online' : 'offline';
const browserListeners = new Set<BrowserListener>();

let monitoringStarted = false;
let backendPoll: ReturnType<typeof setInterval> | null = null;
let localModelPoll: ReturnType<typeof setInterval> | null = null;

function setBrowserStatus(status: BrowserConnectivity): void {
  cachedBrowserStatus = status;
  browserListeners.forEach((listener) => listener(status));
}

function setLocalModel(status: LocalModelAvailability, detail: string): void {
  localModelStatus = status;
  localModelDetail = detail;
  localModelListeners.forEach((listener) => listener(status, detail));
}

export function getBrowserConnectivity(): BrowserConnectivity {
  if (typeof navigator === 'undefined') {
    return 'unknown';
  }
  const live = navigator.onLine ? 'online' : 'offline';
  cachedBrowserStatus = live;
  return cachedBrowserStatus;
}

export function getCachedLocalModelStatus(): {
  status: LocalModelAvailability;
  detail: string;
} {
  return { status: localModelStatus, detail: localModelDetail };
}

export function subscribeBrowserConnectivity(listener: BrowserListener): () => void {
  browserListeners.add(listener);
  listener(getBrowserConnectivity());
  return () => browserListeners.delete(listener);
}

export function subscribeLocalModelStatus(listener: LocalModelListener): () => void {
  localModelListeners.add(listener);
  listener(localModelStatus, localModelDetail);
  return () => localModelListeners.delete(listener);
}

export async function refreshLocalModelStatus(): Promise<{
  status: LocalModelAvailability;
  detail: string;
}> {
  const result = await detectLocalModelAvailability();
  setLocalModel(result.status, result.detail);
  return { status: result.status, detail: result.detail };
}

export async function refreshBackendStatus() {
  return checkBackendLive();
}

export function startSystemStatusMonitoring(): void {
  if (monitoringStarted || typeof window === 'undefined') {
    return;
  }
  monitoringStarted = true;

  const syncBrowser = () => setBrowserStatus(getBrowserConnectivity());
  window.addEventListener('online', syncBrowser);
  window.addEventListener('offline', syncBrowser);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      syncBrowser();
      void refreshBackendStatus();
      void refreshLocalModelStatus();
    }
  });
  syncBrowser();

  void refreshBackendStatus();
  void refreshLocalModelStatus();

  backendPoll = setInterval(() => {
    void refreshBackendStatus();
  }, 10_000);

  localModelPoll = setInterval(() => {
    void refreshLocalModelStatus();
  }, 15_000);
}

export function stopSystemStatusMonitoring(): void {
  if (backendPoll) clearInterval(backendPoll);
  if (localModelPoll) clearInterval(localModelPoll);
  backendPoll = null;
  localModelPoll = null;
  monitoringStarted = false;
}

export { getBackendStatus, subscribeBackendStatus };
