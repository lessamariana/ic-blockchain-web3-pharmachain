import { useConnect, useConnection, useConnectors, useDisconnect } from 'wagmi'
import { traduzirErro } from '../lib/erros'

function encurtar(endereco: string) {
  return `${endereco.slice(0, 6)}…${endereco.slice(-4)}`
}

export function ConnectButton() {
  const { address, isConnected } = useConnection()
  const connectors = useConnectors()
  const conectar = useConnect()
  const desconectar = useDisconnect()

  if (isConnected && address) {
    return (
      <div className="flex items-center gap-2">
        <span
          className="rounded-full border border-borda bg-superficie px-3 py-1.5 font-mono text-sm"
          title={address}
        >
          {encurtar(address)}
        </span>
        <button
          type="button"
          onClick={() => desconectar.mutate()}
          className="rounded-lg px-3 py-1.5 text-sm text-texto-suave hover:bg-marca-suave hover:text-texto"
        >
          Sair
        </button>
      </div>
    )
  }

  const injetado = connectors[0]
  const temCarteira = typeof window !== 'undefined' && 'ethereum' in window

  if (!temCarteira) {
    return (
      <a
        href="https://metamask.io/download/"
        target="_blank"
        rel="noreferrer"
        className="rounded-lg border border-marca px-4 py-2 text-sm font-medium text-marca hover:bg-marca-suave"
      >
        Instalar MetaMask
      </a>
    )
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        disabled={conectar.isPending || !injetado}
        onClick={() => injetado && conectar.mutate({ connector: injetado })}
        className="rounded-lg bg-marca px-4 py-2 text-sm font-medium text-white hover:bg-marca-forte disabled:opacity-60 dark:text-fundo"
      >
        {conectar.isPending ? 'Conectando…' : 'Conectar carteira'}
      </button>
      {conectar.error && <span className="text-xs text-perigo">{traduzirErro(conectar.error)}</span>}
    </div>
  )
}
