import { TriangleExclamationPoint } from 'lucide-react'
import { useConnection, useSwitchChain } from 'wagmi'
import { redeEsperada } from '../../config'
import { traduzirErro } from '../../lib/erros'
import { classesBotao } from '../ui'

/** Avisa e oferece a troca quando a carteira está em outra rede (RNF08). */
export function NetworkBanner() {
  const { isConnected, chainId, chain } = useConnection()
  const trocar = useSwitchChain()

  if (!isConnected || chainId === redeEsperada.id) return null

  return (
    <div role="alert" className="border-b border-alerta/30 bg-alerta-suave">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm sm:px-6">
        <p className="flex items-start gap-2">
          <TriangleExclamationPoint className="mt-0.5 size-4 shrink-0 text-alerta" aria-hidden />
          <span>
            Sua carteira está na rede <strong>{chain?.name ?? `ID ${chainId}`}</strong>. O PharmaChain funciona na{' '}
            <strong>{redeEsperada.name}</strong>.
            {trocar.error && <span className="ml-2 text-perigo">{traduzirErro(trocar.error)}</span>}
          </span>
        </p>
        <button
          type="button"
          disabled={trocar.isPending}
          onClick={() => trocar.mutate({ chainId: redeEsperada.id })}
          className={classesBotao('secundario', 'sm')}
        >
          {trocar.isPending ? 'Trocando…' : `Trocar para ${redeEsperada.name}`}
        </button>
      </div>
    </div>
  )
}
