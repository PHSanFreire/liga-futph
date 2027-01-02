import { ChevronDown } from 'lucide-react'
import { useState } from 'react'
import Escudo from '../../components/Escudo.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import Tabs from '../../components/ui/Tabs.jsx'
import { useAcao } from '../../hooks/useAcao.js'
import { ACOES } from '../../lib/anotarErro.js'
import { linkWhatsapp } from '../../lib/convites.js'
import { dataHoraCurta, dataLocal } from '../../lib/formato.js'
import { supabase } from '../../lib/supabase.js'
import { botao, Secao } from './comum.jsx'
import ConvitesDeAmigos from './ConvitesDeAmigos.jsx'

async function buscar() {
  const { data, error } = await supabase.rpc('admin_atividade')
  return { data: error ? null : { jogadores: data ?? [], agora: Date.now() }, error }
}

// Textos de cada tipo gravado em atividades (trg_atividade no banco)
const TEXTOS = {
  clube: 'Assumiu o clube',
  proposta: 'Fez uma proposta',
  multa: 'Pagou a multa de um jogador',
  emprestimo: 'Negociou um empréstimo',
  contraproposta: 'Fez uma contraproposta',
  melhorou: 'Melhorou uma oferta',
  acordo: 'Fechou acordo com outro clube',
  recusou: 'Recusou uma proposta',
  cancelou: 'Cancelou uma proposta',
  a_venda: 'Pôs um jogador à venda',
  para_emprestar: 'Ofereceu um jogador para empréstimo',
  renovou: 'Renovou um contrato',
  dispensou: 'Dispensou um jogador',
  base: 'Subiu um jogador da base',
  indicacao_sim: 'Chamou um garoto indicado',
  indicacao_nao: 'Dispensou um garoto indicado',
  escalacao: 'Mexeu na escalação',
  treino: 'Mudou o treino',
  staff: 'Contratou para a comissão',
  staff_saiu: 'Demitiu da comissão',
  staff_renovou: 'Renovou com a comissão',
  obra: 'Ampliou o estádio',
  ingresso: 'Mudou o ingresso',
  aposta: 'Fez uma aposta',
  cambio: 'Trocou rake e Eurofic',
  amistoso: 'Marcou um amistoso',
  amistoso_resposta: 'Respondeu a um convite de amistoso',
}

const textoDa = (a) => (a.tipo === 'erro' ? `Tentou ${ACOES[a.acao] ?? a.acao} e não conseguiu` : (TEXTOS[a.tipo] ?? a.tipo))

const HORA = 60 * 60 * 1000

// "há 5 min", "há 3h", "há 2 dias"
function faz(instante, agora) {
  if (!instante) return null
  const horas = (agora - new Date(instante).getTime()) / HORA
  if (horas < 1) return `há ${Math.max(Math.round(horas * 60), 1)} min`
  if (horas < 48) return `há ${Math.floor(horas)}h`
  return `há ${Math.floor(horas / 24)} dias`
}

// Pela última ação, não pelo acesso: entrar e só olhar não é mexer
function situacao(j, agora) {
  if (!j.ativou) return ['Convite pendente', 'bg-slate-800 text-slate-300']
  if (!j.clube_id) return ['Sem clube', 'bg-slate-800 text-slate-300']
  const dias = j.ultima_acao ? (agora - new Date(j.ultima_acao).getTime()) / (24 * HORA) : Infinity
  if (dias < 1) return ['Ativo', 'bg-emerald-950 text-emerald-300']
  if (dias < 3) return ['Devagar', 'bg-amber-950 text-amber-300']
  return ['Parado', 'bg-red-950 text-red-300']
}

// Quantas ações em cada um dos últimos 7 dias
function Semana({ dias }) {
  const maior = Math.max(...dias, 1)
  return (
    <span role="img" aria-label={`Ações nos últimos 7 dias: ${dias.join(', ')}`} className="flex h-7 items-end gap-0.5">
      {dias.map((n, i) => (
        <span key={i} className={`w-1.5 rounded-sm ${n > 0 ? 'bg-emerald-500' : 'bg-slate-700'}`} style={{ height: `${n > 0 ? 25 + (75 * n) / maior : 10}%` }} />
      ))}
    </span>
  )
}

const FOLGA = 15

// Dono parado: dias sem mexer no clube, quando ele perde e a folga (viagem, doença)
function Parado({ j, aoMudar }) {
  const { ocupado, executar } = useAcao()
  const { dias, perde_em, folga_ate } = j.parado
  const folga = (n) => executar('admin_inatividade_folga', { p_perfil: j.perfil_id, p_dias: n }, n ? `Folga de ${n} dias para ${j.apelido}.` : 'Folga encerrada.', aoMudar)
  return (
    <div className="mb-3 rounded-lg border border-slate-700 p-2.5 text-sm">
      <p>{folga_ate ? `De folga até ${dataLocal(folga_ate)}.` : `${dias} ${dias === 1 ? 'dia' : 'dias'} sem mexer no clube.`} Se continuar parado, perde o clube em {dataLocal(perde_em)}.</p>
      {!j.celular && <p className="mt-1 text-xs text-amber-300">Não recebe aviso no celular.</p>}
      <div className="mt-2 flex flex-wrap gap-2">
        <a href={linkWhatsapp(j.whatsapp, `Fala, ${j.apelido}! Seu ${j.clube} está parado na Liga FutPH. Mexa no clube até ${dataLocal(perde_em)}, ou ele volta para a máquina.`)} target="_blank" rel="noopener noreferrer" className={`${botao} flex min-h-11 items-center`}>Chamar no WhatsApp</a>
        <button type="button" disabled={ocupado} onClick={() => folga(folga_ate ? 0 : FOLGA)} className={`${botao} min-h-11`}>{folga_ate ? 'Encerrar folga' : `Dar folga de ${FOLGA} dias`}</button>
      </div>
    </div>
  )
}

function Jogador({ j, agora, aoMudar }) {
  const [rotulo, cor] = situacao(j, agora)
  // O acesso gravado pode atrasar até uma hora; se ele agiu depois disso, vale a ação
  const acesso = [j.ultimo_acesso, j.ultima_acao].filter(Boolean).sort((a, b) => new Date(b) - new Date(a))[0]
  const total = j.dias.reduce((s, n) => s + n, 0)
  return (
    <details className="group rounded-xl border border-slate-800 bg-slate-900">
      <summary className="cursor-pointer list-none p-3 [&::-webkit-details-marker]:hidden">
        <span className="flex items-center gap-2">
          {j.clube_id && <Escudo id={j.clube_id} className="size-8 shrink-0" />}
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold">{j.apelido}</span>
            <span className="block truncate text-xs text-slate-400">{j.clube ?? 'Sem clube'}</span>
          </span>
          <span className={`shrink-0 rounded px-1.5 py-0.5 text-xs font-semibold ${cor}`}>{rotulo}</span>
          <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-slate-500 transition-transform group-open:rotate-180" />
        </span>
        <span className="mt-2 flex items-end justify-between gap-3 text-xs text-slate-400">
          <span className="min-w-0">
            <span className="block">Último acesso: {faz(acesso, agora) ?? 'nunca'}</span>
            {j.parado?.dias >= j.parado?.aviso && !j.parado.folga_ate && <span className="block font-semibold text-red-300">Parado há {j.parado.dias} dias. Perde o clube em {dataLocal(j.parado.perde_em)}</span>}
            <span className="block">
              {j.acoes[0] ? `${textoDa(j.acoes[0])} ${faz(j.acoes[0].em, agora)}` : 'Ainda não mexeu em nada'}
            </span>
          </span>
          <span className="flex shrink-0 items-end gap-2">
            <span className="tabular-nums">{total} em 7 dias</span>
            <Semana dias={j.dias} />
          </span>
        </span>
      </summary>
      <div className="border-t border-slate-800 p-3">
        {j.parado && <Parado j={j} aoMudar={aoMudar} />}
        {j.acoes.length === 0 ? (
          <p className="text-sm text-slate-400">Nada registrado.</p>
        ) : (
          <ul className="space-y-1.5 text-sm">
            {j.acoes.map((a) => (
              <li key={a.id} className="flex justify-between gap-3">
                <span className="min-w-0 break-words">
                  <span className={a.tipo === 'erro' ? 'text-amber-300' : undefined}>{textoDa(a)}</span>
                  {a.jogador && <span className="text-slate-400"> · {a.jogador}</span>}
                  {a.vezes > 1 && <span className="text-slate-400"> · {a.vezes} vezes</span>}
                </span>
                <span className="shrink-0 text-xs text-slate-500 tabular-nums">{dataHoraCurta(a.em)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </details>
  )
}

function Jogadores() {
  return (
    <Secao consulta={buscar}>
      {({ jogadores, agora }, recarregar, atualizando) => (
        <>
          <div className="mb-2 flex items-center justify-between gap-3">
            <p className="text-xs text-slate-400">Jogador e clube só aparecem depois do negócio fechado.</p>
            <button type="button" disabled={atualizando} onClick={recarregar} className={`${botao} shrink-0`}>
              {atualizando ? 'Aguarde…' : 'Atualizar'}
            </button>
          </div>
          {jogadores.length === 0 ? (
            <EmptyState>Ninguém entrou ainda</EmptyState>
          ) : (
            <div className="space-y-2 lg:grid lg:grid-cols-2 lg:items-start lg:gap-3 lg:space-y-0">
              {jogadores.map((j) => (
                <Jogador key={j.perfil_id} j={j} agora={agora} aoMudar={recarregar} />
              ))}
            </div>
          )}
        </>
      )}
    </Secao>
  )
}

export default function Atividade() {
  const [aba, setAba] = useState('jogadores')
  return (
    <>
      <Tabs opcoes={[['jogadores', 'Jogadores'], ['convites', 'Convites enviados']]} ativa={aba} aoMudar={setAba} />
      {aba === 'convites' ? <ConvitesDeAmigos /> : <Jogadores />}
    </>
  )
}
