import { Ban, ExternalLink, FilePlus, PackageCheck } from 'lucide-react'
import type { Hex } from 'viem'
import { linkExplorer } from '../../config'
import { useHistoricoReceita } from '../../hooks/useEventos'
import { traduzirErro } from '../../lib/erros'
import { dataHora, encurtar } from '../../lib/formato'

const config = {
  emitida: { rotulo: 'Emitida', icone: FilePlus, cor: 'bg-destaque-suave text-destaque' },
  dispensada: { rotulo: 'Dispensada', icone: PackageCheck, cor: 'bg-ok-suave text-ok' },
  revogada: { rotulo: 'Revogada', icone: Ban, cor: 'bg-perigo-suave text-perigo' },
} as const

/** Linha do tempo de uma receita, montada a partir dos eventos do contrato (RF13). */
export function HistoricoReceita({ id }: { id: Hex }) {
  const { data: eventos, isLoading, error } = useHistoricoReceita(id)

  if (isLoading) return <p className="text-sm text-texto-suave">Carregando histórico…</p>
  if (error) return <p className="text-sm text-perigo">{traduzirErro(error)}</p>
  if (!eventos?.length) return <p className="text-sm text-texto-suave">Nenhum evento encontrado.</p>

  return (
    <ol className="relative space-y-5 before:absolute before:top-2 before:bottom-2 before:left-[15px] before:w-px before:bg-borda">
      {eventos.map((e) => {
        const { rotulo, icone: Icone, cor } = config[e.tipo]
        const link = linkExplorer(`tx/${e.tx}`)
        return (
          <li key={e.tx + e.tipo + e.ordem} className="relative flex gap-3 text-sm">
            <span className={`relative grid size-8 shrink-0 place-items-center rounded-full ${cor}`}>
              <Icone className="size-4" aria-hidden />
            </span>
            <div className="min-w-0 pt-1">
              <p>
                <span className="font-medium">{rotulo}</span>
                <span className="text-texto-suave"> · {dataHora(e.data)}</span>
              </p>
              <p className="mt-0.5 text-texto-suave">
                {e.detalhe} · <span className="font-mono text-xs">{encurtar(e.ator)}</span>
              </p>
              {link && (
                <a href={link} target="_blank" rel="noreferrer" className="mt-0.5 inline-flex items-center gap-1 text-xs text-destaque hover:underline">
                  Ver transação <ExternalLink className="size-3" aria-hidden />
                </a>
              )}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
