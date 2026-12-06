import Tabs from './ui/Tabs.jsx'

// opcoes: lista de [chave, rótulo]. Com muitas abas, a barra rola para o lado.
export default function Abas({ opcoes, ativa, aoMudar }) {
  return <Tabs opcoes={opcoes} ativa={ativa} aoMudar={aoMudar} />
}
