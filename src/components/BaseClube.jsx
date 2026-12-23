import { useCallback } from 'react'
import { useAcao } from '../hooks/useAcao.js'
import { confirmar } from '../lib/confirmar.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import { Carregando, Erro, Vazio } from './Estado.jsx'
import JogadorCard from './JogadorCard.jsx'
import SectionTitle from './ui/SectionTitle.jsx'

const ETIQUETAS = { lenda: '★ Lenda', retorno: 'Voltou da aposentadoria' }

// Categoria de base do clube (RPC base_clube).
// podeGerir: o dono vê Subir ao profissional e Dispensar; aoSubir recarrega o elenco da página.
export default function BaseClube({ clubeId, podeGerir = false, aoSubir, className }) {
  const buscar = useCallback(() => supabase.rpc('base_clube', { p_clube: clubeId }), [clubeId])
  const { dados, erro, carregando, recarregar } = useConsulta(buscar, { manter: true })
  const { ocupado, executar } = useAcao()

  async function subir(j) {
    if (!(await confirmar(`Subir ${j.nome} ao profissional? Ele assina contrato de 3 temporadas com o salário mínimo e passa a contar no elenco.`))) return
    executar('subir_da_base', { p_jogador: j.id }, `${j.nome} subiu ao profissional!`, () => {
      recarregar()
      aoSubir?.()
    })
  }

  async function dispensar(j) {
    if (!(await confirmar(`Dispensar ${j.nome}? Ele vai para a base de outro clube e não dá para desfazer.`, { perigo: true }))) return
    executar('descartar_da_base', { p_jogador: j.id }, `${j.nome} foi dispensado da base.`, recarregar)
  }

  let conteudo
  if (carregando && !dados) conteudo = <Carregando />
  else if (erro && !dados) conteudo = <Erro erro={erro} aoTentar={recarregar} />
  else if (!dados?.length) conteudo = <Vazio>Nenhum jogador na base no momento.</Vazio>
  else {
    conteudo = (
      <>
        <p className="mb-2 text-xs text-slate-500">
          Garotos de 13 a 18 anos. Não jogam nem contam no elenco até subir, o que é possível a partir dos 16.
        </p>
        <ul className={className ?? 'space-y-2'}>
          {dados.map((j) => (
            <JogadorCard
              key={j.id}
              jogador={j}
              etiqueta={ETIQUETAS[j.origem]}
              rodape={
                podeGerir ? (
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={ocupado || !j.pode_subir}
                        onClick={() => subir(j)}
                        className="min-h-11 flex-1 rounded-lg bg-emerald-500 px-3 text-sm font-semibold text-slate-950 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Subir ao profissional
                      </button>
                      <button
                        type="button"
                        disabled={ocupado || !j.pode_descartar}
                        onClick={() => dispensar(j)}
                        className="min-h-11 rounded-lg border border-slate-700 px-3 text-sm font-medium text-slate-300 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Dispensar
                      </button>
                    </div>
                    {(!j.pode_subir || !j.pode_descartar) && (
                      <p className="text-xs text-slate-500">
                        {[!j.pode_subir && 'Sobe a partir dos 16 anos.', !j.pode_descartar && 'Dispensa só depois de uma temporada na base.'].filter(Boolean).join(' ')}
                      </p>
                    )}
                  </div>
                ) : null
              }
            />
          ))}
        </ul>
      </>
    )
  }

  return (
    <>
      <SectionTitle className="mt-6 mb-2">Categoria de base{dados ? ` (${dados.length})` : ''}</SectionTitle>
      {conteudo}
    </>
  )
}
