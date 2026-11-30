import type { ReactNode } from 'react'

const estilos = {
  info: 'border-borda bg-superficie',
  alerta: 'border-alerta/40 bg-alerta-suave',
  perigo: 'border-perigo/40 bg-perigo-suave',
} as const

export function Aviso({
  titulo,
  tipo = 'info',
  children,
}: {
  titulo: string
  tipo?: keyof typeof estilos
  children?: ReactNode
}) {
  return (
    <div className={`mx-auto max-w-xl rounded-xl border p-6 ${estilos[tipo]}`}>
      <h2 className="text-lg font-semibold">{titulo}</h2>
      {children && <div className="mt-2 space-y-3 text-texto-suave">{children}</div>}
    </div>
  )
}
