import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import { usePapel } from '../../hooks/usePapel'
import { ConnectButton } from '../web3/ConnectButton'
import { AlternarTema } from './AlternarTema'
import { Logo } from './Logo'
import { estaAtivo, itensVisiveis } from './navegacao'

export function Cabecalho() {
  const { pathname } = useLocation()
  const { papel, conectado } = usePapel()
  const [menuAberto, setMenuAberto] = useState(false)
  const itens = itensVisiveis(papel, conectado)

  // Fecha o menu do celular ao navegar.
  useEffect(() => {
    setMenuAberto(false)
  }, [pathname])

  return (
    <header className="sticky top-0 z-40 border-b border-borda bg-superficie">
      {/* Altura fixa: o sublinhado do item ativo fica sempre colado na borda, qualquer que seja o logo. */}
      <div className="mx-auto flex h-18 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link to="/" aria-label="PharmaChain, página inicial" className="shrink-0 rounded-md">
          {/* O logo cresce com a tela, sem apertar o menu: 32 px no celular, 44 px em telas largas. */}
          <Logo className="h-8 sm:h-10 lg:h-9 xl:h-11" />
        </Link>

        <nav aria-label="Navegação principal" className="hidden h-full items-stretch gap-1 lg:flex">
          {itens.map((item) => {
            const ativo = estaAtivo(item, pathname)
            return (
              <Link
                key={item.para}
                to={item.para}
                aria-current={ativo ? 'page' : undefined}
                className={`relative flex items-center px-3 text-sm font-medium whitespace-nowrap transition-colors ${
                  ativo ? 'text-texto' : 'text-texto-suave hover:text-texto'
                }`}
              >
                {item.rotulo}
                {ativo && <span aria-hidden className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-turquesa" />}
              </Link>
            )
          })}
        </nav>

        <div className="flex items-center gap-2">
          <div className="hidden sm:block">
            <ConnectButton />
          </div>
          <AlternarTema />
          <button
            type="button"
            onClick={() => setMenuAberto((v) => !v)}
            aria-label={menuAberto ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={menuAberto}
            className="inline-flex size-10 items-center justify-center rounded-lg border border-borda text-texto lg:hidden"
          >
            {menuAberto ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
          </button>
        </div>
      </div>

      {menuAberto && (
        <div className="border-t border-borda px-4 py-4 lg:hidden">
          <nav aria-label="Navegação móvel" className="flex flex-col gap-1">
            {itens.map((item) => {
              const ativo = estaAtivo(item, pathname)
              return (
                <Link
                  key={item.para}
                  to={item.para}
                  aria-current={ativo ? 'page' : undefined}
                  className={`rounded-lg px-3 py-2.5 text-sm font-medium ${
                    ativo ? 'bg-destaque-suave text-texto' : 'text-texto-suave hover:bg-superficie-sutil'
                  }`}
                >
                  {item.rotulo}
                </Link>
              )
            })}
          </nav>
          <div className="mt-3 border-t border-borda pt-3 sm:hidden">
            <ConnectButton largura="total" menu="esquerda" />
          </div>
        </div>
      )}
    </header>
  )
}
