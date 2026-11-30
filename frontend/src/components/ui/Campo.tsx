import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'
import { ChevronDown } from 'lucide-react'

export const classeCampo =
  'w-full rounded-lg border border-borda-forte bg-superficie px-3.5 py-2.5 text-base text-texto placeholder:text-texto-suave/80 outline-none transition-colors focus:border-anel focus:ring-2 focus:ring-anel/25 disabled:cursor-not-allowed disabled:bg-desativado disabled:text-desativado-texto aria-invalid:border-perigo'

/** Rótulo, controle e mensagem de ajuda ou erro. */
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
    <label className="block space-y-1.5">
      <span className="text-sm font-medium">{rotulo}</span>
      {children}
      {erro ? (
        <span className="block text-sm text-perigo">{erro}</span>
      ) : (
        ajuda && <span className="block text-sm text-texto-suave">{ajuda}</span>
      )}
    </label>
  )
}

export function Entrada({ className = '', ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${classeCampo} ${className}`} />
}

/** Seleção com a seta própria, centralizada e com o mesmo respiro da borda direita em todos os navegadores. */
export function Selecao({ className = '', ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select {...props} className={`${classeCampo} cursor-pointer appearance-none pr-11 ${className}`} />
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-texto-suave"
      />
    </div>
  )
}

export function AreaTexto({ className = '', ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`${classeCampo} ${className}`} />
}

export function Marcador({
  children,
  className = '',
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { children: ReactNode }) {
  return (
    <label className={`flex cursor-pointer items-start gap-2.5 ${className}`}>
      <input type="checkbox" {...props} className="mt-1 size-4 shrink-0 accent-[var(--primario)]" />
      <span>{children}</span>
    </label>
  )
}
