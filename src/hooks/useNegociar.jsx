import { useCallback, useState } from 'react'
import { createPortal } from 'react-dom'
import FichaDaDisputa from '../components/FichaDaDisputa.jsx'
import { useAuth } from '../contexts/auth.js'
import { buscarMercado, chaves } from '../lib/telas.js'
import { useConsulta } from '../lib/useConsulta.js'

// Negociar um jogador de qualquer tela, com a mesma ficha de proposta do Mercado.
// pode(clubeId): falso para o meu clube e para quem não tem clube (clubeId nulo = agente livre).
// abrir({ id, nome }); folha: coloque no JSX da tela
export function useNegociar() {
  const { usuario } = useAuth()
  const usuarioId = usuario.id
  const [alvo, setAlvo] = useState(null)
  const buscar = useCallback(async () => ({ data: await buscarMercado(usuarioId) }), [usuarioId])
  const { dados: base, recarregar } = useConsulta(buscar, { manter: true, guardar: chaves.mercado })
  const fechar = useCallback(() => setAlvo(null), [])
  const meuClube = base?.meuClube

  return {
    pode: (clubeId) => Boolean(meuClube) && clubeId !== undefined && clubeId !== meuClube.id,
    abrir: setAlvo,
    // No body: a ficha pode ser aberta de dentro de outra janela
    folha:
      alvo &&
      base &&
      createPortal(
        <FichaDaDisputa
          key={alvo.id}
          jogadorId={alvo.id}
          nome={alvo.nome}
          porId={base.porId}
          meuClube={meuClube}
          mercadoAberto={base.mercadoAberto}
          parametros={base.parametros}
          emprestados={base.emprestados}
          aoFechar={fechar}
          aoConcluir={() => {
            fechar()
            recarregar()
          }}
        />,
        document.body,
      ),
  }
}
