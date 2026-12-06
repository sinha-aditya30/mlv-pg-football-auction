import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('your-project-id') &&
    !supabaseAnonKey.includes('your-supabase-anon-key')
);

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-anon-key',
  {
    realtime: {
      params: {
        eventsPerSecond: 10,
      },
    },
  }
);

export const PUBLIC_PLAYER_COLUMNS =
  'id, full_name, building_name, room_number, squad_category, pitch_position, preferred_foot, play_style, bio, crop_mode, photo_url, base_price, status, sold_price, is_retained, retention_role, team_id, created_at';

export const ADMIN_PLAYER_COLUMNS =
  'id, full_name, building_name, room_number, phone, squad_category, pitch_position, preferred_foot, play_style, bio, crop_mode, photo_url, base_price, status, sold_price, is_retained, retention_role, team_id, created_at';
