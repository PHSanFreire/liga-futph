import { ChevronRight, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { usePendencias } from '../contexts/pendencias.js'
import { data } from '../lib/formato.js'

const FUNCOES = { treinador: 'treinador', fisiologista: 'fisiologista', medico: 'médico', scout: 'scout', diretor: 'diretor', olheiro: 'olheiro', analista: 'analista de desempenho', psicologo: 'psicólogo', comercial: 'gerente comercial' }
const URGENTE = 60 // dias da liga
const A_VISTA = 4

const faltam = (n) => (n <= 0 ? 'acaba hoje' : n === 1 ? 'falta 1 dia' : `faltam ${n} dias`)

// Lista pronta para a tela, do mais grave para o menos. Os dados vêm de alertas_do_clube (PendenciasContext)
function montar(a) {
  const curtas = a.curtas.map((c) => c.pos)
  return [
    ...a.vagas.map((f) => ({ chave: `v-${f}`, urgente: f === 'treinador', titulo: `Seu clube está sem ${FUNCOES[f] ?? f}`, texto: f === 'treinador' ? 'O time inteiro rende menos sem ele.' : 'O cargo vago rende abaixo do normal.', para: '/mercado?aba=treinadores' })),
    ...[
      ...a.contratos.map((c) => ({ ...c, chave: `c-${c.id}`, titulo: `Contrato de ${c.nome} (${c.posicao} ${c.nota})`, para: `/meu-clube?renovar=${c.id}` })),
      ...a.staff.map((s) => ({ ...s, chave: `s-${s.id}`, titulo: `Contrato de ${s.nome}, ${FUNCOES[s.funcao] ?? s.funcao}`, para: '/meu-clube#comissao' })),
    ]
      .sort((x, y) => x.dias - y.dias)
      .map((c) => ({ ...c, urgente: c.dias <= URGENTE, texto: `Acaba em ${data(c.fim)} (${faltam(c.dias)}). Se não renovar, ele sai de graça.` })),
    ...(curtas.length > 0 ? [{ chave: 'curtas', urgente: a.elenco < 20, titulo: `Faltam opções de ${curtas.join(', ')}`, texto: `Seu elenco tem ${a.elenco} jogadores. O scout separou quem cabe no caixa.`, para: '/mercado?aba=sugestoes' }] : []),
  ].sort((x, y) => Number(y.urgente) - Number(x.urgente))
}

// Início e Meu Clube: contrato acabando, cargo vago e posição sem reserva
export default function AlertasDoClube({ className = '' }) {
  const { alertas } = usePendencias()
  const [todos, setTodos] = useState(false)
  if (!alertas) return null
  const lista = montar(alertas)
  if (lista.length === 0) return null
  return (
    <section aria-label="Alertas do clube" className={className}>
      <ul className="space-y-2">
        {(todos ? lista : lista.slice(0, A_VISTA)).map((i) => (
          <li key={i.chave}>
            <Link to={i.para} className={`flex min-h-12 items-center gap-3 rounded-xl border px-3 py-2 ${i.urgente ? 'border-red-900 bg-red-950/50 text-red-300' : 'border-amber-800 bg-amber-950/50 text-amber-300'}`}>
              <TriangleAlert aria-hidden="true" className="size-5 shrink-0" />
              <span className="min-w-0 flex-1">
                <b className="block text-sm">{i.titulo}</b>
                <span className="block text-xs">{i.texto}</span>
              </span>
              <ChevronRight aria-hidden="true" className="size-5 shrink-0" />
            </Link>
          </li>
        ))}
      </ul>
      {lista.length > A_VISTA && (
        <button type="button" onClick={() => setTodos((t) => !t)} aria-expanded={todos} className="mt-1 min-h-11 w-full text-sm font-semibold text-emerald-400">
          {todos ? 'Ver menos' : `Ver mais ${lista.length - A_VISTA}`}
        </button>
      )}
    </section>
  )
}
