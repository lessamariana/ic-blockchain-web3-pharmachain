import type { ReactNode } from 'react'
import { CircleCheck, Info, OctagonExclamationPoint, TriangleExclamationPoint, type LucideIcon } from 'lucide-react'

export type TomAviso = 'info' | 'ok' | 'alerta' | 'perigo'

const estilos: Record<TomAviso, { caixa: string; icone: LucideIcon; cor: string }> = {
  info: { caixa: 'border-borda bg-superficie', icone: Info, cor: 'text-destaque' },
  ok: { caixa: 'border-ok/30 bg-ok-suave', icone: CircleCheck, cor: 'text-ok' },
  alerta: { caixa: 'border-alerta/30 bg-alerta-suave', icone: TriangleExclamationPoint, cor: 'text-alerta' },
  perigo: { caixa: 'border-perigo/30 bg-perigo-suave', icone: OctagonExclamationPoint, cor: 'text-perigo' },
}

/** Mensagem destacada com ícone. `centro` deixa o bloco estreito e centralizado (telas de acesso). */
export function Aviso({
  titulo,
  tom = 'info',
  centro = false,
  children,
}: {
  titulo: string
  tom?: TomAviso
  centro?: boolean
  children?: ReactNode
}) {
  const { caixa, icone: Icone, cor } = estilos[tom]
  return (
    <div role={tom === 'perigo' || tom === 'alerta' ? 'alert' : undefined} className={`rounded-xl border p-5 ${caixa} ${centro ? 'mx-auto max-w-lg' : ''}`}>
      <div className="flex gap-3">
        <Icone className={`mt-0.5 size-5 shrink-0 ${cor}`} aria-hidden />
        <div className="min-w-0 space-y-2">
          <h2 className="font-semibold">{titulo}</h2>
          {children && <div className="space-y-3 text-sm text-texto-suave">{children}</div>}
        </div>
      </div>
    </div>
  )
}
