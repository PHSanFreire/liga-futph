import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import RotaProtegida from './components/RotaProtegida.jsx'
import Carteira from './pages/Carteira.jsx'
import Clube from './pages/Clube.jsx'
import Clubes from './pages/Clubes.jsx'
import Login from './pages/Login.jsx'
import Mercado from './pages/Mercado.jsx'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<RotaProtegida />}>
        <Route element={<Layout />}>
          <Route path="/" element={<Navigate to="/clubes" replace />} />
          <Route path="/clubes" element={<Clubes />} />
          <Route path="/clubes/:id" element={<Clube />} />
          <Route path="/mercado" element={<Mercado />} />
          <Route path="/carteira" element={<Carteira />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
