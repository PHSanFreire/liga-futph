const TEXTO = {
  aceita: ['Quer ir', 'text-success-400'],
  pede: ['Em dúvida: vai pedir mais salário', 'text-amber-300'],
  recusa: ['Não quer ir', 'text-red-400'],
}

// O que o jogador acha da mudança de clube. vontade: { decisao, favor, contra } das RPCs vontade_propostas e vontade_jogador
export default function VontadeJogador({ vontade, children }) {
  const [rotulo, cor] = TEXTO[vontade?.decisao] ?? []
  if (!rotulo) return null
  const { favor = [], contra = [] } = vontade
  return (
    <div className="mt-2 text-xs text-slate-400">
      <p>
        Jogador: <b className={cor}>{rotulo}</b>
      </p>
      {favor.length > 0 && <p>A favor: {favor.join(', ')}</p>}
      {contra.length > 0 && <p>Contra: {contra.join(', ')}</p>}
      {children}
    </div>
  )
}
