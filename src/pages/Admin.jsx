import { useState } from 'react'
import { Navigate, useSearchParams } from 'react-router-dom'
import Abas from '../components/Abas.jsx'
import { Carregando } from '../components/Estado.jsx'
import { useEhAdmin } from '../hooks/useEhAdmin.js'
import Atividade from './admin/Atividade.jsx'
import BaseFutura from './admin/BaseFutura.jsx'
import CarteiraAdmin from './admin/CarteiraAdmin.jsx'
import Convites from './admin/Convites.jsx'
import Clubes from './admin/Clubes.jsx'
import Escudos from './admin/Escudos.jsx'
import Nacionalidades from './admin/Nacionalidades.jsx'
import Parametros from './admin/Parametros.jsx'
import FairPlay from './admin/FairPlay.jsx'
import NomesClubes from './admin/NomesClubes.jsx'
import Rake from './admin/Rake.jsx'
import Tempo from './admin/Tempo.jsx'
import Usuarios from './admin/Usuarios.jsx'

const secoes = {
  tempo: ['Tempo', Tempo],
  atividade: ['Atividade', Atividade],
  usuarios: ['Usuários', Usuarios],
  carteira: ['Carteira', CarteiraAdmin],
  convites: ['Convites', Convites],
  clubes: ['Clubes', Clubes],
  nomes: ['Nomes', NomesClubes],
  escudos: ['Escudos', Escudos],
  fairplay: ['Fair play', FairPlay],
  rake: ['Rake', Rake],
  base: ['Base', BaseFutura],
  nacionalidades: ['Nacionalidades', Nacionalidades],
  parametros: ['Parâmetros', Parametros],
}

export default function Admin() {
  const { admin, carregando } = useEhAdmin()
  const [busca] = useSearchParams()
  // O aviso de convite aceito abre em /admin?aba=convites
  const [aba, setAba] = useState(() => (Object.hasOwn(secoes, busca.get('aba') ?? '') ? busca.get('aba') : 'tempo'))

  if (carregando) return <Carregando />
  if (!admin) return <Navigate to="/clubes" replace />

  const Secao = secoes[aba][1]

  return (
    <section>
      <h2 className="mb-3 text-xl font-semibold">Admin</h2>
      <Abas opcoes={Object.entries(secoes).map(([chave, [rotulo]]) => [chave, rotulo])} ativa={aba} aoMudar={setAba} />
      <Secao irPara={setAba} />
    </section>
  )
}
