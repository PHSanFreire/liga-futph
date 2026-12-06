import { Inbox } from 'lucide-react'

export default function EmptyState({ children }) {
  return (
    <div className="flex flex-col items-center gap-2 py-12 text-center text-sm text-slate-500">
      <Inbox aria-hidden="true" className="size-6 text-slate-600" />
      <p>{children}</p>
    </div>
  )
}
