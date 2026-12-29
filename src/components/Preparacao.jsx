import { useCallback } from 'react'
import { useAcao } from '../hooks/useAcao.js'
import { exigir } from '../lib/dados.js'
import { data } from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import HoraReal from './HoraReal.jsx'
import Odds from './Odds.jsx'
import { BandeiraClube } from './Bandeira.jsx'

const TREINOS = [
  ['leve', 'Leve', 'Recupera e machuca menos, mas perde forma. Bom em semana cheia.'],
  ['normal', 'Normal', 'Mantém o time equilibrado, sem ganho e com pouco risco.'],
  ['forte', 'Forte', 'Ganha forma, mas cansa e machuca mais. Bom em pausas; alivie uma semana antes de voltar.'],
]
const FOCOS = [
  ['geral', 'Geral', 'Todos os setores por igual.'],
  ['ataque', 'Ataque', 'Ataque melhora; meio e defesa pioram. Bom para o favorito.'],
  ['meio', 'Meio', 'O meio melhora; ataque e defesa pioram.'],
  ['defesa', 'Defesa', 'Defesa melhora; ataque e meio pioram. Bom para o mais fraco.'],
]
const PRIORIDADES = [
  ['equilibrado', 'Todas'],
  ['liga', 'Liga'],
  ['copa', 'Copa'],
  ['continental', 'Continental'],
]

// Uma ou duas competições, em ordem fixa ("liga,continental"). Todas, nenhuma ou as três: 'equilibrado'
function trocarPrioridade(atual, valor) {
  if (valor === 'equilibrado') return valor
  const marcadas = atual.split(',')
  const novas = ['liga', 'copa', 'continental'].filter((c) => (c === valor) !== marcadas.includes(c))
  return novas.length === 0 || novas.length === 3 ? 'equilibrado' : novas.join(',')
}

// varias: atual pode ter mais de um valor, separados por vírgula, e tocar no marcado desmarca
function Opcoes({ titulo, opcoes, atual, ocupado, varias = false, aoEscolher }) {
  const marcado = (valor) => (varias ? atual.split(',').includes(valor) : valor === atual)
  const explicacao = opcoes.find(([valor]) => valor === atual)?.[2]
  return (
    <fieldset disabled={ocupado}>
      <legend className="mb-1 text-xs font-semibold text-slate-300">{titulo}</legend>
      <div className={`grid gap-1.5 ${opcoes.length === 3 ? 'grid-cols-3' : 'grid-cols-[1fr_1fr_1fr_1.35fr]'}`}>
        {opcoes.map(([valor, rotulo]) => (
          <button
            key={valor}
            type="button"
            aria-pressed={marcado(valor)}
            onClick={() => (varias || valor !== atual) && aoEscolher(valor)}
            className={`min-h-9 rounded-lg border px-0.5 text-xs font-semibold ${
              marcado(valor) ? 'border-emerald-400 bg-emerald-950 text-emerald-400' : 'border-slate-800 bg-slate-900 text-slate-200 hover:border-emerald-400/50'
            }`}
          >
            {rotulo}
          </button>
        ))}
      </div>
      {explicacao && <p className="mt-1 text-xs text-slate-400">{explicacao}</p>}
    </fieldset>
  )
}

function previsao({ auto, rodizio, proximo }) {
  if (!auto && !rodizio) return 'Joga o time que você escalou.'
  if (proximo.poupa >= 0.6) return 'Deve poupar vários titulares.'
  if (proximo.poupa >= 0.3) return 'Deve poupar alguns titulares.'
  return 'Deve ir com força máxima.'
}

// Quanto o treino já acumulou (0 a 100)
function Barra({ rotulo, valor, cor, texto }) {
  return (
    <div>
      <p className="flex justify-between gap-2 text-xs text-slate-400">
        <span>{rotulo}</span>
        <b className="text-slate-200">{texto}</b>
      </p>
      <div aria-hidden="true" className="mt-1 h-2 overflow-hidden rounded-full bg-slate-800">
        <div className={`h-full rounded-full ${cor}`} style={{ width: `${valor}%` }} />
      </div>
    </div>
  )
}

const textoDaForma = (f) => (f >= 70 ? 'Muito boa' : f >= 40 ? 'Boa' : f >= 20 ? 'Normal' : 'Baixa')
const textoDoDesgaste = (d) => (d >= 30 ? 'Alto' : d >= 10 ? 'Médio' : d > -10 ? 'Normal' : 'Baixo')

// Treino e rodízio do meu clube, na janela aberta pelo botão Treino. O treino conta todo dia da liga e acumula
export default function Preparacao({ porId }) {
  const { ocupado, executar } = useAcao()
  const buscar = useCallback(async () => ({ data: exigir(await supabase.rpc('preparacao_clube')) }), [])
  const { dados, erro, recarregar } = useConsulta(buscar, { manter: true })

  if (erro) return <p className="rounded-xl border border-amber-800 bg-amber-950/50 p-3 text-xs text-amber-300">Não foi possível carregar treino e rodízio.</p>
  if (!dados) return null

  const mudar = (parametros) => executar('definir_preparacao', parametros, 'Salvo!', recarregar)
  const { proximo } = dados

  return (
    <div className="space-y-3 sm:grid sm:grid-cols-2 sm:gap-x-6 sm:gap-y-4 sm:space-y-0">
      <Opcoes titulo="Intensidade do treino" opcoes={TREINOS} atual={dados.treino} ocupado={ocupado} aoEscolher={(v) => mudar({ p_treino: v })} />
      <Opcoes titulo="Foco do treino" opcoes={FOCOS} atual={dados.foco} ocupado={ocupado} aoEscolher={(v) => mudar({ p_foco: v })} />
      <div>
        <label className={`flex min-h-9 items-center justify-between gap-3 text-xs font-semibold text-slate-300 ${dados.auto ? 'opacity-60' : 'cursor-pointer'}`}>
          Poupar titulares em jogo fácil
          <input
            type="checkbox"
            role="switch"
            checked={dados.auto || dados.rodizio}
            disabled={dados.auto || ocupado}
            onChange={(e) => mudar({ p_rodizio: e.target.checked })}
            className="peer sr-only"
          />
          <span
            aria-hidden="true"
            className="relative h-6 w-11 shrink-0 rounded-full bg-slate-600 transition-colors peer-checked:bg-emerald-500 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-emerald-400 after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5"
          />
        </label>
        <p className="text-xs text-slate-400">
          {dados.auto ? 'Sempre ligado na escalação automática.' : 'O sistema troca parte do seu time só naquele jogo e depois volta à sua escalação.'}
        </p>
      </div>
      <div>
        <Opcoes titulo="Competições que mais importam (até duas)" opcoes={PRIORIDADES} atual={dados.prioridade} ocupado={ocupado} varias aoEscolher={(v) => mudar({ p_prioridade: trocarPrioridade(dados.prioridade, v) })} />
        <p className="mt-1.5 text-xs text-slate-400">
          {dados.auto || dados.rodizio ? dados.prioridade === 'equilibrado' ? 'Todas valem igual. Marque uma ou duas para poupar menos nelas.' : 'Nas marcadas o time poupa menos; no resto, poupa mais.' : 'A escolha fica guardada, mas só faz efeito com "Poupar titulares em jogo fácil" ligado.'}
        </p>
      </div>
      {dados.forma != null && (
        <div className="grid grid-cols-2 gap-4 sm:col-span-2">
          <Barra rotulo="Forma física" valor={Number(dados.forma)} cor="bg-emerald-500" texto={textoDaForma(Number(dados.forma))} />
          <Barra rotulo="Desgaste do treino" valor={Math.max(Math.min((Number(dados.desgaste) + 30) / 0.95, 100), 4)} cor={Number(dados.desgaste) >= 30 ? 'bg-red-400' : Number(dados.desgaste) >= 10 ? 'bg-amber-400' : 'bg-emerald-500'} texto={textoDoDesgaste(Number(dados.desgaste))} />
          <p className="col-span-2 text-xs text-slate-400">A forma muda devagar; o desgaste, em poucos dias.</p>
        </div>
      )}
      <div className="border-t border-slate-800 pt-3 text-xs text-slate-400 sm:col-span-2">
        {proximo && (
          <p>
            Próximo jogo, {data(proximo.data)} ({proximo.competicao}): {proximo.em_casa ? 'em casa contra' : 'fora contra'}{' '}
            <BandeiraClube id={proximo.adversario_id} className="mr-1" />
            <b className="font-semibold text-slate-200">{porId.get(proximo.adversario_id)?.nome ?? '—'}</b>.{' '}
            <b className="font-semibold text-slate-200">{previsao(dados)}</b>
          </p>
        )}
        {proximo && <HoraReal dia={proximo.data} hora={proximo.hora} className="block" />}
        {proximo && <Odds id={proximo.partida_id} className="block" />}
        {dados.energia != null && (
          <p className="mt-1">
            Energia média do time hoje: <b className="font-semibold text-slate-200 tabular-nums">{dados.energia}%</b>
            {dados.energia < 75 && dados.treino === 'forte' && '. Time cansado: pense em aliviar o treino.'}
          </p>
        )}
      </div>
    </div>
  )
}
