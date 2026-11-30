import { createConfig, http, injected, mock, type CreateConnectorFn } from 'wagmi'
import { hardhat, sepolia } from 'wagmi/chains'
import { sepoliaRpcUrl } from './config'
import { contasTeste, contasTesteAtivas } from './lib/contasTeste'

// Em desenvolvimento local, cada conta de teste vira um conector que envia as transações direto
// ao nó do Hardhat (que assina por ela). Em produção, só a carteira do navegador.
const conectoresTeste: CreateConnectorFn[] = contasTesteAtivas
  ? contasTeste.map((c) => mock({ accounts: [c.endereco], features: { reconnect: false } }))
  : []

export const config = createConfig({
  chains: [sepolia, hardhat],
  connectors: [injected(), ...conectoresTeste],
  transports: {
    [sepolia.id]: http(sepoliaRpcUrl),
    [hardhat.id]: http(),
  },
})

declare module 'wagmi' {
  interface Register {
    config: typeof config
  }
}
