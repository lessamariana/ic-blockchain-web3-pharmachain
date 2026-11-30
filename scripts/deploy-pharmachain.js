// Deploy local do PharmaChain para desenvolvimento e demonstração.
//
//   1. npx hardhat node                                   (deixe rodando)
//   2. npx hardhat run scripts/deploy-pharmachain.js --network localhost
//
// Usa as contas padrão do Hardhat: #0 admin, #1 médico (todos os tipos), #2 farmácia, #3 sem papel.
// Escreve frontend/.env.development.local com o endereço e o bloco do deploy (arquivo fora do Git).
const fs = require('node:fs');
const path = require('node:path');
const hre = require('hardhat');

async function main() {
  const [admin, medico, farmacia, semPapel] = await hre.ethers.getSigners();

  const contrato = await hre.ethers.deployContract('PharmaChain');
  await contrato.waitForDeployment();
  const endereco = await contrato.getAddress();
  const bloco = (await contrato.deploymentTransaction().wait()).blockNumber;

  await (await contrato.cadastrarMedico(medico.address)).wait();
  // Libera todos os tipos para o médico de demonstração, inclusive Notificação A, retinoide e talidomida.
  await (await contrato.definirTiposMedico(medico.address, 0xff)).wait();
  await (await contrato.cadastrarFarmacia(farmacia.address)).wait();

  const destino = path.join(__dirname, '..', 'frontend', '.env.development.local');
  fs.writeFileSync(
    destino,
    [
      '# Gerado por scripts/deploy-pharmachain.js. Vale só para `npm run dev`.',
      'VITE_REDE=hardhat',
      `VITE_CONTRACT_ADDRESS=${endereco}`,
      `VITE_DEPLOY_BLOCK=${bloco}`,
      '',
    ].join('\n'),
  );

  console.log(`PharmaChain publicado em ${endereco} (bloco ${bloco})`);
  console.log(`  admin     ${admin.address}`);
  console.log(`  médico    ${medico.address}`);
  console.log(`  farmácia  ${farmacia.address}`);
  console.log(`  sem papel ${semPapel.address}`);
  console.log(`Configuração do frontend escrita em ${path.relative(process.cwd(), destino)}`);
}

main().catch((erro) => {
  console.error(erro);
  process.exitCode = 1;
});
