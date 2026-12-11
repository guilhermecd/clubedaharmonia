import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const chaveAnon = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!url || !chaveAnon) {
  throw new Error('Defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY em apps/web/.env.local (veja .env.example).');
}

/** Cliente do Supabase. Usa só a chave pública (anon); quem vê o quê é decidido pelas regras do banco. */
export const supabase = createClient(url, chaveAnon);
