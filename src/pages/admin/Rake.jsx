import { useMemo, useState } from 'react'
import { Cotacao } from '../../components/CotacaoRake.jsx'
import GraficoLinha from '../../components/GraficoLinha.jsx'
import Card from '../../components/ui/Card.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import SectionTitle from '../../components/ui/SectionTitle.jsx'
import Stat from '../../components/ui/Stat.jsx'
import Tabs from '../../components/ui/Tabs.jsx'
import { useToast } from '../../contexts/toast.js'
import { limparCache } from '../../lib/cache.js'
import { exigir } from '../../lib/dados.js'
import { dataHoraLocal, moeda, qtdRake } from '../../lib/formato.js'
import { traduzirErro } from '../../lib/erros.js'
import { supabase } from '../../lib/supabase.js'
import { lerValor } from '../../lib/valores.js'
import { botao, botaoPrincipal, campo, Secao } from './comum.jsx'

async function buscarPainel() {
  const [painel, usuarios, descricoes] = await Promise.all([
    supabase.rpc('rake_painel').then(exigir),
    supabase.rpc('admin_listar_usuarios').then(exigir),
    // A descrição curta dos parâmetros; se falhar, o editor só mostra a chave
    supabase.from('parametros').select('chave, valor, descricao').like('chave', 'rake_%').order('chave').then(({ data }) => data ?? []),
  ])
  return { data: { painel, usuarios, descricoes } }
}

// Chama uma função do banco e mostra o erro dela ali mesmo, no formulário
function useEnvio(aoConcluir) {
  const avisar = useToast()
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState(null)

  async function enviar(funcao, args, mensagem) {
    setOcupado(true)
    setErro(null)
    try {
      const { error } = await supabase.rpc(funcao, args)
      if (error) throw error
      limparCache()
      avisar(mensagem)
      aoConcluir()
      return true
    } catch (e) {
      setErro(traduzirErro(e))
      return false
    } finally {
      setOcupado(false)
    }
  }
  return { ocupado, erro, enviar }
}

function Erro({ texto }) {
  return texto ? <p role="alert" className="mt-2 rounded-lg border border-red-900 bg-red-950/50 p-2 text-sm break-words text-red-300">{texto}</p> : null
}

// Entrada e correção: mesmo formato (usuário, rake, motivo), muda a função e o aviso
function FormularioRake({ tipo, usuarios, cotacao, recarregar }) {
  const entrada = tipo === 'entrada'
  const { ocupado, erro, enviar } = useEnvio(recarregar)
  const [perfil, setPerfil] = useState('')
  const [texto, setTexto] = useState('')
  const [motivo, setMotivo] = useState('')
  const rake = lerValor(texto)
  const invalido = !perfil || rake === null || rake <= 0
  const apelido = usuarios.find((u) => u.perfil_id === perfil)?.apelido ?? ''

  async function aoEnviar(e) {
    e.preventDefault()
    if (invalido) return
    const aviso = entrada
      ? `Entrada de ${qtdRake(rake)} rake para ${apelido}? Vira ${moeda(rake * cotacao)} na carteira à cotação ${moeda(cotacao)}.`
      : `Correção: debitar ${qtdRake(rake)} rake de ${apelido}? Tira ${moeda(rake * cotacao)} da carteira e devolve ao fundo.`
    if (!window.confirm(aviso)) return
    const ok = await enviar(
      entrada ? 'admin_rake_entrada' : 'admin_rake_correcao',
      { p_perfil: perfil, p_rake: rake, p_motivo: motivo.trim() || null },
      entrada ? 'Entrada de rake registrada!' : 'Correção registrada!',
    )
    if (ok) {
      setTexto('')
      setMotivo('')
    }
  }

  return (
    <form onSubmit={aoEnviar} className="space-y-2 rounded-xl border border-slate-800 bg-slate-900 p-3">
      <h4 className="font-display text-base font-bold tracking-wide uppercase">{entrada ? 'Entrada de rake' : 'Correção'}</h4>
      {!entrada && <p className="text-xs text-amber-300">Debita o saldo do usuário e tira o rake do fundo. Dá erro se o saldo não cobrir.</p>}
      <label className="block text-sm">
        Usuário
        <select value={perfil} onChange={(e) => setPerfil(e.target.value)} className={campo}>
          <option value="">Escolha…</option>
          {usuarios.map((u) => (
            <option key={u.perfil_id} value={u.perfil_id}>{u.apelido}</option>
          ))}
        </select>
      </label>
      <label className="block text-sm">
        Rake
        <input type="text" inputMode="decimal" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Ex.: 150" className={campo} />
      </label>
      {rake !== null && rake > 0 && (
        <p className="text-sm text-slate-300">
          = <span className="font-semibold text-emerald-400">{moeda(rake * cotacao)}</span> à cotação {moeda(cotacao)}
        </p>
      )}
      {texto !== '' && rake === null && <p className="text-xs text-red-400">Valor não reconhecido.</p>}
      <label className="block text-sm">
        Motivo (opcional)
        <input type="text" value={motivo} onChange={(e) => setMotivo(e.target.value)} className={campo} />
      </label>
      <button type="submit" disabled={ocupado || invalido} className={botaoPrincipal}>
        {ocupado ? 'Aguarde…' : entrada ? 'Registrar entrada' : 'Registrar correção'}
      </button>
      <Erro texto={erro} />
    </form>
  )
}

function FormularioCotacao({ cotacao, recarregar }) {
  const { ocupado, erro, enviar } = useEnvio(recarregar)
  const [texto, setTexto] = useState('')
  const [motivo, setMotivo] = useState('')
  const valor = lerValor(texto)
  const invalido = valor === null || valor <= 0

  async function aoEnviar(e) {
    e.preventDefault()
    if (invalido) return
    if (!window.confirm(`Definir a cotação de hoje em ${moeda(valor)} (agora: ${moeda(cotacao)})? Vale só para o dia.`)) return
    const ok = await enviar('admin_rake_definir_cotacao', { p_valor: valor, p_motivo: motivo.trim() || null }, 'Cotação definida!')
    if (ok) {
      setTexto('')
      setMotivo('')
    }
  }

  return (
    <form onSubmit={aoEnviar} className="space-y-2 rounded-xl border border-slate-800 bg-slate-900 p-3">
      <h4 className="font-display text-base font-bold tracking-wide uppercase">Definir cotação</h4>
      <p className="text-xs text-amber-300">Vale só para o dia: a cotação volta a seguir o alvo depois. O banco recusa valores fora dos limites.</p>
      <label className="block text-sm">
        Cotação (₵ por 1 rake)
        <input type="text" inputMode="decimal" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder={String(cotacao)} className={campo} />
      </label>
      {texto !== '' && valor === null && <p className="text-xs text-red-400">Valor não reconhecido.</p>}
      <label className="block text-sm">
        Motivo (opcional)
        <input type="text" value={motivo} onChange={(e) => setMotivo(e.target.value)} className={campo} />
      </label>
      <button type="submit" disabled={ocupado || invalido} className={botaoPrincipal}>
        {ocupado ? 'Aguarde…' : 'Definir cotação'}
      </button>
      <Erro texto={erro} />
    </form>
  )
}

// O tipo pode vir como 'entrada' ou 'rake_entrada'
const semPrefixo = (tipo) => String(tipo).replace(/^rake_/, '')
const estiloTipo = { entrada: 'bg-emerald-950 text-emerald-300', correcao: 'bg-amber-950 text-amber-300' }
const rotuloTipo = { entrada: 'Entrada', correcao: 'Correção' }

function Movimentos({ movimentos, usuarios }) {
  const [perfil, setPerfil] = useState('')
  const lista = movimentos.filter((m) => !perfil || m.perfil_id === perfil)
  // Usuários que têm movimento, para o filtro não listar quem nunca recebeu rake
  const comMovimento = useMemo(() => {
    const ids = new Set(movimentos.map((m) => m.perfil_id))
    return usuarios.filter((u) => ids.has(u.perfil_id))
  }, [movimentos, usuarios])

  return (
    <>
      <SectionTitle>Movimentos</SectionTitle>
      <select value={perfil} onChange={(e) => setPerfil(e.target.value)} aria-label="Filtrar por usuário" className={`${campo} mb-2 mt-0`}>
        <option value="">Todos os usuários</option>
        {comMovimento.map((u) => (
          <option key={u.perfil_id} value={u.perfil_id}>{u.apelido}</option>
        ))}
      </select>
      {lista.length === 0 ? (
        <EmptyState>Sem movimentos de rake</EmptyState>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900">
          <table className="w-full min-w-[40rem] text-xs">
            <thead className="text-slate-500">
              <tr>
                {['Data', 'Usuário', 'Tipo', 'Rake', 'Cotação', '₵', 'Motivo'].map((t) => (
                  <th key={t} className="px-2 py-2 text-left font-medium">{t}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {lista.map((m) => (
                <tr key={m.id} className="border-t border-slate-800 transition-colors hover:bg-emerald-400/5">
                  <td className="px-2 py-2 whitespace-nowrap text-slate-400">{dataHoraLocal(m.criado_em)}</td>
                  <td className="px-2 py-2">{m.apelido}</td>
                  <td className="px-2 py-2">
                    <span className={`rounded px-1.5 py-0.5 font-semibold ${estiloTipo[semPrefixo(m.tipo)] ?? 'bg-slate-800 text-slate-300'}`}>{rotuloTipo[semPrefixo(m.tipo)] ?? m.tipo}</span>
                  </td>
                  <td className="px-2 py-2 tabular-nums">{qtdRake(m.rake)}</td>
                  <td className="px-2 py-2 tabular-nums">{moeda(m.cotacao)}</td>
                  <td className="px-2 py-2 tabular-nums">{moeda(m.valor_cr)}</td>
                  <td className="px-2 py-2 break-words text-slate-400">{m.motivo ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}

function Parametro({ chave, valor, descricao, recarregar }) {
  const { ocupado, erro, enviar } = useEnvio(recarregar)
  const [texto, setTexto] = useState(String(valor))
  const novo = lerValor(texto)
  const inalterado = novo === Number(valor)

  async function salvar(e) {
    e.preventDefault()
    if (novo === null || inalterado) return
    if (!window.confirm(`Mudar ${chave} de ${valor} para ${novo}?`)) return
    await enviar('admin_definir_parametro', { p_chave: chave, p_valor: novo }, 'Parâmetro salvo!')
  }

  return (
    <form onSubmit={salvar} className="rounded-xl border border-slate-800 bg-slate-900 p-3">
      <label className="block text-sm font-medium">
        <span className="font-mono text-xs break-all">{chave}</span>
        <input type="text" inputMode="decimal" value={texto} onChange={(e) => setTexto(e.target.value)} className={campo} />
      </label>
      {descricao && <p className="mt-1 text-xs text-slate-500">{descricao}</p>}
      <p className="mt-1 text-xs text-slate-500">
        Atual: {String(valor)}
        {novo === null && ' · valor não reconhecido'}
      </p>
      <button type="submit" disabled={ocupado || novo === null || inalterado} className={`${botao} mt-2`}>
        {ocupado ? 'Aguarde…' : 'Salvar'}
      </button>
      <Erro texto={erro} />
    </form>
  )
}

function Painel({ dados, recarregar }) {
  const { painel, usuarios, descricoes } = dados
  const [forma, setForma] = useState('entrada')
  const historico = useMemo(() => [...(painel.historico ?? [])].sort((a, b) => String(a.dia).localeCompare(String(b.dia))).slice(-90), [painel.historico])
  const descricaoDe = new Map(descricoes.map((d) => [d.chave, d.descricao]))
  const parametros = Object.entries(painel.parametros ?? {}).sort(([a], [b]) => a.localeCompare(b))

  return (
    <>
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <Card className="p-3">
          <p className="text-[11px] font-medium tracking-wider text-slate-400 uppercase">Cotação atual (₵ / rake)</p>
          <Cotacao valor={painel.cotacao} pct={painel.variacao_dia_pct} />
        </Card>
        <Card className="p-3"><Stat rotulo="Alvo" valor={moeda(painel.alvo)} /></Card>
        <Card className="p-3"><Stat rotulo="Fundo (rake)" valor={qtdRake(painel.fundo_rake)} /></Card>
        <Card className="p-3"><Stat rotulo="Total nas carteiras" valor={moeda(painel.carteiras_cr)} destaque /></Card>
      </div>

      <SectionTitle>Cotação e alvo · 90 dias</SectionTitle>
      {historico.length === 0 ? <EmptyState>Sem histórico de cotação ainda</EmptyState> : (
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-3">
          <GraficoLinha pontos={historico} descricao="Cotação e alvo do rake nos últimos 90 dias" />
        </div>
      )}

      <SectionTitle>Lançamentos</SectionTitle>
      <Tabs opcoes={[['entrada', 'Entrada'], ['correcao', 'Correção'], ['cotacao', 'Cotação']]} ativa={forma} aoMudar={setForma} />
      {forma === 'cotacao' ? (
        <FormularioCotacao cotacao={Number(painel.cotacao)} recarregar={recarregar} />
      ) : (
        <FormularioRake key={forma} tipo={forma} usuarios={usuarios} cotacao={Number(painel.cotacao)} recarregar={recarregar} />
      )}

      <Movimentos movimentos={painel.movimentos ?? []} usuarios={usuarios} />

      <SectionTitle>Parâmetros do rake</SectionTitle>
      {parametros.length === 0 ? (
        <EmptyState>Nenhum parâmetro rake_*</EmptyState>
      ) : (
        <div className="space-y-2 lg:grid lg:grid-cols-2 lg:gap-3 lg:space-y-0">
          {parametros.map(([chave, valor]) => (
            <Parametro key={`${chave}-${valor}`} chave={chave} valor={valor} descricao={descricaoDe.get(chave)} recarregar={recarregar} />
          ))}
        </div>
      )}
    </>
  )
}

export default function Rake() {
  return <Secao consulta={buscarPainel}>{(dados, recarregar) => <Painel dados={dados} recarregar={recarregar} />}</Secao>
}
