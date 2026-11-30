import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react'

export const classeCampo =
  'w-full rounded-lg border border-borda bg-fundo px-3 py-2 text-sm outline-none focus:border-marca focus:ring-2 focus:ring-marca/20 disabled:opacity-60'

export function Campo({
  rotulo,
  ajuda,
  erro,
  children,
}: {
  rotulo: string
  ajuda?: ReactNode
  erro?: string
  children: ReactNode
}) {
  return (
    <label className="block space-y-1">
      <span className="text-sm font-medium">{rotulo}</span>
      {children}
      {erro ? (
        <span className="block text-xs text-perigo">{erro}</span>
      ) : (
        ajuda && <span className="block text-xs text-texto-suave">{ajuda}</span>
      )}
    </label>
  )
}

export function Entrada(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${classeCampo} ${props.className ?? ''}`} />
}

export function Selecao(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`${classeCampo} ${props.className ?? ''}`} />
}

type Variante = 'primario' | 'secundario' | 'perigo'

const variantes: Record<Variante, string> = {
  primario: 'bg-marca text-white hover:bg-marca-forte dark:text-fundo',
  secundario: 'border border-borda bg-superficie hover:border-marca',
  perigo: 'border border-perigo/50 text-perigo hover:bg-perigo-suave',
}

export function Botao({
  variante = 'primario',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variante?: Variante }) {
  return (
    <button
      type="button"
      {...props}
      className={`rounded-lg px-4 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50 ${variantes[variante]} ${className}`}
    />
  )
}

export function Cartao({ titulo, acao, children }: { titulo?: string; acao?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-borda bg-superficie p-5">
      {(titulo || acao) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          {titulo && <h2 className="font-semibold">{titulo}</h2>}
          {acao}
        </div>
      )}
      {children}
    </section>
  )
}

export function Titulo({ children, descricao }: { children: ReactNode; descricao?: ReactNode }) {
  return (
    <div className="mb-6 space-y-1">
      <h1 className="text-2xl font-bold tracking-tight">{children}</h1>
      {descricao && <p className="text-texto-suave">{descricao}</p>}
    </div>
  )
}

/** Tabela com rolagem horizontal própria, para não estourar a largura no celular. */
export function Tabela({ cabecalho, children }: { cabecalho: string[]; children: ReactNode }) {
  return (
    <div className="-mx-5 overflow-x-auto px-5">
      <table className="w-full min-w-[560px] text-left text-sm">
        <thead className="border-b border-borda text-xs uppercase tracking-wide text-texto-suave">
          <tr>
            {cabecalho.map((c) => (
              <th key={c} className="py-2 pr-3 font-medium">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-borda">{children}</tbody>
      </table>
    </div>
  )
}
