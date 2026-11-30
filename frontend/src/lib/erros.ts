import { BaseError, ContractFunctionRevertedError, UserRejectedRequestError } from 'viem'

/** Mensagens em português para cada erro customizado do contrato (RNF06). */
const mensagens: Record<string, string> = {
  NaoAutorizado: 'Esta carteira não tem permissão para esta ação.',
  EnderecoInvalido: 'Endereço inválido.',
  PapelConflitante: 'Este endereço já tem outro papel no sistema.',
  IdInvalido: 'ID da receita inválido.',
  HashInvalido: 'Hash da receita inválido.',
  ReceitaJaExiste: 'Já existe uma receita com este ID.',
  ReceitaInexistente: 'Receita não encontrada.',
  HashNaoConfere: 'Os dados do QR code não conferem com a receita registrada.',
  ReceitaJaRevogada: 'Esta receita foi revogada pelo médico.',
  ReceitaExpirada: 'Esta receita está fora da validade.',
  ReceitaEsgotada: 'Esta receita já foi totalmente dispensada.',
  MedicoInativo: 'O médico que emitiu esta receita foi desativado.',
  ValidadeInvalida: 'A validade precisa ser uma data futura.',
  ValidadeAcimaDoPermitido: 'A validade passa do máximo permitido para este tipo de receita.',
  MaxDispensacoesInvalido: 'Número de dispensações inválido para este tipo de receita.',
  NaoEhEmissor: 'Só o médico que emitiu a receita pode revogá-la.',
  TipoNaoPermitido: 'Você não está habilitado para emitir este tipo de receita.',
  NumeracaoObrigatoria: 'Este tipo de receita exige a numeração da vigilância sanitária.',
  NumeracaoJaUtilizada: 'Esta numeração já foi usada em outra receita.',
  RegraInvalida: 'Regra inválida: validade e dispensações precisam ser maiores que zero.',
}

export function traduzirErro(erro: unknown): string {
  if (erro instanceof BaseError) {
    if (erro.walk((e) => e instanceof UserRejectedRequestError)) {
      return 'Você cancelou a operação na carteira.'
    }
    const revertido = erro.walk((e) => e instanceof ContractFunctionRevertedError)
    if (revertido instanceof ContractFunctionRevertedError) {
      const nome = revertido.data?.errorName
      if (nome && mensagens[nome]) return mensagens[nome]
    }
    return erro.shortMessage
  }
  return erro instanceof Error ? erro.message : 'Erro desconhecido.'
}
