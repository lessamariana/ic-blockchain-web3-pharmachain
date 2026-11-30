import { useState } from 'react'
import { DadosDoQR } from '../../components/DadosDoQR'
import { HistoricoReceita } from '../../components/HistoricoReceita'
import { QRScanner } from '../../components/QRScanner'
import { TxStatus } from '../../components/TxStatus'
import { VerificationResult } from '../../components/VerificationResult'
import { Botao, Cartao, Titulo } from '../../components/ui'
import { useTransacao } from '../../hooks/useTransacao'
import { useVerificacao } from '../../hooks/useVerificacao'
import { traduzirErro } from '../../lib/erros'
import type { PayloadV1 } from '../../lib/qrPayload'

/** Leitura do QR, verificação no contrato e registro da dispensação (RF08, RF09, RF10). */
export function VerificarDispensar() {
  const [payload, setPayload] = useState<PayloadV1>()
  const verificacao = useVerificacao(payload)
  const tx = useTransacao()
  const [confirmou, setConfirmou] = useState(false)

  function lerOutra() {
    setPayload(undefined)
    setConfirmou(false)
    tx.reiniciar()
  }

  async function dispensar() {
    if (!payload || !verificacao.hash) return
    const recibo = await tx.executar('dispensar', [payload.id, verificacao.hash])
    if (recibo) setConfirmou(false)
  }

  if (!payload) {
    return (
      <div>
        <Titulo descricao="Leia o QR code apresentado pelo paciente. A verificação é só leitura e não custa gas.">
          Verificar e dispensar
        </Titulo>
        <Cartao>
          <QRScanner onLeitura={setPayload} />
        </Cartao>
      </div>
    )
  }

  const r = verificacao.resultado

  return (
    <div className="space-y-5">
      <Titulo>Verificar e dispensar</Titulo>

      {verificacao.carregando && !r && <p className="text-texto-suave">Consultando o contrato…</p>}
      {verificacao.erro && <p className="text-perigo">{traduzirErro(verificacao.erro)}</p>}
      {r && <VerificationResult resultado={r} />}

      <div className="grid gap-5 md:grid-cols-2">
        <Cartao titulo="Dados do QR code">
          <DadosDoQR payload={payload} />
          <p className="mt-4 text-xs text-texto-suave">Confira o nome e o CPF com o documento do paciente.</p>
        </Cartao>

        <Cartao titulo="Dispensação">
          {r?.podeDispensar ? (
            <div className="space-y-4">
              <label className="flex items-start gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={confirmou}
                  onChange={(e) => setConfirmou(e.target.checked)}
                  className="mt-0.5 size-4 accent-marca"
                />
                Conferi o documento do paciente e vou entregar o medicamento.
              </label>
              <Botao disabled={!confirmou || tx.ocupado} onClick={() => void dispensar()}>
                {tx.ocupado ? 'Registrando…' : 'Registrar dispensação'}
              </Botao>
            </div>
          ) : (
            <p className="text-sm text-texto-suave">
              {tx.estado === 'confirmada'
                ? 'Dispensação registrada.'
                : 'Esta receita não pode ser dispensada no momento.'}
            </p>
          )}
          <div className="mt-3">
            <TxStatus estado={tx.estado} hash={tx.hash} erro={tx.erro} />
          </div>
        </Cartao>
      </div>

      {r && r.status !== 0 && (
        <Cartao titulo="Histórico da receita">
          <HistoricoReceita id={payload.id} />
        </Cartao>
      )}

      <Botao variante="secundario" onClick={lerOutra}>
        Ler outra receita
      </Botao>
    </div>
  )
}
