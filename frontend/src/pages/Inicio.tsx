import { Link } from 'react-router-dom'
import { usePapel } from '../hooks/usePapel'
import { nomePapel, rotaInicial, Papel } from '../lib/papel'
import { ConnectButton } from '../components/ConnectButton'

const passos = [
  {
    titulo: 'Médico emite',
    texto: 'A receita vira um hash com salt na blockchain e um QR code para o paciente.',
  },
  { titulo: 'Paciente apresenta', texto: 'O QR code leva os dados. A blockchain guarda só a prova.' },
  { titulo: 'Farmácia confere', texto: 'Recalcula o hash, verifica o status e registra a dispensação.' },
]

export function Inicio() {
  const { papel, conectado, carregando } = usePapel()

  return (
    <div className="space-y-12">
      <section className="space-y-5 pt-6 text-center">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Receitas médicas que não se falsificam
        </h1>
        <p className="mx-auto max-w-2xl text-texto-suave">
          O PharmaChain registra cada receita na Ethereum para garantir que ela foi emitida por um médico
          autorizado, não foi alterada e não foi usada além do permitido.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          {!conectado && <ConnectButton />}
          {conectado && !carregando && papel !== Papel.Nenhum && (
            <Link
              to={rotaInicial[papel]}
              className="rounded-lg bg-marca px-4 py-2 text-sm font-medium text-white hover:bg-marca-forte dark:text-fundo"
            >
              Abrir painel de {nomePapel[papel]}
            </Link>
          )}
          <Link
            to="/verificar"
            className="rounded-lg border border-borda bg-superficie px-4 py-2 text-sm font-medium hover:border-marca"
          >
            Verificar uma receita
          </Link>
        </div>
        {conectado && !carregando && papel === Papel.Nenhum && (
          <p className="text-sm text-texto-suave">
            Esta carteira não está cadastrada como médico ou farmácia. Você ainda pode verificar receitas.
          </p>
        )}
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {passos.map((p, i) => (
          <div key={p.titulo} className="rounded-xl border border-borda bg-superficie p-5">
            <span className="text-sm font-semibold text-marca">{i + 1}</span>
            <h2 className="mt-1 font-semibold">{p.titulo}</h2>
            <p className="mt-1 text-sm text-texto-suave">{p.texto}</p>
          </div>
        ))}
      </section>
    </div>
  )
}
