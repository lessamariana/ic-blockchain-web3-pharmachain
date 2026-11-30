// Gera a configuração do frontend a partir do deploy feito pelo Hardhat Ignition na Sepolia.
//
//   npm run deploy:sepolia          (publica e verifica o contrato)
//   npm run frontend-env:sepolia    (este script)
//
// Lê o endereço e o bloco do deploy em contracts/ignition/deployments/chain-11155111/ e escreve
// frontend/.env.production.local (fora do Git), usado por `npm run build` e `npm run preview`.
// Os mesmos valores precisam ser cadastrados como variáveis de ambiente na Vercel ou na Netlify.
const fs = require('node:fs');
const path = require('node:path');

const CHAIN_ID = 11155111;
const CHAVE = 'PharmaChainModule#PharmaChain';

const raiz = path.join(__dirname, '..');
const pasta = path.join(raiz, 'contracts', 'ignition', 'deployments', `chain-${CHAIN_ID}`);
const destino = path.join(raiz, 'frontend', '.env.production.local');

function lerEndereco() {
  const arquivo = path.join(pasta, 'deployed_addresses.json');
  if (!fs.existsSync(arquivo)) {
    throw new Error(`Deploy não encontrado em ${path.relative(raiz, pasta)}. Rode antes: npm run deploy:sepolia`);
  }
  const endereco = JSON.parse(fs.readFileSync(arquivo, 'utf8'))[CHAVE];
  if (!endereco) throw new Error(`O arquivo ${arquivo} não tem a chave ${CHAVE}.`);
  return endereco;
}

/** Procura no journal do Ignition o recibo da transação que criou o contrato. */
function lerBloco(endereco) {
  const arquivo = path.join(pasta, 'journal.jsonl');
  if (!fs.existsSync(arquivo)) return undefined;
  for (const linha of fs.readFileSync(arquivo, 'utf8').split('\n')) {
    if (!linha.trim()) continue;
    const recibo = JSON.parse(linha).receipt;
    if (recibo?.contractAddress?.toLowerCase() === endereco.toLowerCase()) {
      return recibo.blockNumber;
    }
  }
  return undefined;
}

function main() {
  const endereco = lerEndereco();
  const bloco = lerBloco(endereco);
  if (bloco === undefined) {
    console.warn('Bloco do deploy não encontrado no journal. Pegue-o no Etherscan e ajuste VITE_DEPLOY_BLOCK.');
  }

  const variaveis = {
    VITE_REDE: 'sepolia',
    VITE_CONTRACT_ADDRESS: endereco,
    VITE_DEPLOY_BLOCK: String(bloco ?? 0),
  };

  fs.writeFileSync(
    destino,
    [
      '# Gerado por scripts/frontend-env-sepolia.js. Vale para `npm run build` e `npm run preview`.',
      '# Preencha VITE_SEPOLIA_RPC_URL (Alchemy ou Infura): RPCs públicos limitam o getLogs dos históricos.',
      ...Object.entries(variaveis).map(([k, v]) => `${k}=${v}`),
      'VITE_SEPOLIA_RPC_URL=',
      '',
    ].join('\n'),
  );

  console.log(`PharmaChain na Sepolia: ${endereco} (bloco ${bloco ?? '?'})`);
  console.log(`https://sepolia.etherscan.io/address/${endereco}`);
  console.log(`Configuração escrita em ${path.relative(raiz, destino)}`);
  console.log('\nVariáveis para cadastrar na Vercel/Netlify:');
  for (const [k, v] of Object.entries(variaveis)) console.log(`  ${k}=${v}`);
  console.log('  VITE_SEPOLIA_RPC_URL=<sua URL do Alchemy ou Infura>');
}

try {
  main();
} catch (erro) {
  console.error(erro.message);
  process.exitCode = 1;
}
