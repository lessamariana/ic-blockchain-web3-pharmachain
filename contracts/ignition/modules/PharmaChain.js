// Módulo de deploy do PharmaChain com o Hardhat Ignition.
//
//   npm run deploy:sepolia
//
// O construtor não recebe parâmetros: quem faz o deploy vira o admin (simula o CRM e a vigilância
// sanitária). O cadastro de médicos e farmácias de demonstração é feito depois, pela tela /admin.
const { buildModule } = require('@nomicfoundation/hardhat-ignition/modules');

module.exports = buildModule('PharmaChainModule', (m) => {
  const pharmaChain = m.contract('PharmaChain');
  return { pharmaChain };
});
