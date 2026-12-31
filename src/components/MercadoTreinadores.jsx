import { useCallback, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAcao } from '../hooks/useAcao.js'
import { normalizar } from '../lib/busca.js'
import { TEMPORADAS_PADRAO, moeda } from '../lib/formato.js'
import { cargos, comMulta, departamentos, mentalidades, momentos, NIVEIS_MULTA, regioesDoScout } from '../lib/staff.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import Bandeira, { BandeiraClube } from './Bandeira.jsx'
import EscolherMulta from './EscolherMulta.jsx'
import { Carregando, Erro, Vazio } from './Estado.jsx'
import EstiloTreinador from './EstiloTreinador.jsx'
import FolhaInferior from './FolhaInferior.jsx'
import PerfilScout from './PerfilScout.jsx'
import SeletorTemporadas from './SeletorTemporadas.jsx'
import Filtro from './ui/Filtro.jsx'
import NotaBadge from './ui/NotaBadge.jsx'

const POR_VEZ = 40
const ORDENS = [['qualidade', 'Melhores'], ['salario', 'Menor salário'], ['novos', 'Mais novos']]
const ordenar = {
  qualidade: (a, b) => b.qualidade - a.qualidade,
  salario: (a, b) => a.salario - b.salario || b.qualidade - a.qualidade,
  novos: (a, b) => (a.idade ?? 99) - (b.idade ?? 99) || b.qualidade - a.qualidade,
}

function Linha({ rotulo, children }) {
  return (
    <div className="flex justify-between gap-3 text-sm">
      <span className="text-slate-400">{rotulo}</span>
      <span className="text-right font-medium">{children}</span>
    </div>
  )
}

// olheiros: os que o clube já tem (só no cargo de olheiro, que aceita vários); maximo: limite
function Contratacao({ t, cargo, atual: titular, olheiros, maximo, saldo, aoFechar, aoConcluir }) {
  const { ocupado, executar } = useAcao()
  const [temporadas, setTemporadas] = useState(TEMPORADAS_PADRAO)
  const [nivel, setNivel] = useState(2)
  const varios = Array.isArray(olheiros)
  const cabe = varios && olheiros.length < maximo
  const [lugar, setLugar] = useState(cabe ? 'somar' : varios ? String(olheiros[0]?.id) : '')
  const somar = varios && lugar === 'somar'
  const atual = varios ? olheiros.find((o) => String(o.id) === lugar) : titular
  // Olheiro: o 2º custa 2 vezes o salário normal, o 3º custa 3... Igual a _olheiro_fator no banco
  const vezes = varios ? olheiros.length + (somar ? 1 : 0) : 1
  const base = Number(t.salario) * vezes
  const { salario } = comMulta(base, NIVEIS_MULTA[nivel - 1])
  const hoje = Number(t.multa) + Number(atual?.rescisao ?? 0)
  const falta = hoje > Number(saldo)
  return (
    <FolhaInferior titulo={t.nome} icone={<Bandeira codigo={t.cod} className="mr-2" />} aoFechar={aoFechar}>
      {varios && olheiros.length > 0 && (
        <label className="block text-sm font-medium">
          O que fazer
          <select value={lugar} onChange={(e) => setLugar(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-base">
            {cabe && <option value="somar">Somar à equipe ({olheiros.length + 1} de {maximo})</option>}
            {olheiros.map((o) => <option key={o.id} value={o.id}>No lugar de {o.nome} ({o.qualidade}, {regioesDoScout[o.regiao]})</option>)}
          </select>
        </label>
      )}
      <div className="space-y-1.5 rounded-xl border border-slate-800 bg-slate-900 p-3">
        <Linha rotulo="Qualidade">{t.qualidade}{atual && <span className="text-slate-500"> ({varios ? 'quem sai tem' : 'o seu tem'} {atual.qualidade})</span>}</Linha>
        <Linha rotulo="Salário">{moeda(salario)}/mês{vezes > 1 && <span className="text-slate-500"> ({vezes} vezes o normal)</span>}</Linha>
        {Number(t.multa) > 0 && <Linha rotulo={`Multa ao ${t.clube}`}>{moeda(t.multa)}</Linha>}
        {atual && <Linha rotulo={`Rescisão de ${atual.nome}`}>{moeda(atual.rescisao)}</Linha>}
        <Linha rotulo="Total a pagar hoje">{moeda(hoje)}</Linha>
      </div>
      <EstiloTreinador t={t} />
      <PerfilScout regiao={t.regiao} estilo={t.estilo} />
      <EscolherMulta base={base} valor={nivel} aoMudar={setNivel} />
      <SeletorTemporadas valor={temporadas} aoMudar={setTemporadas} />
      {falta && <p className="text-sm text-red-400">Saldo insuficiente.</p>}
      <p className="text-xs text-slate-500">{somar ? 'Cada olheiro a mais custa mais e soma menos que o anterior. ' : ''}Depois de trocar, só dá para trocar de novo em 28 dias da liga.</p>
      <button
        type="button"
        disabled={ocupado || falta}
        onClick={() => executar('contratar_staff', { p_staff: t.id, p_temporadas: Number(temporadas), p_multa: nivel, ...(somar && { p_somar: true }), ...(varios && !somar && atual && { p_no_lugar: atual.id }) }, `${t.nome} ${somar && olheiros.length > 0 ? 'entrou para a equipe de olheiros' : `é o novo ${cargo.nome.toLowerCase()}`}!`, aoConcluir)}
        className="min-h-12 w-full rounded-lg bg-emerald-500 font-semibold text-slate-950 disabled:opacity-40"
      >
        {ocupado ? 'Aguarde…' : 'Contratar'}
      </button>
    </FolhaInferior>
  )
}

// Mercado da comissão técnica (RPC staff_mercado): livres e os que trabalham em clubes-máquina.
// comDeptos: departamentos ligados no banco; o cargo escolhido fica na URL (?cargo=scout).
export default function MercadoTreinadores({ comDeptos, ...props }) {
  const [params, setParams] = useSearchParams()
  const pedido = params.get('cargo')
  const [nome, setNome] = useState('') // fica ao trocar de cargo
  const funcao = comDeptos && departamentos.includes(pedido) ? pedido : 'treinador'
  const escolher = (novo) =>
    setParams(
      (atual) => {
        const p = new URLSearchParams(atual)
        p.set('cargo', novo)
        return p
      },
      { replace: true },
    )
  return (
    <>
      <input
        type="search"
        value={nome}
        onChange={(e) => setNome(e.target.value)}
        placeholder="Buscar por nome ou clube"
        aria-label="Buscar por nome ou clube"
        className="mb-2 min-h-11 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 text-base"
      />
      {comDeptos && (
        <div className="mb-2">
          <Filtro rotulo="Cargo" valor={funcao} opcoes={['treinador', ...departamentos].map((f) => [f, cargos[f].nome])} aoMudar={escolher} />
        </div>
      )}
      <Lista key={funcao} funcao={funcao} nome={nome} {...props} />
    </>
  )
}

function Lista({ funcao, nome, meuClube, aoAtualizarBase }) {
  const cargo = cargos[funcao]
  const deTreinador = funcao === 'treinador'
  const [onde, setOnde] = useState('')
  const [pode, setPode] = useState('')
  const [mentalidade, setMentalidade] = useState('')
  const [formacao, setFormacao] = useState('')
  const [regiao, setRegiao] = useState('')
  const [ordem, setOrdem] = useState('qualidade')
  const [quantos, setQuantos] = useState(POR_VEZ)
  const [aberto, setAberto] = useState(null)
  const fechar = useCallback(() => setAberto(null), [])
  const buscar = useCallback(() => supabase.rpc('staff_mercado', { p_funcao: funcao }), [funcao])
  const { dados, erro, carregando, recarregar } = useConsulta(buscar)
  if (carregando) return <Carregando />
  if (erro) return <Erro erro={erro} aoTentar={recarregar} />
  if (!dados?.ativo) return <Vazio>A comissão técnica ainda não está ligada.</Vazio>

  // Cada palavra digitada precisa aparecer no nome ou no clube, sem ligar para acento
  const palavras = normalizar(nome).split(' ').filter(Boolean)
  const achou = (t) => {
    const texto = normalizar(`${t.nome} ${t.clube ?? ''}`)
    return palavras.every((p) => texto.includes(p))
  }
  const comEsseNome = (dados.lista ?? []).filter(achou)
  const lista = comEsseNome
    .filter((t) => (onde === 'livres' ? !t.clube_id : onde === 'clubes' ? t.clube_id : true) && (!pode || !t.impede) && (!mentalidade || Math.sign(t.mentalidade) === Number(mentalidade)) && (!formacao || t.formacao === formacao) && (!regiao || t.regiao === regiao))
    .sort(ordenar[ordem])
  const mudar = (fn) => (v) => {
    fn(v)
    setQuantos(POR_VEZ)
  }
  const escolhido = lista.find((t) => t.id === aberto)

  return (
    <>
      <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Filtro rotulo="Situação" todos="Todos" valor={onde} opcoes={[['livres', 'Livres'], ['clubes', 'Em clubes']]} aoMudar={mudar(setOnde)} />
        {meuClube && <Filtro rotulo="Quem aceita" todos="Aceitam ou não" valor={pode} opcoes={[['sim', 'Aceitam meu clube']]} aoMudar={mudar(setPode)} />}
        {['olheiro', 'scout'].includes(funcao) && <Filtro rotulo="Região" todos="Todas as regiões" valor={regiao} opcoes={Object.entries(regioesDoScout)} aoMudar={mudar(setRegiao)} />}
        {deTreinador && (
          <>
        <Filtro rotulo="Mentalidade" todos="Mentalidades" valor={mentalidade} opcoes={[['1', 'Ofensivos'], ['0', mentalidades[0] + 's'], ['-1', 'Defensivos']]} aoMudar={mudar(setMentalidade)} />
        <Filtro rotulo="Formação preferida" todos="Formações" valor={formacao} opcoes={[...new Set((dados.lista ?? []).map((t) => t.formacao))].filter(Boolean).sort().map((f) => [f, f])} aoMudar={mudar(setFormacao)} />
          </>
        )}
        <div className="col-span-2 sm:col-span-1">
          <Filtro rotulo="Ordenar por" valor={ordem} opcoes={ORDENS} aoMudar={mudar(setOrdem)} />
        </div>
      </div>
      <p className="mb-2 text-xs text-slate-500">
        {lista.length} {lista.length === 1 ? cargo.nome.toLowerCase() : cargo.plural}. {cargo.resumo}
      </p>
      {lista.length === 0 ? (
        <Vazio>{palavras.length > 0 && comEsseNome.length === 0 ? `Nenhum ${cargo.nome.toLowerCase()} com esse nome ou clube.` : 'Ninguém com esses filtros.'}</Vazio>
      ) : (
        <ul className="space-y-2 lg:grid lg:grid-cols-2 lg:gap-3 lg:space-y-0 2xl:grid-cols-3">
          {lista.slice(0, quantos).map((t) => {
            const [momento, cor] = momentos[t.momento] ?? momentos.normal
            return (
              <li key={t.id} className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900 p-3">
                <NotaBadge nota={t.qualidade} />
                <div className="min-w-0 flex-1 text-xs text-slate-400">
                  <p className="flex items-center gap-1.5 text-base font-medium text-slate-100">
                    <Bandeira codigo={t.cod} />
                    <span className="min-w-0 truncate">{t.nome}</span>
                  </p>
                  <p className="flex flex-wrap gap-x-3">
                    {t.idade != null && <span>{t.idade} anos</span>}
                    <span className={`font-semibold ${cor}`}>{momento}</span>
                    {t.ex_jogador_id && <span>Ex-jogador</span>}
                  </p>
                  <p className="flex min-w-0 items-center gap-1.5">
                    {t.clube_id ? (
                      <>
                        <BandeiraClube id={t.clube_id} />
                        <Link to={`/clubes/${t.clube_id}`} className="min-w-0 truncate hover:underline">{t.clube}</Link>
                      </>
                    ) : (
                      'Livre'
                    )}
                  </p>
                  <p>
                    {moeda(t.salario)}/mês{Number(t.multa) > 0 && ` · multa ${moeda(t.multa)}`}
                  </p>
                  <EstiloTreinador t={t} className="my-1" />
                  <PerfilScout regiao={t.regiao} estilo={t.estilo} className="my-1" />
                  {meuClube && t.impede && <p className="text-amber-300">{t.impede}</p>}
                </div>
                {meuClube && !t.impede && (
                  <button type="button" onClick={() => setAberto(t.id)} className="min-h-11 shrink-0 rounded-lg border border-emerald-400/50 px-3 text-sm font-semibold text-emerald-400">
                    Contratar
                  </button>
                )}
              </li>
            )
          })}
        </ul>
      )}
      {lista.length > quantos && (
        <button type="button" onClick={() => setQuantos((n) => n + POR_VEZ)} className="mt-3 min-h-11 w-full rounded-lg border border-slate-700 text-sm font-medium">
          Mostrar mais
        </button>
      )}
      {escolhido && (
        <Contratacao
          t={escolhido}
          cargo={cargo}
          atual={dados.atual}
          olheiros={dados.olheiros ?? undefined}
          maximo={Number(dados.olheiros_max ?? 5)}
          saldo={meuClube.saldo}
          aoFechar={fechar}
          aoConcluir={() => {
            fechar()
            recarregar()
            aoAtualizarBase()
          }}
        />
      )}
    </>
  )
}
