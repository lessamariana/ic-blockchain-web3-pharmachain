import { ExternalLink } from 'lucide-react'
import { useConnection } from 'wagmi'
import { linkExplorer } from '../../config'
import { AbasPortal } from '../../components/layout/AbasPortal'
import { CabecalhoPagina, Cartao, Pagina, Tabela, Vazio } from '../../components/ui'
import { useDispensacoesDaFarmacia } from '../../hooks/useEventos'
import { traduzirErro } from '../../lib/erros'
import { dataHora, encurtar } from '../../lib/formato'
import { nomeTipo } from '../../lib/tipos'
import { abasFarmacia } from './abas'

/** Dispensações registradas pela farmácia conectada (RF11). */
export function HistoricoFarmacia() {
  const { address } = useConnection()
  const { data: itens, isLoading, error } = useDispensacoesDaFarmacia(address)

  return (
    <Pagina>
      <CabecalhoPagina
        etiqueta="Atendimento no balcão"
        titulo="Portal da farmácia"
        descricao="Lista montada a partir dos eventos ReceitaDispensada desta carteira."
      />
      <AbasPortal abas={abasFarmacia} />

      <Cartao titulo="Dispensações registradas" acao={itens && <span className="text-sm text-texto-suave">{itens.length} no total</span>}>
        {isLoading && <p className="text-sm text-texto-suave">Carregando…</p>}
        {error && <p className="text-sm text-perigo">{traduzirErro(error)}</p>}
        {itens?.length === 0 && <Vazio>Nenhuma dispensação registrada por esta farmácia.</Vazio>}
        {!!itens?.length && (
          <Tabela cabecalho={['Data', 'Receita', 'Tipo', 'Dispensação', 'Transação']}>
            {itens.map((d) => {
              const link = linkExplorer(`tx/${d.tx}`)
              return (
                <tr key={d.tx + d.id}>
                  <td className="whitespace-nowrap">{dataHora(d.data)}</td>
                  <td className="font-mono text-xs" title={d.id}>
                    {encurtar(d.id, 10, 6)}
                  </td>
                  <td>{nomeTipo(d.tipo)}</td>
                  <td className="tabular">nº {d.numero}</td>
                  <td className="font-mono text-xs">
                    {link ? (
                      <a href={link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-destaque hover:underline">
                        {encurtar(d.tx, 8, 6)}
                        <ExternalLink className="size-3" aria-hidden />
                      </a>
                    ) : (
                      encurtar(d.tx, 8, 6)
                    )}
                  </td>
                </tr>
              )
            })}
          </Tabela>
        )}
      </Cartao>
    </Pagina>
  )
}
