import { NavLink, Outlet } from 'react-router-dom'
import { usePapel } from '../hooks/usePapel'
import { nomePapel, Papel } from '../lib/papel'
import { ConnectButton } from './ConnectButton'
import { NetworkBanner } from './NetworkBanner'

const linksPorPapel: Record<Papel, { para: string; rotulo: string }[]> = {
  [Papel.Nenhum]: [],
  [Papel.Admin]: [{ para: '/admin', rotulo: 'Administração' }],
  [Papel.Medico]: [
    { para: '/medico/nova', rotulo: 'Nova receita' },
    { para: '/medico/receitas', rotulo: 'Minhas receitas' },
  ],
  [Papel.Farmacia]: [
    { para: '/farmacia/verificar', rotulo: 'Verificar e dispensar' },
    { para: '/farmacia/historico', rotulo: 'Histórico' },
  ],
}

function classeLink({ isActive }: { isActive: boolean }) {
  return `rounded-lg px-3 py-1.5 text-sm ${
    isActive ? 'bg-marca-suave font-medium text-marca-forte' : 'text-texto-suave hover:text-texto'
  }`
}

export function Layout() {
  const { papel, conectado } = usePapel()
  const links = [...linksPorPapel[papel], { para: '/verificar', rotulo: 'Verificar receita' }]

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-borda bg-superficie">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <NavLink to="/" className="flex items-center gap-2 text-lg font-semibold">
            <span
              aria-hidden
              className="grid size-8 place-items-center rounded-lg bg-marca text-white dark:text-fundo"
            >
              ℞
            </span>
            PharmaChain
          </NavLink>
          <div className="flex items-center gap-3">
            {conectado && papel !== Papel.Nenhum && (
              <span className="rounded-full bg-marca-suave px-2.5 py-1 text-xs font-medium text-marca-forte">
                {nomePapel[papel]}
              </span>
            )}
            <ConnectButton />
          </div>
        </div>
        <nav className="mx-auto flex max-w-5xl flex-wrap gap-1 px-4 pb-2">
          {links.map((l) => (
            <NavLink key={l.para} to={l.para} className={classeLink}>
              {l.rotulo}
            </NavLink>
          ))}
        </nav>
      </header>

      <NetworkBanner />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <Outlet />
      </main>

      <footer className="border-t border-borda py-4 text-center text-xs text-texto-suave">
        PharmaChain · IC UFAL · Blockchain e Web3 2026.2
      </footer>
    </div>
  )
}
