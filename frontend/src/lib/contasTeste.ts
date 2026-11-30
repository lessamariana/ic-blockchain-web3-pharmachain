import { hardhat } from 'viem/chains'
import type { Address } from 'viem'
import { redeEsperada } from '../config'

/**
 * Contas padrão do nó local do Hardhat (públicas e sem valor), na mesma ordem usada por
 * scripts/deploy-pharmachain.js. Só aparecem em `npm run dev` com a rede hardhat, para testar
 * os quatro papéis sem MetaMask. Nunca entram no build de produção.
 */
export const contasTeste: { papel: string; endereco: Address }[] = [
  { papel: 'Admin', endereco: '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266' },
  { papel: 'Médico', endereco: '0x70997970C51812dc3A010C7d01b50e0d17dc79C8' },
  { papel: 'Farmácia', endereco: '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC' },
  { papel: 'Sem papel', endereco: '0x90F79bf6EB2c4f870365E785982E1f101E93b906' },
]

export const contasTesteAtivas = import.meta.env.DEV && redeEsperada.id === hardhat.id
