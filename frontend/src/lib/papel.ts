/** Espelha o enum Papel do contrato. */
export const Papel = {
  Nenhum: 0,
  Admin: 1,
  Medico: 2,
  Farmacia: 3,
} as const

export type Papel = (typeof Papel)[keyof typeof Papel]

export const nomePapel: Record<Papel, string> = {
  [Papel.Nenhum]: 'Sem papel',
  [Papel.Admin]: 'Administrador',
  [Papel.Medico]: 'Médico',
  [Papel.Farmacia]: 'Farmácia',
}

/** Painel inicial de cada papel. */
export const rotaInicial: Record<Papel, string> = {
  [Papel.Nenhum]: '/verificar',
  [Papel.Admin]: '/admin',
  [Papel.Medico]: '/medico/nova',
  [Papel.Farmacia]: '/farmacia/verificar',
}
