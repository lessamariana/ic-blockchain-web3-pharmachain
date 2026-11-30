import type { ReactNode } from 'react'

/** Superfície padrão: borda fina, cantos arredondados e nenhuma sombra. */
export function Cartao({
  titulo,
  descricao,
  acao,
  className = '',
  children,
}: {
  titulo?: ReactNode
  descricao?: ReactNode
  acao?: ReactNode
  className?: string
  children: ReactNode
}) {
  return (
    <section className={`rounded-xl border border-borda bg-superficie p-5 sm:p-6 ${className}`}>
      {(titulo || acao) && (
        <header className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            {titulo && <h2 className="text-base font-semibold sm:text-lg">{titulo}</h2>}
            {descricao && <p className="text-sm text-texto-suave">{descricao}</p>}
          </div>
          {acao}
        </header>
      )}
      {children}
    </section>
  )
}
