import type { ReactNode } from 'react'

/** Tabela com rolagem horizontal própria, para não estourar a largura no celular. */
export function Tabela({ cabecalho, children }: { cabecalho: string[]; children: ReactNode }) {
  return (
    <div className="-mx-5 overflow-x-auto sm:-mx-6">
      <table className="w-full min-w-[600px] text-left text-sm">
        <thead>
          <tr className="border-y border-borda bg-superficie-sutil">
            {cabecalho.map((c, i) => (
              <th key={c || i} className="etiqueta px-3 whitespace-nowrap py-2.5 text-base font-normal text-texto-suave first:pl-5 last:pr-5 sm:first:pl-6 sm:last:pr-6">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-borda [&_td]:px-3 [&_td]:whitespace-nowrap [&_td]:py-3 [&_td:first-child]:pl-5 [&_td:last-child]:pr-5 sm:[&_td:first-child]:pl-6 sm:[&_td:last-child]:pr-6">
          {children}
        </tbody>
      </table>
    </div>
  )
}

export function Vazio({ children }: { children: ReactNode }) {
  return <p className="rounded-lg border border-dashed border-borda-forte px-4 py-8 text-center text-sm text-texto-suave">{children}</p>
}
