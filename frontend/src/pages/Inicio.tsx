import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { isHex } from 'viem'
import {
  ArrowRight,
  Building,
  FileCheck,
  Lock,
  QrCode,
  SearchCheck,
  ShieldCheck,
  Stethoscope,
  UserCheck,
  type LucideIcon,
} from 'lucide-react'
import { enderecoContrato, redeEsperada } from '../config'
import { Simbolo } from '../components/layout/Logo'
import { Botao, Campo, Entrada, LinkBotao } from '../components/ui'
import { ConnectButton } from '../components/web3/ConnectButton'
import { useEstatisticas } from '../hooks/useEventos'
import { usePapel } from '../hooks/usePapel'
import { nomePapel, rotaInicial, Papel } from '../lib/papel'

const passos: { etiqueta: string; titulo: string; texto: string; icone: LucideIcon }[] = [
  {
    etiqueta: 'Passo 01',
    titulo: 'O médico emite',
    texto: 'O navegador gera um ID e um salt aleatórios, calcula o hash da receita e registra só essa prova na blockchain.',
    icone: Stethoscope,
  },
  {
    etiqueta: 'Passo 02',
    titulo: 'O paciente apresenta',
    texto: 'Sem carteira digital: ele leva o QR code com os dados e pode conferir a receita na verificação pública.',
    icone: QrCode,
  },
  {
    etiqueta: 'Passo 03',
    titulo: 'A farmácia confere',
    texto: 'Lê o QR, recalcula o hash, confere o status no contrato e registra a dispensação, que impede o reúso.',
    icone: FileCheck,
  },
]

const portais: { titulo: string; texto: string; para: string; acao: string; icone: LucideIcon }[] = [
  {
    titulo: 'Médico',
    texto: 'Emita receitas com QR code, acompanhe as dispensações e revogue quando precisar.',
    para: '/medico/nova',
    acao: 'Portal do médico',
    icone: Stethoscope,
  },
  {
    titulo: 'Farmácia',
    texto: 'Leia o QR do paciente, confira a autenticidade e registre dispensações únicas ou contínuas.',
    para: '/farmacia/verificar',
    acao: 'Portal da farmácia',
    icone: Building,
  },
  {
    titulo: 'Paciente e público',
    texto: 'Confira o status de uma receita pelo QR code ou pelo ID, sem precisar de carteira.',
    para: '/verificar',
    acao: 'Verificar receita',
    icone: SearchCheck,
  },
  {
    titulo: 'Administração',
    texto: 'Cadastre médicos e farmácias, habilite tipos de receita e ajuste as regras de controlados.',
    para: '/admin',
    acao: 'Painel do admin',
    icone: UserCheck,
  },
]

export function Inicio() {
  const navigate = useNavigate()
  const { papel, conectado, carregando } = usePapel()
  const [id, setId] = useState('')
  const idLimpo = id.trim()
  const idValido = isHex(idLimpo) && idLimpo.length === 66

  function consultar(e: FormEvent) {
    e.preventDefault()
    if (idValido) navigate(`/verificar?id=${idLimpo}`)
  }

  return (
    <>
      <section className="border-b border-borda bg-superficie-sutil">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:py-20">
          <div className="space-y-6 lg:col-span-7">
            <p className="etiqueta inline-flex items-center gap-2 rounded-md border border-borda-forte bg-superficie px-3 py-1.5 text-lg text-destaque">
              <Simbolo className="h-7" />
              Confiança em cada ligação
            </p>
            <h1 className="text-4xl leading-tight font-semibold sm:text-5xl">Receitas autênticas. Conexões confiáveis.</h1>
            <p className="text-base leading-relaxed text-texto-suave sm:text-lg">
              O PharmaChain registra cada receita na Ethereum para garantir que ela foi emitida por um médico autorizado, não
              foi alterada e não foi usada além do permitido.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              {conectado && !carregando && papel !== Papel.Nenhum ? (
                <LinkBotao to={rotaInicial[papel]}>
                  Abrir portal de {nomePapel[papel]}
                  <ArrowRight aria-hidden />
                </LinkBotao>
              ) : (
                !conectado && <ConnectButton menu="esquerda" />
              )}
              <LinkBotao to="/verificar" variante="secundario">
                <QrCode aria-hidden />
                Verificar uma receita
              </LinkBotao>
            </div>
            {conectado && !carregando && papel === Papel.Nenhum && (
              <p className="text-sm text-texto-suave">
                Esta carteira não está cadastrada como médico ou farmácia. Você ainda pode verificar receitas.
              </p>
            )}
          </div>

          <div className="lg:col-span-5">
            <ConsultaRapida id={id} setId={setId} idValido={idValido} aoEnviar={consultar} />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-16">
        <div className="space-y-2">
          <h2 className="text-2xl font-semibold sm:text-3xl">Como funciona</h2>
          <p className="text-texto-suave">A receita viaja no QR code com o paciente. A blockchain guarda só a prova e o controle de uso.</p>
        </div>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {passos.map(({ etiqueta, titulo, texto, icone: Icone }) => (
            <article key={etiqueta} className="flex flex-col rounded-xl border border-borda bg-superficie p-6">
              <div className="flex items-center justify-between">
                <span className="etiqueta text-lg text-destaque">{etiqueta}</span>
                <Icone className="size-5 text-destaque" aria-hidden />
              </div>
              <h3 className="mt-4 text-lg font-semibold">{titulo}</h3>
              <p className="mt-2 text-sm leading-relaxed text-texto-suave">{texto}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="border-y border-borda bg-superficie-sutil">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-16">
          <div className="space-y-2">
            <h2 className="text-2xl font-semibold sm:text-3xl">Um portal para cada participante</h2>
            <p className="text-texto-suave">As permissões ficam no contrato: cada carteira só faz o que o seu papel permite.</p>
          </div>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {portais.map(({ titulo, texto, para, acao, icone: Icone }) => (
              <article key={titulo} className="flex flex-col rounded-xl border border-borda bg-superficie p-6">
                <span className="grid size-10 place-items-center rounded-lg bg-destaque-suave text-destaque">
                  <Icone className="size-5" aria-hidden />
                </span>
                <h3 className="mt-4 text-lg font-semibold">{titulo}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-texto-suave">{texto}</p>
                <Link to={para} className="mt-5 inline-flex items-center gap-1.5 border-t border-borda pt-4 text-sm font-medium text-destaque hover:underline">
                  {acao}
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-5 px-4 py-14 sm:px-6 md:grid-cols-2 lg:py-16">
        <article className="rounded-xl border border-borda bg-superficie p-6">
          <p className="etiqueta flex items-center gap-2 text-lg text-destaque">
            <Lock className="size-4" aria-hidden />
            Privacidade
          </p>
          <h2 className="mt-3 text-xl font-semibold">Nenhum dado de saúde vai para a blockchain</h2>
          <p className="mt-2 text-sm leading-relaxed text-texto-suave">
            Nome, CPF, medicamento e posologia ficam só no QR code. On-chain ficam o ID, o hash com salt de 32 bytes, a validade
            e o contador de dispensações.
          </p>
        </article>
        <article className="rounded-xl border border-borda bg-superficie p-6">
          <p className="etiqueta flex items-center gap-2 text-lg text-destaque">
            <ShieldCheck className="size-4" aria-hidden />
            Contra fraude
          </p>
          <h2 className="mt-3 text-xl font-semibold">Qualquer alteração invalida a receita</h2>
          <p className="mt-2 text-sm leading-relaxed text-texto-suave">
            Se um único caractere do QR mudar, o hash recalculado deixa de bater com o registrado no contrato e a farmácia é
            avisada antes de dispensar.
          </p>
        </article>
      </section>
    </>
  )
}

function ConsultaRapida({
  id,
  setId,
  idValido,
  aoEnviar,
}: {
  id: string
  setId: (v: string) => void
  idValido: boolean
  aoEnviar: (e: FormEvent) => void
}) {
  const stats = useEstatisticas()
  const numeros = [
    { rotulo: 'Receitas emitidas', valor: stats.data?.emitidas },
    { rotulo: 'Dispensações', valor: stats.data?.dispensacoes },
    { rotulo: 'Revogadas', valor: stats.data?.revogadas },
  ]

  return (
    <div className="rounded-xl border border-borda bg-superficie p-6">
      <h2 className="text-lg font-semibold">Consulta rápida</h2>
      <p className="mt-1 text-sm text-texto-suave">Confira o status de uma receita pelo ID, direto no contrato.</p>
      <form onSubmit={aoEnviar} className="mt-5 space-y-3">
        <Campo rotulo="ID da receita" erro={id.trim() && !idValido ? 'O ID tem 66 caracteres e começa com 0x.' : undefined}>
          <Entrada value={id} onChange={(e) => setId(e.target.value)} placeholder="0x…" className="font-mono" spellCheck={false} />
        </Campo>
        <Botao type="submit" disabled={!idValido} className="w-full">
          Verificar status
          <ArrowRight aria-hidden />
        </Botao>
      </form>
      {enderecoContrato && (
        <dl className="mt-6 grid grid-cols-3 gap-2 border-t border-borda pt-5 text-center">
          {numeros.map((n) => (
            <div key={n.rotulo} className="flex flex-col-reverse">
              <dt className="text-xs text-texto-suave">{n.rotulo}</dt>
              <dd className="tabular font-display text-2xl font-semibold">{n.valor ?? '–'}</dd>
            </div>
          ))}
        </dl>
      )}
      <p className="mt-4 text-center text-xs text-texto-suave">Rede {redeEsperada.name}</p>
    </div>
  )
}
