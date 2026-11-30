import jsQR from 'jsqr'
import { Html5Qrcode } from 'html5-qrcode'

/** Quantos módulos (quadradinhos) tem o QR, lido do viewBox do SVG gerado pelo qrcode.react. */
export function modulosDoSvg(svg: SVGSVGElement): number {
  return svg.viewBox.baseVal.width || 0
}

/**
 * Converte o SVG do QR em PNG com cada módulo do mesmo tamanho em pixels inteiros:
 * a imagem sai nítida e é lida por câmera, impressão e upload.
 */
export async function svgParaPng(svg: SVGSVGElement, pixelsPorModulo = 8): Promise<string> {
  const lado = modulosDoSvg(svg) * pixelsPorModulo
  const copia = svg.cloneNode(true) as SVGSVGElement
  copia.setAttribute('width', String(lado))
  copia.setAttribute('height', String(lado))
  copia.setAttribute('xmlns', 'http://www.w3.org/2000/svg')

  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copia)], { type: 'image/svg+xml' }))
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const canvas = document.createElement('canvas')
    canvas.width = lado
    canvas.height = lado
    const ctx = canvas.getContext('2d')!
    ctx.imageSmoothingEnabled = false
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, lado, lado)
    ctx.drawImage(img, 0, 0, lado, lado)
    return canvas.toDataURL('image/png')
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** Pixels da imagem com `lado` px no maior lado (reduz ou amplia), sobre fundo branco. */
function pixels(bitmap: ImageBitmap, lado: number): ImageData {
  const escala = lado / Math.max(bitmap.width, bitmap.height)
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * escala))
  canvas.height = Math.max(1, Math.round(bitmap.height * escala))
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  return ctx.getImageData(0, 0, canvas.width, canvas.height)
}

type Detector = { detect: (img: ImageBitmapSource) => Promise<{ rawValue: string }[]> }

/**
 * Lê o QR de uma imagem (PNG baixado, print ou foto). Tenta, em ordem:
 * 1. jsQR em alguns tamanhos (fotos de celular costumam ser enormes);
 * 2. o leitor nativo do navegador, quando existir;
 * 3. o html5-qrcode, o mesmo da câmera.
 */
export async function lerQrDeImagem(arquivo: File, idElemento: string): Promise<string> {
  const bitmap = await createImageBitmap(arquivo)
  try {
    const maior = Math.max(bitmap.width, bitmap.height)
    // Fotos grandes são reduzidas; prints pequenos são ampliados (módulos de poucos pixels confundem o leitor).
    const reduzidos = [Math.min(maior, 2000), 1200, 800, 500].filter((t) => t <= maior)
    const ampliados = maior < 700 ? [maior * 2, maior * 3] : []
    const tamanhos = [...new Set([...reduzidos, ...ampliados])]
    for (const t of tamanhos) {
      const img = pixels(bitmap, t)
      const r = jsQR(img.data, img.width, img.height, { inversionAttempts: 'attemptBoth' })
      if (r?.data) return r.data
    }

    const Nativo = (window as unknown as { BarcodeDetector?: new (o: { formats: string[] }) => Detector }).BarcodeDetector
    if (Nativo) {
      try {
        const [achado] = await new Nativo({ formats: ['qr_code'] }).detect(bitmap)
        if (achado?.rawValue) return achado.rawValue
      } catch {
        // Formato não suportado neste navegador: segue para o último leitor.
      }
    }
  } finally {
    bitmap.close()
  }

  const leitor = new Html5Qrcode(idElemento, false)
  try {
    return await leitor.scanFile(arquivo, false)
  } finally {
    leitor.clear()
  }
}
