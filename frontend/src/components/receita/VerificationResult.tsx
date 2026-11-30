import type { ResultadoVerificacao } from '../../hooks/useVerificacao'
import { encurtar } from '../../lib/formato'
import { classesTom, infoStatus, nomeTipo, Status } from '../../lib/tipos'
import { infoSituacao, StatusBadge, type Situacao } from './StatusBadge'

/** Situação final: o hash e a numeração vêm antes do status, porque um QR alterado não deve parecer válido. */
export function situacaoDe(r: ResultadoVerificacao): Situacao {
  if (r.status === Status.Inexistente) return r.status
  if (!r.hashConfere) return 'hashInvalido'
  if (r.numeracaoConfere === false) return 'numeracaoInvalida'
  return r.status
}

const textos: Record<string, string> = {
  hashInvalido: 'O conteúdo do QR foi alterado ou não corresponde à receita registrada. Não dispense.',
  numeracaoInvalida: 'A numeração do QR é diferente da registrada pelo médico. Não dispense.',
}

/** Resultado da verificação com cor, ícone e texto claro para cada situação (RF09). */
export function VerificationResult({ resultado }: { resultado: ResultadoVerificacao }) {
  const situacao = situacaoDe(resultado)
  const { rotulo, tom, icone: Icone } = infoSituacao(situacao)
  const texto = typeof situacao === 'number' ? infoStatus[situacao].texto : textos[situacao]

  return (
    <section aria-live="polite" className={`rounded-xl border p-5 sm:p-6 ${classesTom[tom]}`}>
      <div className="flex items-start gap-3">
        <Icone className="mt-0.5 size-6 shrink-0" aria-hidden />
        <div className="min-w-0">
          <p className="font-display text-xl font-semibold">{rotulo}</p>
          <p className="mt-1 text-sm opacity-90">{texto}</p>
        </div>
      </div>

      {resultado.status !== Status.Inexistente && (
        <dl className="mt-5 grid gap-4 border-t border-current/15 pt-4 text-sm text-texto sm:grid-cols-4">
          <Item rotulo="Integridade">{resultado.hashConfere ? 'Hash confere' : 'Hash diferente'}</Item>
          <Item rotulo="Status no contrato">
            <StatusBadge status={resultado.status} />
          </Item>
          <Item rotulo="Dispensações">
            <span className="tabular">
              {resultado.dispensacoes ?? '…'} de {resultado.maxDispensacoes ?? '…'}
            </span>
            {resultado.status === Status.Ativa && <span className="text-texto-suave"> · restam {resultado.restantes}</span>}
          </Item>
          <Item rotulo="Tipo e médico">
            {resultado.tipoRegistrado === undefined ? '…' : nomeTipo(resultado.tipoRegistrado)}
            <span className="block font-mono text-xs text-texto-suave" title={resultado.medico}>
              {encurtar(resultado.medico)}
            </span>
          </Item>
        </dl>
      )}
    </section>
  )
}

function Item({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <dt className="etiqueta text-base text-texto-suave">{rotulo}</dt>
      <dd className="font-medium">{children}</dd>
    </div>
  )
}
