import { useCallback, useState } from 'react'
import { useAcao } from '../hooks/useAcao.js'
import { confirmar } from '../lib/confirmar.js'
import { data, moeda } from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import { lerValor } from '../lib/valores.js'
import { BandeiraJogador } from './Bandeira.jsx'
import { Carregando, Erro } from './Estado.jsx'
import FolhaInferior from './FolhaInferior.jsx'
import OferecerEmprestado from './OferecerEmprestado.jsx'
import Tabs from './ui/Tabs.jsx'

// O que esperar do preço, na mesma régua que o banco usa para sortear as ofertas (_ofertas_a_venda)
function expectativa(fracao) {
  if (fracao <= 0.85) return ['Deve sair rápido', 'text-success-400']
  if (fracao <= 1) return ['Boa chance de ofertas', 'text-success-400']
  if (fracao <= 1.15) return ['Pode demorar', 'text-amber-300']
  if (fracao <= 1.4) return ['Difícil aparecer oferta', 'text-amber-300']
  return ['Caro demais: ninguém vai oferecer', 'text-red-400']
}

function Formulario({ d, sugestao, aoConcluir }) {
  const { ocupado, executar } = useAcao()
  const [aba, setAba] = useState('vender')
  const valor = Number(d.valor)
  const arredondar = (v) => Math.max(Math.round(v / 10000) * 10000, 1000)
  const [texto, setTexto] = useState(String(Number(d.minimo ?? sugestao ?? arredondar(valor))))
  const minimo = lerValor(texto)
  const valido = minimo > 0
  const [aviso, cor] = valido ? expectativa(minimo / valor) : []
  const aVenda = d.minimo != null

  function vender(e) {
    e.preventDefault()
    if (valido) executar('colocar_a_venda', { p_jogador: d.id, p_minimo: minimo }, aVenda ? 'Preço atualizado.' : `${d.nome} está à venda!`, aoConcluir)
  }

  async function rescindir() {
    const pergunta = `Rescindir com ${d.nome}? Você paga ${moeda(d.rescisao)}, ele sai na hora e não dá para desfazer.${d.ofertas > 0 ? ' As propostas por ele são canceladas.' : ''}`
    if (!(await confirmar(pergunta, { perigo: true }))) return
    executar('rescindir_contrato', { p_jogador: d.id }, `Contrato de ${d.nome} rescindido.`, aoConcluir)
  }

  return (
    <>
      <Tabs opcoes={[['vender', aVenda ? 'À venda' : 'Vender'], ['emprestar', 'Emprestar'], ['rescindir', 'Rescindir']]} ativa={aba} aoMudar={setAba} className="mb-1" />
      {aba === 'emprestar' && <OferecerEmprestado d={d} aoConcluir={aoConcluir} />}
      {aba === 'vender' && (
      <form onSubmit={vender} className="space-y-3">
        <p className="text-sm text-slate-400">
          Você marca o preço mínimo e os clubes interessados mandam ofertas. Nada é vendido sem você aceitar.
          {d.ofertas > 0 && <b className="text-amber-300"> Já há {d.ofertas} {d.ofertas === 1 ? 'proposta' : 'propostas'} por ele.</b>}
        </p>
        <label className="block text-sm text-slate-300">
          Preço mínimo
          <input
            type="text"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Ex.: 8M"
            className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-base outline-none focus:border-emerald-400"
          />
        </label>
        <div className="grid grid-cols-4 gap-2">
          {[70, 85, 100, 115].map((p) => (
            <button key={p} type="button" onClick={() => setTexto(String(arredondar((valor * p) / 100)))} className="min-h-10 rounded-lg border border-slate-700 text-sm font-medium">
              {p}%
            </button>
          ))}
        </div>
        <p aria-live="polite" className="text-sm">
          {valido ? (
            <>
              <b>{moeda(minimo)}</b> <span className={cor}>· {aviso}</span>
            </>
          ) : (
            <span className="text-red-400">Valor não reconhecido</span>
          )}
          <span className="block text-xs text-slate-500">Valor de mercado: {moeda(valor)}</span>
        </p>
        {!d.mercado_aberto && <p className="text-xs text-amber-300">O mercado está fechado: as ofertas da máquina começam 30 dias antes de ele abrir.</p>}
        <div className={`grid gap-2 ${aVenda ? 'grid-cols-2' : ''}`}>
          {aVenda && (
            <button
              type="button"
              disabled={ocupado}
              onClick={() => executar('tirar_da_venda', { p_jogador: d.id }, `${d.nome} não está mais à venda.`, aoConcluir)}
              className="min-h-12 rounded-lg border border-slate-700 text-sm font-semibold disabled:opacity-50"
            >
              Tirar da venda
            </button>
          )}
          <button type="submit" disabled={ocupado || !valido} className="min-h-12 rounded-lg bg-emerald-500 font-semibold text-slate-950 disabled:opacity-40">
            {ocupado ? 'Aguarde…' : aVenda ? 'Mudar preço' : 'Colocar à venda'}
          </button>
        </div>
      </form>
      )}

      {aba === 'rescindir' && (
      <section className="space-y-2">
        <p className="text-sm text-slate-400">
          Ele sai na hora como agente livre, e você não recebe nada por ele. O clube paga {Number(d.pct)}% dos salários até {data(d.fim)}.
        </p>
        <p className="text-sm">
          Custo: <b>{moeda(d.rescisao)}</b>
        </p>
        {d.impede && <p className="text-sm text-amber-300">{d.impede}</p>}
        <button type="button" disabled={ocupado || Boolean(d.impede)} onClick={rescindir} className="min-h-12 w-full rounded-lg border border-red-900 text-sm font-semibold text-red-400 disabled:opacity-40">
          Rescindir contrato
        </button>
      </section>
      )}
    </>
  )
}

// Pôr à venda, oferecer emprestado ou rescindir um jogador do meu clube (RPC opcoes_do_jogador).
// jogador: { id, nome }; sugestao: preço mínimo aconselhado pela comissão, opcional
export default function FolhaNegociar({ jogador, sugestao, aoFechar, aoConcluir }) {
  const buscar = useCallback(() => supabase.rpc('opcoes_do_jogador', { p_jogador: jogador.id }), [jogador.id])
  const { dados, erro, carregando, recarregar } = useConsulta(buscar)
  return (
    <FolhaInferior titulo={jogador.nome} icone={<BandeiraJogador id={jogador.id} className="mr-2" />} aoFechar={aoFechar}>
      {carregando ? <Carregando /> : erro ? <Erro erro={erro} aoTentar={recarregar} /> : <Formulario d={dados} sugestao={sugestao} aoConcluir={aoConcluir} />}
    </FolhaInferior>
  )
}
