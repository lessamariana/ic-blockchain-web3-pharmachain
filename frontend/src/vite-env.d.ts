/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_REDE?: 'hardhat' | 'sepolia'
  readonly VITE_CONTRACT_ADDRESS?: string
  readonly VITE_SEPOLIA_RPC_URL?: string
  readonly VITE_DEPLOY_BLOCK?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
