import type { Hex } from 'viem'
import { linkExplorer } from '../config'
import type { EstadoTx } from '../hooks/useTransacao'
import { encurtar } from '../lib/formato'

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
  const cor =
    estado === 'confirmada' ? 'text-marca-forte' : estado === 'falhou' ? 'text-perigo' : 'text-texto-suave'

  return (
    <div role="status" className={`space-y-1 text-sm ${cor}`}>
      <p className="font-medium">{erro ?? textos[estado]}</p>
      {hash && (
        <p className="font-mono text-xs text-texto-suave">
          Tx:{' '}
          {link ? (
            <a href={link} target="_blank" rel="noreferrer" className="underline">
              {encurtar(hash, 10, 8)}
            </a>
          ) : (
            encurtar(hash, 10, 8)
          )}
        </p>
      )}
    </div>
  )
}
