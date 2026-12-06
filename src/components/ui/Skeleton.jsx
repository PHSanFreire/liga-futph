// Bloco cinza pulsante para carregamento; o tamanho vem da className
export default function Skeleton({ className = 'h-4 w-full' }) {
  return <span aria-hidden="true" className={`block animate-pulse rounded bg-slate-800 ${className}`} />
}
