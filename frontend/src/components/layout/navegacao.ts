import { Papel } from '../../lib/papel'

export type ItemMenu = { para: string; rotulo: string; prefixo: string; papel?: Papel }

/** Itens do menu principal. Os portais levam o papel que dá acesso a eles. */
export const itensMenu: ItemMenu[] = [
  { para: '/', rotulo: 'Início', prefixo: '/' },
  { para: '/verificar', rotulo: 'Verificar receita', prefixo: '/verificar' },
  { para: '/medico/nova', rotulo: 'Médico', prefixo: '/medico', papel: Papel.Medico },
  { para: '/farmacia/verificar', rotulo: 'Farmácia', prefixo: '/farmacia', papel: Papel.Farmacia },
  { para: '/admin', rotulo: 'Administração', prefixo: '/admin', papel: Papel.Admin },
]

/**
 * Sem carteira (ou sem papel), mostra todos os portais para quem está conhecendo o sistema.
 * Com um papel, mostra só o portal dele, além das páginas públicas.
 */
export function itensVisiveis(papel: Papel, conectado: boolean): ItemMenu[] {
  if (!conectado || papel === Papel.Nenhum) return itensMenu
  return itensMenu.filter((i) => i.papel === undefined || i.papel === papel)
}

export function estaAtivo(item: ItemMenu, caminho: string): boolean {
  return item.prefixo === '/' ? caminho === '/' : caminho.startsWith(item.prefixo)
}
