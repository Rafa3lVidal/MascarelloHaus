import { createClient } from '@supabase/supabase-js';

const FALLBACK_URL = 'https://iwzimemdxchmcrvlyhxg.supabase.co';
const FALLBACK_ANON_KEY = 'sb_publishable_8ORFO22dWDcKFR4YNUjzKw_wy8dDp0g';

const envUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
const envAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();

if (import.meta.env.DEV && (!envUrl || !envAnonKey)) {
  // Aviso exibido apenas em desenvolvimento local, nunca em produção
  // eslint-disable-next-line no-console
  console.warn(
    '[env] Variáveis VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY ausentes no .env.local; usando configuração padrão.'
  );
}

const supabaseUrl = envUrl && /^https:\/\/.+/.test(envUrl) ? envUrl : FALLBACK_URL;
const supabaseAnonKey = envAnonKey && envAnonKey.length > 20 ? envAnonKey : FALLBACK_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});
