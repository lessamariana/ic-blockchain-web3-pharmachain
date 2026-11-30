import type { ReactNode } from 'react'

/** Contêiner padrão das páginas internas (largura máxima e respiro vertical). */
export function Pagina({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:py-12 ${className}`}>{children}</div>
}
