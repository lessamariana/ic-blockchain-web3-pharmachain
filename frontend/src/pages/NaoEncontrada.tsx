import { Aviso, LinkBotao, Pagina } from '../components/ui'

export function NaoEncontrada() {
  return (
    <Pagina className="lg:py-20">
      <Aviso centro titulo="Página não encontrada">
        <p>O endereço que você abriu não existe no PharmaChain.</p>
        <LinkBotao to="/" variante="secundario" tamanho="sm">
          Voltar para o início
        </LinkBotao>
      </Aviso>
    </Pagina>
  )
}
