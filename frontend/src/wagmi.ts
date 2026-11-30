import { createConfig, http, injected } from 'wagmi'
import { hardhat, sepolia } from 'wagmi/chains'
import { sepoliaRpcUrl } from './config'

export const config = createConfig({
  chains: [sepolia, hardhat],
  connectors: [injected()],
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
