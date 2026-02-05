import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

console.log('Supabase Debug:');
console.log('URL defined:', !!supabaseUrl, 'Length:', supabaseUrl?.length);
console.log('Key defined:', !!supabaseAnonKey, 'Length:', supabaseAnonKey?.length);

if (!supabaseUrl || !supabaseAnonKey) {
    console.error("CRITICAL: Missing Supabase Environment Variables!");
}

export const supabase = createClient(supabaseUrl || '', supabaseAnonKey || '')
