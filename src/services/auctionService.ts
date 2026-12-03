import { isSupabaseConfigured } from '../lib/supabase';
import type { DataProvider } from './dataProvider';
import { localProvider } from './localProvider';
import { supabaseProvider } from './supabaseProvider';

export const auctionService: DataProvider = isSupabaseConfigured
  ? supabaseProvider
  : localProvider;
