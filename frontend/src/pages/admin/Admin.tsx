import { useEffect, useState } from 'react'
import { useReadContracts } from 'wagmi'
import { isAddress, type Address } from 'viem'
import { pharmaChain } from '../../contracts'
import { TxStatus } from '../../components/TxStatus'
import { Botao, Campo, Cartao, Entrada, Selecao, Tabela, Titulo } from '../../components/ui'
import { useEnderecosCadastrados } from '../../hooks/useEventos'
import { useTransacao } from '../../hooks/useTransacao'
import { traduzirErro } from '../../lib/erros'
import { DIA, encurtar } from '../../lib/formato'
import { temTipo, tiposReceita } from '../../lib/tipos'

/** Painel do administrador: cadastros, habilitação por tipo e regras (RF02, RF03). */
export function Admin() {
  return (
    <div className="space-y-6">
      <Titulo descricao="O administrador simula o CRM (médicos) e a vigilância sanitária (farmácias e regras).">
        Administração
      </Titulo>
      <Cadastro />
      <Medicos />
      <Farmacias />
      <Regras />
    </div>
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
    <Cartao titulo="Cadastrar endereço">
      <div className="grid gap-4 sm:grid-cols-[1fr_auto_auto] sm:items-end">
        <Campo rotulo="Endereço da carteira" erro={endereco && !valido ? 'Endereço inválido.' : undefined}>
          <Entrada
            value={endereco}
            placeholder="0x…"
            className="font-mono"
            onChange={(e) => setEndereco(e.target.value)}
          />
        </Campo>
        <Campo rotulo="Papel">
          <Selecao value={papel} onChange={(e) => setPapel(e.target.value as 'medico' | 'farmacia')}>
            <option value="medico">Médico</option>
            <option value="farmacia">Farmácia</option>
          </Selecao>
        </Campo>
        <Botao disabled={!valido || tx.ocupado} onClick={() => void cadastrar()}>
          {tx.ocupado ? 'Cadastrando…' : 'Cadastrar'}
        </Botao>
      </div>
      <div className="mt-3">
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
    <Cartao titulo="Médicos">
      {enderecos.error && <p className="text-sm text-perigo">{traduzirErro(enderecos.error)}</p>}
      {lista.length === 0 && !enderecos.isLoading && (
        <p className="text-sm text-texto-suave">Nenhum médico cadastrado.</p>
      )}
      {lista.length > 0 && (
        <>
          <p className="mb-3 text-xs text-texto-suave">
            Notificação A, retinoides e talidomida exigem cadastro do prescritor na vigilância sanitária e vêm
            desligados no cadastro. Reativar um médico volta os tipos para o padrão.
          </p>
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
        </>
      )}
    </Cartao>
  )
}

function LinhaMedico({ conta, ativo, mascara }: { conta: Address; ativo?: boolean; mascara?: bigint }) {
  const tx = useTransacao()
  const [selecao, setSelecao] = useState<bigint | undefined>(mascara)
  useEffect(() => setSelecao(mascara), [mascara])
  const alterou = selecao !== undefined && selecao !== mascara

  return (
    <tr className="align-top">
      <td className="py-3 pr-3 font-mono text-xs" title={conta}>
        {encurtar(conta)}
      </td>
      <td className="py-3 pr-3">{ativo === undefined ? '…' : ativo ? 'Ativo' : 'Desativado'}</td>
      <td className="py-3 pr-3">
        <div className="grid grid-cols-2 gap-x-4 gap-y-1">
          {tiposReceita.map((t) => (
            <label key={t.codigo} className="flex items-center gap-1.5 text-xs">
              <input
                type="checkbox"
                className="accent-marca"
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
      <td className="space-y-2 py-3 text-right">
        {alterou && (
          <Botao
            className="w-full"
            disabled={tx.ocupado}
            onClick={() => void tx.executar('definirTiposMedico', [conta, selecao!])}
          >
            Salvar tipos
          </Botao>
        )}
        {ativo ? (
          <Botao className="w-full" variante="perigo" disabled={tx.ocupado} onClick={() => void tx.executar('removerMedico', [conta])}>
            Desativar
          </Botao>
        ) : (
          <Botao
            className="w-full"
            variante="secundario"
            disabled={tx.ocupado || ativo === undefined}
            onClick={() => void tx.executar('cadastrarMedico', [conta])}
          >
            Reativar
          </Botao>
        )}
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
      {lista.length === 0 && !enderecos.isLoading && (
        <p className="text-sm text-texto-suave">Nenhuma farmácia cadastrada.</p>
      )}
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
    <tr>
      <td className="py-3 pr-3 font-mono text-xs" title={conta}>
        {encurtar(conta)}
        <TxStatus estado={tx.estado} hash={tx.hash} erro={tx.erro} />
      </td>
      <td className="py-3 pr-3">{ativa === undefined ? '…' : ativa ? 'Ativa' : 'Desativada'}</td>
      <td className="py-3 text-right">
        {ativa ? (
          <Botao variante="perigo" disabled={tx.ocupado} onClick={() => void tx.executar('removerFarmacia', [conta])}>
            Desativar
          </Botao>
        ) : (
          <Botao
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
    <Cartao titulo="Regras por tipo de receita">
      <p className="mb-3 text-xs text-texto-suave">
        Valores iniciais da Portaria 344/98 e da RDC 471/2021. Confira com a RDC 1.000/2025. Mudanças valem só
        para receitas emitidas depois.
      </p>
      <Tabela cabecalho={['Tipo', 'Validade máx. (dias)', 'Dispensações máx.', 'Exige numeração', '']}>
        {tiposReceita.map((t, i) => {
          const r = leituras.data?.[i]?.result as readonly [bigint, number, boolean] | undefined
          return <LinhaRegra key={t.codigo} codigo={t.codigo} nome={t.nome} regra={r} />
        })}
      </Tabela>
    </Cartao>
  )
}

function LinhaRegra({
  codigo,
  nome,
  regra,
}: {
  codigo: number
  nome: string
  regra?: readonly [bigint, number, boolean]
}) {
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
  const alterou =
    !!regra && (Math.round(diasN * DIA) !== Number(regra[0]) || maxN !== regra[1] || exige !== regra[2])

  return (
    <tr className="align-top">
      <td className="py-3 pr-3 font-medium">
        {nome}
        <TxStatus estado={tx.estado} hash={tx.hash} erro={tx.erro} />
      </td>
      <td className="py-3 pr-3">
        <Entrada type="number" min={1} value={dias} onChange={(e) => setDias(e.target.value)} className="w-24" />
      </td>
      <td className="py-3 pr-3">
        <Entrada type="number" min={1} max={255} value={max} onChange={(e) => setMax(e.target.value)} className="w-24" />
      </td>
      <td className="py-3 pr-3">
        <input type="checkbox" checked={exige} onChange={(e) => setExige(e.target.checked)} className="size-4 accent-marca" />
      </td>
      <td className="py-3 text-right">
        <Botao
          disabled={!alterou || !valido || tx.ocupado}
          onClick={() => void tx.executar('definirRegra', [codigo, BigInt(Math.round(diasN * DIA)), maxN, exige])}
        >
          Salvar
        </Botao>
      </td>
    </tr>
  )
}
