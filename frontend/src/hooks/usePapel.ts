import { useConnection, useReadContract } from 'wagmi'
import { pharmaChain } from '../contracts'
import { Papel } from '../lib/papel'

/** Papel da carteira conectada, lido do contrato (papelDe). */
export function usePapel() {
  const { address, isConnected } = useConnection()
  const configurado = pharmaChain.address !== undefined

  const leitura = useReadContract({
    ...pharmaChain,
    address: pharmaChain.address,
    functionName: 'papelDe',
    args: address ? [address] : undefined,
    query: { enabled: isConnected && !!address && configurado },
  })

  return {
    papel: (leitura.data ?? Papel.Nenhum) as Papel,
    carregando: leitura.isLoading,
    erro: leitura.error,
    conectado: isConnected,
    contratoConfigurado: configurado,
  }
}
