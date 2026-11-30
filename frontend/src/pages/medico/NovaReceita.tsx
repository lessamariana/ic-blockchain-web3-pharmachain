import { useMemo, useState, type FormEvent } from 'react'
import { FilePlus, Lock, Plus } from 'lucide-react'
import { useConnection, useReadContract, useReadContracts } from 'wagmi'
import { pharmaChain } from '../../contracts'
import { AbasPortal } from '../../components/layout/AbasPortal'
import { PrescriptionQR } from '../../components/receita/PrescriptionQR'
import { Aviso, Botao, CabecalhoPagina, Campo, Cartao, Entrada, Marcador, Pagina, Selecao } from '../../components/ui'
import { TxStatus } from '../../components/web3/TxStatus'
import { useTransacao } from '../../hooks/useTransacao'
import { agora, DIA, fimDoDia, isoDaquiA } from '../../lib/formato'
import { calcularHash, gerarBytes32, hashNumeracao, type DadosReceita } from '../../lib/hash'
import { montarPayload, type PayloadV1 } from '../../lib/qrPayload'
import { DIAS_ANTIMICROBIANO_SIMPLES, TIPO_ANTIMICROBIANO, temTipo, tiposReceita } from '../../lib/tipos'
import { abasMedico } from './abas'

type Formulario = {
  paciente: string
  cpf: string
  medicamento: string
  dosagem: string
  posologia: string
  tipo: number
  usoContinuo: boolean
  numeracao: string
  validade: string
  maxDispensacoes: number
  medicoNome: string
  medicoCrm: string
}

type Regra = { validadeMaxima: number; maxDispensacoes: number; exigeNumeracao: boolean }

const CHAVE_MEDICO = 'pharmachain:medico'

function lerMedicoSalvo(): { nome: string; crm: string } {
  try {
    return JSON.parse(localStorage.getItem(CHAVE_MEDICO) ?? '') as { nome: string; crm: string }
  } catch {
    return { nome: '', crm: '' }
  }
}

function salvarMedico(nome: string, crm: string) {
  try {
    localStorage.setItem(CHAVE_MEDICO, JSON.stringify({ nome, crm }))
  } catch {
    // Sem armazenamento local: o médico só vai precisar digitar de novo.
  }
}

/** Limites efetivos: a regra do contrato, mais os 10 dias de antimicrobiano sem uso contínuo. */
function limites(regra: Regra | undefined, tipo: number, usoContinuo: boolean) {
  if (!regra) return undefined
  if (tipo === TIPO_ANTIMICROBIANO && !usoContinuo) {
    return {
      dias: Math.min(DIAS_ANTIMICROBIANO_SIMPLES, regra.validadeMaxima / DIA),
      maxDispensacoes: 1,
      segundos: Math.min(DIAS_ANTIMICROBIANO_SIMPLES * DIA, regra.validadeMaxima),
    }
  }
  return {
    dias: Math.floor(regra.validadeMaxima / DIA),
    maxDispensacoes: regra.maxDispensacoes,
    segundos: regra.validadeMaxima,
  }
}

function validar(f: Formulario, regra: Regra | undefined, lim: ReturnType<typeof limites>) {
  const erros: Partial<Record<keyof Formulario, string>> = {}
  const obrigatorio = 'Campo obrigatório.'
  if (!f.paciente.trim()) erros.paciente = obrigatorio
  if (f.cpf.replace(/\D/g, '').length !== 11) erros.cpf = 'Informe os 11 dígitos do CPF.'
  if (!f.medicamento.trim()) erros.medicamento = obrigatorio
  if (!f.dosagem.trim()) erros.dosagem = obrigatorio
  if (!f.posologia.trim()) erros.posologia = obrigatorio
  if (!f.medicoNome.trim()) erros.medicoNome = obrigatorio
  if (!f.medicoCrm.trim()) erros.medicoCrm = obrigatorio
  if (regra?.exigeNumeracao && !f.numeracao.trim()) {
    erros.numeracao = 'Este tipo exige a numeração da vigilância sanitária.'
  }
  if (!f.validade) erros.validade = obrigatorio
  else if (fimDoDia(f.validade) <= agora()) erros.validade = 'A validade precisa ser uma data futura.'
  else if (lim && f.validade > isoDaquiA(lim.dias)) erros.validade = `Máximo de ${lim.dias} dias para este tipo.`
  if (lim && (f.maxDispensacoes < 1 || f.maxDispensacoes > lim.maxDispensacoes)) {
    erros.maxDispensacoes = `Entre 1 e ${lim.maxDispensacoes} para este tipo.`
  }
  return erros
}

export function NovaReceita() {
  const { address } = useConnection()
  const tx = useTransacao()
  const salvo = useMemo(lerMedicoSalvo, [])
  const [form, setForm] = useState<Formulario>({
    paciente: '',
    cpf: '',
    medicamento: '',
    dosagem: '',
    posologia: '',
    tipo: 0,
    usoContinuo: false,
    numeracao: '',
    validade: isoDaquiA(30),
    maxDispensacoes: 1,
    medicoNome: salvo.nome,
    medicoCrm: salvo.crm,
  })
  const [tentou, setTentou] = useState(false)
  const [payload, setPayload] = useState<PayloadV1>()

  const mascara = useReadContract({
    ...pharmaChain,
    address: pharmaChain.address,
    functionName: 'tiposPermitidos',
    args: address ? [address] : undefined,
    query: { enabled: !!address },
  })

  const regras = useReadContracts({
    contracts: tiposReceita.map((t) => ({
      ...pharmaChain,
      address: pharmaChain.address!,
      functionName: 'regras' as const,
      args: [t.codigo] as const,
    })),
  })

  const regraDe = (tipo: number): Regra | undefined => {
    const r = regras.data?.[tipo]?.result
    return r ? { validadeMaxima: Number(r[0]), maxDispensacoes: Number(r[1]), exigeNumeracao: r[2] } : undefined
  }

  const permitidos = tiposReceita.filter((t) => mascara.data !== undefined && temTipo(mascara.data, t.codigo))
  const regra = regraDe(form.tipo)
  const lim = limites(regra, form.tipo, form.usoContinuo)
  const erros = validar(form, regra, lim)
  const valido = Object.keys(erros).length === 0

  function mudar<K extends keyof Formulario>(campo: K, valor: Formulario[K]) {
    setForm((f) => ({ ...f, [campo]: valor }))
  }

  async function emitir(e: FormEvent) {
    e.preventDefault()
    setTentou(true)
    if (!valido || !lim) return

    // Fim do dia escolhido, sem passar do limite do contrato (que conta a partir de agora).
    const validade = Math.min(fimDoDia(form.validade), agora() + lim.segundos - 120)
    const dados: DadosReceita = {
      id: gerarBytes32(),
      paciente: form.paciente.trim(),
      cpf: form.cpf.trim(),
      medicamento: form.medicamento.trim(),
      dosagem: form.dosagem.trim(),
      posologia: form.posologia.trim(),
      validade,
      maxDispensacoes: form.maxDispensacoes,
      tipo: form.tipo,
      numeracao: regra?.exigeNumeracao ? form.numeracao.trim() : '',
      salt: gerarBytes32(),
    }
    const hash = calcularHash(dados)
    salvarMedico(form.medicoNome.trim(), form.medicoCrm.trim())

    const recibo = await tx.executar('emitirReceita', [
      dados.id,
      hash,
      BigInt(dados.validade),
      dados.maxDispensacoes,
      dados.tipo,
      hashNumeracao(dados.numeracao),
    ])
    if (recibo) {
      setPayload(montarPayload(dados, { nome: form.medicoNome.trim(), crm: form.medicoCrm.trim() }))
      window.scrollTo(0, 0)
    }
  }

  function novaReceita() {
    setPayload(undefined)
    setTentou(false)
    tx.reiniciar()
    setForm((f) => ({ ...f, paciente: '', cpf: '', medicamento: '', dosagem: '', posologia: '', numeracao: '' }))
  }

  const cabecalho = (
    <>
      <CabecalhoPagina
        etiqueta="Prescrição digital"
        titulo="Portal do médico"
        descricao="Os dados do paciente não vão para a blockchain: ficam só no QR code entregue a ele."
      />
      <AbasPortal abas={abasMedico} />
    </>
  )

  if (payload) {
    return (
      <Pagina>
        {cabecalho}
        <div className="space-y-6">
          <Aviso tom="ok" titulo="Receita emitida">
            <p>Entregue o QR code ao paciente: impresso, por imagem ou PDF. Ele leva todos os dados da receita.</p>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <TxStatus estado={tx.estado} hash={tx.hash} />
              <Botao variante="secundario" tamanho="sm" onClick={novaReceita}>
                <Plus aria-hidden />
                Emitir outra receita
              </Botao>
            </div>
          </Aviso>
          <PrescriptionQR payload={payload} />
        </div>
      </Pagina>
    )
  }

  const erro = (campo: keyof Formulario) => (tentou ? erros[campo] : undefined)
  const marcarInvalido = (campo: keyof Formulario) => (erro(campo) ? true : undefined)

  return (
    <Pagina>
      {cabecalho}
      <form onSubmit={emitir} noValidate className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <Cartao titulo="Paciente">
            <div className="grid gap-4 sm:grid-cols-2">
              <Campo rotulo="Nome completo" erro={erro('paciente')}>
                <Entrada value={form.paciente} aria-invalid={marcarInvalido('paciente')} onChange={(e) => mudar('paciente', e.target.value)} />
              </Campo>
              <Campo rotulo="CPF" erro={erro('cpf')}>
                <Entrada
                  value={form.cpf}
                  inputMode="numeric"
                  placeholder="000.000.000-00"
                  aria-invalid={marcarInvalido('cpf')}
                  onChange={(e) => mudar('cpf', e.target.value)}
                />
              </Campo>
            </div>
          </Cartao>

          <Cartao titulo="Prescrição">
            <div className="grid gap-4 sm:grid-cols-2">
              <Campo rotulo="Tipo de receita" ajuda={tiposReceita[form.tipo]?.descricao}>
                <Selecao
                  value={form.tipo}
                  onChange={(e) => {
                    mudar('tipo', Number(e.target.value))
                    mudar('maxDispensacoes', 1)
                  }}
                >
                  {permitidos.map((t) => (
                    <option key={t.codigo} value={t.codigo}>
                      {t.nome}
                    </option>
                  ))}
                </Selecao>
              </Campo>
              {regra?.exigeNumeracao ? (
                <Campo rotulo="Numeração da notificação" ajuda="Fornecida pela vigilância sanitária (SNCR)." erro={erro('numeracao')}>
                  <Entrada value={form.numeracao} aria-invalid={marcarInvalido('numeracao')} onChange={(e) => mudar('numeracao', e.target.value)} />
                </Campo>
              ) : form.tipo === TIPO_ANTIMICROBIANO ? (
                <div className="flex items-end pb-2.5">
                  <Marcador
                    checked={form.usoContinuo}
                    onChange={(e) => {
                      mudar('usoContinuo', e.target.checked)
                      mudar('maxDispensacoes', 1)
                    }}
                  >
                    Uso contínuo (até 90 dias)
                  </Marcador>
                </div>
              ) : (
                <div className="hidden sm:block" />
              )}
              <Campo rotulo="Medicamento" erro={erro('medicamento')}>
                <Entrada value={form.medicamento} aria-invalid={marcarInvalido('medicamento')} onChange={(e) => mudar('medicamento', e.target.value)} />
              </Campo>
              <Campo rotulo="Dosagem" erro={erro('dosagem')}>
                <Entrada value={form.dosagem} placeholder="500 mg" aria-invalid={marcarInvalido('dosagem')} onChange={(e) => mudar('dosagem', e.target.value)} />
              </Campo>
              <div className="sm:col-span-2">
                <Campo rotulo="Posologia" erro={erro('posologia')}>
                  <Entrada
                    value={form.posologia}
                    placeholder="1 cápsula de 8/8h por 7 dias"
                    aria-invalid={marcarInvalido('posologia')}
                    onChange={(e) => mudar('posologia', e.target.value)}
                  />
                </Campo>
              </div>
              <Campo rotulo="Validade" ajuda={lim && `Até ${lim.dias} dias para este tipo.`} erro={erro('validade')}>
                <Entrada
                  type="date"
                  value={form.validade}
                  min={isoDaquiA(0)}
                  max={lim ? isoDaquiA(lim.dias) : undefined}
                  aria-invalid={marcarInvalido('validade')}
                  onChange={(e) => mudar('validade', e.target.value)}
                />
              </Campo>
              <Campo
                rotulo="Dispensações permitidas"
                ajuda={lim && (lim.maxDispensacoes === 1 ? 'Uso único: retida na dispensação.' : `Até ${lim.maxDispensacoes}.`)}
                erro={erro('maxDispensacoes')}
              >
                <Entrada
                  type="number"
                  min={1}
                  max={lim?.maxDispensacoes}
                  value={form.maxDispensacoes}
                  disabled={lim?.maxDispensacoes === 1}
                  aria-invalid={marcarInvalido('maxDispensacoes')}
                  onChange={(e) => mudar('maxDispensacoes', Number(e.target.value))}
                />
              </Campo>
            </div>
          </Cartao>

          <Cartao titulo="Médico" descricao="Só para exibição no QR. A autoria real vem da sua carteira.">
            <div className="grid gap-4 sm:grid-cols-2">
              <Campo rotulo="Nome para exibição" erro={erro('medicoNome')}>
                <Entrada value={form.medicoNome} aria-invalid={marcarInvalido('medicoNome')} onChange={(e) => mudar('medicoNome', e.target.value)} />
              </Campo>
              <Campo rotulo="CRM" erro={erro('medicoCrm')}>
                <Entrada
                  value={form.medicoCrm}
                  placeholder="AL-12345"
                  aria-invalid={marcarInvalido('medicoCrm')}
                  onChange={(e) => mudar('medicoCrm', e.target.value)}
                />
              </Campo>
            </div>
          </Cartao>
        </div>

        <aside className="space-y-6 lg:col-span-4">
          <div className="space-y-6 lg:sticky lg:top-24">
            <Cartao titulo="Regras deste tipo" descricao="Lidas do contrato. O admin pode ajustá-las.">
              {regra && lim ? (
                <dl className="space-y-3 text-sm">
                  <Linha rotulo="Validade máxima">{lim.dias} dias</Linha>
                  <Linha rotulo="Dispensações">{lim.maxDispensacoes === 1 ? 'Uso único' : `Até ${lim.maxDispensacoes}`}</Linha>
                  <Linha rotulo="Numeração SNCR">{regra.exigeNumeracao ? 'Obrigatória' : 'Não exige'}</Linha>
                </dl>
              ) : (
                <p className="text-sm text-texto-suave">Carregando regras…</p>
              )}
              <div className="mt-5 space-y-3 border-t border-borda pt-5">
                <Botao type="submit" disabled={tx.ocupado || !regra} className="w-full">
                  <FilePlus aria-hidden />
                  {tx.ocupado ? 'Emitindo…' : 'Emitir receita'}
                </Botao>
                <TxStatus estado={tx.estado} hash={tx.hash} erro={tx.erro} />
              </div>
            </Cartao>
            <div className="flex gap-3 rounded-xl border border-borda bg-superficie-sutil p-4 text-sm text-texto-suave">
              <Lock className="mt-0.5 size-4 shrink-0 text-destaque" aria-hidden />
              <p>O navegador gera um ID e um salt aleatórios e envia ao contrato só o hash da receita.</p>
            </div>
          </div>
        </aside>
      </form>
    </Pagina>
  )
}

function Linha({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-texto-suave">{rotulo}</dt>
      <dd className="font-medium">{children}</dd>
    </div>
  )
}
