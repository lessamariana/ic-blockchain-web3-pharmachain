import { data } from '../../lib/formato'
import type { PayloadV1 } from '../../lib/qrPayload'
import { nomeTipo } from '../../lib/tipos'

/** Dados que vieram no QR. A farmácia confere nome e CPF com o documento do paciente. */
export function DadosDoQR({ payload }: { payload: PayloadV1 }) {
  const linhas: [string, string][] = [
    ['Paciente', payload.paciente],
    ['CPF', payload.cpf],
    ['Medicamento', `${payload.medicamento} · ${payload.dosagem}`],
    ['Posologia', payload.posologia],
    ['Tipo', nomeTipo(payload.tipo)],
    ...(payload.numeracao ? [['Numeração', payload.numeracao] as [string, string]] : []),
    ['Validade', data(payload.validade)],
    ['Médico', `${payload.medico.nome} · CRM ${payload.medico.crm}`],
  ]
  return (
    <dl className="grid gap-x-6 gap-y-4 rounded-lg bg-superficie-sutil p-4 text-sm sm:grid-cols-2">
      {linhas.map(([rotulo, valor]) => (
        <div key={rotulo} className="min-w-0 space-y-0.5">
          <dt className="etiqueta text-base text-texto-suave">{rotulo}</dt>
          <dd className="font-medium break-words">{valor}</dd>
        </div>
      ))}
    </dl>
  )
}
