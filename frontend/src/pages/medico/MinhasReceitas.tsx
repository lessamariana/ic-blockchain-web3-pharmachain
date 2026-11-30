import { useState } from 'react'
import { Ban, ChevronDown } from 'lucide-react'
import { useConnection, useReadContracts } from 'wagmi'
import type { Hex } from 'viem'
import { pharmaChain } from '../../contracts'
import { AbasPortal } from '../../components/layout/AbasPortal'
import { HistoricoReceita } from '../../components/receita/HistoricoReceita'
import { StatusBadge } from '../../components/receita/StatusBadge'
import { Botao, CabecalhoPagina, Cartao, LinkBotao, Pagina, Selecao, Tabela, Vazio } from '../../components/ui'
import { TxStatus } from '../../components/web3/TxStatus'
import { useReceitasDoMedico } from '../../hooks/useEventos'
import { useTransacao } from '../../hooks/useTransacao'
import { traduzirErro } from '../../lib/erros'
import { data, encurtar } from '../../lib/formato'
import { motivosRevogacao, nomeTipo, Status } from '../../lib/tipos'
import { abasMedico } from './abas'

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
    <Pagina>
      <CabecalhoPagina
        etiqueta="Prescrição digital"
        titulo="Portal do médico"
        descricao="Lista montada a partir dos eventos ReceitaEmitida da sua carteira."
      />
      <AbasPortal abas={abasMedico} />

      <Cartao
        titulo="Receitas emitidas"
        acao={receitas.data && <span className="text-sm text-texto-suave">{receitas.data.length} no total</span>}
      >
        {receitas.isLoading && <p className="text-sm text-texto-suave">Carregando…</p>}
        {receitas.error && <p className="text-sm text-perigo">{traduzirErro(receitas.error)}</p>}
        {receitas.data?.length === 0 && (
          <div className="space-y-4">
            <Vazio>Você ainda não emitiu receitas.</Vazio>
            <LinkBotao to="/medico/nova" variante="secundario">
              Emitir a primeira receita
            </LinkBotao>
          </div>
        )}
        {!!receitas.data?.length && (
          <Tabela cabecalho={['Receita', 'Tipo', 'Emitida', 'Validade', 'Dispensações', 'Status', '']}>
            {receitas.data.map((r, i) => {
              const status = leituras.data?.[i * 2]?.result as number | undefined
              const dados = leituras.data?.[i * 2 + 1]?.result as readonly unknown[] | undefined
              const dispensadas = dados ? Number(dados[5]) : undefined
              const s = status === undefined ? undefined : Number(status)
              const revogavel = s === Status.Ativa || s === Status.Expirada || s === Status.MedicoInativo
              return (
                <LinhaReceita
                  key={r.id}
                  id={r.id}
                  tipo={r.tipo}
                  emitidaEm={r.emitidaEm}
                  validade={r.validade}
                  dispensacoes={dispensadas === undefined ? '…' : `${dispensadas}/${r.maxDispensacoes}`}
                  status={s}
                  revogavel={revogavel}
                  aberta={aberta === r.id}
                  alternar={() => setAberta(aberta === r.id ? undefined : r.id)}
                />
              )
            })}
          </Tabela>
        )}
      </Cartao>
    </Pagina>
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
      <tr className={props.aberta ? 'bg-superficie-sutil' : undefined}>
        <td className="font-mono text-xs" title={props.id}>
          {encurtar(props.id, 10, 6)}
        </td>
        <td>{nomeTipo(props.tipo)}</td>
        <td className="whitespace-nowrap">{data(props.emitidaEm)}</td>
        <td className="whitespace-nowrap">{data(props.validade)}</td>
        <td className="tabular">{props.dispensacoes}</td>
        <td>
          <StatusBadge status={props.status} />
        </td>
        <td className="text-right">
          <button
            type="button"
            onClick={props.alternar}
            aria-expanded={props.aberta}
            className="inline-flex items-center gap-1 text-sm font-medium text-destaque hover:underline"
          >
            Detalhes
            <ChevronDown className={`size-4 transition-transform ${props.aberta ? 'rotate-180' : ''}`} aria-hidden />
          </button>
        </td>
      </tr>
      {props.aberta && (
        <tr className="bg-superficie-sutil">
          <td colSpan={7} className="pb-6">
            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <h3 className="etiqueta mb-3 text-lg text-texto-suave">Histórico</h3>
                <HistoricoReceita id={props.id} />
              </div>
              {props.revogavel && (
                <div className="space-y-3 rounded-lg border border-borda bg-superficie p-4">
                  <h3 className="font-semibold">Revogar receita</h3>
                  <p className="text-sm text-texto-suave">
                    Depois de revogada, a receita não pode mais ser dispensada. Não dá para desfazer.
                  </p>
                  <Selecao value={motivo} aria-label="Motivo da revogação" onChange={(e) => setMotivo(Number(e.target.value))}>
                    {motivosRevogacao.map((m, i) => (
                      <option key={m} value={i}>
                        {m}
                      </option>
                    ))}
                  </Selecao>
                  <Botao variante="perigo" disabled={tx.ocupado} onClick={() => void tx.executar('revogarReceita', [props.id, motivo])}>
                    <Ban aria-hidden />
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
