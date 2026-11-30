import logoHorizontal from '../../assets/logo-horizontal.svg'
import logoNegativa from '../../assets/logo-negativa.svg'
import simbolo from '../../assets/simbolo.svg'
import simboloNegativo from '../../assets/simbolo-negativo.svg'
import { useTema } from '../../hooks/useTema'

/*
 * Os arquivos em assets/ são os SVGs originais do guia de identidade, sem nenhuma alteração.
 * Por serem vetores, ficam nítidos em qualquer tamanho; aqui só escolhemos a versão que aparece
 * no fundo (a negativa tem traço branco) e a altura. Altura mínima do logo completo: 24 px.
 */

/** Assinatura horizontal: colorida em fundo claro, negativa (branco + turquesa) em fundo escuro. */
export function Logo({ negativa, className = 'h-10' }: { negativa?: boolean; className?: string }) {
  const { escuro } = useTema()
  const src = (negativa ?? escuro) ? logoNegativa : logoHorizontal
  return <img src={src} alt="PharmaChain" draggable={false} className={`w-auto max-w-none shrink-0 select-none ${className}`} />
}

/** Símbolo dos dois anéis: o isolado em fundo claro, o de anéis unidos (hexágonos brancos) em fundo escuro. */
export function Simbolo({ negativo, className = 'h-6' }: { negativo?: boolean; className?: string }) {
  const { escuro } = useTema()
  const src = (negativo ?? escuro) ? simboloNegativo : simbolo
  return <img src={src} alt="" aria-hidden draggable={false} className={`w-auto max-w-none shrink-0 select-none ${className}`} />
}
