import { Ban, CircleCheck, Clock, PackageCheck, SearchX, ShieldX, UserX, type LucideIcon } from 'lucide-react'
import { classesTom, infoStatus, Status, type Tom } from '../../lib/tipos'

/** Situações exibidas: os status do contrato mais o caso de hash que não confere. */
export type Situacao = number | 'hashInvalido' | 'numeracaoInvalida'

const icones: Record<number, LucideIcon> = {
  [Status.Inexistente]: SearchX,
  [Status.Ativa]: CircleCheck,
  [Status.Esgotada]: PackageCheck,
  [Status.Revogada]: Ban,
  [Status.Expirada]: Clock,
  [Status.MedicoInativo]: UserX,
}

export function infoSituacao(s: Situacao): { rotulo: string; tom: Tom; icone: LucideIcon } {
  if (s === 'hashInvalido') return { rotulo: 'Dados não conferem', tom: 'perigo', icone: ShieldX }
  if (s === 'numeracaoInvalida') return { rotulo: 'Numeração não confere', tom: 'perigo', icone: ShieldX }
  return { ...infoStatus[s], icone: icones[s] }
}

export function StatusBadge({ status, tamanho = 'sm' }: { status: Situacao | undefined; tamanho?: 'sm' | 'md' }) {
  if (status === undefined) return <span className="text-xs text-texto-suave">…</span>
  const { rotulo, tom, icone: Icone } = infoSituacao(status)
  return (
    <span
      className={`etiqueta inline-flex items-center gap-1.5 rounded-md border whitespace-nowrap ${
        tamanho === 'sm' ? 'px-2 py-1 text-sm' : 'px-3 py-1.5 text-base'
      } ${classesTom[tom]}`}
    >
      <Icone className={tamanho === 'sm' ? 'size-3.5' : 'size-4'} aria-hidden />
      {rotulo}
    </span>
  )
}
