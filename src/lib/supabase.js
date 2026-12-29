import { createClient } from '@supabase/supabase-js'
import { fetchQueAnota } from './anotarErro.js'

const url = import.meta.env.VITE_SUPABASE_URL
const chave = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!url || !chave) {
  throw new Error('Defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no arquivo .env')
}

export const supabase = createClient(url, chave, { global: { fetch: fetchQueAnota } })
