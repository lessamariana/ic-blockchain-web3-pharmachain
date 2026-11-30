import type { ResultadoVerificacao } from '../hooks/useVerificacao'
import { encurtar } from '../lib/formato'
import { classesTom, infoStatus, nomeTipo, Status, type Tom } from '../lib/tipos'

/** Resultado da verificação com cor e texto claro para cada situação (RF09). */
export function VerificationResult({ resultado }: { resultado: ResultadoVerificacao }) {
  const { status, hashConfere, numeracaoConfere } = resultado

  let titulo: string
  let texto: string
  let tom: Tom

  if (status === Status.Inexistente) {
    ;({ rotulo: titulo, texto, tom } = infoStatus[status])
  } else if (!hashConfere) {
    titulo = 'Dados não conferem'
    texto = 'O conteúdo do QR foi alterado ou não corresponde à receita registrada. Não dispense.'
    tom = 'perigo'
  } else if (numeracaoConfere === false) {
    titulo = 'Numeração não confere'
    texto = 'A numeração do QR é diferente da registrada pelo médico. Não dispense.'
    tom = 'perigo'
  } else {
    ;({ rotulo: titulo, texto, tom } = infoStatus[status])
  }

  return (
    <div className={`rounded-xl border p-5 ${classesTom[tom]}`}>
      <p className="text-xl font-bold">{titulo}</p>
      <p className="mt-1 text-sm">{texto}</p>
      {status !== Status.Inexistente && (
        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm text-texto sm:grid-cols-4">
          <div>
            <dt className="text-xs text-texto-suave">Integridade</dt>
            <dd className="font-medium">{hashConfere ? 'Hash confere' : 'Hash diferente'}</dd>
          </div>
          <div>
            <dt className="text-xs text-texto-suave">Dispensações</dt>
            <dd className="font-medium">
              {resultado.dispensacoes ?? '…'} de {resultado.maxDispensacoes ?? '…'}
              {status === Status.Ativa && ` (restam ${resultado.restantes})`}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-texto-suave">Tipo registrado</dt>
            <dd className="font-medium">
              {resultado.tipoRegistrado === undefined ? '…' : nomeTipo(resultado.tipoRegistrado)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-texto-suave">Médico emissor</dt>
            <dd className="font-mono text-xs" title={resultado.medico}>
              {encurtar(resultado.medico)}
            </dd>
          </div>
        </dl>
      )}
    </div>
  )
}
