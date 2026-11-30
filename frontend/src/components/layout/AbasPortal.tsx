import { NavLink } from 'react-router-dom'
import type { LucideIcon } from 'lucide-react'

/** Abas das sub-páginas de um portal (ex.: Nova receita | Minhas receitas). */
export function AbasPortal({ abas }: { abas: { para: string; rotulo: string; icone: LucideIcon }[] }) {
  return (
    // A linha de base é um "box-shadow" interno (não uma sombra visível): assim a aba ativa fica sobre ela
    // sem o deslocamento que forçava uma barra de rolagem vertical.
    <nav aria-label="Seções do portal" className="-mt-4 mb-8 flex gap-1 overflow-x-auto overflow-y-hidden shadow-[inset_0_-1px_0_var(--borda)]">
      {abas.map(({ para, rotulo, icone: Icone }) => (
        <NavLink
          key={para}
          to={para}
          end
          className={({ isActive }) =>
            `inline-flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium transition-colors ${
              isActive ? 'border-turquesa text-texto' : 'border-transparent text-texto-suave hover:text-texto'
            }`
          }
        >
          <Icone className="size-4" aria-hidden />
          {rotulo}
        </NavLink>
      ))}
    </nav>
  )
}
