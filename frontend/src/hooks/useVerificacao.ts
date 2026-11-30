import { useMemo } from 'react'
import { useReadContract } from 'wagmi'
import { zeroHash } from 'viem'
import { pharmaChain } from '../contracts'
import { calcularHash, hashNumeracao } from '../lib/hash'
import type { PayloadV1 } from '../lib/qrPayload'
import { Status } from '../lib/tipos'

/** Recalcula o hash a partir do QR e confere tudo no contrato (leitura, sem gas). */
export function useVerificacao(payload: PayloadV1 | undefined) {
  const hash = useMemo(() => (payload ? calcularHash(payload) : undefined), [payload])
  const habilitado = !!payload && !!hash && !!pharmaChain.address

  const verificacao = useReadContract({
    ...pharmaChain,
    address: pharmaChain.address,
    functionName: 'verificarReceita',
    args: payload && hash ? [payload.id, hash] : undefined,
    query: { enabled: habilitado },
  })

  const existe = verificacao.data !== undefined && verificacao.data[0] !== Status.Inexistente
  const dados = useReadContract({
    ...pharmaChain,
    address: pharmaChain.address,
    functionName: 'dadosReceita',
    args: payload ? [payload.id] : undefined,
    query: { enabled: habilitado && existe },
  })

  if (!verificacao.data) {
    return { hash, carregando: verificacao.isLoading, erro: verificacao.error, resultado: undefined }
  }

  const [status, hashConfere, medico, restantes] = verificacao.data
  const numeracaoRegistrada = dados.data?.[7]
  // A numeração do QR precisa ser a mesma registrada pelo médico (zero quando não há).
  const numeracaoConfere =
    numeracaoRegistrada === undefined
      ? undefined
      : numeracaoRegistrada === (payload ? hashNumeracao(payload.numeracao) : zeroHash)

  return {
    hash,
    carregando: dados.isLoading,
    erro: dados.error,
    resultado: {
      status: Number(status),
      hashConfere,
      medico,
      restantes: Number(restantes),
      tipoRegistrado: dados.data ? Number(dados.data[1]) : undefined,
      dispensacoes: dados.data ? Number(dados.data[5]) : undefined,
      maxDispensacoes: dados.data ? Number(dados.data[4]) : undefined,
      numeracaoConfere,
      podeDispensar: Number(status) === Status.Ativa && hashConfere && numeracaoConfere !== false,
    },
  }
}

export type ResultadoVerificacao = NonNullable<ReturnType<typeof useVerificacao>['resultado']>
