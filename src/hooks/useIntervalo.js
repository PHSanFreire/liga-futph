import { useEffect, useState } from 'react'

// Chama a função a cada "ms" milissegundos
export function useIntervalo(funcao, ms) {
  useEffect(() => {
    const timer = setInterval(funcao, ms)
    return () => clearInterval(timer)
  }, [funcao, ms])
}

// Hora atual, atualizada a cada "ms"
export function useAgora(ms) {
  const [agora, setAgora] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setAgora(Date.now()), ms)
    return () => clearInterval(timer)
  }, [ms])
  return agora
}
