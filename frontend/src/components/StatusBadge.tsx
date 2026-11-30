import { classesTom, infoStatus } from '../lib/tipos'

export function StatusBadge({ status }: { status: number | undefined }) {
  if (status === undefined) return <span className="text-xs text-texto-suave">…</span>
  const info = infoStatus[status]
  return (
    <span className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-medium ${classesTom[info.tom]}`}>
      {info.rotulo}
    </span>
  )
}
