import type { ReactNode } from 'react'

/** Topo de cada página: etiqueta, título, descrição e um espaço à direita (carteira, ações). */
export function CabecalhoPagina({
  etiqueta,
  titulo,
  descricao,
  children,
}: {
  etiqueta?: string
  titulo: string
  descricao?: ReactNode
  children?: ReactNode
}) {
  return (
    <div className="mb-8 flex flex-col justify-between gap-4 border-b border-borda pb-6 sm:flex-row sm:items-end">
      <div className="min-w-0 space-y-1.5">
        {etiqueta && <p className="etiqueta text-lg text-destaque">{etiqueta}</p>}
        <h1 className="text-2xl font-semibold sm:text-3xl">{titulo}</h1>
        {descricao && <p className="text-base text-texto-suave">{descricao}</p>}
      </div>
      {children && <div className="shrink-0">{children}</div>}
    </div>
  )
}
