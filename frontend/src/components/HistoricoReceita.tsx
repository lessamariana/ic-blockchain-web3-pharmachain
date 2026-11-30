import type { Hex } from 'viem'
import { linkExplorer } from '../config'
import { useHistoricoReceita } from '../hooks/useEventos'
import { traduzirErro } from '../lib/erros'
import { dataHora, encurtar } from '../lib/formato'

const rotulos = { emitida: 'Emitida', dispensada: 'Dispensada', revogada: 'Revogada' } as const
const cores = { emitida: 'bg-marca', dispensada: 'bg-texto-suave', revogada: 'bg-perigo' } as const

/** Linha do tempo de uma receita, montada a partir dos eventos do contrato (RF13). */
export function HistoricoReceita({ id }: { id: Hex }) {
  const { data: eventos, isLoading, error } = useHistoricoReceita(id)

  if (isLoading) return <p className="text-sm text-texto-suave">Carregando histórico…</p>
  if (error) return <p className="text-sm text-perigo">{traduzirErro(error)}</p>
  if (!eventos?.length) return <p className="text-sm text-texto-suave">Nenhum evento encontrado.</p>

  return (
    <ol className="space-y-3">
      {eventos.map((e) => {
        const link = linkExplorer(`tx/${e.tx}`)
        return (
          <li key={e.tx + e.tipo + e.ordem} className="flex gap-3 text-sm">
            <span className={`mt-1.5 size-2.5 shrink-0 rounded-full ${cores[e.tipo]}`} aria-hidden />
            <div className="min-w-0">
              <p>
                <span className="font-medium">{rotulos[e.tipo]}</span>
                <span className="text-texto-suave"> · {dataHora(e.data)}</span>
              </p>
              <p className="text-texto-suave">
                {e.detalhe} · <span className="font-mono text-xs">{encurtar(e.ator)}</span>
                {link && (
                  <>
                    {' · '}
                    <a href={link} target="_blank" rel="noreferrer" className="text-marca underline">
                      ver transação
                    </a>
                  </>
                )}
              </p>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
