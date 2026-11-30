import { Link, Outlet } from 'react-router-dom'
import { useConnection } from 'wagmi'
import { redeEsperada } from '../config'
import { usePapel } from '../hooks/usePapel'
import { traduzirErro } from '../lib/erros'
import { nomePapel, rotaInicial, Papel } from '../lib/papel'
import { Aviso } from './Aviso'
import { ConnectButton } from './ConnectButton'

/** Libera as rotas filhas só para os papéis indicados, conforme papelDe no contrato. */
export function RoleGuard({ permitidos }: { permitidos: Papel[] }) {
  const { chainId } = useConnection()
  const { papel, carregando, erro, conectado, contratoConfigurado } = usePapel()
  const nomes = permitidos.map((p) => nomePapel[p]).join(' ou ')

  if (!contratoConfigurado) {
    return (
      <Aviso titulo="Contrato não configurado" tipo="alerta">
        <p>
          Defina <code className="font-mono">VITE_CONTRACT_ADDRESS</code> no arquivo{' '}
          <code className="font-mono">frontend/.env</code> com o endereço do PharmaChain na rede{' '}
          {redeEsperada.name}.
        </p>
      </Aviso>
    )
  }

  if (!conectado) {
    return (
      <Aviso titulo={`Área restrita: ${nomes}`}>
        <p>Conecte a carteira cadastrada para acessar esta área.</p>
        <ConnectButton />
      </Aviso>
    )
  }

  if (chainId !== redeEsperada.id) {
    return (
      <Aviso titulo="Rede incorreta" tipo="alerta">
        <p>Troque a carteira para a rede {redeEsperada.name} usando o aviso no topo da página.</p>
      </Aviso>
    )
  }

  if (carregando) {
    return <p className="text-center text-texto-suave">Verificando o papel da carteira…</p>
  }

  if (erro) {
    return (
      <Aviso titulo="Não foi possível ler o contrato" tipo="perigo">
        <p>{traduzirErro(erro)}</p>
        <p>Confira se o endereço do contrato e a rede no .env estão corretos.</p>
      </Aviso>
    )
  }

  if (!permitidos.includes(papel)) {
    return (
      <Aviso titulo="Acesso não permitido" tipo="perigo">
        <p>
          Esta área é para {nomes}. A carteira conectada está cadastrada como{' '}
          <strong>{nomePapel[papel]}</strong>.
        </p>
        <Link to={rotaInicial[papel]} className="inline-block font-medium text-marca hover:underline">
          {papel === Papel.Nenhum ? 'Ir para a verificação pública' : 'Ir para o meu painel'}
        </Link>
      </Aviso>
    )
  }

  return <Outlet />
}
