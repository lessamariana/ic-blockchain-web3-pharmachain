import { useState } from 'react'
import { useConnection, useReadContracts } from 'wagmi'
import type { Hex } from 'viem'
import { pharmaChain } from '../../contracts'
import { HistoricoReceita } from '../../components/HistoricoReceita'
import { StatusBadge } from '../../components/StatusBadge'
import { TxStatus } from '../../components/TxStatus'
import { Botao, Cartao, Selecao, Tabela, Titulo } from '../../components/ui'
import { useReceitasDoMedico } from '../../hooks/useEventos'
import { useTransacao } from '../../hooks/useTransacao'
import { traduzirErro } from '../../lib/erros'
import { data, encurtar } from '../../lib/formato'
import { motivosRevogacao, nomeTipo, Status } from '../../lib/tipos'

/** Receitas emitidas pelo médico conectado, com status e revogação (RF06, RF07). */
export function MinhasReceitas() {
  const { address } = useConnection()
  const receitas = useReceitasDoMedico(address)
  const [aberta, setAberta] = useState<Hex>()

  const leituras = useReadContracts({
    contracts: (receitas.data ?? []).flatMap((r) => [
      { ...pharmaChain, address: pharmaChain.address!, functionName: 'statusReceita' as const, args: [r.id] as const },
      { ...pharmaChain, address: pharmaChain.address!, functionName: 'dadosReceita' as const, args: [r.id] as const },
    ]),
    query: { enabled: !!receitas.data?.length },
  })

  return (
    <div>
      <Titulo descricao="Lista montada a partir dos eventos ReceitaEmitida da sua carteira.">Minhas receitas</Titulo>
      <Cartao>
        {receitas.isLoading && <p className="text-sm text-texto-suave">Carregando…</p>}
        {receitas.error && <p className="text-sm text-perigo">{traduzirErro(receitas.error)}</p>}
        {receitas.data?.length === 0 && <p className="text-sm text-texto-suave">Você ainda não emitiu receitas.</p>}
        {!!receitas.data?.length && (
          <Tabela cabecalho={['Receita', 'Tipo', 'Emitida', 'Validade', 'Dispensações', 'Status', '']}>
            {receitas.data.map((r, i) => {
              const status = leituras.data?.[i * 2]?.result as number | undefined
              const dados = leituras.data?.[i * 2 + 1]?.result as readonly unknown[] | undefined
              const dispensadas = dados ? Number(dados[5]) : undefined
              const revogavel = status === Status.Ativa || status === Status.Expirada || status === Status.MedicoInativo
              return (
                <LinhaReceita
                  key={r.id}
                  id={r.id}
                  tipo={r.tipo}
                  emitidaEm={r.emitidaEm}
                  validade={r.validade}
                  dispensacoes={dispensadas === undefined ? '…' : `${dispensadas}/${r.maxDispensacoes}`}
                  status={status === undefined ? undefined : Number(status)}
                  revogavel={revogavel}
                  aberta={aberta === r.id}
                  alternar={() => setAberta(aberta === r.id ? undefined : r.id)}
                />
              )
            })}
          </Tabela>
        )}
      </Cartao>
    </div>
  )
}

function LinhaReceita(props: {
  id: Hex
  tipo: number
  emitidaEm: number
  validade: number
  dispensacoes: string
  status: number | undefined
  revogavel: boolean
  aberta: boolean
  alternar: () => void
}) {
  const tx = useTransacao()
  const [motivo, setMotivo] = useState(0)

  return (
    <>
      <tr>
        <td className="py-2.5 pr-3 font-mono text-xs" title={props.id}>
          {encurtar(props.id, 10, 6)}
        </td>
        <td className="py-2.5 pr-3">{nomeTipo(props.tipo)}</td>
        <td className="py-2.5 pr-3">{data(props.emitidaEm)}</td>
        <td className="py-2.5 pr-3">{data(props.validade)}</td>
        <td className="py-2.5 pr-3">{props.dispensacoes}</td>
        <td className="py-2.5 pr-3">
          <StatusBadge status={props.status} />
        </td>
        <td className="py-2.5 text-right">
          <button type="button" onClick={props.alternar} className="text-sm text-marca hover:underline">
            {props.aberta ? 'Fechar' : 'Detalhes'}
          </button>
        </td>
      </tr>
      {props.aberta && (
        <tr>
          <td colSpan={7} className="bg-fundo/60 px-3 py-4">
            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <h3 className="mb-2 text-sm font-semibold">Histórico</h3>
                <HistoricoReceita id={props.id} />
              </div>
              {props.revogavel && (
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold">Revogar receita</h3>
                  <p className="text-sm text-texto-suave">
                    Depois de revogada, a receita não pode mais ser dispensada. Esta ação não pode ser desfeita.
                  </p>
                  <Selecao value={motivo} onChange={(e) => setMotivo(Number(e.target.value))}>
                    {motivosRevogacao.map((m, i) => (
                      <option key={m} value={i}>
                        {m}
                      </option>
                    ))}
                  </Selecao>
                  <Botao
                    variante="perigo"
                    disabled={tx.ocupado}
                    onClick={() => void tx.executar('revogarReceita', [props.id, motivo])}
                  >
                    {tx.ocupado ? 'Revogando…' : 'Revogar'}
                  </Botao>
                  <TxStatus estado={tx.estado} hash={tx.hash} erro={tx.erro} />
                </div>
              )}
            </div>
          </td>
        </tr>
      )}
    </>
  )
}
