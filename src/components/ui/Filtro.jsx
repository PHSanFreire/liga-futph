// Lista de escolha para filtrar. opcoes: [chave, rótulo]; todos: texto da opção vazia (sem ela, é ordenação).
// A borda verde mostra o filtro ligado.
export default function Filtro({ rotulo, todos, valor, opcoes, aoMudar }) {
  return (
    <select
      value={valor}
      onChange={(e) => aoMudar(e.target.value)}
      aria-label={rotulo}
      className={`w-full min-w-0 rounded-lg border bg-slate-900 px-3 py-2.5 text-base ${todos && valor ? 'border-emerald-400' : 'border-slate-700'}`}
    >
      {todos && <option value="">{todos}</option>}
      {opcoes.map(([chave, nome]) => (
        <option key={chave} value={chave}>{nome}</option>
      ))}
    </select>
  )
}
