import { useState } from 'react'
import { ArrowLeft, PackageCheck } from 'lucide-react'
import { AbasPortal } from '../../components/layout/AbasPortal'
import { DadosDoQR } from '../../components/receita/DadosDoQR'
import { HistoricoReceita } from '../../components/receita/HistoricoReceita'
import { QRScanner } from '../../components/receita/QRScanner'
import { VerificationResult } from '../../components/receita/VerificationResult'
import { Aviso, Botao, CabecalhoPagina, Cartao, Marcador, Pagina } from '../../components/ui'
import { TxStatus } from '../../components/web3/TxStatus'
import { useTransacao } from '../../hooks/useTransacao'
import { useVerificacao } from '../../hooks/useVerificacao'
import { traduzirErro } from '../../lib/erros'
import type { PayloadV1 } from '../../lib/qrPayload'
import { Status } from '../../lib/tipos'
import { abasFarmacia } from './abas'

const passos = [
  'Leia o QR code apresentado pelo paciente.',
  'Confira o resultado: só dispense receitas válidas e com o hash conferindo.',
  'Compare o nome e o CPF com o documento do paciente.',
  'Registre a dispensação. Ela fica gravada no contrato e impede o reúso.',
]

/** Leitura do QR, verificação no contrato e registro da dispensação (RF08, RF09, RF10). */
export function VerificarDispensar() {
  const [payload, setPayload] = useState<PayloadV1>()
  const verificacao = useVerificacao(payload)
  const tx = useTransacao()
  const [confirmando, setConfirmando] = useState(false)
  const [conferiu, setConferiu] = useState(false)

  function lerOutra() {
    setPayload(undefined)
    setConfirmando(false)
    setConferiu(false)
    tx.reiniciar()
  }

  async function dispensar() {
    if (!payload || !verificacao.hash) return
    const recibo = await tx.executar('dispensar', [payload.id, verificacao.hash])
    if (recibo) {
      setConfirmando(false)
      setConferiu(false)
    }
  }

  const r = verificacao.resultado

  return (
    <Pagina>
      <CabecalhoPagina
        etiqueta="Atendimento no balcão"
        titulo="Portal da farmácia"
        descricao="Leia o QR code do paciente, confira a integridade no contrato e registre a dispensação."
      />
      <AbasPortal abas={abasFarmacia} />

      {!payload ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <Cartao titulo="Ler o QR code" descricao="A verificação é só leitura e não custa gas.">
              <QRScanner onLeitura={setPayload} />
            </Cartao>
          </div>
          <div className="lg:col-span-5">
            <Cartao titulo="Passo a passo">
              <ol className="space-y-3 text-sm">
                {passos.map((p, i) => (
                  <li key={p} className="flex gap-3">
                    <span className="etiqueta grid size-6 shrink-0 place-items-center rounded-full bg-destaque-suave text-base text-destaque">
                      {i + 1}
                    </span>
                    <span className="pt-0.5 text-texto-suave">{p}</span>
                  </li>
                ))}
              </ol>
            </Cartao>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {verificacao.carregando && !r && <p className="text-texto-suave">Consultando o contrato…</p>}
          {verificacao.erro && <Aviso tom="perigo" titulo="Não foi possível consultar">{traduzirErro(verificacao.erro)}</Aviso>}
          {r && <VerificationResult resultado={r} />}

          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <Cartao titulo="Dados do QR code" descricao="Confira o nome e o CPF com o documento do paciente.">
                <DadosDoQR payload={payload} />
              </Cartao>

              <Cartao titulo="Dispensação">
                {r?.podeDispensar && !confirmando && (
                  <Botao onClick={() => setConfirmando(true)} disabled={tx.ocupado}>
                    <PackageCheck aria-hidden />
                    Registrar dispensação
                  </Botao>
                )}

                {r?.podeDispensar && confirmando && (
                  <div className="space-y-4 rounded-lg border border-destaque/30 bg-destaque-suave p-4">
                    <p className="text-sm font-medium">
                      Registrar a dispensação {(r.dispensacoes ?? 0) + 1} de {r.maxDispensacoes}? Ela fica gravada
                      permanentemente no contrato.
                    </p>
                    <Marcador checked={conferiu} onChange={(e) => setConferiu(e.target.checked)}>
                      Conferi o documento do paciente e vou entregar o medicamento.
                    </Marcador>
                    <div className="flex flex-wrap gap-2">
                      <Botao disabled={!conferiu || tx.ocupado} onClick={() => void dispensar()}>
                        {tx.ocupado ? 'Registrando…' : 'Confirmar e assinar'}
                      </Botao>
                      <Botao variante="secundario" disabled={tx.ocupado} onClick={() => setConfirmando(false)}>
                        Cancelar
                      </Botao>
                    </div>
                  </div>
                )}

                {r && !r.podeDispensar && (
                  <p className="text-sm text-texto-suave">
                    {tx.estado === 'confirmada' ? 'Dispensação registrada.' : 'Esta receita não pode ser dispensada.'}
                  </p>
                )}

                <div className="mt-4">
                  <TxStatus estado={tx.estado} hash={tx.hash} erro={tx.erro} />
                </div>
              </Cartao>
            </div>

            {r && r.status !== Status.Inexistente && (
              <div className="lg:col-span-5">
                <Cartao titulo="Histórico da receita">
                  <HistoricoReceita id={payload.id} />
                </Cartao>
              </div>
            )}
          </div>

          <Botao variante="secundario" onClick={lerOutra}>
            <ArrowLeft aria-hidden />
            Ler outra receita
          </Botao>
        </div>
      )}
    </Pagina>
  )
}
