import { Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { RoleGuard } from './components/RoleGuard'
import { Papel } from './lib/papel'
import { Inicio } from './pages/Inicio'
import { EmConstrucao } from './pages/EmConstrucao'
import { NaoEncontrada } from './pages/NaoEncontrada'

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Inicio />} />
        <Route
          path="verificar"
          element={<EmConstrucao titulo="Verificar receita" etapa="Etapa 7: tela pública" />}
        />

        <Route element={<RoleGuard permitidos={[Papel.Admin]} />}>
          <Route
            path="admin"
            element={<EmConstrucao titulo="Administração" etapa="Etapa 7: cadastro de médicos e farmácias" />}
          />
        </Route>

        <Route element={<RoleGuard permitidos={[Papel.Medico]} />}>
          <Route
            path="medico/nova"
            element={<EmConstrucao titulo="Nova receita" etapa="Etapa 5: formulário, hash e QR code" />}
          />
          <Route
            path="medico/receitas"
            element={<EmConstrucao titulo="Minhas receitas" etapa="Etapa 7: histórico e revogação" />}
          />
        </Route>

        <Route element={<RoleGuard permitidos={[Papel.Farmacia]} />}>
          <Route
            path="farmacia/verificar"
            element={<EmConstrucao titulo="Verificar e dispensar" etapa="Etapa 6: leitor de QR e dispensação" />}
          />
          <Route
            path="farmacia/historico"
            element={<EmConstrucao titulo="Histórico de dispensações" etapa="Etapa 7: histórico" />}
          />
        </Route>

        <Route path="*" element={<NaoEncontrada />} />
      </Route>
    </Routes>
  )
}
