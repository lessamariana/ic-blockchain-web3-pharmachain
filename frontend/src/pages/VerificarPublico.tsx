import { useState } from 'react'
import { useReadContract } from 'wagmi'
import { isHex, type Hex } from 'viem'
import { pharmaChain } from '../contracts'
import { enderecoContrato } from '../config'
import { Aviso } from '../components/Aviso'
import { DadosDoQR } from '../components/DadosDoQR'
import { HistoricoReceita } from '../components/HistoricoReceita'
import { QRScanner } from '../components/QRScanner'
import { StatusBadge } from '../components/StatusBadge'
import { VerificationResult } from '../components/VerificationResult'
import { Botao, Campo, Cartao, Entrada, Titulo } from '../components/ui'
import { useVerificacao } from '../hooks/useVerificacao'
import { traduzirErro } from '../lib/erros'
import type { PayloadV1 } from '../lib/qrPayload'
import { infoStatus, Status } from '../lib/tipos'

/** Tela pública, sem carteira: o paciente confere a própria receita (RF12). */
export function VerificarPublico() {
  const [payload, setPayload] = useState<PayloadV1>()
  const [idConsulta, setIdConsulta] = useState<Hex>()

  if (!enderecoContrato) {
    return (
      <Aviso titulo="Contrato não configurado" tipo="alerta">
        <p>
          Defina <code className="font-mono">VITE_CONTRACT_ADDRESS</code> no arquivo{' '}
          <code className="font-mono">frontend/.env</code>.
        </p>
      </Aviso>
    )
  }

  if (payload) return <ResultadoQR payload={payload} voltar={() => setPayload(undefined)} />
  if (idConsulta) return <ResultadoId id={idConsulta} voltar={() => setIdConsulta(undefined)} />

  return (
    <div className="space-y-5">
      <Titulo descricao="Não precisa de carteira. Os dados do QR não saem do seu aparelho: só o hash é consultado.">
        Verificar receita
      </Titulo>
      <Cartao titulo="Ler o QR code">
        <QRScanner onLeitura={setPayload} />
      </Cartao>
      <ConsultaPorId aoConsultar={setIdConsulta} />
    </div>
  )
}

function ResultadoQR({ payload, voltar }: { payload: PayloadV1; voltar: () => void }) {
  const { resultado, carregando, erro } = useVerificacao(payload)
  return (
    <div className="space-y-5">
      <Titulo>Verificar receita</Titulo>
      {carregando && !resultado && <p className="text-texto-suave">Consultando o contrato…</p>}
      {erro && <p className="text-perigo">{traduzirErro(erro)}</p>}
      {resultado && <VerificationResult resultado={resultado} />}
      <div className="grid gap-5 md:grid-cols-2">
        <Cartao titulo="Sua receita">
          <DadosDoQR payload={payload} />
        </Cartao>
        {resultado && resultado.status !== Status.Inexistente && (
          <Cartao titulo="Histórico">
            <HistoricoReceita id={payload.id} />
          </Cartao>
        )}
      </div>
      <Botao variante="secundario" onClick={voltar}>
        Ler outra receita
      </Botao>
    </div>
  )
}

function ConsultaPorId({ aoConsultar }: { aoConsultar: (id: Hex) => void }) {
  const [texto, setTexto] = useState('')
  const id = texto.trim()
  const valido = isHex(id) && id.length === 66
  return (
    <Cartao titulo="Consultar pelo ID">
      <p className="mb-3 text-sm text-texto-suave">
        Mostra só o status e o histórico. Sem o QR não dá para conferir se os dados foram alterados.
      </p>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <Campo rotulo="ID da receita" erro={id && !valido ? 'O ID tem 66 caracteres e começa com 0x.' : undefined}>
            <Entrada value={texto} placeholder="0x…" className="font-mono" onChange={(e) => setTexto(e.target.value)} />
          </Campo>
        </div>
        <Botao disabled={!valido} onClick={() => aoConsultar(id as Hex)}>
          Consultar
        </Botao>
      </div>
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
    <div className="space-y-5">
      <Titulo>Consulta pelo ID</Titulo>
      <Cartao>
        <p className="break-all font-mono text-xs text-texto-suave">{id}</p>
        {status.error && <p className="mt-3 text-perigo">{traduzirErro(status.error)}</p>}
        {s !== undefined && (
          <div className="mt-3 space-y-1">
            <StatusBadge status={s} />
            <p className="text-sm text-texto-suave">{infoStatus[s].texto}</p>
          </div>
        )}
      </Cartao>
      {s !== undefined && s !== Status.Inexistente && (
        <Cartao titulo="Histórico">
          <HistoricoReceita id={id} />
        </Cartao>
      )}
      <Botao variante="secundario" onClick={voltar}>
        Voltar
      </Botao>
    </div>
  )
}
