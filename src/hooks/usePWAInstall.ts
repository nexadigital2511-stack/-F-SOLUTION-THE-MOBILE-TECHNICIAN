import { useCallback, useEffect, useSyncExternalStore } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export type DevicePlatform = 'ios' | 'android' | 'windows' | 'desktop';

interface PWAStoreState {
  deferredPrompt: BeforeInstallPromptEvent | null;
  isInstalled: boolean;
  isIOS: boolean;
  platform: DevicePlatform;
  isGuideOpen: boolean;
}

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

function detectPlatform(): { isIOS: boolean; platform: DevicePlatform } {
  if (typeof window === 'undefined') {
    return { isIOS: false, platform: 'desktop' };
  }
  const ua = window.navigator.userAgent.toLowerCase();
  const isIPadOS =
    navigator.platform === 'MacIntel' &&
    typeof navigator.maxTouchPoints === 'number' &&
    navigator.maxTouchPoints > 1;
  const isIOS = /iphone|ipad|ipod/.test(ua) || isIPadOS;
  if (isIOS) return { isIOS: true, platform: 'ios' };
  if (/android/.test(ua)) return { isIOS: false, platform: 'android' };
  if (/win/.test(ua)) return { isIOS: false, platform: 'windows' };
  return { isIOS: false, platform: 'desktop' };
}

const initialPlatform = detectPlatform();

let state: PWAStoreState = {
  deferredPrompt: null,
  isInstalled: detectStandalone(),
  isIOS: initialPlatform.isIOS,
  platform: initialPlatform.platform,
  isGuideOpen: false,
};

const listeners = new Set<() => void>();
let initialized = false;

function emit() {
  for (const listener of listeners) {
    listener();
  }
}

function setState(partial: Partial<PWAStoreState>) {
  state = { ...state, ...partial };
  emit();
}

function initListeners() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  const mediaQuery = window.matchMedia('(display-mode: standalone)');
  const updateStandalone = () => {
    setState({ isInstalled: detectStandalone() });
  };

  const handleBeforeInstallPrompt = (e: Event) => {
    e.preventDefault();
    setState({ deferredPrompt: e as BeforeInstallPromptEvent });
  };

  const handleAppInstalled = () => {
    setState({
      isInstalled: true,
      deferredPrompt: null,
      isGuideOpen: false,
    });
  };

  window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  window.addEventListener('appinstalled', handleAppInstalled);
  mediaQuery.addEventListener?.('change', updateStandalone);
}

function subscribe(listener: () => void) {
  initListeners();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): PWAStoreState {
  return state;
}

export function usePWAInstall() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  useEffect(() => {
    initListeners();
  }, []);

  const openGuide = useCallback(() => {
    setState({ isGuideOpen: true });
  }, []);

  const closeGuide = useCallback(() => {
    setState({ isGuideOpen: false });
  }, []);

  const install = useCallback(async (): Promise<'accepted' | 'dismissed' | 'guide'> => {
    if (state.deferredPrompt) {
      try {
        await state.deferredPrompt.prompt();
        const { outcome } = await state.deferredPrompt.userChoice;
        if (outcome === 'accepted') {
          setState({
            isInstalled: true,
            deferredPrompt: null,
            isGuideOpen: false,
          });
          return 'accepted';
        }
        return 'dismissed';
      } catch {
        setState({ isGuideOpen: true });
        return 'guide';
      }
    }

    setState({ isGuideOpen: true });
    return 'guide';
  }, []);

  return {
    isInstallable: Boolean(snapshot.deferredPrompt),
    isInstalled: snapshot.isInstalled,
    isIOS: snapshot.isIOS,
    platform: snapshot.platform,
    isGuideOpen: snapshot.isGuideOpen,
    openGuide,
    closeGuide,
    install,
  };
}
