import { useConnection, useSwitchChain } from 'wagmi'
import { redeEsperada } from '../config'
import { traduzirErro } from '../lib/erros'

/** Avisa e oferece a troca quando a carteira está em outra rede (RNF08). */
export function NetworkBanner() {
  const { isConnected, chainId, chain } = useConnection()
  const trocar = useSwitchChain()

  if (!isConnected || chainId === redeEsperada.id) return null

  return (
    <div role="alert" className="border-b border-borda bg-alerta-suave">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
        <p>
          Sua carteira está na rede <strong>{chain?.name ?? `ID ${chainId}`}</strong>. O PharmaChain funciona na{' '}
          <strong>{redeEsperada.name}</strong>.
          {trocar.error && <span className="ml-2 text-perigo">{traduzirErro(trocar.error)}</span>}
        </p>
        <button
          type="button"
          disabled={trocar.isPending}
          onClick={() => trocar.mutate({ chainId: redeEsperada.id })}
          className="rounded-lg border border-alerta px-3 py-1.5 font-medium text-alerta hover:bg-superficie disabled:opacity-60"
        >
          {trocar.isPending ? 'Trocando…' : `Trocar para ${redeEsperada.name}`}
        </button>
      </div>
    </div>
  )
}
