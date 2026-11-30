import { useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useReadContract } from 'wagmi'
import { isHex, type Hex } from 'viem'
import { ArrowLeft, CircleCheck } from 'lucide-react'
import { pharmaChain } from '../contracts'
import { enderecoContrato } from '../config'
import { DadosDoQR } from '../components/receita/DadosDoQR'
import { HistoricoReceita } from '../components/receita/HistoricoReceita'
import { QRScanner } from '../components/receita/QRScanner'
import { StatusBadge } from '../components/receita/StatusBadge'
import { VerificationResult } from '../components/receita/VerificationResult'
import { Aviso, Botao, CabecalhoPagina, Campo, Cartao, Entrada, Pagina } from '../components/ui'
import { useVerificacao } from '../hooks/useVerificacao'
import { traduzirErro } from '../lib/erros'
import type { PayloadV1 } from '../lib/qrPayload'
import { infoStatus, Status } from '../lib/tipos'

const ehId = (v: string | null): v is Hex => !!v && isHex(v) && v.length === 66

/** Tela pública, sem carteira: o paciente confere a própria receita (RF12). */
export function VerificarPublico() {
  const [payload, setPayload] = useState<PayloadV1>()
  const [busca, setBusca] = useSearchParams()
  const idConsulta = busca.get('id')

  if (!enderecoContrato) {
    return (
      <Pagina className="lg:py-20">
        <Aviso centro tom="alerta" titulo="Contrato não configurado">
          <p>
            Defina <code className="font-mono">VITE_CONTRACT_ADDRESS</code> no <code className="font-mono">.env</code> do frontend.
          </p>
        </Aviso>
      </Pagina>
    )
  }

  const voltar = () => {
    setPayload(undefined)
    setBusca({})
  }

  return (
    <Pagina>
      <CabecalhoPagina
        etiqueta="Público · sem carteira"
        titulo="Verificar receita"
        descricao="Os dados do QR não saem do seu aparelho: só o hash é consultado no contrato."
      />
      {payload ? (
        <ResultadoQR payload={payload} voltar={voltar} />
      ) : ehId(idConsulta) ? (
        <ResultadoId id={idConsulta} voltar={voltar} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <Cartao titulo="Ler o QR code" descricao="Confere a integridade dos dados e o status da receita.">
              <QRScanner onLeitura={setPayload} />
            </Cartao>
          </div>
          <div className="space-y-6 lg:col-span-5">
            <ConsultaPorId aoConsultar={(id) => setBusca({ id })} />
            <Cartao titulo="O que é conferido">
              <ul className="space-y-3 text-sm text-texto-suave">
                {[
                  'Se a receita foi emitida por um médico cadastrado',
                  'Se nenhum dado do QR foi alterado (hash com salt)',
                  'Se ainda está na validade e não foi revogada',
                  'Quantas dispensações ainda restam',
                ].map((t) => (
                  <li key={t} className="flex gap-2">
                    <CircleCheck className="mt-0.5 size-4 shrink-0 text-ok" aria-hidden />
                    {t}
                  </li>
                ))}
              </ul>
            </Cartao>
          </div>
        </div>
      )}
    </Pagina>
  )
}

function Voltar({ onClick, children }: { onClick: () => void; children: string }) {
  return (
    <Botao variante="secundario" onClick={onClick}>
      <ArrowLeft aria-hidden />
      {children}
    </Botao>
  )
}

function ResultadoQR({ payload, voltar }: { payload: PayloadV1; voltar: () => void }) {
  const { resultado, carregando, erro } = useVerificacao(payload)
  return (
    <div className="space-y-6">
      {carregando && !resultado && <p className="text-texto-suave">Consultando o contrato…</p>}
      {erro && <Aviso tom="perigo" titulo="Não foi possível consultar">{traduzirErro(erro)}</Aviso>}
      {resultado && <VerificationResult resultado={resultado} />}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <Cartao titulo="Sua receita">
            <DadosDoQR payload={payload} />
          </Cartao>
        </div>
        {resultado && resultado.status !== Status.Inexistente && (
          <div className="lg:col-span-5">
            <Cartao titulo="Histórico">
              <HistoricoReceita id={payload.id} />
            </Cartao>
          </div>
        )}
      </div>
      <Voltar onClick={voltar}>Ler outra receita</Voltar>
    </div>
  )
}

function ConsultaPorId({ aoConsultar }: { aoConsultar: (id: Hex) => void }) {
  const [texto, setTexto] = useState('')
  const id = texto.trim()
  const valido = ehId(id)

  function enviar(e: FormEvent) {
    e.preventDefault()
    if (valido) aoConsultar(id)
  }

  return (
    <Cartao titulo="Consultar pelo ID" descricao="Mostra o status e o histórico. Sem o QR, não dá para conferir se os dados foram alterados.">
      <form onSubmit={enviar} className="space-y-3">
        <Campo rotulo="ID da receita" erro={id && !valido ? 'O ID tem 66 caracteres e começa com 0x.' : undefined}>
          <Entrada value={texto} placeholder="0x…" className="font-mono" spellCheck={false} onChange={(e) => setTexto(e.target.value)} />
        </Campo>
        <Botao type="submit" variante="secundario" disabled={!valido} className="w-full">
          Consultar
        </Botao>
      </form>
    </Cartao>
  )
}

function ResultadoId({ id, voltar }: { id: Hex; voltar: () => void }) {
  const status = useReadContract({
    ...pharmaChain,
    address: pharmaChain.address,
    functionName: 'statusReceita',
    args: [id],
  })
  const s = status.data === undefined ? undefined : Number(status.data)

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <Cartao titulo="Status da receita">
            <p className="font-mono text-xs break-all text-texto-suave">{id}</p>
            {status.error && <p className="mt-3 text-sm text-perigo">{traduzirErro(status.error)}</p>}
            {s !== undefined && (
              <div className="mt-4 space-y-2">
                <StatusBadge status={s} tamanho="md" />
                <p className="text-sm text-texto-suave">{infoStatus[s].texto}</p>
              </div>
            )}
          </Cartao>
        </div>
        {s !== undefined && s !== Status.Inexistente && (
          <div className="lg:col-span-5">
            <Cartao titulo="Histórico">
              <HistoricoReceita id={id} />
            </Cartao>
          </div>
        )}
      </div>
      <Voltar onClick={voltar}>Nova consulta</Voltar>
    </div>
  )
}
