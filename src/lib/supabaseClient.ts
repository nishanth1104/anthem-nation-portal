import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Missing Supabase environment variables');
}

// Dev-only sanity check to prevent silent project mismatches
if (import.meta.env.DEV) {
    const projectRef = supabaseUrl.match(/https:\/\/([^.]+)\.supabase\.co/)?.[1];
    console.log('🔧 Supabase Config:', {
        url: supabaseUrl,
        project: projectRef,
        keyPrefix: supabaseAnonKey.substring(0, 20) + '...'
    });
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
