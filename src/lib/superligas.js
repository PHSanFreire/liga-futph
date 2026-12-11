import { comCache } from './cache.js'
import { exigir } from './dados.js'
import { supabase } from './supabase.js'

// As superligas do jogo: [{ id, nome }]
export function buscarSuperligas() {
  return comCache('superligas', async () => exigir(await supabase.from('superligas').select('id, nome').order('id')))
}
