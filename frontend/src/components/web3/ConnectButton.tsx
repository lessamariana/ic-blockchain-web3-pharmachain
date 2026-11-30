import { useEffect, useId, useRef, useState } from 'react'
import { ChevronDown, FlaskConical, LogOut, Wallet } from 'lucide-react'
import { useConnect, useConnection, useConnectors, useDisconnect, type Connector } from 'wagmi'
import { redeEsperada } from '../../config'
import { usePapel } from '../../hooks/usePapel'
import { contasTeste, contasTesteAtivas } from '../../lib/contasTeste'
import { traduzirErro } from '../../lib/erros'
import { encurtar } from '../../lib/formato'
import { nomePapel, Papel } from '../../lib/papel'
import { classesBotao } from '../ui'

/**
 * Conexão da carteira. Com a MetaMask instalada (e sem contas de teste) é um botão direto;
 * em desenvolvimento local abre um menu com a MetaMask e as contas de teste do Hardhat.
 */
export function ConnectButton({
  largura = 'auto',
  menu = 'direita',
}: {
  largura?: 'auto' | 'total'
  /** Lado em que o menu abre, para não sair da tela. */
  menu?: 'direita' | 'esquerda'
}) {
  const { address, isConnected } = useConnection()
  const { papel } = usePapel()
  const connectors = useConnectors()
  const conectar = useConnect()
  const desconectar = useDisconnect()
  const [aberto, setAberto] = useState(false)
  const raiz = useRef<HTMLDivElement>(null)
  const idMenu = useId()

  useEffect(() => {
    if (!aberto) return
    const fechar = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !raiz.current?.contains(e.target as Node)) setAberto(false)
    }
    document.addEventListener('mousedown', fechar)
    document.addEventListener('keydown', fechar)
    return () => {
      document.removeEventListener('mousedown', fechar)
      document.removeEventListener('keydown', fechar)
    }
  }, [aberto])

  if (isConnected && address) {
    return (
      <div className="flex items-center gap-1">
        <div className="flex h-10 items-center gap-2 rounded-lg border border-borda bg-superficie-sutil pr-3 pl-2.5 text-sm" title={address}>
          <Wallet className="size-4 shrink-0 text-destaque" aria-hidden />
          {papel !== Papel.Nenhum && (
            <span className="etiqueta rounded bg-destaque-suave px-1.5 py-1 text-base whitespace-nowrap text-destaque">{nomePapel[papel]}</span>
          )}
          <span className="font-mono text-xs">{encurtar(address)}</span>
        </div>
        <button
          type="button"
          onClick={() => desconectar.mutate()}
          aria-label="Desconectar carteira"
          title="Desconectar"
          className="inline-flex size-10 items-center justify-center rounded-lg text-texto-suave hover:bg-superficie-sutil hover:text-texto"
        >
          <LogOut className="size-4" aria-hidden />
        </button>
      </div>
    )
  }

  const injetado = connectors.find((c) => c.type === 'injected')
  const conectoresTeste = connectors.filter((c) => c.type === 'mock')
  const temCarteira = typeof window !== 'undefined' && 'ethereum' in window
  const comTeste = contasTesteAtivas && conectoresTeste.length > 0
  const larguraTotal = largura === 'total' ? 'w-full' : ''

  function entrar(c: Connector, teste: boolean) {
    setAberto(false)
    conectar.mutate(teste ? { connector: c, chainId: redeEsperada.id } : { connector: c })
  }

  const erro = conectar.error && <span className="mt-1 block text-xs text-perigo">{traduzirErro(conectar.error)}</span>

  // Sem contas de teste: só a MetaMask, num botão direto.
  if (!comTeste) {
    return (
      <div className={larguraTotal}>
        {temCarteira ? (
          <button
            type="button"
            disabled={conectar.isPending || !injetado}
            onClick={() => injetado && entrar(injetado, false)}
            className={classesBotao('primario', 'sm', `h-10 whitespace-nowrap ${larguraTotal}`)}
          >
            <Wallet aria-hidden />
            {conectar.isPending ? 'Conectando…' : 'Conectar carteira'}
          </button>
        ) : (
          <a href="https://metamask.io/download/" target="_blank" rel="noreferrer" className={classesBotao('secundario', 'sm', `h-10 whitespace-nowrap ${larguraTotal}`)}>
            <Wallet aria-hidden />
            Instalar MetaMask
          </a>
        )}
        {erro}
      </div>
    )
  }

  return (
    <div ref={raiz} className={`relative ${larguraTotal}`}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={aberto}
        aria-controls={idMenu}
        disabled={conectar.isPending}
        onClick={() => setAberto((v) => !v)}
        className={classesBotao('primario', 'sm', `h-10 whitespace-nowrap ${larguraTotal}`)}
      >
        <Wallet aria-hidden />
        {conectar.isPending ? 'Conectando…' : 'Conectar'}
        <ChevronDown className={`transition-transform ${aberto ? 'rotate-180' : ''}`} aria-hidden />
      </button>
      {erro}

      {aberto && (
        <div
          id={idMenu}
          role="menu"
          className={`absolute z-50 mt-2 w-64 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-borda bg-superficie py-1.5 text-sm ${
            menu === 'direita' ? 'right-0' : 'left-0'
          }`}
        >
          {temCarteira && injetado ? (
            <button type="button" role="menuitem" onClick={() => entrar(injetado, false)} className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left hover:bg-superficie-sutil">
              <Wallet className="size-4 text-destaque" aria-hidden />
              <span className="font-medium">MetaMask</span>
            </button>
          ) : (
            <a href="https://metamask.io/download/" target="_blank" rel="noreferrer" role="menuitem" className="flex items-center gap-2.5 px-3.5 py-2.5 hover:bg-superficie-sutil">
              <Wallet className="size-4 text-destaque" aria-hidden />
              <span className="font-medium">Instalar MetaMask</span>
            </a>
          )}
          <div className="mt-1.5 border-t border-borda pt-1.5">
            <p className="etiqueta flex items-center gap-1.5 px-3.5 py-1.5 text-base text-texto-suave">
              <FlaskConical className="size-3.5" aria-hidden />
              Contas de teste (Hardhat)
            </p>
            {contasTeste.map((conta, i) => (
              <button
                key={conta.endereco}
                type="button"
                role="menuitem"
                onClick={() => conectoresTeste[i] && entrar(conectoresTeste[i], true)}
                className="flex w-full items-center justify-between gap-3 px-3.5 py-2 text-left hover:bg-superficie-sutil"
              >
                <span>{conta.papel}</span>
                <span className="font-mono text-xs text-texto-suave">{encurtar(conta.endereco)}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
