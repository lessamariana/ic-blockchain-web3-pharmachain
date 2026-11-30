import { useEffect, useId, useRef, useState } from 'react'
import { Html5Qrcode } from 'html5-qrcode'
import { lerPayload, type PayloadV1 } from '../lib/qrPayload'
import { Botao, classeCampo } from './ui'

type Modo = 'camera' | 'imagem' | 'texto'

/** Lê o QR da receita pela câmera, por imagem ou colando o texto, e valida o formato (RF08). */
export function QRScanner({ onLeitura }: { onLeitura: (payload: PayloadV1) => void }) {
  const [modo, setModo] = useState<Modo>('camera')
  const [erro, setErro] = useState<string>()
  const [texto, setTexto] = useState('')
  const [lendo, setLendo] = useState(false)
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
        { fps: 10, qrbox: { width: 250, height: 250 } },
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
    const l = new Html5Qrcode(idArquivo)
    try {
      processar(await l.scanFile(arquivo, false))
    } catch {
      setErro('Não encontrei um QR code nesta imagem.')
    } finally {
      l.clear()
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

  const abas: { id: Modo; rotulo: string }[] = [
    { id: 'camera', rotulo: 'Câmera' },
    { id: 'imagem', rotulo: 'Imagem' },
    { id: 'texto', rotulo: 'Colar texto' },
  ]

  return (
    <div className="space-y-4">
      <div role="tablist" className="inline-flex rounded-lg border border-borda bg-fundo p-1">
        {abas.map((a) => (
          <button
            key={a.id}
            role="tab"
            type="button"
            aria-selected={modo === a.id}
            onClick={() => trocar(a.id)}
            className={`rounded-md px-3 py-1.5 text-sm ${
              modo === a.id ? 'bg-superficie font-medium shadow-sm' : 'text-texto-suave'
            }`}
          >
            {a.rotulo}
          </button>
        ))}
      </div>

      {modo === 'camera' && (
        <div className="space-y-3">
          <div id={idCamera} className="mx-auto w-full max-w-sm overflow-hidden rounded-lg" />
          {lendo ? (
            <Botao variante="secundario" onClick={() => void pararCamera()}>
              Parar câmera
            </Botao>
          ) : (
            <Botao onClick={() => void iniciarCamera()}>Abrir câmera</Botao>
          )}
        </div>
      )}

      {modo === 'imagem' && (
        <div className="space-y-2">
          <input
            type="file"
            accept="image/*"
            onChange={(e) => void lerImagem(e.target.files?.[0])}
            className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-marca-suave file:px-3 file:py-2 file:text-marca-forte"
          />
          <div id={idArquivo} className="hidden" />
        </div>
      )}

      {modo === 'texto' && (
        <div className="space-y-2">
          <textarea
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            rows={5}
            placeholder='{"v":1,"chainId":...}'
            className={`${classeCampo} font-mono text-xs`}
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
