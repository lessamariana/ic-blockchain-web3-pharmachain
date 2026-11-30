import { enderecoContrato, redeEsperada } from '../config'
import { pharmaChainAbi } from './PharmaChainAbi'

/** Base para useReadContract / useWriteContract. Sempre lê da rede esperada. */
export const pharmaChain = {
  address: enderecoContrato,
  abi: pharmaChainAbi,
  chainId: redeEsperada.id,
} as const

export { pharmaChainAbi }
