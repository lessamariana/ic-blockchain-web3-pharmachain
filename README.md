# PharmaChain

Sistema descentralizado de autenticação e controle de receitas médicas na Ethereum (Sepolia).
Projeto da disciplina de Blockchain e Web3 (IC UFAL, 2026.2).

Cada receita é registrada no contrato só como um **hash com salt**. A receita completa vai com o paciente
num **QR code**, e a farmácia confere esse hash na blockchain antes de dispensar o medicamento. Com isso, a
blockchain garante três coisas:

- a receita foi emitida por um médico autorizado;
- a receita não foi alterada;
- a receita não foi usada mais vezes do que o permitido.

Nenhum dado pessoal ou de saúde é gravado on-chain nem em eventos.

---

## Status

| Etapa                                                    | Situação     |
| -------------------------------------------------------- | ------------ |
| 1. Contrato `PharmaChain.sol`                            | ✅ Compilando |
| 2. Testes do contrato (Hardhat + Chai, cobertura ≥ 90%) | ⏳ A fazer    |
| 3. Deploy e verificação na Sepolia                       | ⏳ A fazer    |
| 4. Frontend base (Vite, React, wagmi, troca de rede)     | ⏳ A fazer    |
| 5. Fluxo do médico (formulário, hash, QR code)           | ⏳ A fazer    |
| 6. Fluxo da farmácia (leitor de QR, verificação)         | ⏳ A fazer    |
| 7. Admin, revogação, tela pública e histórico            | ⏳ A fazer    |
| 8. Acabamento e roteiro da demonstração                  | ⏳ A fazer    |

---

## Como funciona

```mermaid
flowchart LR
    M[Médico] -- "1. emitirReceita(id, hash)" --> B[(Blockchain<br/>Sepolia)]
    M -- "2. entrega o QR code" --> P[Paciente<br/>sem carteira]
    P -- "3. apresenta o QR" --> F[Farmácia]
    F -- "4. verificarReceita + dispensar" --> B
```

1. **Emissão:** o médico preenche a receita. O navegador gera um `id` e um `salt` aleatórios de 32 bytes,
   calcula o hash e envia `emitirReceita(id, hash, validade, maxDispensacoes)`. Depois gera o QR code com
   os dados completos.
2. **Apresentação:** o paciente leva o QR à farmácia. Antes disso, ele pode conferir a receita na tela
   pública.
3. **Verificação:** a farmácia lê o QR, recalcula o hash e chama `verificarReceita(id, hash)`. É só uma
   leitura, sem custo de gas.
4. **Dispensação:** se a receita estiver válida, a farmácia assina `dispensar(id, hash)`. Quando o
   contador chega ao máximo, a receita passa a **Esgotada**.
5. **Revogação:** o médico que emitiu pode revogar a receita a qualquer momento antes de ela esgotar.

### Atores

| Ator          | Carteira? | Pode fazer                                                |
| ------------- | --------- | --------------------------------------------------------- |
| Administrador | Sim       | Cadastrar e remover médicos e farmácias (simula CRM e vigilância sanitária) |
| Médico        | Sim       | Emitir receitas e revogar as que ele mesmo emitiu         |
| Farmácia      | Sim       | Verificar receitas e registrar dispensações               |
| Paciente      | Não       | Guardar o QR code e conferir a receita na tela pública    |

Um mesmo endereço só pode ter um papel.

---

## Estrutura do repositório

```text
ic-blockchain-web3-pharmachain/
├── contracts/
│   └── contracts/PharmaChain.sol   # smart contract
├── examples/                       # exemplos da disciplina (hello-world, tokenTransfer)
├── hardhat.config.js               # config do Hardhat usada hoje para compilar
├── package.json
├── SETUP.md                        # preparação do ambiente (Node, editor, Chrome, MetaMask)
└── README.md
```

Ainda vão entrar, conforme a especificação: `contracts/test/`, `contracts/ignition/`, `frontend/` e `docs/`.

---

## Como rodar

Pré-requisitos: **Node.js ≥ 18** e npm. O passo a passo para cada sistema operacional está em [SETUP.md](SETUP.md).

```bash
# Instalar as dependências (usa as versões exatas do package-lock.json)
npm ci

# Compilar o contrato
npx hardhat compile
```

O Hardhat da raiz compila todos os `.sol` dentro de `contracts/`, inclusive em subpastas. O compilador
configurado é o **Solidity 0.8.38**. O contrato pede `^0.8.24`, então versões a partir da 0.8.24 também
funcionam.

> O Hardhat avisa que o 0.8.38 ainda não tem suporte completo. A compilação funciona, mas recursos como o
> rastreamento de erros (stack traces) podem falhar.

---

## O contrato

Arquivo: [contracts/contracts/PharmaChain.sol](contracts/contracts/PharmaChain.sol)

### Funções

| Função                                                     | Quem chama     | Tipo    | O que faz                                                         |
| ---------------------------------------------------------- | -------------- | ------- | ----------------------------------------------------------------- |
| `cadastrarMedico(address)` / `removerMedico(address)`      | Admin          | Escrita | Liga ou desliga o papel de médico                                 |
| `cadastrarFarmacia(address)` / `removerFarmacia(address)`  | Admin          | Escrita | Liga ou desliga o papel de farmácia                               |
| `emitirReceita(id, hash, validade, maxDispensacoes)`       | Médico         | Escrita | Cria a receita                                                    |
| `revogarReceita(id, motivo)`                               | Médico emissor | Escrita | Marca a receita como revogada; o motivo é um código (`uint8`)     |
| `dispensar(id, hash)`                                      | Farmácia       | Escrita | Confere hash e status e incrementa o contador                     |
| `verificarReceita(id, hash)`                               | Qualquer um    | view    | Retorna status, se o hash confere, médico e dispensações restantes |
| `statusReceita(id)`                                        | Qualquer um    | view    | Retorna o status sem precisar do hash                             |
| `dadosReceita(id)`                                         | Qualquer um    | view    | Retorna emissão, validade e contadores, para o histórico          |
| `papelDe(address)`                                         | Qualquer um    | view    | Retorna `Nenhum`, `Admin`, `Medico` ou `Farmacia`                 |

`dispensar` exige o hash, e não só o ID. Assim, a farmácia só consegue dispensar se tiver o QR original em mãos.

### Status da receita

`Inexistente`, `Ativa`, `Esgotada`, `Revogada`, `Expirada` e `MedicoInativo`.

O status é calculado num único lugar (`_status`). Por isso, a verificação, a consulta e a dispensação sempre
concordam. A prioridade é **Revogada > Esgotada > Expirada > MedicoInativo > Ativa**. **Expirada** é
calculada na leitura (`block.timestamp > validade`) e não precisa de transação.

Se o admin remover um médico, as receitas dele passam a retornar `MedicoInativo` e não podem mais ser dispensadas.

### Motivos de revogação

| Código | Motivo                  |
| ------ | ----------------------- |
| 0      | `ErroDePrescricao`      |
| 1      | `TrocaDeMedicamento`    |
| 2      | `SolicitacaoDoPaciente` |
| 3      | `Outro`                 |

### Eventos (base do histórico no frontend)

`MedicoAtualizado`, `FarmaciaAtualizada`, `ReceitaEmitida`, `ReceitaDispensada` e `ReceitaRevogada`.
Os campos `id`, `medico` e `farmacia` são `indexed`, o que permite filtrar os eventos com `getLogs`.

### Erros customizados

`NaoAutorizado`, `EnderecoInvalido`, `PapelConflitante`, `IdInvalido`, `HashInvalido`, `ReceitaJaExiste`,
`ReceitaInexistente`, `HashNaoConfere`, `ReceitaJaRevogada`, `ReceitaExpirada`, `ReceitaEsgotada`,
`MedicoInativo`, `ValidadeInvalida`, `MaxDispensacoesInvalido` e `NaoEhEmissor`.

---

## Cálculo do hash

O hash usa **codificação ABI**, e não JSON, porque a ordem das chaves e os espaços de um JSON podem mudar e
quebrar o hash. Exemplo com viem:

```ts
const hash = keccak256(encodeAbiParameters(
  parseAbiParameters(
    'bytes32 id, string paciente, string cpf, string medicamento, string dosagem, ' +
    'string posologia, uint64 validade, uint8 maxDispensacoes, bytes32 salt'
  ),
  [id, paciente, cpf, medicamento, dosagem, posologia, validade, maxDispensacoes, salt]
));
```

O `salt` é obrigatório. Sem ele, alguém poderia testar combinações comuns (por exemplo, "Amoxicilina 500 mg,
8/8h") até achar o mesmo hash e descobrir o conteúdo da receita.

### Payload do QR code (versão 1)

```json
{
  "v": 1,
  "chainId": 11155111,
  "contrato": "0x...",
  "id": "0x...",
  "paciente": "Fulano de Tal",
  "cpf": "000.000.000-00",
  "medicamento": "Amoxicilina",
  "dosagem": "500 mg",
  "posologia": "1 cápsula de 8/8h por 7 dias",
  "validade": 1767225600,
  "maxDispensacoes": 1,
  "medico": { "nome": "Dra. Ciclana", "crm": "AL-12345" },
  "salt": "0x..."
}
```

---

## Stack

| Camada     | Ferramentas                                                      |
| ---------- | ---------------------------------------------------------------- |
| Contrato   | Solidity, Hardhat, Hardhat Ignition, Chai, solidity-coverage     |
| Rede       | Sepolia (chainId 11155111), RPC Alchemy ou Infura                |
| Frontend   | Vite, React, TypeScript, Tailwind CSS, React Router              |
| Web3       | wagmi, viem, MetaMask                                            |
| QR code    | qrcode.react (gerar) e html5-qrcode (ler)                        |
| Hospedagem | Vercel ou Netlify                                                |

---

## Limitações conhecidas do MVP

- **Admin único:** um só administrador cadastra médicos e farmácias, o que concentra poder num ponto de
  falha. A evolução seria usar uma multisig ou papéis separados.
- **Foto do QR:** quem tiver uma foto do QR code vê os dados da receita, como acontece com uma receita em papel.
- **Atividade do médico é pública:** o endereço do médico fica visível, então dá para contar quantas
  receitas ele emitiu. O conteúdo delas continua oculto.
- **Paciente sem identidade on-chain:** não existe um painel "minhas receitas".
- **Receitas de controle especial:** a retenção exigida para medicamentos controlados não está modelada.
