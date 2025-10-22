import { createClient, type SupabaseClient as SupabaseClientBase } from '@supabase/supabase-js';

import type { Database } from './database.types';

const supabaseUrl = import.meta.env.SUPABASE_URL;
const supabaseAnonKey = import.meta.env.SUPABASE_ANONKEY;

export const supabaseClient = createClient<Database>(supabaseUrl, supabaseAnonKey);

export const DEFAULT_USER_ID = '4464afa5-e4cc-4d3e-a05e-3a2e26890916';

export type SupabaseClient = SupabaseClientBase<Database>;
