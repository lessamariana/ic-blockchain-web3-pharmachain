import { isAddress, type Address } from 'viem'
import { hardhat, sepolia } from 'viem/chains'

/** Rede em que o contrato está publicado. A carteira precisa estar nela. */
export const redeEsperada = import.meta.env.VITE_REDE === 'sepolia' ? sepolia : hardhat

const endereco = import.meta.env.VITE_CONTRACT_ADDRESS?.trim()

/** Endereço do contrato, ou undefined se ainda não foi configurado no .env. */
export const enderecoContrato: Address | undefined =
  endereco && isAddress(endereco) ? endereco : undefined

/** Bloco do deploy: o histórico busca eventos a partir dele. */
export const blocoInicial = BigInt(import.meta.env.VITE_DEPLOY_BLOCK?.trim() || '0')

export const sepoliaRpcUrl = import.meta.env.VITE_SEPOLIA_RPC_URL?.trim() || undefined

export function linkExplorer(caminho: string): string | undefined {
  const base = redeEsperada.blockExplorers?.default.url
  return base ? `${base}/${caminho}` : undefined
}
