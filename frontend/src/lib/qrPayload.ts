import { isAddress, isHex, type Address, type Hex } from 'viem'
import { enderecoContrato, redeEsperada } from '../config'
import type { DadosReceita } from './hash'

/** Payload do QR code, versão 1 (seção 4 da especificação + tipo e numeração). */
export type PayloadV1 = DadosReceita & {
  v: 1
  chainId: number
  contrato: Address
  medico: { nome: string; crm: string }
}

export function montarPayload(dados: DadosReceita, medico: { nome: string; crm: string }): PayloadV1 {
  return {
    v: 1,
    chainId: redeEsperada.id,
    contrato: enderecoContrato!,
    ...dados,
    medico,
  }
}

/** Ordem fixa das chaves, para o QR sair sempre igual. O hash não depende disso. */
export function serializarPayload(p: PayloadV1): string {
  return JSON.stringify({
    v: p.v,
    chainId: p.chainId,
    contrato: p.contrato,
    id: p.id,
    paciente: p.paciente,
    cpf: p.cpf,
    medicamento: p.medicamento,
    dosagem: p.dosagem,
    posologia: p.posologia,
    validade: p.validade,
    maxDispensacoes: p.maxDispensacoes,
    tipo: p.tipo,
    numeracao: p.numeracao,
    medico: p.medico,
    salt: p.salt,
  })
}

type Resultado = { ok: true; payload: PayloadV1 } | { ok: false; erro: string }

const ehBytes32 = (x: unknown): x is Hex => typeof x === 'string' && isHex(x) && x.length === 66
const ehTexto = (x: unknown): x is string => typeof x === 'string'
const ehInteiro = (x: unknown, max: number): x is number =>
  typeof x === 'number' && Number.isInteger(x) && x >= 0 && x <= max

/** Lê e valida o texto de um QR code. Não confia em nada: tudo é conferido. */
export function lerPayload(texto: string): Resultado {
  let bruto: unknown
  try {
    bruto = JSON.parse(texto)
  } catch {
    return { ok: false, erro: 'Este QR code não é uma receita do PharmaChain.' }
  }
  if (typeof bruto !== 'object' || bruto === null) {
    return { ok: false, erro: 'Este QR code não é uma receita do PharmaChain.' }
  }
  const p = bruto as Record<string, unknown>
  if (p.v !== 1) return { ok: false, erro: 'Versão de receita não suportada.' }
  if (p.chainId !== redeEsperada.id) {
    return { ok: false, erro: `Esta receita é de outra rede (chainId ${String(p.chainId)}).` }
  }
  if (
    !ehTexto(p.contrato) ||
    !isAddress(p.contrato) ||
    !enderecoContrato ||
    p.contrato.toLowerCase() !== enderecoContrato.toLowerCase()
  ) {
    return { ok: false, erro: 'Esta receita foi registrada em outro contrato.' }
  }
  const medico = p.medico as Record<string, unknown> | undefined
  const camposOk =
    ehBytes32(p.id) &&
    ehBytes32(p.salt) &&
    ehTexto(p.paciente) &&
    ehTexto(p.cpf) &&
    ehTexto(p.medicamento) &&
    ehTexto(p.dosagem) &&
    ehTexto(p.posologia) &&
    ehTexto(p.numeracao) &&
    ehInteiro(p.validade, 2 ** 53) &&
    ehInteiro(p.maxDispensacoes, 255) &&
    ehInteiro(p.tipo, 255) &&
    typeof medico === 'object' &&
    medico !== null &&
    ehTexto(medico.nome) &&
    ehTexto(medico.crm)
  if (!camposOk) return { ok: false, erro: 'O QR code está incompleto ou com campos inválidos.' }

  return { ok: true, payload: p as unknown as PayloadV1 }
}
