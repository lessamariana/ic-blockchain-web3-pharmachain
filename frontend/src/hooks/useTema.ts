import { useEffect, useSyncExternalStore } from 'react'

export type Tema = 'claro' | 'escuro' | 'sistema'

const CHAVE = 'pharmachain:tema'
const ouvintes = new Set<() => void>()
const midia = typeof window !== 'undefined' ? window.matchMedia('(prefers-color-scheme: dark)') : undefined

function lerTema(): Tema {
  try {
    const t = localStorage.getItem(CHAVE)
    return t === 'claro' || t === 'escuro' ? t : 'sistema'
  } catch {
    return 'sistema'
  }
}

let atual: Tema = typeof window !== 'undefined' ? lerTema() : 'sistema'

function aplicar() {
  const escuro = atual === 'escuro' || (atual === 'sistema' && !!midia?.matches)
  document.documentElement.classList.toggle('dark', escuro)
}

function definirTema(t: Tema) {
  atual = t
  try {
    if (t === 'sistema') localStorage.removeItem(CHAVE)
    else localStorage.setItem(CHAVE, t)
  } catch {
    // Sem armazenamento local: o tema vale só nesta visita.
  }
  aplicar()
  ouvintes.forEach((f) => f())
}

function inscrever(f: () => void) {
  ouvintes.add(f)
  return () => ouvintes.delete(f)
}

/** Tema escolhido (claro, escuro ou do sistema) e se o modo escuro está ativo agora. */
export function useTema() {
  const tema = useSyncExternalStore(inscrever, () => atual)
  const sistemaEscuro = useSyncExternalStore(
    (f) => {
      midia?.addEventListener('change', f)
      return () => midia?.removeEventListener('change', f)
    },
    () => !!midia?.matches,
  )

  useEffect(() => {
    if (tema === 'sistema') aplicar()
  }, [tema, sistemaEscuro])

  const escuro = tema === 'escuro' || (tema === 'sistema' && sistemaEscuro)
  return { tema, escuro, definirTema }
}
