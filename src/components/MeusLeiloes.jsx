import { useCallback, useState } from 'react'
import { useAuth } from '../contexts/auth.js'
import { useLeiloes } from '../contexts/leiloes.js'
import { useAgora } from '../hooks/useIntervalo.js'
import { buscarClubes, exigir } from '../lib/dados.js'
import { supabase } from '../lib/supabase.js'
import { useConsulta } from '../lib/useConsulta.js'
import { Carregando, Erro } from './Estado.jsx'
import FaixaLeiloes from './FaixaLeiloes.jsx'
import FolhaInferior from './FolhaInferior.jsx'
import ModalLance from './ModalLance.jsx'

// Busca carteira e incremento só na hora de cobrir
function Cobrir({ leilao, aoFechar, aoConcluir }) {
  const { usuario } = useAuth()
  const buscar = useCallback(async () => {
    const [carteira, incremento] = await Promise.all([
      supabase.from('carteiras').select('saldo').eq('perfil_id', usuario.id).maybeSingle().then(exigir),
      supabase.from('parametros').select('valor').eq('chave', 'leilao_incremento_min').maybeSingle().then(exigir),
    ])
    return { data: { carteira: Number(carteira?.saldo ?? 0), incremento: Number(incremento?.valor ?? 0) } }
  }, [usuario.id])
  const { dados, erro, carregando, recarregar } = useConsulta(buscar)

  if (carregando || erro) {
    return (
      <FolhaInferior titulo="Cobrir lance" aoFechar={aoFechar}>
        {erro ? <Erro erro={erro} aoTentar={recarregar} /> : <Carregando />}
      </FolhaInferior>
    )
  }

  return (
    <ModalLance
      clube={{ id: leilao.clube_id, nome: leilao.clubes?.nome ?? 'clube' }}
      minimo={Number(leilao.valor_atual) + dados.incremento}
      carteira={dados.carteira}
      aoFechar={aoFechar}
      aoConcluir={aoConcluir}
    />
  )
}

// Quem já tem clube não pode dar lance, então não vê o botão "Cobrir"
function Participando({ meus, fixo }) {
  const { usuario } = useAuth()
  const { leiloes, recarregar } = useLeiloes()
  const agora = useAgora(15000)
  const [cobrindo, setCobrindo] = useState(null)
  const fechar = useCallback(() => setCobrindo(null), [])
  const buscar = useCallback(async () => ({ data: await buscarClubes(usuario.id) }), [usuario.id])
  const { dados } = useConsulta(buscar)
  const leilao = leiloes.find((l) => l.id === cobrindo)

  function concluir() {
    fechar()
    recarregar()
  }

  return (
    <>
      {fixo(
        <FaixaLeiloes
          leiloes={meus}
          usuarioId={usuario.id}
          agora={agora}
          podeCobrir={Boolean(dados) && !dados.meuClube}
          aoCobrir={(l) => setCobrindo(l.id)}
        />,
      )}
      {/* O modal fica fora do topo fixo para não ser coberto pela navegação */}
      {leilao && <Cobrir key={leilao.id} leilao={leilao} aoFechar={fechar} aoConcluir={concluir} />}
    </>
  )
}

// fixo(faixa): desenha o topo fixo do app com a faixa logo abaixo do cabeçalho
export default function MeusLeiloes({ fixo }) {
  const { usuario } = useAuth()
  const { leiloes } = useLeiloes()
  const meus = leiloes.filter(
    (l) => l.lider_id === usuario.id || l.lances_clube?.some((lance) => lance.perfil_id === usuario.id),
  )

  if (meus.length === 0) return fixo(null)
  return <Participando meus={meus} fixo={fixo} />
}
