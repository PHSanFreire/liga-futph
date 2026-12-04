import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/auth.js'
import { Carregando } from './Estado.jsx'

export default function RotaProtegida() {
  const { usuario, carregando } = useAuth()
  const local = useLocation()

  if (carregando) return <Carregando />
  if (!usuario) return <Navigate to="/login" replace state={{ de: local.pathname }} />
  return <Outlet />
}
