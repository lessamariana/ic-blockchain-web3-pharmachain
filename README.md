<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/identidade-visual/svg/logo-negativa.svg">
    <img alt="PharmaChain" src="docs/identidade-visual/svg/logo-horizontal.svg" width="420">
  </picture>
</p>

<p align="center"><em>Receitas autênticas. Conexões confiáveis.</em></p>

Sistema descentralizado de autenticação e controle de receitas médicas na Ethereum (Sepolia).
Projeto da disciplina de Blockchain e Web3 (IC UFAL, 2026.2).

Cada receita é registrada no contrato só como um **hash com salt**. A receita completa vai com o paciente
num **QR code**, e a farmácia confere esse hash na blockchain antes de dispensar o medicamento. Com isso, a
blockchain garante três coisas:

- a receita foi emitida por um médico autorizado;
- a receita não foi alterada;
- a receita não foi usada mais vezes do que o permitido.

Nenhum dado pessoal ou de saúde é gravado on-chain nem em eventos.

- **Aplicação:** https://ic-blockchain-web3-pharmachain.vercel.app
- **Contrato na Sepolia (verificado):** [`0x299811973a7987f19AA7bF9eE9a69e903cda7f0E`](https://sepolia.etherscan.io/address/0x299811973a7987f19AA7bF9eE9a69e903cda7f0E#code)

---

## Status

| Etapa                                                    | Situação     |
| -------------------------------------------------------- | ------------ |
| 1. Contrato `PharmaChain.sol`                            | ✅ Compilando |
| 2. Testes do contrato (Hardhat + Chai, cobertura ≥ 90%) | ✅ 40 testes, 100% de cobertura |
| 3. Deploy e verificação na Sepolia                       | ✅ Publicado e verificado em [`0x2998…7f0E`](https://sepolia.etherscan.io/address/0x299811973a7987f19AA7bF9eE9a69e903cda7f0E#code) |
| 4. Frontend base (Vite, React, wagmi, troca de rede)     | ✅ Publicado na [Vercel](https://ic-blockchain-web3-pharmachain.vercel.app) e testado com MetaMask na Sepolia |
| 5. Fluxo do médico (formulário, hash, QR code)           | ✅ Testado na Sepolia |
| 6. Fluxo da farmácia (leitor de QR, verificação)         | ✅ Testado na Sepolia, inclusive pela câmera do celular |
| 7. Admin, revogação, tela pública e histórico            | ✅ Testado na Sepolia |
| 8. Acabamento e documentação                             | ✅ Identidade visual aplicada e documentação em [`docs/`](docs/) |

---

## Documentação

| Documento | Conteúdo |
| --------- | -------- |
| [Especificação técnica](docs/especificacao-tecnica.pdf) | Escopo do MVP, atores, fluxo, modelo de privacidade, contrato, frontend, stack, requisitos (RF01–RF14, RNF01–RNF08), testes e roadmap |
| [Relatório técnico das funcionalidades implementadas](docs/relatorio-tecnico.pdf) | O que foi implementado no contrato e no frontend, testes, deploy, rastreabilidade dos requisitos e mudanças em relação à especificação |
| [Identidade visual](docs/identidade-visual/identidade-visual.pdf) | Propósito, valores e personalidade da marca, conceito do logo, paleta com contraste WCAG, tipografia, ícones e variações do logo |
| [Exploração de identidade](docs/identidade-visual/exploracao-de-identidade.png) | Assinatura principal, variações cromáticas, assinatura vertical, símbolo isolado e favicons |

### Logos

Os arquivos ficam em [`docs/identidade-visual/`](docs/identidade-visual/), em SVG (vetor, para uso no código e em
documentos) e PNG. Os SVGs são os mesmos de `frontend/src/assets/`.

| Variação | Uso | SVG | PNG |
| -------- | --- | --- | --- |
| Logo principal (horizontal) | Azul Profundo com anéis em Turquesa, sobre fundo claro | [logo-horizontal.svg](docs/identidade-visual/svg/logo-horizontal.svg) | [logo-horizontal.png](docs/identidade-visual/png/logo-horizontal.png) |
| Logo negativa | Branco com anéis em Turquesa, sobre Azul Profundo | [logo-negativa.svg](docs/identidade-visual/svg/logo-negativa.svg) | [logo-negativa.png](docs/identidade-visual/png/logo-negativa.png) |
| Logo monocromática | Preto, sobre branco ou Gelo | — | [logo-monocromatica.png](docs/identidade-visual/png/logo-monocromatica.png) |
| Símbolo isolado | Só os anéis, sem o nome | [simbolo.svg](docs/identidade-visual/svg/simbolo.svg) | [simbolo.png](docs/identidade-visual/png/simbolo.png) |
| Símbolo negativo (anéis unidos) | Sobre Azul Profundo; base do favicon | [simbolo-negativo.svg](docs/identidade-visual/svg/simbolo-negativo.svg) | [simbolo-negativo.png](docs/identidade-visual/png/simbolo-negativo.png) |
| Símbolo monocromático | Preto, em alta resolução | — | [simbolo-monocromatico.png](docs/identidade-visual/png/simbolo-monocromatico.png) |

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
│   ├── contracts/PharmaChain.sol   # smart contract
│   └── test/PharmaChain.test.js    # testes do contrato (Hardhat + Chai)
├── docs/
│   ├── especificacao-tecnica.pdf   # especificação técnica do projeto
│   ├── relatorio-tecnico.pdf       # relatório das funcionalidades implementadas
│   └── identidade-visual/          # guia da marca (PDF), exploração do logo e logos em SVG e PNG
├── frontend/                       # Vite + React + TypeScript + Tailwind + wagmi
│   ├── public/favicon.svg          # favicon com o símbolo de anéis unidos
│   ├── scripts/export-abi.mjs      # copia a ABI compilada para o frontend
│   └── src/
│       ├── assets/                 # logos originais da identidade visual (SVG, sem alteração)
│       ├── contracts/              # ABI gerada + binding do contrato
│       ├── lib/                    # hash, payload e leitura do QR, tipos, erros, papéis
│       ├── hooks/                  # papel, tema, transações, verificação e eventos
│       ├── components/
│       │   ├── ui/                 # botão, cartão, campos, aviso, tabela, cabeçalho de página
│       │   ├── layout/             # cabeçalho, rodapé, logo, alternância de tema, abas dos portais
│       │   ├── web3/               # conexão da carteira, aviso de rede, controle de acesso, status da transação
│       │   └── receita/            # QR, leitor, resultado da verificação, histórico, selo de status
│       ├── pages/                  # início, verificar, admin, medico, farmacia
│       ├── index.css               # tokens de cor, fontes e tema claro/escuro
│       └── wagmi.ts
├── scripts/deploy-pharmachain.js   # deploy local com contas de demonstração
├── examples/                       # exemplos da disciplina (hello-world, tokenTransfer)
├── hardhat.config.js               # config do Hardhat usada hoje para compilar
├── package.json
├── SETUP.md                        # preparação do ambiente (Node, editor, Chrome, MetaMask)
└── README.md
```

Também fazem parte do deploy na Sepolia: `contracts/ignition/modules/PharmaChain.js` (módulo do Hardhat
Ignition), `scripts/frontend-env-sepolia.js` e `.env.example` na raiz.

---

## Como rodar

Pré-requisitos: **Node.js 20.19 ou mais novo** (ou 22.12+) e npm. O contrato roda com Node 18, mas o frontend
(Vite 8) exige essa versão. O passo a passo para cada sistema operacional está em [SETUP.md](SETUP.md).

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

### Testes do contrato

```bash
npm run test:pharmachain       # 40 testes na rede local do Hardhat
npm run coverage:pharmachain   # relatório de cobertura em coverage/index.html
```

Os testes cobrem todos os casos da seção 9 da especificação e as regras de medicamentos controlados:

- **Seção 9:** permissões, emissão, verificação, dispensação de uso único e contínuo, validade com
  `time.increaseTo`, revogação e médico removido.
- **Controlados:** validade máxima por tipo, uma dispensação por notificação, numeração obrigatória e única,
  e habilitação do médico.
- **Hash:** um teste calcula o hash com **viem**, como o frontend faz, e confere se ele é igual ao do ethers e
  se o contrato aceita os dois. Esse teste usa o viem instalado em `frontend/` e é pulado se você não tiver
  rodado `npm ci` lá.

A cobertura atual é de 100% em linhas, branches e funções. O RNF04 pede pelo menos 90%.

### Rodando tudo localmente

São três terminais, todos a partir da raiz do repositório:

```bash
# Terminal 1: nó local do Hardhat (deixe aberto)
npm run node:local

# Terminal 2: deploy do contrato com contas de demonstração
npm run deploy:pharmachain

# Terminal 3: frontend
cd frontend
npm ci
npm run dev            # http://localhost:5173
```

O deploy usa as contas padrão do Hardhat:

| Conta | Papel     | Detalhe                                                   |
| ----- | --------- | --------------------------------------------------------- |
| #0    | admin     |                                                           |
| #1    | médico    | Habilitado para todos os tipos                            |
| #2    | farmácia  |                                                           |
| #3    | sem papel |                                                           |

O script também escreve `frontend/.env.development.local` com o endereço do contrato e o bloco do deploy.
Esse arquivo fica fora do Git.

- **Contas de teste:** em `npm run dev` com a rede `hardhat`, o botão **Conectar** abre um menu com a MetaMask e
  as **Contas de teste (Hardhat)**: Admin, Médico, Farmácia e Sem papel. Com elas dá para entrar como cada papel
  sem MetaMask, porque o nó do Hardhat assina pelas contas padrão. Recarregar a página desconecta a conta de
  teste. Essas contas não aparecem no build de produção nem na Sepolia.
- **MetaMask:** para usar a MetaMask, importe as chaves privadas que o `npm run node:local` mostra e use a
  rede `127.0.0.1:8545`, chainId `31337`. Ao reiniciar o nó, faça o deploy de novo, porque a chain local
  começa vazia.
- **ABI:** sempre que o contrato mudar, rode `npx hardhat compile` na raiz e depois `npm run abi` em
  `frontend/`. Isso atualiza `src/contracts/PharmaChainAbi.ts`.
- **Sepolia:** para usar a Sepolia, copie `.env.example` para `.env` e preencha `VITE_REDE=sepolia`,
  `VITE_CONTRACT_ADDRESS`, `VITE_DEPLOY_BLOCK` e, de preferência, `VITE_SEPOLIA_RPC_URL`. RPCs públicos
  costumam limitar o `getLogs`, que é a busca de eventos usada nos históricos.

### Deploy na Sepolia

1. Crie uma carteira **só para o projeto** e pegue ETH de teste num faucet da Sepolia. Essa carteira vira o admin.
2. Na raiz, copie `.env.example` para `.env` e preencha `SEPOLIA_RPC_URL`, `PRIVATE_KEY` e `ETHERSCAN_API_KEY`.
   A rede `sepolia` só aparece no Hardhat com esse `.env` preenchido.
3. Publique e verifique o contrato no Etherscan (RNF05):

   ```bash
   npm run deploy:sepolia
   ```

   O Ignition grava o resultado em `contracts/ignition/deployments/chain-11155111/`. Essa pasta vai para o Git,
   porque guarda o endereço oficial do contrato. Rodar o comando de novo não republica: o Ignition retoma o
   deploy existente. Se a verificação falhar (por exemplo, o Etherscan ainda não indexou o contrato), rode
   `npx hardhat ignition verify chain-11155111`.
4. Gere a configuração do frontend:

   ```bash
   npm run frontend-env:sepolia
   ```

   O script escreve `frontend/.env.production.local` (fora do Git) com `VITE_REDE=sepolia`, o endereço e o bloco
   do deploy, e mostra as variáveis para cadastrar na Vercel ou na Netlify. Preencha `VITE_SEPOLIA_RPC_URL`.
5. Teste localmente com `npm run build && npm run preview` em `frontend/`.
6. Conecte a carteira do admin, abra `/admin` e cadastre um médico e uma farmácia de demonstração, cada um com
   uma carteira diferente.

### Telas

| Rota                  | Quem acessa  | O que faz |
| --------------------- | ------------ | --------- |
| `/`                   | Todos        | Apresentação, consulta rápida por ID, números da rede (lidos dos eventos), como funciona e atalhos para cada portal |
| `/medico/nova`        | Médico       | Formulário com as regras do tipo ao lado, lidas do contrato. Gera ID e salt com `crypto.getRandomValues`, calcula o hash, emite e mostra o QR para baixar em PNG ou imprimir |
| `/medico/receitas`    | Médico       | Receitas emitidas (eventos), com status, histórico e revogação com motivo |
| `/farmacia/verificar` | Farmácia     | Lê o QR pela câmera, por imagem ou colando o texto. Recalcula o hash, verifica, confere a numeração e registra a dispensação em dois passos, com confirmação de que o documento foi conferido |
| `/farmacia/historico` | Farmácia     | Dispensações feitas por esta farmácia |
| `/admin`              | Admin        | Cadastra, desativa e reativa médicos e farmácias, define os tipos de cada médico e edita as regras por tipo |
| `/verificar`          | Público      | Verificação sem carteira, pelo QR ou pelo ID (também aceita `/verificar?id=0x…`), com histórico da receita |

O menu mostra todos os portais para quem não está conectado. Com uma carteira cadastrada, mostra só o portal do
papel dela. Cada rota restrita passa pelo `RoleGuard`, que explica o que falta: conectar, trocar de rede ou usar
outra carteira.

Todas as escritas passam pelo `useTransacao`, que funciona em três passos:

1. **Simula a transação.** Assim, um erro do contrato aparece em português antes de abrir a carteira.
2. **Pede a assinatura** na carteira.
3. **Espera a confirmação** e atualiza as telas.

### Identidade visual

O frontend segue o [guia de identidade do PharmaChain](docs/identidade-visual/identidade-visual.pdf):

- **Cores:** Azul Profundo `#13505B`, Turquesa `#119DA4` e Gelo `#D7D9CE`, definidas como tokens em
  `src/index.css`. O status das receitas usa cores próprias (válida, alerta, perigo e neutro) com contraste AA.
- **Fontes:** Poppins nos títulos, Commissioner no texto e Bebas Neue nas etiquetas. Elas vêm do
  `@fontsource`, então o app não depende do Google Fonts.
- **Logos:** os SVGs originais do guia ficam em `src/assets/` sem nenhuma alteração. A versão colorida aparece
  sobre fundo claro e a negativa (branco + turquesa) sobre fundo escuro. O favicon usa o símbolo de anéis unidos
  sobre o Azul Profundo.
- **Tema claro e escuro:** o botão do sol ou da lua alterna entre claro, escuro e o tema do sistema. A escolha
  fica salva no navegador e é aplicada antes da primeira pintura, sem piscar.
- **Estilo:** sem sombras nem gradientes, como pede o guia. Os botões desativados usam um fundo neutro em vez
  de transparência, para continuarem legíveis.

### QR code

- **Geração:** o QR é desenhado em SVG, com cada módulo (quadradinho) ocupando um número inteiro de pixels.
  Isso deixa as bordas nítidas na tela, na impressão e em prints. O PNG baixado tem 8 px por módulo.
- **Leitura de imagem:** usa o **jsQR**, testando a imagem em vários tamanhos (reduz fotos grandes de celular e
  amplia prints pequenos). Se ele não achar o QR, tenta o leitor nativo do navegador e depois o
  `html5-qrcode`.
- **Câmera:** usa o `html5-qrcode`. Fora do `localhost`, o navegador só libera a câmera em HTTPS.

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
| Frontend   | Vite, React, TypeScript, Tailwind CSS, React Router, lucide-react (ícones), @fontsource (fontes) |
| Web3       | wagmi, viem, MetaMask                                            |
| QR code    | qrcode.react (gerar), jsQR (ler imagem) e html5-qrcode (câmera)  |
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
