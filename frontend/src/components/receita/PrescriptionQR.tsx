import { useLayoutEffect, useRef, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { Download, Printer } from 'lucide-react'
import { data, encurtar } from '../../lib/formato'
import { serializarPayload, type PayloadV1 } from '../../lib/qrPayload'
import { modulosDoSvg, svgParaPng } from '../../lib/qrImagem'
import { nomeTipo } from '../../lib/tipos'
import { Logo } from '../layout/Logo'
import { Botao } from '../ui'

/** Pixels por módulo na tela: 3 deixa o QR com ~300 px e bordas nítidas. */
const PIXELS_TELA = 3

/** QR code da receita com botões para baixar o PNG e imprimir (RF05). Sempre em fundo claro, para leitura. */
export function PrescriptionQR({ payload }: { payload: PayloadV1 }) {
  const svg = useRef<SVGSVGElement>(null)
  const [lado, setLado] = useState<number>()
  const [baixando, setBaixando] = useState(false)

  // Tamanho múltiplo exato do número de módulos: cada quadradinho com pixels inteiros, sem borrar.
  useLayoutEffect(() => {
    if (svg.current) setLado(modulosDoSvg(svg.current) * PIXELS_TELA)
  }, [payload])

  async function baixar() {
    if (!svg.current) return
    setBaixando(true)
    try {
      const link = document.createElement('a')
      link.href = await svgParaPng(svg.current)
      link.download = `receita-${payload.id.slice(2, 10)}.png`
      link.click()
    } finally {
      setBaixando(false)
    }
  }

  const linhas: [string, string][] = [
    ['Paciente', payload.paciente],
    ['Medicamento', `${payload.medicamento} · ${payload.dosagem}`],
    ['Posologia', payload.posologia],
    ['Tipo', nomeTipo(payload.tipo)],
    ...(payload.numeracao ? [['Numeração', payload.numeracao] as [string, string]] : []),
    ['Validade', data(payload.validade)],
    ['Dispensações', String(payload.maxDispensacoes)],
    ['Médico', `${payload.medico.nome} · CRM ${payload.medico.crm}`],
  ]

  return (
    <div className="space-y-4">
      <div className="area-impressao overflow-hidden rounded-xl border border-[#dcded5] bg-white text-[#10262b]">
        <div className="flex items-center justify-between gap-3 border-b border-[#dcded5] px-5 py-3">
          <Logo negativa={false} className="h-8" />
          <span className="etiqueta text-lg text-[#0c7489]">Receita digital</span>
        </div>
        <div className="flex flex-col items-center gap-6 p-5 md:flex-row md:items-start">
          {/* Preto puro e margem de 4 módulos: o payload é longo e precisa ser lido por câmera. */}
          <QRCodeSVG
            ref={svg}
            value={serializarPayload(payload)}
            level="M"
            marginSize={4}
            fgColor="#000000"
            bgColor="#ffffff"
            size={lado ?? 300}
            className="max-w-full shrink-0"
            title="QR code da receita"
          />
          <dl className="grid w-full grid-cols-[auto_1fr] gap-x-4 gap-y-2">
            {linhas.map(([r, v]) => (
              <div key={r} className="contents">
                <dt className="text-[#4a5f63]">{r}</dt>
                <dd className="font-medium break-words">{v}</dd>
              </div>
            ))}
            <dt className="text-[#4a5f63]">ID</dt>
            <dd className="font-mono text-sm">{encurtar(payload.id, 10, 8)}</dd>
          </dl>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Botao onClick={() => void baixar()} disabled={baixando}>
          <Download aria-hidden />
          Baixar PNG
        </Botao>
        <Botao variante="secundario" onClick={() => window.print()}>
          <Printer aria-hidden />
          Imprimir
        </Botao>
      </div>
    </div>
  )
}
