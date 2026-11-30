import { encodeAbiParameters, keccak256, parseAbiParameters, toBytes, toHex, zeroHash, type Hex } from 'viem'

/** Campos que entram no hash. A ordem e os tipos precisam ser iguais em todo o projeto (RNF02). */
export type DadosReceita = {
  id: Hex
  paciente: string
  cpf: string
  medicamento: string
  dosagem: string
  posologia: string
  validade: number
  maxDispensacoes: number
  tipo: number
  numeracao: string
  salt: Hex
}

const parametros = parseAbiParameters(
  'bytes32 id, string paciente, string cpf, string medicamento, string dosagem, string posologia, ' +
    'uint64 validade, uint8 maxDispensacoes, uint8 tipo, string numeracao, bytes32 salt',
)

/** 32 bytes aleatórios do gerador criptográfico do navegador (ID e salt). */
export function gerarBytes32(): Hex {
  return toHex(crypto.getRandomValues(new Uint8Array(32)))
}

export function calcularHash(d: DadosReceita): Hex {
  return keccak256(
    encodeAbiParameters(parametros, [
      d.id,
      d.paciente,
      d.cpf,
      d.medicamento,
      d.dosagem,
      d.posologia,
      BigInt(d.validade),
      d.maxDispensacoes,
      d.tipo,
      d.numeracao,
      d.salt,
    ]),
  )
}

/** Hash enviado ao contrato para checar se a numeração é única. Zero quando não há numeração. */
export function hashNumeracao(numeracao: string): Hex {
  const n = numeracao.trim()
  return n ? keccak256(toBytes(n)) : zeroHash
}
