import { registerSW } from 'virtual:pwa-register';

export interface AppVersionInfo {
  buildId: string;
  version: string;
  builtAt?: string;
  source: 'sw' | 'version';
}

export interface PwaAutoUpdateCallbacks {
  onUpdateAvailable: (info: AppVersionInfo) => void;
  onOfflineReady?: () => void;
}

const RELOAD_GUARD_KEY = 'delpos_last_auto_reload_build';
const RELOAD_GUARD_AT_KEY = 'delpos_last_auto_reload_at';
const CHECK_INTERVAL_MS = 5 * 60 * 1000; // 5 menit
const INITIAL_CHECK_DELAY_MS = 3000;
const RELOAD_COOLDOWN_MS = 60 * 1000; // Hindari loop reload dalam 1 menit

const CURRENT_BUILD_ID =
  typeof __APP_BUILD_ID__ !== 'undefined' ? __APP_BUILD_ID__ : 'dev';
const CURRENT_VERSION =
  typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '1.2.0';

let updateSWFn: ((reloadPage?: boolean) => Promise<void>) | null = null;
let swRegistration: ServiceWorkerRegistration | null = null;
let activeCallbacks: PwaAutoUpdateCallbacks | null = null;
let isInitialized = false;
let isApplyingUpdate = false;
let lastNotifiedBuildId: string | null = null;
let cleanupListeners: (() => void) | null = null;

function canAutoReloadForBuild(targetBuildId: string): boolean {
  try {
    const lastBuild = sessionStorage.getItem(RELOAD_GUARD_KEY);
    const lastAt = Number(sessionStorage.getItem(RELOAD_GUARD_AT_KEY) || '0');
    const now = Date.now();

    if (lastBuild && lastBuild === targetBuildId && now - lastAt < RELOAD_COOLDOWN_MS) {
      return false;
    }
    if (lastAt && now - lastAt < 10_000) {
      return false;
    }
    return true;
  } catch {
    return true;
  }
}

function markReloadAttempt(targetBuildId: string): void {
  try {
    sessionStorage.setItem(RELOAD_GUARD_KEY, targetBuildId);
    sessionStorage.setItem(RELOAD_GUARD_AT_KEY, String(Date.now()));
  } catch {
    // Abaikan jika sessionStorage tidak tersedia
  }
}

function notifyUpdate(info: AppVersionInfo): void {
  if (isApplyingUpdate) return;
  if (!canAutoReloadForBuild(info.buildId)) return;
  if (lastNotifiedBuildId === info.buildId) return;

  lastNotifiedBuildId = info.buildId;
  activeCallbacks?.onUpdateAvailable(info);
}

async function fetchRemoteVersion(): Promise<{
  buildId: string;
  version: string;
  builtAt?: string;
} | null> {
  const endpoints = ['/version.json', '/api/app-version'];
  const cacheBust = `t=${Date.now()}`;

  for (const endpoint of endpoints) {
    try {
      const response = await fetch(`${endpoint}?${cacheBust}`, {
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache',
          Pragma: 'no-cache',
        },
      });
      if (!response.ok) continue;

      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) continue;

      const data = await response.json();
      if (data && typeof data.buildId === 'string' && data.buildId.trim().length > 0) {
        return {
          buildId: data.buildId.trim(),
          version: typeof data.version === 'string' ? data.version : CURRENT_VERSION,
          builtAt: typeof data.builtAt === 'string' ? data.builtAt : undefined,
        };
      }
    } catch {
      // Coba endpoint berikutnya
    }
  }

  return null;
}

export async function checkForAppUpdateNow(): Promise<boolean> {
  if (typeof window === 'undefined' || !navigator.onLine || isApplyingUpdate) {
    return false;
  }

  let foundUpdate = false;

  // 1. Minta Service Worker memeriksa skrip terbaru di server
  if (swRegistration) {
    try {
      await swRegistration.update();
      if (swRegistration.waiting) {
        foundUpdate = true;
        notifyUpdate({
          buildId: `sw-${Date.now()}`,
          version: CURRENT_VERSION,
          source: 'sw',
        });
      }
    } catch {
      // Abaikan error sementara saat offline atau lingkungan preview terbatas
    }
  }

  // 2. Bandingkan build ID dengan /version.json (fallback /api/app-version)
  const remote = await fetchRemoteVersion();
  if (remote && remote.buildId !== CURRENT_BUILD_ID) {
    foundUpdate = true;
    notifyUpdate({
      buildId: remote.buildId,
      version: remote.version,
      builtAt: remote.builtAt,
      source: 'version',
    });
  }

  return foundUpdate;
}

export async function applyPwaUpdateNow(targetBuildId?: string): Promise<void> {
  if (isApplyingUpdate) return;
  isApplyingUpdate = true;

  const buildTag = targetBuildId || lastNotifiedBuildId || `reload-${Date.now()}`;
  markReloadAttempt(buildTag);

  try {
    // Aktifkan service worker baru jika sedang menunggu
    if (swRegistration?.waiting) {
      swRegistration.waiting.postMessage({ type: 'SKIP_WAITING' });
    }
    if (updateSWFn) {
      await Promise.race([
        updateSWFn(true).catch(() => undefined),
        new Promise((resolve) => setTimeout(resolve, 1500)),
      ]);
    }
  } catch {
    // Lanjutkan pembersihan cache & muat ulang
  }

  // Bersihkan hanya CacheStorage aplikasi lama — data localStorage, IndexedDB & Firestore tetap aman
  try {
    if ('caches' in window) {
      const cacheKeys = await caches.keys();
      await Promise.all(cacheKeys.map((key) => caches.delete(key)));
    }
  } catch {
    // Abaikan jika browser membatasi akses CacheStorage
  }

  window.location.reload();
}

export function resetPwaUpdateDismissal(): void {
  lastNotifiedBuildId = null;
}

export function getCurrentAppBuildInfo(): { buildId: string; version: string } {
  return {
    buildId: CURRENT_BUILD_ID,
    version: CURRENT_VERSION,
  };
}

export function initPwaAutoUpdate(callbacks: PwaAutoUpdateCallbacks): () => void {
  activeCallbacks = callbacks;

  if (typeof window === 'undefined') {
    return () => {};
  }

  if (isInitialized) {
    return cleanupListeners || (() => {});
  }
  isInitialized = true;

  const hadControllerAtStart = Boolean(
    'serviceWorker' in navigator && navigator.serviceWorker.controller
  );

  // Registrasi Service Worker dengan aman (tidak error di browser/iframe tanpa dukungan SW)
  if ('serviceWorker' in navigator) {
    try {
      updateSWFn = registerSW({
        immediate: true,
        onRegisteredSW(_swUrl, registration) {
          swRegistration = registration ?? null;
        },
        onNeedRefresh() {
          notifyUpdate({
            buildId: lastNotifiedBuildId || `sw-${CURRENT_BUILD_ID}-next`,
            version: CURRENT_VERSION,
            source: 'sw',
          });
        },
        onOfflineReady() {
          activeCallbacks?.onOfflineReady?.();
        },
        onRegisterError() {
          // Abaikan diam-diam agar tidak mengganggu preview sandbox
        },
      });
    } catch {
      // Abaikan jika registrasi SW diblokir lingkungan browser
    }

    const handleControllerChange = () => {
      // Hindari reload pada instalasi pertama kali
      if (!hadControllerAtStart) return;
      if (isApplyingUpdate) return;
      notifyUpdate({
        buildId: lastNotifiedBuildId || `sw-ctrl-${CURRENT_BUILD_ID}`,
        version: CURRENT_VERSION,
        source: 'sw',
      });
    };

    navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void checkForAppUpdateNow();
      }
    };

    const handleFocus = () => {
      void checkForAppUpdateNow();
    };

    const handleOnline = () => {
      void checkForAppUpdateNow();
    };

    const initialTimer = window.setTimeout(() => {
      void checkForAppUpdateNow();
    }, INITIAL_CHECK_DELAY_MS);

    const intervalId = window.setInterval(() => {
      void checkForAppUpdateNow();
    }, CHECK_INTERVAL_MS);

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleFocus);
    window.addEventListener('online', handleOnline);

    cleanupListeners = () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('online', handleOnline);
      navigator.serviceWorker.removeEventListener(
        'controllerchange',
        handleControllerChange
      );
      isInitialized = false;
      cleanupListeners = null;
    };

    return cleanupListeners;
  }

  // Fallback untuk browser tanpa Service Worker: tetap cek /version.json secara berkala
  const handleVisibilityChange = () => {
    if (document.visibilityState === 'visible') {
      void checkForAppUpdateNow();
    }
  };
  const handleFocus = () => void checkForAppUpdateNow();
  const handleOnline = () => void checkForAppUpdateNow();

  const initialTimer = window.setTimeout(() => {
    void checkForAppUpdateNow();
  }, INITIAL_CHECK_DELAY_MS);
  const intervalId = window.setInterval(() => {
    void checkForAppUpdateNow();
  }, CHECK_INTERVAL_MS);

  document.addEventListener('visibilitychange', handleVisibilityChange);
  window.addEventListener('focus', handleFocus);
  window.addEventListener('online', handleOnline);

  cleanupListeners = () => {
    window.clearTimeout(initialTimer);
    window.clearInterval(intervalId);
    document.removeEventListener('visibilitychange', handleVisibilityChange);
    window.removeEventListener('focus', handleFocus);
    window.removeEventListener('online', handleOnline);
    isInitialized = false;
    cleanupListeners = null;
  };

  return cleanupListeners;
}
