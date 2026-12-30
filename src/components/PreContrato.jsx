import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAcao } from '../hooks/useAcao.js'
import { confirmar } from '../lib/confirmar.js'
import { data, moeda, TEMPORADAS_PADRAO } from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import { lerValor } from '../lib/valores.js'
import { BandeiraJogador } from './Bandeira.jsx'
import CampoValor from './CampoValor.jsx'
import { Carregando, Erro } from './Estado.jsx'
import FolhaInferior from './FolhaInferior.jsx'

// Conta a partir da chegada, como fim_temporada_min(contrato_fim, n) no banco: 31/12, e pula para o ano seguinte se faltar menos de 30 dias
function ateQuando(fim, n) {
  const ano = Number(fim.slice(0, 4))
  return `${ano + n - (fim.slice(5) > '12-01' ? 0 : 1)}-12-31`
}

const botao = 'flex min-h-11 w-full items-center justify-center rounded-lg font-semibold'

function Formulario({ jogador, c, aoConcluir }) {
  const { ocupado, executar } = useAcao()
  const [salario, setSalario] = useState(String(c.minha?.salario ?? c.salario_min))
  const [luvas, setLuvas] = useState(String(c.minha?.luvas ?? c.luvas_min))
  const [temporadas, setTemporadas] = useState(String(c.minha?.temporadas ?? TEMPORADAS_PADRAO))
  const s = lerValor(salario)
  const l = lerValor(luvas)
  const minSalario = Math.max(Number(c.salario_min), Number(c.minha?.salario ?? 0))
  const minLuvas = Math.max(Number(c.luvas_min), Number(c.minha?.luvas ?? 0))
  const falta = s === null || l === null ? null : s < minSalario ? `Ele quer pelo menos ${moeda(minSalario)} por mês.` : l < minLuvas ? `As luvas são de pelo menos ${moeda(minLuvas)}.` : l > Number(c.saldo) ? 'Seu caixa não cobre as luvas.' : null

  async function enviar(e) {
    e.preventDefault()
    if (falta || s === null || l === null) return
    if (!(await confirmar(`Oferecer ${moeda(s)} por mês e ${moeda(l)} de luvas a ${jogador.nome}? Se ele escolher você, as luvas saem na hora e ele chega em ${data(c.fim)}.`))) return
    executar('propor_pre_contrato', { p_jogador: jogador.id, p_salario: s, p_luvas: l, p_temporadas: Number(temporadas) }, (r) => (r?.melhorou ? 'Oferta melhorada.' : `Oferta enviada. Ele responde em ${data(r?.decide_em)}.`), aoConcluir)
  }

  return (
    <form onSubmit={enviar} noValidate className="space-y-3">
      <p className="rounded-lg bg-slate-900 p-3 text-sm">
        Ele pede pelo menos <b>{moeda(c.salario_min)}/mês</b> e <b>{moeda(c.luvas_min)}</b> de luvas.
        {c.minha ? ` Você já fez uma oferta; ele responde em ${data(c.minha.decide_em)}.` : c.disputa > 0 ? ` ${c.disputa === 1 ? 'Outro clube está' : `Outros ${c.disputa} clubes estão`} na disputa.` : ` Resposta em ${c.dias} dias da liga.`}
      </p>
      <p className="text-sm text-slate-400">Saldo do clube: <b className="text-success-400">{moeda(c.saldo)}</b></p>
      <CampoValor rotulo="Salário oferecido /mês" valor={salario} aoMudar={setSalario} />
      <CampoValor rotulo="Luvas (pagas uma vez, na assinatura)" valor={luvas} aoMudar={setLuvas} />
      <label className="block text-sm text-slate-300">
        Duração, contando da chegada
        <select value={temporadas} onChange={(e) => setTemporadas(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-base">
          {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>Até {data(ateQuando(c.fim, n))}</option>)}
        </select>
      </label>
      {falta && <p role="alert" className="text-sm text-amber-300">{falta}</p>}
      <p className="text-xs text-slate-500">
        Pagar mais aumenta a chance, e o tamanho do seu clube também conta. O clube dele é avisado e pode renovar antes. Se o seu elenco estiver cheio no dia da chegada, ele não vem e as luvas não voltam.
      </p>
      <button type="submit" disabled={ocupado || Boolean(falta) || s === null || l === null} className={`${botao} bg-emerald-500 text-slate-950 disabled:opacity-40`}>
        {ocupado ? 'Aguarde…' : c.minha ? 'Melhorar a oferta' : 'Oferecer pré-contrato'}
      </button>
    </form>
  )
}

// Ficha aberta pela vitrine. jogador: linha de contratos_no_fim
export default function PreContrato({ jogador, clube, temClube, aoFechar, aoConcluir }) {
  const consultar = temClube && !jogador.meu && jogador.pode && !jogador.assinou
  const buscar = useCallback(() => (consultar ? supabase.rpc('condicoes_pre_contrato', { p_jogador: jogador.id }) : Promise.resolve({ data: null })), [consultar, jogador.id])
  const { dados: c, erro, carregando, recarregar } = useConsulta(buscar)

  let parte
  if (carregando) parte = <Carregando />
  else if (erro) parte = <Erro erro={erro} aoTentar={recarregar} />
  else if (jogador.assinou) parte = <p className="text-sm text-slate-300">Ele já assinou com o {jogador.assinou} e muda em {data(jogador.fim)}.</p>
  else if (jogador.meu)
    parte = (
      <>
        <p className="text-sm text-slate-300">
          {jogador.pode ? 'Ele já pode assinar com outro clube.' : `A partir de ${data(jogador.abre)}, ele pode assinar com outro clube.`} Se você não renovar, ele sai de graça em {data(jogador.fim)}.
        </p>
        <Link to={`/meu-clube?renovar=${jogador.id}`} className={`${botao} bg-emerald-500 text-slate-950`}>Renovar contrato</Link>
      </>
    )
  else if (!jogador.pode)
    parte = <p className="text-sm text-slate-300">Ele pode receber oferta de pré-contrato a partir de <b>{data(jogador.abre)}</b>. Até lá, só comprando do clube dele.</p>
  else if (!c) parte = <p className="text-sm text-slate-300">Você precisa de um clube para fazer uma oferta.</p>
  else if (c.impede) parte = <p className="text-sm text-amber-300">{c.impede}</p>
  else if (c.recusa) parte = <p className="text-sm text-amber-300">Ele não quer jogar no seu clube.</p>
  else parte = <Formulario jogador={jogador} c={c} aoConcluir={aoConcluir} />

  return (
    <FolhaInferior titulo={jogador.nome} icone={<BandeiraJogador id={jogador.id} className="mr-2" />} aoFechar={aoFechar}>
      <p className="text-sm text-slate-400">
        {jogador.posicao} {jogador.nota} · {jogador.idade} anos · {clube?.nome ?? '—'}
        <span className="block">Vale {moeda(jogador.valor)} e ganha {moeda(jogador.salario_mensal)}/mês. Contrato até {data(jogador.fim)}.</span>
      </p>
      {parte}
      <Link to={`/jogadores?jogador=${jogador.id}`} className={`${botao} border border-slate-700 text-sm`}>Ver ficha completa</Link>
    </FolhaInferior>
  )
}
