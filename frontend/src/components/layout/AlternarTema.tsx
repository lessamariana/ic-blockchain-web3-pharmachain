import { Monitor, Moon, Sun } from 'lucide-react'
import { useTema, type Tema } from '../../hooks/useTema'

const proximo: Record<Tema, Tema> = { claro: 'escuro', escuro: 'sistema', sistema: 'claro' }
const rotulos: Record<Tema, string> = { claro: 'Tema claro', escuro: 'Tema escuro', sistema: 'Tema do sistema' }
const icones = { claro: Sun, escuro: Moon, sistema: Monitor }

/** Alterna entre claro, escuro e o tema do sistema operacional. */
export function AlternarTema() {
  const { tema, definirTema } = useTema()
  const Icone = icones[tema]
  return (
    <button
      type="button"
      onClick={() => definirTema(proximo[tema])}
      title={`${rotulos[tema]} (clique para trocar)`}
      aria-label={`${rotulos[tema]}. Trocar para ${rotulos[proximo[tema]].toLowerCase()}`}
      className="inline-flex size-10 items-center justify-center rounded-lg border border-borda text-texto-suave transition-colors hover:border-borda-forte hover:text-texto"
    >
      <Icone className="size-4" aria-hidden />
    </button>
  )
}
