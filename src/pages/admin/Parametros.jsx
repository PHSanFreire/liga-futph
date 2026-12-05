import { useState } from 'react'
import { useAcao } from '../../hooks/useAcao.js'
import { moeda } from '../../lib/formato.js'
import { supabase } from '../../lib/supabase.js'
import { lerValor } from '../../lib/valores.js'
import { botao, campo, Secao } from './comum.jsx'

const rotulos = {
  clube_preco_pct: 'Preço do clube (% do valor do elenco)',
  leilao_prazo_horas: 'Prazo do leilão (horas)',
  leilao_incremento_min: 'Incremento mínimo do lance (₵)',
}

const buscarParametrosAdmin = () =>
  supabase.from('parametros').select('chave, valor, descricao').in('chave', Object.keys(rotulos)).order('chave')

function Parametro({ parametro, recarregar }) {
  const { ocupado, executar } = useAcao()
  const [texto, setTexto] = useState(String(parametro.valor))
  const valor = lerValor(texto)
  const dinheiro = parametro.chave === 'leilao_incremento_min'
  const inalterado = valor === Number(parametro.valor)

  function enviar(e) {
    e.preventDefault()
    if (valor === null || inalterado) return
    if (!window.confirm(`Mudar "${rotulos[parametro.chave]}" para ${dinheiro ? moeda(valor) : valor}?`)) return
    executar('admin_definir_parametro', { p_chave: parametro.chave, p_valor: valor }, 'Parâmetro salvo!', recarregar)
  }

  return (
    <form onSubmit={enviar} className="rounded-xl border border-slate-800 bg-slate-900 p-3">
      <label className="block text-sm font-medium">
        {rotulos[parametro.chave]}
        <input type="text" value={texto} onChange={(e) => setTexto(e.target.value)} className={campo} />
      </label>
      <p className="mt-1 text-xs text-slate-500">
        Atual: {dinheiro ? moeda(parametro.valor) : Number(parametro.valor)}
        {dinheiro && valor !== null && !inalterado && ` · novo: ${moeda(valor)}`}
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
          <p className="text-xs text-slate-500">
            Depois de mudar o percentual, use “Recalcular preços” na seção Clubes.
          </p>
        </div>
      )}
    </Secao>
  )
}
