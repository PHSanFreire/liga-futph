import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import Abas from '../components/Abas.jsx'
import AdiantarJogos from './admin/AdiantarJogos.jsx'
import { Carregando } from '../components/Estado.jsx'
import { useEhAdmin } from '../hooks/useEhAdmin.js'
import Clubes from './admin/Clubes.jsx'
import Nacionalidades from './admin/Nacionalidades.jsx'
import Parametros from './admin/Parametros.jsx'
import Rake from './admin/Rake.jsx'
import Usuarios from './admin/Usuarios.jsx'

const secoes = {
  usuarios: ['Usuários', Usuarios],
  clubes: ['Clubes', Clubes],
  rake: ['Rake', Rake],
  nacionalidades: ['Nacionalidades', Nacionalidades],
  parametros: ['Parâmetros', Parametros],
}

export default function Admin() {
  const { admin, carregando } = useEhAdmin()
  const [aba, setAba] = useState('usuarios')

  if (carregando) return <Carregando />
  if (!admin) return <Navigate to="/clubes" replace />

  const Secao = secoes[aba][1]

  return (
    <section>
      <h2 className="mb-3 text-xl font-semibold">Admin</h2>
      <AdiantarJogos />
      <Abas opcoes={Object.entries(secoes).map(([chave, [rotulo]]) => [chave, rotulo])} ativa={aba} aoMudar={setAba} />
      <Secao />
    </section>
  )
}
