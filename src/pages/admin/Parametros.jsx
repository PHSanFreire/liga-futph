import { useState } from 'react'
import { useAcao } from '../../hooks/useAcao.js'
import { confirmar } from '../../lib/confirmar.js'
import { supabase } from '../../lib/supabase.js'
import { lerValor } from '../../lib/valores.js'
import { botao, campo, Secao } from './comum.jsx'

const rotulos = {
  clube_preco_pct: 'Preço do clube (% do valor do elenco)',
}

const buscarParametrosAdmin = () =>
  supabase.from('parametros').select('chave, valor, descricao').in('chave', Object.keys(rotulos)).order('chave')

function Parametro({ parametro, recarregar }) {
  const { ocupado, executar } = useAcao()
  const [texto, setTexto] = useState(String(parametro.valor))
  const valor = lerValor(texto)
  const inalterado = valor === Number(parametro.valor)

  async function enviar(e) {
    e.preventDefault()
    if (valor === null || inalterado) return
    if (!(await confirmar(`Mudar "${rotulos[parametro.chave]}" para ${valor}?`))) return
    executar('admin_definir_parametro', { p_chave: parametro.chave, p_valor: valor }, 'Parâmetro salvo!', recarregar)
  }

  return (
    <form onSubmit={enviar} className="rounded-xl border border-slate-800 bg-slate-900 p-3">
      <label className="block text-sm font-medium">
        {rotulos[parametro.chave]}
        <input type="text" value={texto} onChange={(e) => setTexto(e.target.value)} className={campo} />
      </label>
      <p className="mt-1 text-xs text-slate-500">
        Atual: {Number(parametro.valor)}
        {valor === null && ' · valor não reconhecido'}
      </p>
      <button type="submit" disabled={ocupado || valor === null || inalterado} className={`${botao} mt-2`}>
        {ocupado ? 'Aguarde…' : 'Salvar'}
      </button>
    </form>
  )
}

export default function Parametros() {
  return (
    <Secao consulta={buscarParametrosAdmin}>
      {(parametros, recarregar) => (
        <div className="space-y-2">
          {parametros.map((p) => (
            <Parametro key={`${p.chave}-${p.valor}`} parametro={p} recarregar={recarregar} />
          ))}
        </div>
      )}
    </Secao>
  )
}
