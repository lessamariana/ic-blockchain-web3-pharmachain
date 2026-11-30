import type { ButtonHTMLAttributes } from 'react'
import { Link, type LinkProps } from 'react-router-dom'

export type Variante = 'primario' | 'secundario' | 'perigo' | 'fantasma'
type Tamanho = 'md' | 'sm'

const variantes: Record<Variante, string> = {
  primario: 'border border-primario bg-primario text-primario-texto hover:border-primario-hover hover:bg-primario-hover',
  secundario: 'border border-borda-forte bg-superficie text-texto hover:border-primario hover:bg-superficie-sutil',
  perigo: 'border border-perigo/60 bg-superficie text-perigo hover:bg-perigo-suave',
  fantasma: 'border border-transparent text-texto-suave hover:bg-superficie-sutil hover:text-texto',
}

/**
 * Desativado sem transparência: fundo neutro e texto com contraste AA nos dois temas,
 * para o botão continuar legível e claramente indisponível.
 */
const desativado =
  'disabled:cursor-not-allowed disabled:border-borda-forte disabled:bg-desativado disabled:text-desativado-texto disabled:hover:bg-desativado'

const tamanhos: Record<Tamanho, string> = {
  md: 'min-h-11 px-5 text-base',
  sm: 'min-h-10 px-3.5 text-sm',
}

export function classesBotao(variante: Variante = 'primario', tamanho: Tamanho = 'md', extra = '') {
  return `inline-flex items-center justify-center gap-2 rounded-lg font-medium whitespace-nowrap transition-colors [&_svg]:size-4 [&_svg]:shrink-0 ${variantes[variante]} ${desativado} ${tamanhos[tamanho]} ${extra}`
}

type PropsBotao = ButtonHTMLAttributes<HTMLButtonElement> & { variante?: Variante; tamanho?: Tamanho }

export function Botao({ variante, tamanho, className = '', ...props }: PropsBotao) {
  return <button type="button" {...props} className={classesBotao(variante, tamanho, className)} />
}

/** Link de navegação com aparência de botão. */
export function LinkBotao({
  variante,
  tamanho,
  className = '',
  ...props
}: LinkProps & { variante?: Variante; tamanho?: Tamanho }) {
  return <Link {...props} className={classesBotao(variante, tamanho, className)} />
}
