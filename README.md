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
| 4. Frontend base (Vite, React, wagmi, troca de rede)     | 🚧 Em andamento (branch `frontend`) |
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
   calcula o hash e envia `emitirReceita(id, hash, validade, maxDispensacoes, tipo, numeracao)`. Depois
   gera o QR code com os dados completos.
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
| Administrador | Sim       | Cadastrar e remover médicos e farmácias, habilitar tipos de receita por médico e ajustar as regras por tipo (simula CRM e vigilância sanitária) |
| Médico        | Sim       | Emitir receitas dos tipos para os quais está habilitado e revogar as que ele mesmo emitiu |
| Farmácia      | Sim       | Verificar receitas e registrar dispensações               |
| Paciente      | Não       | Guardar o QR code e conferir a receita na tela pública    |

Um mesmo endereço só pode ter um papel.

---

## Estrutura do repositório

```text
ic-blockchain-web3-pharmachain/
├── contracts/
│   └── contracts/PharmaChain.sol   # smart contract
├── frontend/                       # Vite + React + TypeScript + Tailwind + wagmi
│   ├── scripts/export-abi.mjs      # copia a ABI compilada para o frontend
│   └── src/
│       ├── contracts/              # ABI gerada + binding do contrato
│       ├── lib/                    # papéis e tradução de erros
│       ├── hooks/usePapel.ts       # papel da carteira conectada
│       ├── components/             # ConnectButton, NetworkBanner, RoleGuard, Layout
│       ├── pages/
│       └── wagmi.ts
├── examples/                       # exemplos da disciplina (hello-world, tokenTransfer)
├── hardhat.config.js               # config do Hardhat usada hoje para compilar
├── package.json
├── SETUP.md                        # preparação do ambiente (Node, editor, Chrome, MetaMask)
└── README.md
```

Ainda vão entrar, conforme a especificação: `contracts/test/`, `contracts/ignition/` e `docs/`.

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

### Frontend

```bash
cd frontend
npm ci
cp .env.example .env   # preencha VITE_REDE e VITE_CONTRACT_ADDRESS
npm run dev            # http://localhost:5173
```

Sempre que o contrato mudar, rode `npx hardhat compile` na raiz e depois `npm run abi` em `frontend/` para
atualizar a ABI em `src/contracts/PharmaChainAbi.ts`.

O que já existe na base:

- **Conexão de carteira:** botão de conectar a MetaMask, ou um link para instalá-la quando não houver carteira.
- **Aviso de rede (RNF08):** avisa quando a carteira está na rede errada e oferece a troca para a rede do `.env`.
- **Papel da carteira:** o `usePapel` lê o papel no contrato (`papelDe`), e o `RoleGuard` libera cada rota
  conforme esse papel.
- **Menu por papel:** o cabeçalho mostra só os links do papel da carteira conectada.
- **Erros em português (RNF06):** o `traduzirErro` traduz todos os erros do contrato.
- **Rotas da seção 6:** já existem, mas as telas ainda são placeholders.

---

## O contrato

Arquivo: [contracts/contracts/PharmaChain.sol](contracts/contracts/PharmaChain.sol)

### Funções

| Função                                                     | Quem chama     | Tipo    | O que faz                                                         |
| ---------------------------------------------------------- | -------------- | ------- | ----------------------------------------------------------------- |
| `cadastrarMedico(address)` / `removerMedico(address)`      | Admin          | Escrita | Liga ou desliga o papel de médico                                 |
| `definirTiposMedico(address, mascara)`                     | Admin          | Escrita | Define os tipos de receita que o médico pode emitir               |
| `cadastrarFarmacia(address)` / `removerFarmacia(address)`  | Admin          | Escrita | Liga ou desliga o papel de farmácia                               |
| `definirRegra(tipo, validadeMaxima, maxDispensacoes, exigeNumeracao)` | Admin | Escrita | Ajusta a regra de um tipo (vale para as próximas emissões) |
| `emitirReceita(id, hash, validade, maxDispensacoes, tipo, numeracao)` | Médico | Escrita | Cria a receita aplicando a regra do tipo               |
| `revogarReceita(id, motivo)`                               | Médico emissor | Escrita | Marca a receita como revogada; o motivo é um código (`uint8`)     |
| `dispensar(id, hash)`                                      | Farmácia       | Escrita | Confere hash e status e incrementa o contador                     |
| `verificarReceita(id, hash)`                               | Qualquer um    | view    | Retorna status, se o hash confere, médico e dispensações restantes |
| `statusReceita(id)`                                        | Qualquer um    | view    | Retorna o status sem precisar do hash                             |
| `dadosReceita(id)`                                         | Qualquer um    | view    | Retorna médico, tipo, emissão, validade, contadores e numeração   |
| `papelDe(address)`                                         | Qualquer um    | view    | Retorna `Nenhum`, `Admin`, `Medico` ou `Farmacia`                 |
| `podeEmitir(address, tipo)`                                | Qualquer um    | view    | Diz se o médico está ativo e habilitado para o tipo               |
| `regras(tipo)` / `tiposPermitidos(address)` / `numeracaoUsada(hash)` | Qualquer um | view | Consulta as regras, a máscara do médico e as numerações usadas |

`dispensar` exige o hash, e não só o ID. Assim, a farmácia só consegue dispensar se tiver o QR original em mãos.

### Status da receita

`Inexistente`, `Ativa`, `Esgotada`, `Revogada`, `Expirada` e `MedicoInativo`.

O status é calculado num único lugar (`_status`). Por isso, a verificação, a consulta e a dispensação sempre
concordam. A prioridade é **Revogada > Esgotada > Expirada > MedicoInativo > Ativa**. **Expirada** é
calculada na leitura (`block.timestamp > validade`) e não precisa de transação.

Se o admin remover um médico, as receitas dele passam a retornar `MedicoInativo` e não podem mais ser dispensadas.

### Tipos de receita e medicamentos controlados

Cada receita tem um `tipo`. O contrato aplica a regra do tipo na emissão: validade máxima, número máximo de
dispensações e numeração obrigatória. Os valores iniciais vêm da Portaria SVS/MS 344/1998 e da RDC 471/2021:

| Código | Tipo               | Exemplos                          | Validade máx. | Dispensações máx. | Numeração | Habilitado no cadastro? |
| ------ | ------------------ | --------------------------------- | ------------- | ----------------- | --------- | ----------------------- |
| 0      | `Simples`          | receita comum                     | 365 dias      | 255               | Não       | Sim                     |
| 1      | `Antimicrobiano`   | antibióticos (RDC 471/2021)       | 90 dias       | 3                 | Não       | Sim                     |
| 2      | `ControleEspecial` | listas C1 e C5                    | 30 dias       | 1                 | Não       | Sim                     |
| 3      | `NotificacaoA`     | opioides (A1, A2, A3)             | 30 dias       | 1                 | Sim       | Não                     |
| 4      | `NotificacaoB`     | benzodiazepínicos (B1)            | 30 dias       | 1                 | Sim       | Sim                     |
| 5      | `NotificacaoB2`    | anorexígenos (B2)                 | 30 dias       | 1                 | Sim       | Sim                     |
| 6      | `Retinoide`        | retinoides sistêmicos (C2)        | 30 dias       | 1                 | Sim       | Não                     |
| 7      | `Talidomida`       | talidomida (C3)                   | 20 dias       | 1                 | Sim       | Não                     |

- **Antimicrobianos:** a receita vale 10 dias, mas o uso contínuo pode ir até 90. O contrato aplica o teto de
  90 dias, e o frontend deve aplicar os 10 dias quando a receita não for de uso contínuo.
- **Regras editáveis:** a RDC 1.000/2025 mudou várias dessas regras e elas ainda podem mudar. Por isso o admin
  ajusta cada tipo com `definirRegra`, sem novo deploy. **Confira os valores com o texto consolidado da RDC
  1.000/2025 antes do deploy.**
- **Habilitação do médico:** `cadastrarMedico` libera os tipos padrão (`TIPOS_PADRAO`). Notificação A,
  retinoides e talidomida exigem cadastro do prescritor na vigilância sanitária, então o admin libera esses
  tipos com `definirTiposMedico`. A máscara usa um bit por tipo: `1 << codigo`.
- **Numeração:** o médico envia `keccak256(número da notificação)`, e o contrato recusa uma numeração já
  usada, como faz o SNCR da Anvisa. A numeração de uma receita revogada continua marcada como usada. Na
  dispensação, a farmácia confere se `keccak256(número do QR)` é igual ao `numeracao` de `dadosReceita`.
- **Retenção digital:** quando o contador chega ao máximo, a receita fica `Esgotada`. A partir daí, nenhuma
  farmácia consegue dispensá-la de novo. Para notificações, isso acontece já na primeira dispensação.

### Motivos de revogação

| Código | Motivo                  |
| ------ | ----------------------- |
| 0      | `ErroDePrescricao`      |
| 1      | `TrocaDeMedicamento`    |
| 2      | `SolicitacaoDoPaciente` |
| 3      | `Outro`                 |

### Eventos (base do histórico no frontend)

`MedicoAtualizado`, `TiposMedicoAtualizados`, `FarmaciaAtualizada`, `RegraAtualizada`, `ReceitaEmitida`,
`ReceitaDispensada` e `ReceitaRevogada`. Os campos `id`, `medico` e `farmacia` são `indexed`, o que permite
filtrar os eventos com `getLogs`. `ReceitaEmitida` e `ReceitaDispensada` trazem o `tipo`, o que permite
listar só as dispensações de controlados para lançar no SNGPC.

### Erros customizados

`NaoAutorizado`, `EnderecoInvalido`, `PapelConflitante`, `IdInvalido`, `HashInvalido`, `ReceitaJaExiste`,
`ReceitaInexistente`, `HashNaoConfere`, `ReceitaJaRevogada`, `ReceitaExpirada`, `ReceitaEsgotada`,
`MedicoInativo`, `ValidadeInvalida`, `ValidadeAcimaDoPermitido`, `MaxDispensacoesInvalido`, `NaoEhEmissor`,
`TipoNaoPermitido`, `NumeracaoObrigatoria`, `NumeracaoJaUtilizada` e `RegraInvalida`.

---

## Cálculo do hash

O hash usa **codificação ABI**, e não JSON, porque a ordem das chaves e os espaços de um JSON podem mudar e
quebrar o hash. Exemplo com viem:

```ts
const hash = keccak256(encodeAbiParameters(
  parseAbiParameters(
    'bytes32 id, string paciente, string cpf, string medicamento, string dosagem, ' +
    'string posologia, uint64 validade, uint8 maxDispensacoes, uint8 tipo, string numeracao, bytes32 salt'
  ),
  [id, paciente, cpf, medicamento, dosagem, posologia, validade, maxDispensacoes, tipo, numeracao, salt]
));

// Enviado separado para o contrato checar se a numeração é única ('' quando o tipo não exige)
const numeracaoHash = numeracao ? keccak256(toBytes(numeracao)) : zeroHash;
```

> O `tipo` e a `numeracao` entraram no hash depois da especificação original. O frontend precisa usar esta versão.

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
  "tipo": 1,
  "numeracao": "",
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
- **Sem valor legal para controlados:** o contrato aplica as regras de validade, quantidade de dispensações,
  numeração e habilitação. Mas a assinatura da carteira Ethereum não é a assinatura qualificada ICP-Brasil
  exigida pela Anvisa, e o sistema não se integra ao SNCR nem ao SNGPC. Ele funciona como prova de conceito ou
  camada extra, não como substituto desses sistemas.
- **O tipo fica público:** o tipo de receita on-chain mostra que existe uma receita de controlado, sem
  ligação com o paciente. Também permite contar quantas notificações de cada tipo um médico emitiu.
- **Numeração sem salt:** o hash da numeração não tem salt; se tivesse, a mesma numeração geraria hashes
  diferentes e o contrato não detectaria a repetição. Como a numeração segue uma sequência, dá para descobrir
  o número a partir do hash. Ele identifica a notificação, não o paciente.
- **Dados do comprador:** a identificação de quem retira o medicamento fica fora da chain (RNF01).
