import { Outlet } from 'react-router-dom'
import { LoaderCircle } from 'lucide-react'
import { useConnection } from 'wagmi'
import { redeEsperada } from '../../config'
import { usePapel } from '../../hooks/usePapel'
import { traduzirErro } from '../../lib/erros'
import { nomePapel, rotaInicial, Papel } from '../../lib/papel'
import { Aviso, LinkBotao, Pagina } from '../ui'
import { ConnectButton } from './ConnectButton'

/** Libera as rotas filhas só para os papéis indicados, conforme papelDe no contrato (RNF03). */
export function RoleGuard({ permitidos }: { permitidos: Papel[] }) {
  const { chainId } = useConnection()
  const { papel, carregando, erro, conectado, contratoConfigurado } = usePapel()
  const nomes = permitidos.map((p) => nomePapel[p]).join(' ou ')

  let conteudo
  if (!contratoConfigurado) {
    conteudo = (
      <Aviso centro tom="alerta" titulo="Contrato não configurado">
        <p>
          Defina <code className="font-mono">VITE_CONTRACT_ADDRESS</code> no <code className="font-mono">.env</code> do frontend
          com o endereço do PharmaChain na rede {redeEsperada.name}.
        </p>
      </Aviso>
    )
  } else if (!conectado) {
    conteudo = (
      <Aviso centro titulo={`Área restrita: ${nomes}`}>
        <p>Conecte a carteira cadastrada para acessar esta área.</p>
        <ConnectButton />
      </Aviso>
    )
  } else if (chainId !== redeEsperada.id) {
    conteudo = (
      <Aviso centro tom="alerta" titulo="Rede incorreta">
        <p>Troque a carteira para a rede {redeEsperada.name} pelo aviso no topo da página.</p>
      </Aviso>
    )
  } else if (carregando) {
    conteudo = (
      <p className="flex items-center justify-center gap-2 text-texto-suave">
        <LoaderCircle className="size-4 animate-spin" aria-hidden />
        Verificando o papel da carteira…
      </p>
    )
  } else if (erro) {
    conteudo = (
      <Aviso centro tom="perigo" titulo="Não foi possível ler o contrato">
        <p>{traduzirErro(erro)}</p>
        <p>Confira se o endereço do contrato e a rede no .env estão corretos.</p>
      </Aviso>
    )
  } else if (!permitidos.includes(papel)) {
    conteudo = (
      <Aviso centro tom="perigo" titulo="Acesso não permitido">
        <p>
          Esta área é para {nomes}. A carteira conectada está cadastrada como <strong>{nomePapel[papel]}</strong>.
        </p>
        <LinkBotao to={rotaInicial[papel]} variante="secundario" tamanho="sm">
          {papel === Papel.Nenhum ? 'Ir para a verificação pública' : 'Ir para o meu portal'}
        </LinkBotao>
      </Aviso>
    )
  } else {
    return <Outlet />
  }

  return <Pagina className="lg:py-20">{conteudo}</Pagina>
}
