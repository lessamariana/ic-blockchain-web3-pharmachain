import { useEffect, useState } from 'react'
import { UserPlus } from 'lucide-react'
import { useReadContracts } from 'wagmi'
import { isAddress, type Address } from 'viem'
import { pharmaChain } from '../../contracts'
import { Botao, CabecalhoPagina, Campo, Cartao, Entrada, Pagina, Selecao, Tabela, Vazio } from '../../components/ui'
import { TxStatus } from '../../components/web3/TxStatus'
import { useEnderecosCadastrados } from '../../hooks/useEventos'
import { useTransacao } from '../../hooks/useTransacao'
import { traduzirErro } from '../../lib/erros'
import { DIA, encurtar } from '../../lib/formato'
import { temTipo, tiposReceita } from '../../lib/tipos'

/** Painel do administrador: cadastros, habilitação por tipo e regras (RF02, RF03). */
export function Admin() {
  return (
    <Pagina>
      <CabecalhoPagina
        etiqueta="Gestão da rede"
        titulo="Administração"
        descricao="O administrador simula o CRM (médicos) e a vigilância sanitária (farmácias e regras de controlados)."
      />
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-24">
            <Cadastro />
          </div>
        </div>
        <div className="min-w-0 space-y-6 lg:col-span-8">
          <Medicos />
          <Farmacias />
          <Regras />
        </div>
      </div>
    </Pagina>
  )
}

function Situacao({ ativo, feminino }: { ativo?: boolean; feminino?: boolean }) {
  if (ativo === undefined) return <span className="text-texto-suave">…</span>
  return (
    <span className={`etiqueta inline-flex items-center gap-1.5 text-base ${ativo ? 'text-ok' : 'text-texto-suave'}`}>
      <span className={`size-1.5 rounded-full ${ativo ? 'bg-ok' : 'bg-texto-suave'}`} aria-hidden />
      {ativo ? (feminino ? 'Ativa' : 'Ativo') : feminino ? 'Desativada' : 'Desativado'}
    </span>
  )
}

function Cadastro() {
  const tx = useTransacao()
  const [endereco, setEndereco] = useState('')
  const [papel, setPapel] = useState<'medico' | 'farmacia'>('medico')
  const valido = isAddress(endereco.trim())

  async function cadastrar() {
    const conta = endereco.trim() as Address
    const recibo = await tx.executar(papel === 'medico' ? 'cadastrarMedico' : 'cadastrarFarmacia', [conta])
    if (recibo) setEndereco('')
  }

  return (
    <Cartao titulo="Cadastrar participante" descricao="Um endereço só pode ter um papel.">
      <div className="space-y-4">
        <Campo rotulo="Endereço da carteira" erro={endereco && !valido ? 'Endereço inválido.' : undefined}>
          <Entrada value={endereco} placeholder="0x…" className="font-mono" spellCheck={false} onChange={(e) => setEndereco(e.target.value)} />
        </Campo>
        <Campo rotulo="Papel">
          <Selecao value={papel} onChange={(e) => setPapel(e.target.value as 'medico' | 'farmacia')}>
            <option value="medico">Médico</option>
            <option value="farmacia">Farmácia</option>
          </Selecao>
        </Campo>
        <Botao disabled={!valido || tx.ocupado} onClick={() => void cadastrar()} className="w-full">
          <UserPlus aria-hidden />
          {tx.ocupado ? 'Cadastrando…' : 'Cadastrar'}
        </Botao>
        <TxStatus estado={tx.estado} hash={tx.hash} erro={tx.erro} />
      </div>
    </Cartao>
  )
}

function Medicos() {
  const enderecos = useEnderecosCadastrados('MedicoAtualizado')
  const lista = enderecos.data ?? []
  const leituras = useReadContracts({
    contracts: lista.flatMap((conta) => [
      { ...pharmaChain, address: pharmaChain.address!, functionName: 'medicos' as const, args: [conta] as const },
      { ...pharmaChain, address: pharmaChain.address!, functionName: 'tiposPermitidos' as const, args: [conta] as const },
    ]),
    query: { enabled: lista.length > 0 },
  })

  return (
    <Cartao
      titulo="Médicos"
      descricao="Notificação A, retinoide e talidomida exigem cadastro do prescritor e vêm desligados. Reativar volta os tipos ao padrão."
    >
      {enderecos.error && <p className="text-sm text-perigo">{traduzirErro(enderecos.error)}</p>}
      {lista.length === 0 && !enderecos.isLoading && <Vazio>Nenhum médico cadastrado.</Vazio>}
      {lista.length > 0 && (
        <Tabela cabecalho={['Endereço', 'Situação', 'Tipos que pode emitir', '']}>
          {lista.map((conta, i) => (
            <LinhaMedico
              key={conta}
              conta={conta}
              ativo={leituras.data?.[i * 2]?.result as boolean | undefined}
              mascara={leituras.data?.[i * 2 + 1]?.result as bigint | undefined}
            />
          ))}
        </Tabela>
      )}
    </Cartao>
  )
}

function LinhaMedico({ conta, ativo, mascara }: { conta: Address; ativo?: boolean; mascara?: bigint }) {
  const tx = useTransacao()
  const [selecao, setSelecao] = useState<bigint | undefined>(mascara)
  useEffect(() => {
    setSelecao(mascara)
  }, [mascara])
  const alterou = selecao !== undefined && selecao !== mascara

  return (
    <tr className="align-top">
      <td className="font-mono text-xs" title={conta}>
        {encurtar(conta)}
      </td>
      <td>
        <Situacao ativo={ativo} />
      </td>
      <td>
        <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
          {tiposReceita.map((t) => (
            <label key={t.codigo} className="flex items-center gap-1.5 text-sm whitespace-nowrap">
              <input
                type="checkbox"
                className="accent-[var(--primario)]"
                disabled={!ativo || selecao === undefined}
                checked={selecao !== undefined && temTipo(selecao, t.codigo)}
                onChange={() => setSelecao((s) => (s ?? 0n) ^ (1n << BigInt(t.codigo)))}
              />
              {t.nome}
            </label>
          ))}
        </div>
        <div className="mt-2">
          <TxStatus estado={tx.estado} hash={tx.hash} erro={tx.erro} />
        </div>
      </td>
      <td>
        <div className="flex flex-col items-stretch gap-2">
          {alterou && (
            <Botao tamanho="sm" disabled={tx.ocupado} onClick={() => void tx.executar('definirTiposMedico', [conta, selecao!])}>
              Salvar tipos
            </Botao>
          )}
          {ativo ? (
            <Botao tamanho="sm" variante="perigo" disabled={tx.ocupado} onClick={() => void tx.executar('removerMedico', [conta])}>
              Desativar
            </Botao>
          ) : (
            <Botao
              tamanho="sm"
              variante="secundario"
              disabled={tx.ocupado || ativo === undefined}
              onClick={() => void tx.executar('cadastrarMedico', [conta])}
            >
              Reativar
            </Botao>
          )}
        </div>
      </td>
    </tr>
  )
}

function Farmacias() {
  const enderecos = useEnderecosCadastrados('FarmaciaAtualizada')
  const lista = enderecos.data ?? []
  const leituras = useReadContracts({
    contracts: lista.map((conta) => ({
      ...pharmaChain,
      address: pharmaChain.address!,
      functionName: 'farmacias' as const,
      args: [conta] as const,
    })),
    query: { enabled: lista.length > 0 },
  })

  return (
    <Cartao titulo="Farmácias">
      {enderecos.error && <p className="text-sm text-perigo">{traduzirErro(enderecos.error)}</p>}
      {lista.length === 0 && !enderecos.isLoading && <Vazio>Nenhuma farmácia cadastrada.</Vazio>}
      {lista.length > 0 && (
        <Tabela cabecalho={['Endereço', 'Situação', '']}>
          {lista.map((conta, i) => (
            <LinhaFarmacia key={conta} conta={conta} ativa={leituras.data?.[i]?.result as boolean | undefined} />
          ))}
        </Tabela>
      )}
    </Cartao>
  )
}

function LinhaFarmacia({ conta, ativa }: { conta: Address; ativa?: boolean }) {
  const tx = useTransacao()
  return (
    <tr className="align-top">
      <td className="font-mono text-xs" title={conta}>
        {encurtar(conta)}
        <div className="mt-2 font-sans">
          <TxStatus estado={tx.estado} hash={tx.hash} erro={tx.erro} />
        </div>
      </td>
      <td>
        <Situacao ativo={ativa} feminino />
      </td>
      <td className="text-right">
        {ativa ? (
          <Botao tamanho="sm" variante="perigo" disabled={tx.ocupado} onClick={() => void tx.executar('removerFarmacia', [conta])}>
            Desativar
          </Botao>
        ) : (
          <Botao
            tamanho="sm"
            variante="secundario"
            disabled={tx.ocupado || ativa === undefined}
            onClick={() => void tx.executar('cadastrarFarmacia', [conta])}
          >
            Reativar
          </Botao>
        )}
      </td>
    </tr>
  )
}

function Regras() {
  const leituras = useReadContracts({
    contracts: tiposReceita.map((t) => ({
      ...pharmaChain,
      address: pharmaChain.address!,
      functionName: 'regras' as const,
      args: [t.codigo] as const,
    })),
  })

  return (
    <Cartao
      titulo="Regras por tipo de receita"
      descricao="Valores iniciais da Portaria 344/98 e da RDC 471/2021. Confira com a RDC 1.000/2025. Mudanças valem só para as próximas emissões."
    >
      <Tabela cabecalho={['Tipo', 'Validade (dias)', 'Dispensações', 'Numeração', '']}>
        {tiposReceita.map((t, i) => (
          <LinhaRegra key={t.codigo} codigo={t.codigo} nome={t.nome} regra={leituras.data?.[i]?.result as readonly [bigint, number, boolean] | undefined} />
        ))}
      </Tabela>
    </Cartao>
  )
}

function LinhaRegra({ codigo, nome, regra }: { codigo: number; nome: string; regra?: readonly [bigint, number, boolean] }) {
  const tx = useTransacao()
  const [dias, setDias] = useState('')
  const [max, setMax] = useState('')
  const [exige, setExige] = useState(false)

  useEffect(() => {
    if (!regra) return
    setDias(String(Number(regra[0]) / DIA))
    setMax(String(regra[1]))
    setExige(regra[2])
  }, [regra])

  const diasN = Number(dias)
  const maxN = Number(max)
  const valido = diasN > 0 && Number.isFinite(diasN) && Number.isInteger(maxN) && maxN >= 1 && maxN <= 255
  const alterou = !!regra && (Math.round(diasN * DIA) !== Number(regra[0]) || maxN !== regra[1] || exige !== regra[2])

  return (
    <tr className="align-middle">
      <td className="font-medium whitespace-nowrap">
        {nome}
        <div className="mt-1 font-normal">
          <TxStatus estado={tx.estado} hash={tx.hash} erro={tx.erro} />
        </div>
      </td>
      <td>
        <Entrada type="number" min={1} value={dias} aria-label={`Validade máxima de ${nome}`} onChange={(e) => setDias(e.target.value)} className="w-24 py-1.5" />
      </td>
      <td>
        <Entrada type="number" min={1} max={255} value={max} aria-label={`Dispensações máximas de ${nome}`} onChange={(e) => setMax(e.target.value)} className="w-20 py-1.5" />
      </td>
      <td>
        <input
          type="checkbox"
          checked={exige}
          aria-label={`${nome} exige numeração`}
          onChange={(e) => setExige(e.target.checked)}
          className="size-4 accent-[var(--primario)]"
        />
      </td>
      <td className="text-right">
        <Botao
          tamanho="sm"
          variante={alterou ? 'primario' : 'secundario'}
          disabled={!alterou || !valido || tx.ocupado}
          onClick={() => void tx.executar('definirRegra', [codigo, BigInt(Math.round(diasN * DIA)), maxN, exige])}
        >
          Salvar
        </Botao>
      </td>
    </tr>
  )
}
