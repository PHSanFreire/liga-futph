import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import RotaProtegida from './components/RotaProtegida.jsx'
import Admin from './pages/Admin.jsx'
import Base from './pages/Base.jsx'
import Carteira from './pages/Carteira.jsx'
import Jogadores from './pages/Jogadores.jsx'
import Clube from './pages/Clube.jsx'
import Clubes from './pages/Clubes.jsx'
import ClubesInseridos from './pages/ClubesInseridos.jsx'
import Dicas from './pages/Dicas.jsx'
import Donos from './pages/Donos.jsx'
import EscolherClube from './pages/EscolherClube.jsx'
import Inicio from './pages/Inicio.jsx'
import Jogo from './pages/Jogo.jsx'
import Jogos from './pages/Jogos.jsx'
import Liga from './pages/Liga.jsx'
import Convite from './pages/Convite.jsx'
import LigaEmMontagem from './pages/LigaEmMontagem.jsx'
import Login from './pages/Login.jsx'
import Mercado from './pages/Mercado.jsx'
import Noticias from './pages/Noticias.jsx'
import MeuClube from './pages/MeuClube.jsx'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/convite/:token" element={<Convite />} />
      <Route element={<RotaProtegida />}>
        <Route element={<Layout />}>
          <Route path="/" element={<Inicio />} />
          <Route path="/noticias" element={<Noticias />} />
          <Route path="/meu-clube" element={<MeuClube />} />
          <Route path="/clubes" element={<Clubes />} />
          <Route path="/donos" element={<Donos />} />
          <Route path="/clubes/inseridos" element={<ClubesInseridos />} />
          <Route path="/clubes/sul-americana" element={<LigaEmMontagem />} />
          <Route path="/clubes/:id" element={<Clube />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/escolher-clube" element={<EscolherClube />} />
          <Route path="/liga" element={<Liga />} />
          <Route path="/mercado" element={<Mercado />} />
          <Route path="/propostas" element={<Navigate to="/mercado?aba=propostas" replace />} />
          <Route path="/carteira" element={<Carteira />} />
          <Route path="/base" element={<Base />} />
          <Route path="/jogos" element={<Jogos />} />
          <Route path="/jogo/:id" element={<Jogo />} />
          <Route path="/dicas" element={<Dicas />} />
          <Route path="/jogadores" element={<Jogadores />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
