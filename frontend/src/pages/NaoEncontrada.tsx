import { Link } from 'react-router-dom'
import { Aviso } from '../components/Aviso'

export function NaoEncontrada() {
  return (
    <Aviso titulo="Página não encontrada">
      <Link to="/" className="font-medium text-marca hover:underline">
        Voltar para o início
      </Link>
    </Aviso>
  )
}
