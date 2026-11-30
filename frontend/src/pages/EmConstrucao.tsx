import { Aviso } from '../components/Aviso'

export function EmConstrucao({ titulo, etapa }: { titulo: string; etapa: string }) {
  return (
    <Aviso titulo={titulo}>
      <p>Esta tela ainda vai ser construída ({etapa}).</p>
    </Aviso>
  )
}
