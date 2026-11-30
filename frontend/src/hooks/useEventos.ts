import { useQuery } from '@tanstack/react-query'
import { usePublicClient } from 'wagmi'
import type { Address, Hex, PublicClient } from 'viem'
import { blocoInicial, redeEsperada } from '../config'
import { pharmaChain, pharmaChainAbi } from '../contracts'
import { motivosRevogacao } from '../lib/tipos'

/** Busca os timestamps dos blocos (um pedido por bloco distinto). */
async function datasDosBlocos(cliente: PublicClient, blocos: bigint[]): Promise<Map<bigint, number>> {
  const unicos = [...new Set(blocos)]
  const datas = await Promise.all(unicos.map((b) => cliente.getBlock({ blockNumber: b })))
  return new Map(datas.map((b) => [b.number, Number(b.timestamp)]))
}

function useCliente() {
  return usePublicClient({ chainId: redeEsperada.id })
}

const base = () => ({ address: pharmaChain.address!, abi: pharmaChainAbi, fromBlock: blocoInicial })

export type EventoReceita = {
  tipo: 'emitida' | 'dispensada' | 'revogada'
  data: number
  tx: Hex
  bloco: bigint
  ator: Address
  detalhe: string
  ordem: number
}

/** Histórico completo de uma receita a partir dos eventos (RF13). */
export function useHistoricoReceita(id: Hex | undefined) {
  const cliente = useCliente()
  return useQuery({
    queryKey: ['historico', id],
    enabled: !!cliente && !!id && !!pharmaChain.address,
    queryFn: async (): Promise<EventoReceita[]> => {
      const c = cliente!
      const [emitidas, dispensadas, revogadas] = await Promise.all([
        c.getContractEvents({ ...base(), eventName: 'ReceitaEmitida', args: { id } }),
        c.getContractEvents({ ...base(), eventName: 'ReceitaDispensada', args: { id } }),
        c.getContractEvents({ ...base(), eventName: 'ReceitaRevogada', args: { id } }),
      ])
      const todos = [...emitidas, ...dispensadas, ...revogadas]
      const datas = await datasDosBlocos(c, todos.map((l) => l.blockNumber))
      const eventos: EventoReceita[] = [
        ...emitidas.map((l) => ({
          tipo: 'emitida' as const,
          ator: l.args.medico!,
          detalhe: `Até ${l.args.maxDispensacoes} dispensação(ões)`,
          l,
        })),
        ...dispensadas.map((l) => ({
          tipo: 'dispensada' as const,
          ator: l.args.farmacia!,
          detalhe: `Dispensação nº ${l.args.numero}`,
          l,
        })),
        ...revogadas.map((l) => ({
          tipo: 'revogada' as const,
          ator: l.args.medico!,
          detalhe: motivosRevogacao[Number(l.args.motivo)] ?? `Motivo ${l.args.motivo}`,
          l,
        })),
      ].map(({ l, ...e }) => ({
        ...e,
        tx: l.transactionHash,
        bloco: l.blockNumber,
        data: datas.get(l.blockNumber) ?? 0,
        ordem: Number(l.blockNumber) * 10000 + l.logIndex,
      }))
      return eventos.sort((a, b) => a.ordem - b.ordem)
    },
  })
}

/** Receitas emitidas por um médico (RF06). */
export function useReceitasDoMedico(medico: Address | undefined) {
  const cliente = useCliente()
  return useQuery({
    queryKey: ['receitasMedico', medico],
    enabled: !!cliente && !!medico && !!pharmaChain.address,
    queryFn: async () => {
      const c = cliente!
      const logs = await c.getContractEvents({ ...base(), eventName: 'ReceitaEmitida', args: { medico } })
      const datas = await datasDosBlocos(c, logs.map((l) => l.blockNumber))
      return logs
        .map((l) => ({
          id: l.args.id!,
          tipo: Number(l.args.tipo),
          validade: Number(l.args.validade),
          maxDispensacoes: Number(l.args.maxDispensacoes),
          emitidaEm: datas.get(l.blockNumber) ?? 0,
          tx: l.transactionHash,
        }))
        .reverse()
    },
  })
}

/** Dispensações feitas por uma farmácia (RF11). */
export function useDispensacoesDaFarmacia(farmacia: Address | undefined) {
  const cliente = useCliente()
  return useQuery({
    queryKey: ['dispensacoesFarmacia', farmacia],
    enabled: !!cliente && !!farmacia && !!pharmaChain.address,
    queryFn: async () => {
      const c = cliente!
      const logs = await c.getContractEvents({ ...base(), eventName: 'ReceitaDispensada', args: { farmacia } })
      const datas = await datasDosBlocos(c, logs.map((l) => l.blockNumber))
      return logs
        .map((l) => ({
          id: l.args.id!,
          tipo: Number(l.args.tipo),
          numero: Number(l.args.numero),
          data: datas.get(l.blockNumber) ?? 0,
          tx: l.transactionHash,
        }))
        .reverse()
    },
  })
}

/** Números gerais da rede para a página inicial, contados a partir dos eventos. */
export function useEstatisticas() {
  const cliente = useCliente()
  return useQuery({
    queryKey: ['estatisticas'],
    enabled: !!cliente && !!pharmaChain.address,
    queryFn: async () => {
      const c = cliente!
      const [emitidas, dispensadas, revogadas] = await Promise.all([
        c.getContractEvents({ ...base(), eventName: 'ReceitaEmitida' }),
        c.getContractEvents({ ...base(), eventName: 'ReceitaDispensada' }),
        c.getContractEvents({ ...base(), eventName: 'ReceitaRevogada' }),
      ])
      return { emitidas: emitidas.length, dispensacoes: dispensadas.length, revogadas: revogadas.length }
    },
  })
}

/** Endereços que já foram cadastrados como médico ou farmácia (o estado atual vem do contrato). */
export function useEnderecosCadastrados(evento: 'MedicoAtualizado' | 'FarmaciaAtualizada') {
  const cliente = useCliente()
  return useQuery({
    queryKey: ['cadastrados', evento],
    enabled: !!cliente && !!pharmaChain.address,
    queryFn: async (): Promise<Address[]> => {
      const logs = await cliente!.getContractEvents({ ...base(), eventName: evento })
      const enderecos = logs.map((l) =>
        'medico' in l.args ? l.args.medico! : (l.args as { farmacia: Address }).farmacia,
      )
      return [...new Set(enderecos)]
    },
  })
}
