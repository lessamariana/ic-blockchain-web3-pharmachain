import { useRef } from 'react'
import { QRCodeCanvas } from 'qrcode.react'
import { data, encurtar } from '../lib/formato'
import { serializarPayload, type PayloadV1 } from '../lib/qrPayload'
import { nomeTipo } from '../lib/tipos'
import { Botao } from './ui'

/** QR code da receita com botões para baixar o PNG e imprimir (RF05). */
export function PrescriptionQR({ payload }: { payload: PayloadV1 }) {
  const area = useRef<HTMLDivElement>(null)

  function baixar() {
    const canvas = area.current?.querySelector('canvas')
    if (!canvas) return
    const link = document.createElement('a')
    link.href = canvas.toDataURL('image/png')
    link.download = `receita-${payload.id.slice(2, 10)}.png`
    link.click()
  }

  return (
    <div className="space-y-4">
      <div ref={area} className="area-impressao flex flex-col items-center gap-4 rounded-xl bg-white p-6 text-black sm:flex-row sm:items-start">
        <QRCodeCanvas value={serializarPayload(payload)} size={256} level="M" marginSize={2} />
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
          <dt className="text-neutral-500">Paciente</dt>
          <dd className="font-medium">{payload.paciente}</dd>
          <dt className="text-neutral-500">Medicamento</dt>
          <dd>
            {payload.medicamento} {payload.dosagem}
          </dd>
          <dt className="text-neutral-500">Posologia</dt>
          <dd>{payload.posologia}</dd>
          <dt className="text-neutral-500">Tipo</dt>
          <dd>{nomeTipo(payload.tipo)}</dd>
          {payload.numeracao && (
            <>
              <dt className="text-neutral-500">Numeração</dt>
              <dd>{payload.numeracao}</dd>
            </>
          )}
          <dt className="text-neutral-500">Validade</dt>
          <dd>{data(payload.validade)}</dd>
          <dt className="text-neutral-500">Dispensações</dt>
          <dd>{payload.maxDispensacoes}</dd>
          <dt className="text-neutral-500">Médico</dt>
          <dd>
            {payload.medico.nome} · CRM {payload.medico.crm}
          </dd>
          <dt className="text-neutral-500">ID</dt>
          <dd className="font-mono text-xs">{encurtar(payload.id, 10, 8)}</dd>
        </dl>
      </div>
      <div className="flex flex-wrap gap-2">
        <Botao onClick={baixar}>Baixar PNG</Botao>
        <Botao variante="secundario" onClick={() => window.print()}>
          Imprimir
        </Botao>
      </div>
    </div>
  )
}
