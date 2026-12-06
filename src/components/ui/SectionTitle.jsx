// Título em caixa alta com barra verde à esquerda
export default function SectionTitle({ children, as: Tag = 'h3', className = 'mt-5 mb-2', direita }) {
  return (
    <Tag className={`font-display flex items-center gap-2 text-base font-bold tracking-wider text-slate-100 uppercase ${className}`}>
      <span aria-hidden="true" className="h-4 w-1 rounded-full bg-emerald-400 shadow-glow-suave" />
      <span className="min-w-0 flex-1">{children}</span>
      {direita}
    </Tag>
  )
}
