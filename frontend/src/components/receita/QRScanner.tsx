import { useEffect, useId, useRef, useState } from 'react'
import { Html5Qrcode } from 'html5-qrcode'
import { Camera, ClipboardPaste, ImageUp, ScanLine, type LucideIcon } from 'lucide-react'
import { lerPayload, type PayloadV1 } from '../../lib/qrPayload'
import { lerQrDeImagem } from '../../lib/qrImagem'
import { AreaTexto, Botao } from '../ui'

type Modo = 'camera' | 'imagem' | 'texto'

const abas: { id: Modo; rotulo: string; curto: string; icone: LucideIcon }[] = [
  { id: 'camera', rotulo: 'Câmera', curto: 'Câmera', icone: Camera },
  { id: 'imagem', rotulo: 'Imagem', curto: 'Imagem', icone: ImageUp },
  { id: 'texto', rotulo: 'Colar texto', curto: 'Texto', icone: ClipboardPaste },
]

/** Lê o QR da receita pela câmera, por imagem ou colando o texto, e valida o formato (RF08). */
export function QRScanner({ onLeitura }: { onLeitura: (payload: PayloadV1) => void }) {
  const [modo, setModo] = useState<Modo>('camera')
  const [erro, setErro] = useState<string>()
  const [texto, setTexto] = useState('')
  const [lendo, setLendo] = useState(false)
  const [lendoImagem, setLendoImagem] = useState(false)
  const idCamera = useId().replace(/:/g, '')
  const idArquivo = useId().replace(/:/g, '')
  const leitor = useRef<Html5Qrcode | null>(null)

  function processar(conteudo: string) {
    const r = lerPayload(conteudo)
    if (r.ok) {
      setErro(undefined)
      onLeitura(r.payload)
    } else {
      setErro(r.erro)
    }
  }

  async function pararCamera() {
    const l = leitor.current
    leitor.current = null
    setLendo(false)
    if (l?.isScanning) await l.stop().catch(() => undefined)
  }

  async function iniciarCamera() {
    setErro(undefined)
    try {
      const l = new Html5Qrcode(idCamera)
      leitor.current = l
      setLendo(true)
      await l.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        (conteudo) => {
          void pararCamera()
          processar(conteudo)
        },
        undefined,
      )
    } catch {
      setLendo(false)
      leitor.current = null
      setErro('Não foi possível abrir a câmera. Permita o acesso ou envie uma imagem do QR.')
    }
  }

  async function lerImagem(arquivo: File | undefined) {
    if (!arquivo) return
    setErro(undefined)
    setLendoImagem(true)
    try {
      processar(await lerQrDeImagem(arquivo, idArquivo))
    } catch {
      setErro('Não encontrei um QR code nesta imagem. Use o PNG baixado ou uma foto nítida, com o QR inteiro e bem iluminado.')
    } finally {
      setLendoImagem(false)
    }
  }

  useEffect(() => {
    return () => {
      void pararCamera()
    }
  }, [])

  function trocar(m: Modo) {
    void pararCamera()
    setErro(undefined)
    setModo(m)
  }

  return (
    <div className="space-y-4">
      <div
        role="tablist"
        aria-label="Forma de leitura"
        className="grid w-full grid-cols-3 rounded-lg border border-borda bg-superficie-sutil p-1 sm:inline-grid sm:w-auto"
      >
        {abas.map(({ id, rotulo, curto, icone: Icone }) => (
          <button
            key={id}
            role="tab"
            type="button"
            aria-selected={modo === id}
            onClick={() => trocar(id)}
            aria-label={rotulo}
            className={`inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-sm whitespace-nowrap transition-colors ${
              modo === id ? 'bg-superficie font-medium text-texto ring-1 ring-borda' : 'text-texto-suave hover:text-texto'
            }`}
          >
            <Icone className="size-4 shrink-0" aria-hidden />
            <span className="sm:hidden">{curto}</span>
            <span className="hidden sm:inline">{rotulo}</span>
          </button>
        ))}
      </div>

      {modo === 'camera' && (
        <div className="space-y-3">
          {/* Sempre no DOM: o leitor precisa do elemento visível ao iniciar. */}
          <div id={idCamera} className="mx-auto w-full max-w-sm overflow-hidden rounded-xl" />
          {!lendo && (
            <div className="grid place-items-center gap-3 rounded-xl border border-dashed border-borda-forte bg-superficie-sutil px-4 py-10 text-center">
              <ScanLine className="size-10 text-destaque" aria-hidden />
              <p className="text-sm text-texto-suave">Aponte a câmera para o QR code da receita apresentada pelo paciente.</p>
            </div>
          )}
          {lendo ? (
            <Botao variante="secundario" onClick={() => void pararCamera()}>
              Parar câmera
            </Botao>
          ) : (
            <Botao onClick={() => void iniciarCamera()}>
              <Camera aria-hidden />
              Abrir câmera
            </Botao>
          )}
        </div>
      )}

      {modo === 'imagem' && (
        <label className="grid cursor-pointer place-items-center gap-3 rounded-xl border border-dashed border-borda-forte bg-superficie-sutil px-4 py-10 text-center hover:border-destaque">
          <ImageUp className="size-10 text-destaque" aria-hidden />
          <span className="text-sm">
            {lendoImagem ? (
              <span className="text-texto-suave">Lendo a imagem…</span>
            ) : (
              <>
                <span className="font-medium text-destaque">Escolha uma imagem</span>
                <span className="text-texto-suave"> com o QR code (PNG, JPG)</span>
              </>
            )}
          </span>
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => void lerImagem(e.target.files?.[0])} />
          <div id={idArquivo} className="hidden" />
        </label>
      )}

      {modo === 'texto' && (
        <div className="space-y-3">
          <AreaTexto
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            rows={5}
            aria-label="Conteúdo do QR code"
            placeholder='{"v":1,"chainId":...}'
            className="font-mono text-xs"
          />
          <Botao onClick={() => processar(texto)} disabled={!texto.trim()}>
            Ler receita
          </Botao>
        </div>
      )}

      {erro && (
        <p role="alert" className="text-sm text-perigo">
          {erro}
        </p>
      )}
    </div>
  )
}
