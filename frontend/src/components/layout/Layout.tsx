import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { NetworkBanner } from '../web3/NetworkBanner'
import { Cabecalho } from './Cabecalho'
import { Rodape } from './Rodape'

export function Layout() {
  const { pathname } = useLocation()

  // Cada página nova começa do topo.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-primario focus:px-4 focus:py-2 focus:text-sm focus:text-primario-texto"
      >
        Pular para o conteúdo
      </a>
      <Cabecalho />
      <NetworkBanner />
      <main id="conteudo" className="flex-1">
        <Outlet />
      </main>
      <Rodape />
    </div>
  )
}
