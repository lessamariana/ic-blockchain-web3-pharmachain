import { useConnection } from 'wagmi'
import { linkExplorer } from '../../config'
import { Cartao, Tabela, Titulo } from '../../components/ui'
import { useDispensacoesDaFarmacia } from '../../hooks/useEventos'
import { traduzirErro } from '../../lib/erros'
import { dataHora, encurtar } from '../../lib/formato'
import { nomeTipo } from '../../lib/tipos'

/** Dispensações registradas pela farmácia conectada (RF11). */
export function HistoricoFarmacia() {
  const { address } = useConnection()
  const { data: itens, isLoading, error } = useDispensacoesDaFarmacia(address)

  return (
    <div>
      <Titulo descricao="Lista montada a partir dos eventos ReceitaDispensada desta farmácia.">
        Histórico de dispensações
      </Titulo>
      <Cartao>
        {isLoading && <p className="text-sm text-texto-suave">Carregando…</p>}
        {error && <p className="text-sm text-perigo">{traduzirErro(error)}</p>}
        {itens?.length === 0 && <p className="text-sm text-texto-suave">Nenhuma dispensação registrada.</p>}
        {!!itens?.length && (
          <Tabela cabecalho={['Data', 'Receita', 'Tipo', 'Dispensação', 'Transação']}>
            {itens.map((d) => {
              const link = linkExplorer(`tx/${d.tx}`)
              return (
                <tr key={d.tx + d.id}>
                  <td className="py-2.5 pr-3">{dataHora(d.data)}</td>
                  <td className="py-2.5 pr-3 font-mono text-xs" title={d.id}>
                    {encurtar(d.id, 10, 6)}
                  </td>
                  <td className="py-2.5 pr-3">{nomeTipo(d.tipo)}</td>
                  <td className="py-2.5 pr-3">nº {d.numero}</td>
                  <td className="py-2.5 pr-3 font-mono text-xs">
                    {link ? (
                      <a href={link} target="_blank" rel="noreferrer" className="text-marca underline">
                        {encurtar(d.tx, 8, 6)}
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
    </div>
  )
}
