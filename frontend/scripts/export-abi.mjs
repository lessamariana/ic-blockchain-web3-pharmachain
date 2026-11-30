// Copia a ABI do PharmaChain gerada pelo Hardhat para o frontend.
// Uso: na raiz do repositório rode `npx hardhat compile`; depois, em frontend/, `npm run abi`.
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const aqui = dirname(fileURLToPath(import.meta.url))
const artefato = resolve(aqui, '../../artifacts/contracts/contracts/PharmaChain.sol/PharmaChain.json')
const destino = resolve(aqui, '../src/contracts/PharmaChainAbi.ts')

const { abi } = JSON.parse(readFileSync(artefato, 'utf8'))
const conteudo =
  '// Gerado por scripts/export-abi.mjs. Não edite à mão: rode `npm run abi`.\n' +
  `export const pharmaChainAbi = ${JSON.stringify(abi, null, 2)} as const\n`

writeFileSync(destino, conteudo)
console.log(`ABI com ${abi.length} itens escrita em src/contracts/PharmaChainAbi.ts`)
