import { CircleCheck, CircleExclamationPoint, ExternalLink, LoaderCircle } from 'lucide-react'
import type { Hex } from 'viem'
import { linkExplorer } from '../../config'
import type { EstadoTx } from '../../hooks/useTransacao'
import { encurtar } from '../../lib/formato'

const textos: Record<EstadoTx, string> = {
  ocioso: '',
  simulando: 'Conferindo a transação…',
  assinando: 'Aguardando a assinatura na carteira…',
  pendente: 'Transação enviada. Aguardando confirmação…',
  confirmada: 'Transação confirmada.',
  falhou: 'A transação falhou.',
}

/** Estados da transação, com link para o explorer quando a rede tiver um. */
export function TxStatus({ estado, hash, erro }: { estado: EstadoTx; hash?: Hex; erro?: string }) {
  if (estado === 'ocioso') return null
  const link = hash ? linkExplorer(`tx/${hash}`) : undefined
  const Icone = estado === 'confirmada' ? CircleCheck : estado === 'falhou' ? CircleExclamationPoint : LoaderCircle
  const cor = estado === 'confirmada' ? 'text-ok' : estado === 'falhou' ? 'text-perigo' : 'text-texto-suave'

  return (
    <div role="status" className={`flex items-start gap-2 text-sm ${cor}`}>
      <Icone className={`mt-0.5 size-4 shrink-0 ${estado === 'confirmada' || estado === 'falhou' ? '' : 'animate-spin'}`} aria-hidden />
      <div className="min-w-0 space-y-0.5">
        <p className="font-medium">{erro ?? textos[estado]}</p>
        {hash && (
          <p className="font-mono text-xs text-texto-suave">
            {link ? (
              <a href={link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline underline-offset-2 hover:text-destaque">
                {encurtar(hash, 10, 8)}
                <ExternalLink className="size-3" aria-hidden />
              </a>
            ) : (
              <>Tx {encurtar(hash, 10, 8)}</>
            )}
          </p>
        )}
      </div>
    </div>
  )
}
