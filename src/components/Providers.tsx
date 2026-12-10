'use client';

import React, { useEffect, useSyncExternalStore } from 'react';
import { MotionConfig } from 'framer-motion';
import { WifiOff, RefreshCw } from 'lucide-react';
import { clearOfflineSosQueue, getQueuedOfflineSos } from '@/lib/offlineQueue';
import { useSwarmStore } from '@/store/useSwarmStore';

function subscribeOnlineStatus(callback: () => void) {
  window.addEventListener('online', callback);
  window.addEventListener('offline', callback);
  return () => {
    window.removeEventListener('online', callback);
    window.removeEventListener('offline', callback);
  };
}

/**
 * Client-side application shell provider handling theme sync, PWA registration,
 * simulation tick intervals, global shortcuts, and offline SOS synchronization.
 */
export function Providers({ children }: { children: React.ReactNode }) {
  const theme = useSwarmStore((s) => s.theme);
  const isPlaying = useSwarmStore((s) => s.isPlaying);
  const speed = useSwarmStore((s) => s.speed);
  const stepTick = useSwarmStore((s) => s.stepTick);
  const loadLiveWeather = useSwarmStore((s) => s.loadLiveWeather);
  const hydrateFromUrl = useSwarmStore((s) => s.hydrateFromUrl);
  const setCommandPaletteOpen = useSwarmStore((s) => s.setCommandPaletteOpen);
  const commandPaletteOpen = useSwarmStore((s) => s.commandPaletteOpen);
  const syncOfflineSosBatch = useSwarmStore((s) => s.syncOfflineSosBatch);
  const setOfflineQueueCount = useSwarmStore((s) => s.setOfflineQueueCount);
  const offlineQueueCount = useSwarmStore((s) => s.offlineQueueCount);
  const addNotification = useSwarmStore((s) => s.addNotification);

  const isOnline = useSyncExternalStore(
    subscribeOnlineStatus,
    () => (typeof navigator !== 'undefined' ? navigator.onLine : true),
    () => true
  );

  // Sync theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  // Register PWA service worker + hydrate URL params + fetch Open-Meteo cache
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    }
    const params = new URLSearchParams(window.location.search);
    if (params.toString()) {
      hydrateFromUrl(params);
    }
    loadLiveWeather();
  }, [hydrateFromUrl, loadLiveWeather]);

  // Monitor IndexedDB sync queue on online transitions
  useEffect(() => {
    const syncQueue = async () => {
      const queued = await getQueuedOfflineSos();
      setOfflineQueueCount(queued.length);
      if (isOnline && queued.length > 0) {
        const synced = syncOfflineSosBatch(queued);
        await clearOfflineSosQueue();
        addNotification({
          title: 'Offline SOS Queue Synced',
          message: `${synced} queued SOS request(s) transmitted to Swarm Orchestrator.`,
          severity: 'success',
        });
      }
    };
    syncQueue();
  }, [isOnline, addNotification, setOfflineQueueCount, syncOfflineSosBatch]);

  // Simulation tick loop
  useEffect(() => {
    if (!isPlaying) return;
    const intervalMs = speed === 20 ? 350 : speed === 5 ? 900 : 2200;
    const id = setInterval(() => {
      stepTick();
    }, intervalMs);
    return () => clearInterval(id);
  }, [isPlaying, speed, stepTick]);

  // Global keyboard shortcuts (Ctrl/Cmd+K for Command Palette, Space to play/pause)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen(!commandPaletteOpen);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [commandPaletteOpen, setCommandPaletteOpen]);

  return (
    <MotionConfig reducedMotion="user">
      {(!isOnline || offlineQueueCount > 0) && (
        <div
          role="status"
          aria-live="polite"
          className="w-full bg-amber-500/20 border-b border-amber-500/40 px-4 py-2 text-xs font-medium flex items-center justify-center gap-2 text-amber-900 dark:text-amber-200 z-50"
        >
          {!isOnline ? (
            <>
              <WifiOff className="w-4 h-4 shrink-0" />
              <span>
                Offline Mode Active — Citizen SOS requests are saved to IndexedDB and will auto-sync when connectivity returns.
              </span>
            </>
          ) : (
            <>
              <RefreshCw className="w-4 h-4 animate-spin shrink-0" />
              <span>{offlineQueueCount} offline SOS request(s) ready to sync.</span>
            </>
          )}
        </div>
      )}
      {children}
    </MotionConfig>
  );
}

