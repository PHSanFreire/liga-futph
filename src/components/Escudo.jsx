import { useState } from 'react'
import { useOrigens } from '../contexts/origens.js'
import { ESCUDOS } from '../lib/escudosProprios.js'
import EscudoProprio from './EscudoProprio.jsx'

// Segundo endereço da mesma imagem, se o primeiro site não responder
function reserva(url) {
  const m = /^https:\/\/cdn\.jsdelivr\.net\/gh\/([^/]+\/[^@/]+)@([^/]+)\/(.+)$/.exec(url)
  return m ? `https://raw.githubusercontent.com/${m[1]}/${m[2]}/${m[3]}` : null
}

function Imagem({ url, className }) {
  const [tentativa, setTentativa] = useState(0)
  const src = tentativa === 0 ? url : tentativa === 1 ? reserva(url) : null
  if (!src) return null
  return (
    <img
      src={src}
      alt=""
      loading="lazy"
      decoding="async"
      draggable="false"
      onError={() => setTentativa((n) => n + 1)}
      className={`escudo inline-block shrink-0 object-contain ${className}`}
    />
  )
}

// Escudo do clube pelo id (ou por url, na tela do Admin). Sem imagem, usa o desenho próprio, se houver.
// Tamanho padrão acompanha o texto; className troca (ex.: "size-14").
export default function Escudo({ id, url, className = 'size-[1.35em]' }) {
  const guardado = useOrigens().escudos.get(Number(id))
  const endereco = url ?? guardado
  if (endereco) return <Imagem key={endereco} url={endereco} className={className} />
  const desenho = ESCUDOS.get(Number(id))
  return desenho ? <EscudoProprio {...desenho} className={className} /> : null
}
