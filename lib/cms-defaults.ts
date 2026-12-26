import { FullCMSData } from './cms-types';
import snapshot from './cms-seed-snapshot.json';

/**
 * Initial CMS data hydrated at build/SSR time from Taslimah Woli's live Supabase portfolio.
 * Eliminates placeholder flash and client-side fetch waterfalls on first load,
 * while usePublishedContent() continues syncing live updates from /api/cms/content.
 */
export const INITIAL_CMS_DATA: FullCMSData = snapshot as FullCMSData;
