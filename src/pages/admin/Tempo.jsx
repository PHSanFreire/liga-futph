import { useEffect, useState } from 'react'
import { useLiga } from '../../contexts/liga.js'
import { useAcao } from '../../hooks/useAcao.js'
import { exigir } from '../../lib/dados.js'
import { dataCurta, dataHoraCurta } from '../../lib/formato.js'
import { supabase } from '../../lib/supabase.js'
import SectionTitle from '../../components/ui/SectionTitle.jsx'
import Stat from '../../components/ui/Stat.jsx'
import AdiantarJogos from './AdiantarJogos.jsx'
import ReiniciarTemporada from './ReiniciarTemporada.jsx'
import { botao, botaoPrincipal, campo, Secao } from './comum.jsx'

const MAXIMO_HORAS = 168

const numero = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 4 })

// liga_tempo() -> { data_liga, horas_por_dia, congelado, proximo_dia_em }
const buscarTempo = async () => ({ data: exigir(await supabase.rpc('liga_tempo')) })

// Aceita "0.5", "0,5", "1", "2". Devolve null se não for um número maior que zero.
function lerHoras(texto) {
  const limpo = String(texto ?? '').trim().replace(',', '.')
  if (!/^\d+(\.\d+)?$/.test(limpo)) return null
  const horas = Number(limpo)
  return horas > 0 && horas <= MAXIMO_HORAS ? horas : null
}

function Painel({ tempo, recarregar }) {
  const { atualizar: atualizarData } = useLiga()
  const congelar = useAcao()
  const definir = useAcao()
  const [texto, setTexto] = useState(String(tempo.horas_por_dia))
  const horas = lerHoras(texto)
  const inalterado = horas === Number(tempo.horas_por_dia)

  // O próximo dia de jogo chega sozinho: confere o estado de tempos em tempos
  useEffect(() => {
    const timer = setInterval(recarregar, 60000)
    return () => clearInterval(timer)
  }, [recarregar])

  // Depois de cada ação, o estado e a data da liga são lidos de novo do banco
  const depois = () => {
    recarregar()
    atualizarData()
  }

  function alternar() {
    const alvo = !tempo.congelado
    congelar.executar('admin_tempo_congelar', { p_congelar: alvo }, alvo ? 'Liga congelada.' : 'Liga descongelada.', depois)
  }

  function salvar(e) {
    e.preventDefault()
    if (horas === null || inalterado) return
    definir.executar('admin_tempo_definir', { p_horas: horas }, 'Velocidade do tempo salva!', depois)
  }

  return (
    <div className="space-y-3">
      {tempo.congelado && (
        <p role="status" className="rounded-xl border border-amber-800 bg-amber-950/50 p-3 text-sm font-medium text-amber-300">
          A liga está congelada. Nada acontece até descongelar.
        </p>
      )}

      <div className="rounded-xl border border-slate-800 bg-slate-900 p-3">
        <div className="grid grid-cols-2 gap-3">
          <Stat rotulo="Data da liga" valor={dataCurta(tempo.data_liga)} destaque />
          <Stat rotulo="Estado" valor={tempo.congelado ? 'Congelado' : 'Rodando'} />
        </div>
        <p className="mt-3 text-sm text-slate-300">
          1 dia de jogo a cada {numero.format(Number(tempo.horas_por_dia))} {Number(tempo.horas_por_dia) <= 1 ? 'hora' : 'horas'} reais
        </p>
        {!tempo.congelado && tempo.proximo_dia_em && (
          <p className="mt-1 text-xs text-slate-400">Próximo dia de jogo: {dataHoraCurta(tempo.proximo_dia_em)} (horário da Bahia)</p>
        )}
        <button
          type="button"
          disabled={congelar.ocupado}
          onClick={alternar}
          className={`${tempo.congelado ? botaoPrincipal : `${botao} w-full py-3`} mt-3`}
        >
          {congelar.ocupado ? 'Aguarde…' : tempo.congelado ? 'Descongelar' : 'Congelar'}
        </button>
      </div>

      <form onSubmit={salvar} className="rounded-xl border border-slate-800 bg-slate-900 p-3">
        <label className="block text-sm font-medium">
          Horas reais por dia de jogo
          <input
            type="text"
            inputMode="decimal"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            aria-describedby="ajuda-horas"
            className={campo}
          />
        </label>
        <p id="ajuda-horas" className="mt-1 text-xs text-slate-500">
          Aceita decimais, por exemplo 0,5 (meia hora), 1, 2 ou 3. Máximo {MAXIMO_HORAS}.
          {horas === null && texto.trim() !== '' && ' · valor não reconhecido'}
        </p>
        <button type="submit" disabled={definir.ocupado || horas === null || inalterado} className={`${botao} mt-2`}>
          {definir.ocupado ? 'Aguarde…' : 'Salvar'}
        </button>
      </form>
    </div>
  )
}

export default function Tempo() {
  return (
    <>
      <SectionTitle className="mb-2">Tempo da liga</SectionTitle>
      <Secao consulta={buscarTempo}>
        {/* A key refaz o campo de horas se o valor mudar no banco (ex.: depois de reiniciar a temporada) */}
        {(tempo, recarregar) => <Painel key={tempo.horas_por_dia} tempo={tempo} recarregar={recarregar} />}
      </Secao>
      <SectionTitle className="mt-6 mb-2">Avanço manual</SectionTitle>
      <AdiantarJogos />
      <SectionTitle className="mt-6 mb-2">Zona de perigo</SectionTitle>
      <ReiniciarTemporada />
    </>
  )
}
