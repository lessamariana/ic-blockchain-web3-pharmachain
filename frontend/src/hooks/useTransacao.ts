import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useConnection, usePublicClient, useWriteContract } from 'wagmi'
import type { ContractFunctionArgs, ContractFunctionName, Hex, TransactionReceipt } from 'viem'
import { pharmaChain, pharmaChainAbi } from '../contracts'
import { redeEsperada } from '../config'
import { traduzirErro } from '../lib/erros'

type Abi = typeof pharmaChainAbi
type Escrita = ContractFunctionName<Abi, 'nonpayable'>

export type EstadoTx = 'ocioso' | 'simulando' | 'assinando' | 'pendente' | 'confirmada' | 'falhou'

/**
 * Envia uma transação ao PharmaChain em três passos:
 * simula (para pegar os erros do contrato já traduzidos), pede a assinatura e espera a confirmação.
 * Depois de confirmar, invalida as leituras em cache para a tela se atualizar.
 */
export function useTransacao() {
  const { address } = useConnection()
  const publicClient = usePublicClient({ chainId: redeEsperada.id })
  const queryClient = useQueryClient()
  const escrever = useWriteContract()
  const [estado, setEstado] = useState<EstadoTx>('ocioso')
  const [hash, setHash] = useState<Hex>()
  const [erro, setErro] = useState<string>()

  async function executar<F extends Escrita>(
    functionName: F,
    args: ContractFunctionArgs<Abi, 'nonpayable', F>,
  ): Promise<TransactionReceipt | undefined> {
    setErro(undefined)
    setHash(undefined)
    try {
      if (!publicClient || !address || !pharmaChain.address) throw new Error('Carteira ou contrato indisponível.')
      setEstado('simulando')
      const { request } = await publicClient.simulateContract({
        address: pharmaChain.address,
        abi: pharmaChainAbi,
        functionName,
        args,
        account: address,
      } as never)

      setEstado('assinando')
      const h = await escrever.mutateAsync({ ...(request as object), chainId: redeEsperada.id } as never)
      setHash(h)

      setEstado('pendente')
      const recibo = await publicClient.waitForTransactionReceipt({ hash: h })
      if (recibo.status !== 'success') throw new Error('A transação foi revertida.')

      setEstado('confirmada')
      await queryClient.invalidateQueries()
      return recibo
    } catch (e) {
      setErro(traduzirErro(e))
      setEstado('falhou')
      return undefined
    }
  }

  function reiniciar() {
    setEstado('ocioso')
    setHash(undefined)
    setErro(undefined)
  }

  const ocupado = estado === 'simulando' || estado === 'assinando' || estado === 'pendente'
  return { executar, reiniciar, estado, hash, erro, ocupado }
}
