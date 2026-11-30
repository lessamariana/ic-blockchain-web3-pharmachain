import { useConnect, useConnection, useConnectors, useDisconnect } from 'wagmi'
import { redeEsperada } from '../config'
import { contasTeste, contasTesteAtivas } from '../lib/contasTeste'
import { traduzirErro } from '../lib/erros'
import { encurtar } from '../lib/formato'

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

  const injetado = connectors.find((c) => c.type === 'injected')
  const conectoresTeste = connectors.filter((c) => c.type === 'mock')
  const temCarteira = typeof window !== 'undefined' && 'ethereum' in window

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex flex-wrap items-center justify-end gap-2">
        {contasTesteAtivas && conectoresTeste.length > 0 && (
          <select
            aria-label="Entrar com uma conta de teste"
            value=""
            disabled={conectar.isPending}
            onChange={(e) => {
              const c = conectoresTeste[Number(e.target.value)]
              if (c) conectar.mutate({ connector: c, chainId: redeEsperada.id })
            }}
            className="rounded-lg border border-dashed border-borda bg-superficie px-2 py-2 text-sm text-texto-suave"
          >
            <option value="" disabled>
              Conta de teste…
            </option>
            {contasTeste.map((c, i) => (
              <option key={c.endereco} value={i}>
                {c.papel} ({encurtar(c.endereco)})
              </option>
            ))}
          </select>
        )}
        {temCarteira ? (
          <button
            type="button"
            disabled={conectar.isPending || !injetado}
            onClick={() => injetado && conectar.mutate({ connector: injetado })}
            className="rounded-lg bg-marca px-4 py-2 text-sm font-medium text-white hover:bg-marca-forte disabled:opacity-60 dark:text-fundo"
          >
            {conectar.isPending ? 'Conectando…' : 'Conectar carteira'}
          </button>
        ) : (
          <a
            href="https://metamask.io/download/"
            target="_blank"
            rel="noreferrer"
            className="rounded-lg border border-marca px-4 py-2 text-sm font-medium text-marca hover:bg-marca-suave"
          >
            Instalar MetaMask
          </a>
        )}
      </div>
      {conectar.error && <span className="text-xs text-perigo">{traduzirErro(conectar.error)}</span>}
    </div>
  )
}
