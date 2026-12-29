import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { limparCache } from '../lib/cache.js'
import { supabase } from '../lib/supabase.js'
import { useAuth } from './auth.js'
import { useToast } from './toast.js'
import { LigaContext } from './liga.js'

const CINCO_MINUTOS = 5 * 60 * 1000
// Dia novo faz todo app aberto buscar tudo de novo. Espera os dias pararem de mudar e sorteia mais uns segundos,
// para os aparelhos não baterem no banco juntos (em 28/12/2026 isso deixou o banco lento e travou o avanço de dias)
const ESPERA_EVENTOS = 4000
const SORTEIO = 5000

// "2027-03-24" -> "24/03/2027"
const dataCompleta = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`

export function LigaProvider({ children }) {
  const { usuario } = useAuth()
  const avisar = useToast()
  const usuarioId = usuario?.id
  const [estado, setEstado] = useState({ hoje: null, falhou: false, versao: 0, tempo: null })
  // Última data conhecida, para comparar sem depender do render
  const hojeAtual = useRef(null)
  const jogosAtual = useRef(null) // última leva de jogos conhecida (liga_tempo().jogos_em)

  // Única porta de entrada de uma data: só quando ela MUDA limpa o cache, avisa e sobe a versão.
  // A primeira leitura (hojeAtual nulo) não conta como mudança.
  // Leva de jogos nova no mesmo dia também recarrega, sem aviso na tela.
  const aplicarData = useCallback(
    (nova, jogosEm) => {
      const anterior = hojeAtual.current
      const jogosAntes = jogosAtual.current
      hojeAtual.current = nova
      jogosAtual.current = jogosEm ?? null
      if (anterior && anterior !== nova) {
        limparCache()
        avisar?.(`Novo dia: ${dataCompleta(nova)}`)
        setEstado((atual) => ({ ...atual, hoje: nova, falhou: false, versao: atual.versao + 1 }))
      } else if (anterior && jogosEm && jogosEm !== jogosAntes) {
        limparCache()
        setEstado((atual) => ({ ...atual, falhou: false, versao: atual.versao + 1 }))
      } else {
        setEstado((atual) => ({ ...atual, hoje: nova, falhou: false }))
      }
    },
    [avisar],
  )

  // A data da liga e o ritmo do relógio vêm só do banco
  const atualizar = useCallback(async () => {
    const { data, error } = await supabase.rpc('liga_tempo')
    // Se uma atualização falhar, mantém a última data conhecida
    if (error || !data?.data_liga) setEstado((atual) => ({ ...atual, falhou: true }))
    else {
      setEstado((atual) => ({ ...atual, tempo: data }))
      aplicarData(data.data_liga.slice(0, 10), data.jogos_em)
    }
  }, [aplicarData])

  // Para quando o banco muda por inteiro (reinício da temporada): limpa o cache e sobe a versão
  // mesmo que a data continue a mesma, sem o aviso de "Novo dia"
  const recarregarTudo = useCallback(async () => {
    limparCache()
    const { data, error } = await supabase.rpc('liga_tempo')
    if (!error && data?.data_liga) hojeAtual.current = data.data_liga.slice(0, 10)
    setEstado((atual) => ({ hoje: hojeAtual.current, falhou: Boolean(error), versao: atual.versao + 1, tempo: error ? atual.tempo : data }))
  }, [])

  useEffect(() => {
    const primeira = setTimeout(atualizar, 0)
    // Reserva: se o Realtime falhar, a data ainda se atualiza sozinha
    const timer = setInterval(() => document.visibilityState === 'visible' && atualizar(), CINCO_MINUTOS)
    return () => {
      clearTimeout(primeira)
      clearInterval(timer)
    }
  }, [atualizar])

  // Realtime: o banco manda uma mensagem quando a data muda (trg_dia_novo) ou sai uma leva de jogos (jogos_da_hora); a data em si vem sempre de liga_tempo. Vários dias de uma vez geram vários
  // eventos, então espera um instante e usa só o último. App em segundo plano não busca nada: ao voltar, confere a data.
  useEffect(() => {
    if (!usuarioId) return undefined
    let espera = null
    let canal = null
    const conferir = () => {
      clearTimeout(espera)
      espera = setTimeout(() => {
        if (document.visibilityState === 'visible') atualizar()
      }, ESPERA_EVENTOS + Math.random() * SORTEIO)
    }
    try {
      canal = supabase
        .channel('dia-da-liga')
        .on('broadcast', { event: 'dia' }, conferir)
        .on('broadcast', { event: 'jogos' }, conferir)
        .subscribe((status, erro) => {
          if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') console.warn('Realtime da liga indisponível:', status, erro?.message ?? '')
        })
    } catch (e) {
      console.warn('Realtime da liga indisponível:', e)
    }
    return () => {
      clearTimeout(espera)
      if (canal) supabase.removeChannel(canal)
    }
  }, [usuarioId, atualizar])

  // Mesmo sem a mensagem, o app sabe a hora do próximo dia (a rotina do banco roda de 5 em 5 minutos) e confere sozinho
  const proximo = estado.tempo?.congelado ? null : estado.tempo?.proximo_dia_em
  useEffect(() => {
    if (!proximo) return undefined
    const volta = CINCO_MINUTOS
    const hora = Math.ceil(new Date(proximo).getTime() / volta) * volta
    const falta = Math.max(hora - Date.now(), 0) + 15000 + Math.random() * SORTEIO
    const timer = setTimeout(() => document.visibilityState === 'visible' && atualizar(), falta)
    return () => clearTimeout(timer)
  }, [proximo, atualizar])

  // O PWA em segundo plano perde o websocket: ao voltar para o app ou à internet, confere a data
  useEffect(() => {
    const aoVoltar = () => {
      if (document.visibilityState === 'visible') atualizar()
    }
    document.addEventListener('visibilitychange', aoVoltar)
    window.addEventListener('online', atualizar)
    return () => {
      document.removeEventListener('visibilitychange', aoVoltar)
      window.removeEventListener('online', atualizar)
    }
  }, [atualizar])

  const valor = useMemo(() => ({ ...estado, atualizar, recarregarTudo }), [estado, atualizar, recarregarTudo])
  return <LigaContext.Provider value={valor}>{children}</LigaContext.Provider>
}
