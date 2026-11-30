export function encurtar(valor: string, inicio = 6, fim = 4): string {
  return valor.length <= inicio + fim + 1 ? valor : `${valor.slice(0, inicio)}…${valor.slice(-fim)}`
}

const formatoData = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short' })
const formatoDataHora = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' })

export function data(timestamp: number | bigint): string {
  return formatoData.format(new Date(Number(timestamp) * 1000))
}

export function dataHora(timestamp: number | bigint): string {
  return formatoDataHora.format(new Date(Number(timestamp) * 1000))
}

export const DIA = 86400

/** Converte "AAAA-MM-DD" para o timestamp do fim desse dia, no horário local. */
export function fimDoDia(iso: string): number {
  const [a, m, d] = iso.split('-').map(Number)
  return Math.floor(new Date(a, m - 1, d, 23, 59, 59).getTime() / 1000)
}

/** Data local "AAAA-MM-DD" daqui a N dias. */
export function isoDaquiA(dias: number): string {
  const d = new Date(Date.now() + dias * DIA * 1000)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function agora(): number {
  return Math.floor(Date.now() / 1000)
}
