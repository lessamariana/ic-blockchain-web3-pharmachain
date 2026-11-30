import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { blocoInicial, enderecoContrato, linkExplorer, redeEsperada } from '../../config'
import { encurtar } from '../../lib/formato'
import { Logo } from './Logo'

const links = [
  { para: '/verificar', rotulo: 'Verificar receita' },
  { para: '/medico/nova', rotulo: 'Portal do médico' },
  { para: '/farmacia/verificar', rotulo: 'Portal da farmácia' },
  { para: '/admin', rotulo: 'Administração' },
]

export function Rodape() {
  const linkContrato = enderecoContrato ? linkExplorer(`address/${enderecoContrato}`) : undefined

  return (
    <footer className="bg-profundo text-profundo-texto">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-3">
        {/* A marca ocupa a linha inteira: o logo fica no tamanho cheio sem invadir as colunas. */}
        <div className="flex flex-col gap-3 border-b border-white/10 pb-8 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between lg:col-span-3">
          <Logo negativa className="h-10 sm:h-11" />
          <p className="text-base opacity-85">Receitas autênticas. Conexões confiáveis.</p>
        </div>

        <div className="space-y-3">
          <h2 className="etiqueta text-lg text-turquesa">Acessos</h2>
          <ul className="space-y-2 text-sm">
            {links.map((l) => (
              <li key={l.para}>
                <Link to={l.para} className="inline-flex items-center gap-1 opacity-90 hover:text-turquesa hover:opacity-100">
                  {l.rotulo}
                  <ArrowUpRight className="size-3.5" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-3">
          <h2 className="etiqueta text-lg text-turquesa">Rede</h2>
          <ul className="space-y-2 text-sm opacity-90">
            <li>
              {redeEsperada.name} · chainId {redeEsperada.id}
            </li>
            <li>
              Contrato:{' '}
              {enderecoContrato ? (
                linkContrato ? (
                  <a href={linkContrato} target="_blank" rel="noreferrer" className="font-mono text-xs underline decoration-turquesa underline-offset-4 hover:text-turquesa">
                    {encurtar(enderecoContrato)}
                  </a>
                ) : (
                  <span className="font-mono text-xs">{encurtar(enderecoContrato)}</span>
                )
              ) : (
                'não configurado'
              )}
            </li>
            {enderecoContrato && <li>Publicado no bloco {blocoInicial.toString()}</li>}
          </ul>
        </div>

        <div className="space-y-3">
          <h2 className="etiqueta text-lg text-turquesa">Privacidade</h2>
          <ul className="space-y-2 text-sm opacity-90">
            <li>Dados do paciente viajam só no QR code</li>
            <li>Na blockchain fica apenas o hash com salt</li>
            <li>Verificação pública sem carteira</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-4 text-xs opacity-75 sm:flex-row sm:justify-between sm:px-6">
          <span>© 2026 PharmaChain · IC UFAL · Blockchain e Web3</span>
          <span>Dois anéis. Uma ligação compartilhada. Um registro de confiança.</span>
        </div>
      </div>
    </footer>
  )
}
