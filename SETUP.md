# Setup do ambiente local de desenvolvimento

Guia rápido para preparar máquina, editor, navegador em modo debug e **MetaMask**. Complementa o `README.md` do projeto.

As seções que dependem do sistema operacional têm subseções para **macOS**, **Windows** e **Linux**:

- **macOS:** comandos para o terminal padrão (**zsh**).
- **Windows:** comandos para o **PowerShell** (Windows Terminal ou o terminal integrado do VS Code/Cursor).
- **Linux:** comandos para **Bash** em distribuições baseadas em **Debian/Ubuntu** (`apt`), com equivalentes para **Fedora** (`dnf`) quando mudam. Se você usa zsh, troque `~/.bashrc` por `~/.zshrc`.

---

## 1. Node.js e projeto

Instale **Node.js** ≥ 18 (inclui **npm**). Recomendamos usar um gerenciador de versões (**nvm**), que facilita updates e troca de versão.

### 1.1 macOS

No macOS, prefira instalar o **nvm** via **Homebrew**:

```bash
brew update
brew install nvm

mkdir -p ~/.nvm

# Adicione no ~/.zshrc:
export NVM_DIR="$HOME/.nvm"
[ -s "$(brew --prefix nvm)/nvm.sh" ] && . "$(brew --prefix nvm)/nvm.sh"
[ -s "$(brew --prefix nvm)/etc/bash_completion.d/nvm" ] && . "$(brew --prefix nvm)/etc/bash_completion.d/nvm"

# Recarregar o shell (ou feche e abra o terminal)
source ~/.zshrc

# Instalar e usar o LTS mais recente
nvm install --lts
nvm use --lts
nvm alias default 'lts/*'
```

### 1.2 Windows

No Windows, o `nvm` original não funciona. Use o **nvm-windows** (projeto separado, com comandos parecidos), instalado via **winget**:

```powershell
winget install CoreyButler.NVMforWindows
```

Feche e abra o terminal (para carregar o `PATH` novo) e rode:

```powershell
# Instalar e usar o LTS mais recente
nvm install lts
nvm use lts

# Ver versões instaladas
nvm list
```

> - O `nvm use` cria um link simbólico em `C:\Program Files`; se der erro de permissão, rode o terminal **como Administrador** (ou ative o **Modo de Desenvolvedor** do Windows).
> - Se você já tinha Node.js instalado pelo instalador oficial, desinstale-o antes (Painel de Controle → Programas) para não conflitar com o nvm-windows.
> - Alternativa sem gerenciador de versões: `winget install OpenJS.NodeJS.LTS`.
> - Se preferir trabalhar no **WSL** (Ubuntu dentro do Windows), siga a seção **1.3 Linux** dentro do terminal do WSL. O Chrome continua rodando no Windows (seção 3.2), e `localhost` do WSL é acessível pelo navegador do Windows.

Se o PowerShell bloquear o `npm` com erro do tipo _"npm.ps1 cannot be loaded because running scripts is disabled"_, libere scripts locais para o seu usuário:

```powershell
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
```

### 1.3 Linux

Evite o pacote `nodejs` do repositório da distribuição: costuma estar desatualizado e exige `sudo` para pacotes globais. Instale o **nvm** pelo script oficial ([nvm-sh/nvm](https://github.com/nvm-sh/nvm); confira no README a versão mais recente do script):

```bash
# Dependências (Debian/Ubuntu)
sudo apt update
sudo apt install -y curl build-essential

# Fedora: sudo dnf install -y curl gcc-c++ make

# Instalar o nvm (o script já adiciona as linhas necessárias no ~/.bashrc)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.3/install.sh | bash

# Recarregar o shell (ou feche e abra o terminal)
source ~/.bashrc

# Instalar e usar o LTS mais recente
nvm install --lts
nvm use --lts
nvm alias default 'lts/*'
```

> Com o nvm, **não use `sudo`** com `npm` (ex.: `sudo npm install -g ...`): os pacotes ficam na sua pasta de usuário e o `sudo` causa erros de permissão (`EACCES`) depois.

### 1.4 Verificação (todos)

```bash
node -v
npm -v
```

Depois, entre na pasta da aula que você vai rodar e siga as instruções do `README.md` daquela aula (instalação, compile, scripts, etc.).

---

## 2. Extensões recomendadas (VS Code / Cursor)

Instale pelo painel **Extensions** (`Cmd + Shift + X` no macOS, `Ctrl + Shift + X` no Windows e no Linux) ou pelo CLI, se preferir.

| Extensão                      | Publicador       | Para que serve neste curso                                                                                                           |
| ----------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| **Solidity**                  | Nomic Foundation | Syntax highlight, formatação e integração com **Hardhat** (`hardhat.config.js`, `contracts/`).                                       |
| **Prettier - Code formatter** | Prettier         | Formatação consistente de JS/HTML/CSS/JSON (alinhado ao `settings.json` do workspace, se existir).                                   |
| **Mermaid**                   | MermaidChart     | Visualizar e editar diagramas **Mermaid** (ex.: fluxogramas no `README.md`).                                                         |
| **ETHover**                   | tintinweb        | Ao passar o mouse sobre endereços Ethereum no código, mostra infos/ações úteis para ler e depurar endereços de contrato e carteiras. |

Exemplo de instalação via CLI (VS Code; troque `code` por `cursor` se usar o CLI do Cursor). Os comandos são os mesmos nos três sistemas:

```bash
code --install-extension NomicFoundation.hardhat-solidity
code --install-extension esbenp.prettier-vscode
code --install-extension MermaidChart.vscode-mermaid-chart
code --install-extension tintinweb.vscode-ethover
```

> - Os IDs exatos podem mudar entre versões da loja; se algum comando falhar, busque pelo **nome** e **autor** na tabela acima.
> - Se `code`/`cursor` não for reconhecido no terminal:
>   - **macOS:** Command Palette → **Shell Command: Install 'code' command in PATH**.
>   - **Windows:** marque **Add to PATH** no instalador (ou reinstale) e abra um terminal novo.
>   - **Linux:** os pacotes `.deb`/`.rpm` do VS Code já instalam o comando `code`. Para o Cursor (AppImage), use a Command Palette → **Shell Command: Install 'cursor' command**.

---

## 3. Google Chrome em modo remote debugging

Útil para anexar o **debugger** do VS Code/Cursor à mesma instância do Chrome que tem a **MetaMask** (extensões não rodam no "Simple Browser" embutido).

Parâmetros usados nos três sistemas:

- **`--remote-debugging-port=9222`**: porta que o `launch.json` do workspace usa para **Attach**.
- **`--user-data-dir=...`**: perfil separado (não mistura com o Chrome do dia a dia). Versões recentes do Chrome **exigem** um perfil não padrão para habilitar o remote debugging.

### 3.1 macOS

Comando completo:

```bash
open -n -a "Google Chrome" --args --remote-debugging-port=9222 --user-data-dir="/tmp/chrome_dev_test"
```

Você pode trocar o perfil para uma pasta fixa, ex.: `"$HOME/chrome-debug-profile"` (assim a MetaMask instalada nele não se perde).

**Alias sugerido (zsh):** edite `~/.zshrc` (ou `~/.bashrc` no Bash) e adicione:

```bash
# Chrome só para debug Web3 + MetaMask (porta 9222)
alias chrome-debug='open -n -a "Google Chrome" --args --remote-debugging-port=9222 --user-data-dir="$HOME/chrome-debug-profile"'
```

Depois:

```bash
source ~/.zshrc
chrome-debug
```

### 3.2 Windows

Feche **todas** as janelas do Chrome antes (inclusive em segundo plano, na bandeja do sistema); caso contrário, o Chrome pode reaproveitar a instância existente e ignorar a porta de debug.

Comando completo (PowerShell):

```powershell
& "$env:ProgramFiles\Google\Chrome\Application\chrome.exe" --remote-debugging-port=9222 --user-data-dir="$env:TEMP\chrome_dev_test"
```

> Se o Chrome não estiver nesse caminho, tente `"${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe"` ou `"$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe"`.

Você pode trocar o perfil para uma pasta fixa, ex.: `"$env:USERPROFILE\chrome-debug-profile"` (assim a MetaMask instalada nele não se perde).

**Função sugerida (PowerShell):** o equivalente ao alias é uma função no seu perfil do PowerShell. Crie/abra o arquivo de perfil:

```powershell
if (!(Test-Path $PROFILE)) { New-Item -Path $PROFILE -ItemType File -Force }
notepad $PROFILE
```

Adicione:

```powershell
# Chrome só para debug Web3 + MetaMask (porta 9222)
function chrome-debug {
    & "$env:ProgramFiles\Google\Chrome\Application\chrome.exe" --remote-debugging-port=9222 --user-data-dir="$env:USERPROFILE\chrome-debug-profile"
}
```

Depois:

```powershell
. $PROFILE
chrome-debug
```

> Alternativa sem terminal: crie um **atalho** do Chrome na área de trabalho, abra **Propriedades** e, no campo **Destino**, acrescente depois do caminho do `chrome.exe`: `--remote-debugging-port=9222 --user-data-dir="%USERPROFILE%\chrome-debug-profile"`.

### 3.3 Linux

Se o Chrome ainda não estiver instalado, baixe o pacote oficial:

```bash
# Debian/Ubuntu
wget https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb
sudo apt install -y ./google-chrome-stable_current_amd64.deb

# Fedora
sudo dnf install -y https://dl.google.com/linux/direct/google-chrome-stable_current_x86_64.rpm
```

Comando completo:

```bash
google-chrome --remote-debugging-port=9222 --user-data-dir="/tmp/chrome_dev_test" >/dev/null 2>&1 &
```

- O `&` no final libera o terminal; o redirecionamento esconde os logs do Chrome.
- Assim como no Windows, se já houver um Chrome aberto com o **mesmo** perfil, a nova janela reaproveita a instância existente e ignora a porta. Com um `--user-data-dir` exclusivo isso não acontece.
- Você pode trocar o perfil para uma pasta fixa, ex.: `"$HOME/chrome-debug-profile"` (assim a MetaMask instalada nele não se perde).

> **Chromium** também funciona (a MetaMask é instalada pela mesma Chrome Web Store): troque `google-chrome` por `chromium` ou `chromium-browser`, conforme a distribuição. Se o Chromium for **snap** (padrão no Ubuntu), use um perfil dentro de `$HOME`, pois o snap não enxerga o `/tmp` do sistema.

**Alias sugerido (Bash):** edite `~/.bashrc` (ou `~/.zshrc` no zsh) e adicione:

```bash
# Chrome só para debug Web3 + MetaMask (porta 9222)
alias chrome-debug='google-chrome --remote-debugging-port=9222 --user-data-dir="$HOME/chrome-debug-profile" >/dev/null 2>&1 &'
```

Depois:

```bash
source ~/.bashrc
chrome-debug
```

### 3.4 Uso (todos)

Abra `http://localhost:3000` nessa janela e use a configuração de debug **"Chrome: anexar (porta 9222)"** se estiver no mesmo workspace.

Para confirmar que a porta de debug está ativa, acesse `http://localhost:9222/json/version` em qualquer navegador: deve retornar um JSON com a versão do Chrome.

---

## 4. Instalar a MetaMask (carteira)

Os passos são os mesmos nos três sistemas.

1. Abra o **Chrome** (de preferência a janela iniciada com `chrome-debug`, se for depurar com o editor).
2. Acesse o site oficial: [https://metamask.io](https://metamask.io) → **Download** → extensão **Chrome**, **ou** instale pela [Chrome Web Store](https://chrome.google.com/webstore) (busque "MetaMask" e confirme o desenvolvedor oficial).
3. **Criar uma nova carteira** ou **importar** com a frase secreta (apenas para estudo: nunca use frase de carteira real em rede local compartilhada).
4. Defina uma senha local da extensão quando pedido.
5. Para esta aula, na rede **Hardhat local** você pode **importar uma conta** usando uma **private key** impressa no terminal ao rodar `npm run chain` (contas de teste; não use em mainnet).

Depois de instalar, configure a rede local na MetaMask:

- **RPC:** `http://127.0.0.1:8545`
- **Chain ID:** `31337`
- **Símbolo nativo:** `ETH` (rótulo; são ETH fictícios na rede local)
- Importar uma conta com **private key** listada no terminal do `hardhat node` (ou usar conta já criada na extensão).

A MetaMask pode exibir **avisos** para rede custom com símbolo ETH: é comportamento esperado de segurança, não indica erro no Hardhat.

> Como o perfil do Chrome em debug é separado, a MetaMask precisa ser instalada **nele** (não aparece automaticamente a partir do seu Chrome do dia a dia). Se usar perfil temporário (`/tmp/...` no macOS e no Linux, ou `$env:TEMP\...` no Windows), a extensão pode sumir ao limpar a pasta ou reiniciar a máquina.

---

## 5. Checklist antes da demo

| Passo     | Comando / ação                                                                                                    |
| --------- | ----------------------------------------------------------------------------------------------------------------- |
| Nó local  | `npm run chain` (manter aberto)                                                                                   |
| Deploy    | `npm run deploy:local` → copiar endereço para `CONTRACT_ADDRESS` em `frontend/app.js`                             |
| Front     | `npm run frontend` ou `npm run frontend:dev`                                                                      |
| Navegador | Chrome com debug, se for usar breakpoints → `chrome-debug` (alias no macOS/Linux ou função no PowerShell, seção 3) |
| MetaMask  | Rede **31337**, mesma conta/contas de teste que receberam ETH do nó                                               |

---

## 6. Problemas comuns

### 6.1 Gerais

- **Porta 9222 em uso:** feche outras instâncias do Chrome em debug ou mude a porta (e o `launch.json`).
- **Porta 3000 em uso:** encerre o outro `node frontend.js` ou mude a porta em `frontend.js` (e acesse a URL nova).
- **MetaMask sem rede:** use cadastro manual ou o fluxo `?showHardhatNetwork=1` descrito no `README.md`.

### 6.2 macOS

- **Descobrir quem está usando uma porta:**

  ```bash
  lsof -i :3000
  kill <PID>
  ```

### 6.3 Windows

- **Descobrir quem está usando uma porta:**

  ```powershell
  netstat -ano | findstr :3000
  taskkill /PID <PID> /F
  ```

- **`npm.ps1 cannot be loaded`:** veja o `Set-ExecutionPolicy` na seção 1.2.
- **`nvm use` falha com erro de permissão:** rode o terminal como Administrador ou ative o Modo de Desenvolvedor.
- **Firewall do Windows:** na primeira execução de `npm run chain` ou do front, o Windows pode perguntar se o Node.js pode acessar a rede. Permita em **redes privadas** (o acesso local em `127.0.0.1` funciona de qualquer forma).
- **Chrome abre, mas a porta 9222 não responde:** havia outra instância do Chrome aberta. Feche todas (confira no Gerenciador de Tarefas) e rode `chrome-debug` de novo.

### 6.4 Linux

- **Descobrir quem está usando uma porta:**

  ```bash
  ss -ltnp | grep :3000
  # ou: lsof -i :3000
  kill <PID>
  ```

- **`nvm: command not found`:** o shell não carregou o nvm. Rode `source ~/.bashrc` (ou `~/.zshrc`) ou abra um terminal novo; se persistir, confira se as linhas `export NVM_DIR=...` foram adicionadas ao arquivo.
- **`EACCES` ao instalar pacotes com npm:** algum comando foi rodado com `sudo`. Não use `sudo` com o npm do nvm; se necessário, corrija o dono da pasta: `sudo chown -R "$USER" ~/.npm ~/.nvm`.
- **`google-chrome: command not found`:** o Chrome não está instalado (seção 3.3) ou você usa Chromium; ajuste o alias para `chromium`/`chromium-browser`.
- **Chrome abre, mas a porta 9222 não responde:** havia outra instância usando o mesmo perfil. Encerre com `pkill -f chrome-debug-profile` e rode `chrome-debug` de novo.

Para mais detalhes do fluxo didático, veja `README.md` na mesma pasta.
