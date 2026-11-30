/** Espelha o enum TipoReceita do contrato. A ordem importa. */
export const tiposReceita = [
  { codigo: 0, nome: 'Simples', descricao: 'Receita comum' },
  { codigo: 1, nome: 'Antimicrobiano', descricao: 'Antibióticos (RDC 471/2021)' },
  { codigo: 2, nome: 'Controle especial', descricao: 'Listas C1 e C5' },
  { codigo: 3, nome: 'Notificação A', descricao: 'Amarela: listas A1, A2 e A3' },
  { codigo: 4, nome: 'Notificação B', descricao: 'Azul: lista B1' },
  { codigo: 5, nome: 'Notificação B2', descricao: 'Azul: lista B2' },
  { codigo: 6, nome: 'Retinoide', descricao: 'Notificação especial: lista C2' },
  { codigo: 7, nome: 'Talidomida', descricao: 'Notificação especial: lista C3' },
] as const

export const TIPO_ANTIMICROBIANO = 1

/** Validade de antimicrobiano sem uso contínuo (RDC 471/2021). O contrato só aplica o teto de 90 dias. */
export const DIAS_ANTIMICROBIANO_SIMPLES = 10

export function nomeTipo(codigo: number): string {
  return tiposReceita[codigo]?.nome ?? `Tipo ${codigo}`
}

export function temTipo(mascara: bigint, codigo: number): boolean {
  return (mascara & (1n << BigInt(codigo))) !== 0n
}

/** Espelha o enum Status do contrato. */
export const Status = {
  Inexistente: 0,
  Ativa: 1,
  Esgotada: 2,
  Revogada: 3,
  Expirada: 4,
  MedicoInativo: 5,
} as const

export type Tom = 'ok' | 'alerta' | 'perigo' | 'neutro'

export const infoStatus: Record<number, { rotulo: string; tom: Tom; texto: string }> = {
  [Status.Inexistente]: {
    rotulo: 'Não encontrada',
    tom: 'perigo',
    texto: 'Não existe receita com este ID neste contrato.',
  },
  [Status.Ativa]: { rotulo: 'Válida', tom: 'ok', texto: 'A receita pode ser dispensada.' },
  [Status.Esgotada]: {
    rotulo: 'Esgotada',
    tom: 'neutro',
    texto: 'Todas as dispensações permitidas já foram feitas.',
  },
  [Status.Revogada]: { rotulo: 'Revogada', tom: 'perigo', texto: 'O médico revogou esta receita.' },
  [Status.Expirada]: { rotulo: 'Expirada', tom: 'alerta', texto: 'A validade da receita já passou.' },
  [Status.MedicoInativo]: {
    rotulo: 'Médico desativado',
    tom: 'perigo',
    texto: 'O médico que emitiu foi desativado; a receita não pode ser dispensada.',
  },
}

/** Espelha o enum MotivoRevogacao do contrato. */
export const motivosRevogacao = [
  'Erro de prescrição',
  'Troca de medicamento',
  'Solicitação do paciente',
  'Outro',
] as const

export const classesTom: Record<Tom, string> = {
  ok: 'border-marca/40 bg-marca-suave text-marca-forte',
  alerta: 'border-alerta/40 bg-alerta-suave text-alerta',
  perigo: 'border-perigo/40 bg-perigo-suave text-perigo',
  neutro: 'border-borda bg-superficie text-texto-suave',
}
