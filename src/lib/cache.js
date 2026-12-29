import { esquecerLeituras } from './leituras.js'

const VALIDADE = 60 * 1000

// Cache em memória: vale enquanto o app estiver aberto, entre uma tela e outra
const guardados = new Map() // chave -> { em, promessa }

// Chamar depois de qualquer ação que mude os dados.
// Com prefixo, apaga só as chaves que começam com ele.
export function limparCache(prefixo = '') {
  esquecerLeituras()
  for (const chave of guardados.keys()) {
    if (chave.startsWith(prefixo)) guardados.delete(chave)
  }
  if (!prefixo) apagarUltimos()
}

export function comCache(chave, buscar) {
  const atual = guardados.get(chave)
  if (atual && Date.now() - atual.em <= VALIDADE) return atual.promessa

  const novo = { em: Date.now(), promessa: buscar() }
  // Erro não fica guardado: a próxima tentativa busca de novo
  novo.promessa.catch(() => {
    if (guardados.get(chave) === novo) guardados.delete(chave)
  })
  guardados.set(chave, novo)
  return novo.promessa
}

// Últimos dados de cada consulta, para a tela abrir na hora e se atualizar por trás (opção "guardar" do useConsulta).
// Toda ação e todo dia novo apagam tudo (limparCache sem prefixo): ninguém vê saldo ou elenco de antes da ação
const ultimos = new Map()
const aoApagar = new Set()
let geracao = 0

function apagarUltimos() {
  geracao += 1
  ultimos.clear()
  for (const avisar of aoApagar) avisar()
}

export const lerUltimo = (chave) => (chave ? ultimos.get(chave) : undefined)

// Chame antes de buscar; a função devolvida guarda o resultado, a não ser que tudo tenha sido apagado nesse meio-tempo
export function prepararGuarda(chave) {
  const daqui = geracao
  return (dados) => {
    if (chave && dados != null && daqui === geracao) ultimos.set(chave, dados)
  }
}

export function quandoApagar(avisar) {
  aoApagar.add(avisar)
  return () => aoApagar.delete(avisar)
}

// Busca e guarda antes da hora. Devolve os dados, ou nulo se falhar
export async function adiantar(chave, consulta) {
  if (ultimos.has(chave)) return ultimos.get(chave)
  const guardar = prepararGuarda(chave)
  try {
    const { data, error } = await consulta()
    if (error) return null
    guardar(data)
    return data
  } catch {
    return null
  }
}
