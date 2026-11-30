import { useEffect, useState } from 'react';
import {
  getBackendStatus,
  getBrowserConnectivity,
  getCachedLocalModelStatus,
  startSystemStatusMonitoring,
  subscribeBackendStatus,
  subscribeBrowserConnectivity,
  subscribeLocalModelStatus,
  type BrowserConnectivity,
} from '../../services/system/status';
import { getFirebaseRuntime } from '../../services/firebase/app';
import type { BackendStatus } from '../../services/api/client';
import type { LocalModelAvailability } from '../../services/inference';

function tone(status: string): string {
  if (status === 'online' || status === 'available' || status === 'ready') {
    return 'bg-[var(--success)]';
  }
  if (status === 'offline' || status === 'unavailable' || status === 'unsupported_browser') {
    return 'bg-[var(--danger)]';
  }
  if (status === 'degraded' || status === 'downloadable' || status === 'downloading') {
    return 'bg-[var(--gold)]';
  }
  return 'bg-[var(--ink-muted)]';
}

export function StatusRail() {
  const [backend, setBackend] = useState<BackendStatus>(getBackendStatus());
  const [browserOnline, setBrowserOnline] = useState<BrowserConnectivity>(getBrowserConnectivity());
  const firebase = getFirebaseRuntime();
  const cachedLocal = getCachedLocalModelStatus();
  const [localModel, setLocalModel] = useState<LocalModelAvailability>(cachedLocal.status);

  useEffect(() => {
    startSystemStatusMonitoring();
    const unsubBackend = subscribeBackendStatus(setBackend);
    const unsubBrowser = subscribeBrowserConnectivity(setBrowserOnline);
    const unsubLocal = subscribeLocalModelStatus((status) => setLocalModel(status));
    return () => {
      unsubBackend();
      unsubBrowser();
      unsubLocal();
    };
  }, []);

  const items = [
    { label: 'Browser', value: browserOnline },
    { label: 'Backend', value: backend },
    { label: 'Firebase', value: firebase.status },
    { label: 'Local model', value: localModel },
  ];

  return (
    <div className="flex flex-wrap gap-3 text-xs muted" aria-label="System status">
      {items.map((item) => (
        <div key={item.label} className="inline-flex items-center gap-2">
          <span className={`status-dot ${tone(item.value)}`} aria-hidden />
          <span>
            {item.label}:{' '}
            <strong className="text-[var(--obsidian)] font-medium">{item.value}</strong>
          </span>
        </div>
      ))}
    </div>
  );
}
