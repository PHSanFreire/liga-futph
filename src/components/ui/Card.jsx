const canto = '[clip-path:polygon(0_0,calc(100%-16px)_0,100%_16px,100%_100%,0_100%)]'

// Cartão com canto superior direito cortado e borda fina em gradiente.
// interativo: acende com um brilho verde ao passar o mouse.
// O brilho é um drop-shadow no elemento de fora, porque o clip-path cortaria uma sombra comum.
export default function Card({ children, className = '', interativo = false, as: Tag = 'div', ...props }) {
  return (
    <Tag
      {...props}
      className={`group/card ${interativo ? 'transition-[filter] duration-200 hover:drop-shadow-[0_0_10px_rgb(0_224_138/0.3)]' : ''}`}
    >
      <div className={`${canto} bg-gradient-to-br from-emerald-400/45 via-white/10 to-cyan-400/30 p-px`}>
        <div className={`${canto} bg-slate-900 ${className}`}>{children}</div>
      </div>
    </Tag>
  )
}
