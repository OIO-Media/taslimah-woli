'use client';

import { useState, useEffect, useCallback, useSyncExternalStore } from 'react';
import { FullCMSData, CMSState } from './cms-types';
import { INITIAL_CMS_DATA } from './cms-defaults';
import { getStoredSession } from './cms-client';

const CMS_STORAGE_KEY = 'wolitaslimah_cms_v5_state';
const CMS_EVENT_KEY = 'wolitaslimah:cms-state-change';

const DEFAULT_STATE: CMSState = {
  published: INITIAL_CMS_DATA,
  draft: INITIAL_CMS_DATA,
  hasUnpublishedChanges: false,
  lastPublishedAt: INITIAL_CMS_DATA.lastUpdated,
  lastSavedAt: INITIAL_CMS_DATA.lastUpdated,
};

let memoryState: CMSState | null = null;
let remoteSyncPromise: Promise<void> | null = null;
let hasSyncedRemote = false;

function loadStoredState(): CMSState {
  if (typeof window === 'undefined') {
    return DEFAULT_STATE;
  }
  try {
    const raw = localStorage.getItem(CMS_STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw);
    const published = parsed.published || INITIAL_CMS_DATA;
    const draft = parsed.draft || parsed.published || INITIAL_CMS_DATA;
    return {
      published,
      draft,
      hasUnpublishedChanges: !!parsed.hasUnpublishedChanges,
      lastPublishedAt: parsed.lastPublishedAt || published.lastUpdated || new Date().toISOString(),
      lastSavedAt: parsed.lastSavedAt || draft.lastUpdated || new Date().toISOString(),
    };
  } catch (err) {
    console.error('Failed to load CMS state from localStorage:', err);
    return DEFAULT_STATE;
  }
}

function persistState(state: CMSState) {
  if (typeof window === 'undefined') return;
  try {
    memoryState = state;
    localStorage.setItem(CMS_STORAGE_KEY, JSON.stringify(state));
    window.dispatchEvent(new CustomEvent(CMS_EVENT_KEY, { detail: state }));
  } catch (err) {
    console.error('Failed to persist CMS state:', err);
  }
}

function getSnapshot(): CMSState {
  if (!memoryState) {
    memoryState = loadStoredState();
  }
  return memoryState;
}

function getServerSnapshot(): CMSState {
  return DEFAULT_STATE;
}

function subscribe(onStoreChange: () => void) {
  const handler = () => {
    memoryState = null;
    onStoreChange();
  };
  window.addEventListener(CMS_EVENT_KEY, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(CMS_EVENT_KEY, handler);
    window.removeEventListener('storage', handler);
  };
}

/**
 * Fetch live published CMS content from Supabase via /api/cms/content
 * and hydrate memoryState + localStorage once per page load.
 */
export function syncPublishedFromServer(force = false): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (hasSyncedRemote && !force) return Promise.resolve();
  if (remoteSyncPromise && !force) return remoteSyncPromise;

  remoteSyncPromise = (async () => {
    try {
      const res = await fetch('/api/cms/content', { cache: 'no-store' });
      if (!res.ok) return;
      const json = await res.json();
      const serverPublished: FullCMSData | undefined = json?.content;
      if (!serverPublished || !Array.isArray(serverPublished.stories)) return;

      const current = getSnapshot();
      const updatedState: CMSState = {
        ...current,
        published: serverPublished,
        draft: current.hasUnpublishedChanges ? current.draft : serverPublished,
        lastPublishedAt: serverPublished.lastUpdated || new Date().toISOString(),
        lastSavedAt: current.hasUnpublishedChanges
          ? current.lastSavedAt
          : serverPublished.lastUpdated || new Date().toISOString(),
      };
      hasSyncedRemote = true;
      persistState(updatedState);
    } catch (err) {
      console.warn('[CMS] Could not sync live content from server:', err);
    } finally {
      remoteSyncPromise = null;
    }
  })();

  return remoteSyncPromise;
}

async function pushToServer(action: 'save_draft' | 'publish', data: FullCMSData) {
  try {
    const session = getStoredSession();
    if (!session?.token) return;
    await fetch('/api/cms/content', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.token}`,
      },
      body: JSON.stringify({ action, data }),
    });
  } catch (err) {
    console.warn(`[CMS] Remote ${action} failed:`, err);
  }
}

/**
 * Hook to access and update CMS content (Admin Dashboard)
 */
export function useCMS() {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
    syncPublishedFromServer();
  }, []);

  const saveDraft = useCallback((updater: Partial<FullCMSData> | ((prev: FullCMSData) => FullCMSData)) => {
    const current = getSnapshot();
    const nextDraft: FullCMSData = typeof updater === 'function'
      ? updater(current.draft)
      : { ...current.draft, ...updater, lastUpdated: new Date().toISOString() };

    const updatedState: CMSState = {
      ...current,
      draft: nextDraft,
      hasUnpublishedChanges: true,
      lastSavedAt: new Date().toISOString(),
    };
    persistState(updatedState);
    void pushToServer('save_draft', nextDraft);
    return updatedState;
  }, []);

  const publishDraft = useCallback(() => {
    const current = getSnapshot();
    const publishedAt = new Date().toISOString();
    const publishedContent: FullCMSData = {
      ...current.draft,
      lastUpdated: publishedAt,
    };

    const updatedState: CMSState = {
      ...current,
      published: publishedContent,
      draft: publishedContent,
      hasUnpublishedChanges: false,
      lastPublishedAt: publishedAt,
      lastSavedAt: publishedAt,
    };
    persistState(updatedState);
    void pushToServer('publish', publishedContent);
    return updatedState;
  }, []);

  const discardDraft = useCallback(() => {
    const current = getSnapshot();
    const updatedState: CMSState = {
      ...current,
      draft: current.published,
      hasUnpublishedChanges: false,
      lastSavedAt: new Date().toISOString(),
    };
    persistState(updatedState);
    return updatedState;
  }, []);

  const resetAllToFactoryDefaults = useCallback(() => {
    persistState(DEFAULT_STATE);
    return DEFAULT_STATE;
  }, []);

  return {
    isReady: isClient,
    published: state.published,
    draft: state.draft,
    hasUnpublishedChanges: state.hasUnpublishedChanges,
    lastPublishedAt: state.lastPublishedAt,
    lastSavedAt: state.lastSavedAt,
    saveDraft,
    publishDraft,
    discardDraft,
    resetAllToFactoryDefaults,
  };
}

/**
 * Lightweight hook for public-facing pages to read live published content from Supabase
 */
export function usePublishedContent(): FullCMSData {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    syncPublishedFromServer();
  }, []);

  return state.published;
}
