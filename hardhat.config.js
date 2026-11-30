require('@nomicfoundation/hardhat-toolbox');
require('dotenv').config({ quiet: true });

// Variáveis do deploy na Sepolia, lidas do .env da raiz (fora do Git). Veja .env.example.
const { SEPOLIA_RPC_URL, PRIVATE_KEY, ETHERSCAN_API_KEY } = process.env;

const networks = {
  hardhat: {},
  localhost: {
    url: 'http://127.0.0.1:8545',
    chainId: 31337,
  },
};

// A rede sepolia só é registrada com o .env preenchido, para não atrapalhar o fluxo local.
if (SEPOLIA_RPC_URL && PRIVATE_KEY) {
  networks.sepolia = {
    url: SEPOLIA_RPC_URL,
    chainId: 11155111,
    accounts: [PRIVATE_KEY.startsWith('0x') ? PRIVATE_KEY : `0x${PRIVATE_KEY}`],
  };
}

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: '0.8.38',
  defaultNetwork: 'hardhat',
  networks,
  paths: {
    // Módulos de deploy do Hardhat Ignition (estrutura da especificação, seção 9).
    ignition: 'contracts/ignition',
  },
  etherscan: {
    apiKey: ETHERSCAN_API_KEY || '',
  },
  sourcify: {
    enabled: false,
  },
};
