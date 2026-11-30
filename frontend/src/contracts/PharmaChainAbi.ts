// Gerado por scripts/export-abi.mjs. Não edite à mão: rode `npm run abi`.
export const pharmaChainAbi = [
  {
    "inputs": [],
    "stateMutability": "nonpayable",
    "type": "constructor"
  },
  {
    "inputs": [],
    "name": "EnderecoInvalido",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "HashInvalido",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "HashNaoConfere",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "IdInvalido",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "MaxDispensacoesInvalido",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "MedicoInativo",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "NaoAutorizado",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "NaoEhEmissor",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "NumeracaoJaUtilizada",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "NumeracaoObrigatoria",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "PapelConflitante",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "ReceitaEsgotada",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "ReceitaExpirada",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "ReceitaInexistente",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "ReceitaJaExiste",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "ReceitaJaRevogada",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "RegraInvalida",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "TipoNaoPermitido",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "ValidadeAcimaDoPermitido",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "ValidadeInvalida",
    "type": "error"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "farmacia",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "bool",
        "name": "ativa",
        "type": "bool"
      }
    ],
    "name": "FarmaciaAtualizada",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "medico",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "bool",
        "name": "ativo",
        "type": "bool"
      }
    ],
    "name": "MedicoAtualizado",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "bytes32",
        "name": "id",
        "type": "bytes32"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "farmacia",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "enum PharmaChain.TipoReceita",
        "name": "tipo",
        "type": "uint8"
      },
      {
        "indexed": false,
        "internalType": "uint8",
        "name": "numero",
        "type": "uint8"
      }
    ],
    "name": "ReceitaDispensada",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "bytes32",
        "name": "id",
        "type": "bytes32"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "medico",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "enum PharmaChain.TipoReceita",
        "name": "tipo",
        "type": "uint8"
      },
      {
        "indexed": false,
        "internalType": "uint64",
        "name": "validade",
        "type": "uint64"
      },
      {
        "indexed": false,
        "internalType": "uint8",
        "name": "maxDispensacoes",
        "type": "uint8"
      }
    ],
    "name": "ReceitaEmitida",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "bytes32",
        "name": "id",
        "type": "bytes32"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "medico",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "enum PharmaChain.MotivoRevogacao",
        "name": "motivo",
        "type": "uint8"
      }
    ],
    "name": "ReceitaRevogada",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "enum PharmaChain.TipoReceita",
        "name": "tipo",
        "type": "uint8"
      },
      {
        "indexed": false,
        "internalType": "uint64",
        "name": "validadeMaxima",
        "type": "uint64"
      },
      {
        "indexed": false,
        "internalType": "uint8",
        "name": "maxDispensacoes",
        "type": "uint8"
      },
      {
        "indexed": false,
        "internalType": "bool",
        "name": "exigeNumeracao",
        "type": "bool"
      }
    ],
    "name": "RegraAtualizada",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "medico",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "mascara",
        "type": "uint256"
      }
    ],
    "name": "TiposMedicoAtualizados",
    "type": "event"
  },
  {
    "inputs": [],
    "name": "TIPOS_PADRAO",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "admin",
    "outputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "conta",
        "type": "address"
      }
    ],
    "name": "cadastrarFarmacia",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "conta",
        "type": "address"
      }
    ],
    "name": "cadastrarMedico",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "bytes32",
        "name": "id",
        "type": "bytes32"
      }
    ],
    "name": "dadosReceita",
    "outputs": [
      {
        "internalType": "address",
        "name": "medico",
        "type": "address"
      },
      {
        "internalType": "enum PharmaChain.TipoReceita",
        "name": "tipo",
        "type": "uint8"
      },
      {
        "internalType": "uint64",
        "name": "emitidaEm",
        "type": "uint64"
      },
      {
        "internalType": "uint64",
        "name": "validade",
        "type": "uint64"
      },
      {
        "internalType": "uint8",
        "name": "maxDispensacoes",
        "type": "uint8"
      },
      {
        "internalType": "uint8",
        "name": "dispensacoes",
        "type": "uint8"
      },
      {
        "internalType": "bool",
        "name": "revogada",
        "type": "bool"
      },
      {
        "internalType": "bytes32",
        "name": "numeracao",
        "type": "bytes32"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "enum PharmaChain.TipoReceita",
        "name": "tipo",
        "type": "uint8"
      },
      {
        "internalType": "uint64",
        "name": "validadeMaxima",
        "type": "uint64"
      },
      {
        "internalType": "uint8",
        "name": "maxDispensacoes",
        "type": "uint8"
      },
      {
        "internalType": "bool",
        "name": "exigeNumeracao",
        "type": "bool"
      }
    ],
    "name": "definirRegra",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "conta",
        "type": "address"
      },
      {
        "internalType": "uint256",
        "name": "mascara",
        "type": "uint256"
      }
    ],
    "name": "definirTiposMedico",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "bytes32",
        "name": "id",
        "type": "bytes32"
      },
      {
        "internalType": "bytes32",
        "name": "hash",
        "type": "bytes32"
      }
    ],
    "name": "dispensar",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "bytes32",
        "name": "id",
        "type": "bytes32"
      },
      {
        "internalType": "bytes32",
        "name": "hash",
        "type": "bytes32"
      },
      {
        "internalType": "uint64",
        "name": "validade",
        "type": "uint64"
      },
      {
        "internalType": "uint8",
        "name": "maxDispensacoes",
        "type": "uint8"
      },
      {
        "internalType": "enum PharmaChain.TipoReceita",
        "name": "tipo",
        "type": "uint8"
      },
      {
        "internalType": "bytes32",
        "name": "numeracao",
        "type": "bytes32"
      }
    ],
    "name": "emitirReceita",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "name": "farmacias",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "name": "medicos",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "bytes32",
        "name": "",
        "type": "bytes32"
      }
    ],
    "name": "numeracaoUsada",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "conta",
        "type": "address"
      }
    ],
    "name": "papelDe",
    "outputs": [
      {
        "internalType": "enum PharmaChain.Papel",
        "name": "",
        "type": "uint8"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "conta",
        "type": "address"
      },
      {
        "internalType": "enum PharmaChain.TipoReceita",
        "name": "tipo",
        "type": "uint8"
      }
    ],
    "name": "podeEmitir",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "enum PharmaChain.TipoReceita",
        "name": "",
        "type": "uint8"
      }
    ],
    "name": "regras",
    "outputs": [
      {
        "internalType": "uint64",
        "name": "validadeMaxima",
        "type": "uint64"
      },
      {
        "internalType": "uint8",
        "name": "maxDispensacoes",
        "type": "uint8"
      },
      {
        "internalType": "bool",
        "name": "exigeNumeracao",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "conta",
        "type": "address"
      }
    ],
    "name": "removerFarmacia",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "conta",
        "type": "address"
      }
    ],
    "name": "removerMedico",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "bytes32",
        "name": "id",
        "type": "bytes32"
      },
      {
        "internalType": "enum PharmaChain.MotivoRevogacao",
        "name": "motivo",
        "type": "uint8"
      }
    ],
    "name": "revogarReceita",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "bytes32",
        "name": "id",
        "type": "bytes32"
      }
    ],
    "name": "statusReceita",
    "outputs": [
      {
        "internalType": "enum PharmaChain.Status",
        "name": "",
        "type": "uint8"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "name": "tiposPermitidos",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "bytes32",
        "name": "id",
        "type": "bytes32"
      },
      {
        "internalType": "bytes32",
        "name": "hash",
        "type": "bytes32"
      }
    ],
    "name": "verificarReceita",
    "outputs": [
      {
        "internalType": "enum PharmaChain.Status",
        "name": "status",
        "type": "uint8"
      },
      {
        "internalType": "bool",
        "name": "hashConfere",
        "type": "bool"
      },
      {
        "internalType": "address",
        "name": "medico",
        "type": "address"
      },
      {
        "internalType": "uint8",
        "name": "restantes",
        "type": "uint8"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  }
] as const
