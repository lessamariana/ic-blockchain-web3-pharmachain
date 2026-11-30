import { lazy, Suspense, type ReactNode } from 'react'
import { Route, Routes } from 'react-router-dom'
import { Layout } from './components/layout/Layout'
import { RoleGuard } from './components/web3/RoleGuard'
import { Papel } from './lib/papel'
import { Inicio } from './pages/Inicio'
import { NaoEncontrada } from './pages/NaoEncontrada'

// Cada painel carrega sob demanda: o leitor e o gerador de QR só baixam em quem usa.
const VerificarPublico = lazy(() => import('./pages/VerificarPublico').then((m) => ({ default: m.VerificarPublico })))
const Admin = lazy(() => import('./pages/admin/Admin').then((m) => ({ default: m.Admin })))
const NovaReceita = lazy(() => import('./pages/medico/NovaReceita').then((m) => ({ default: m.NovaReceita })))
const MinhasReceitas = lazy(() => import('./pages/medico/MinhasReceitas').then((m) => ({ default: m.MinhasReceitas })))
const VerificarDispensar = lazy(() =>
  import('./pages/farmacia/VerificarDispensar').then((m) => ({ default: m.VerificarDispensar })),
)
const HistoricoFarmacia = lazy(() =>
  import('./pages/farmacia/HistoricoFarmacia').then((m) => ({ default: m.HistoricoFarmacia })),
)

function Carregando({ children }: { children: ReactNode }) {
  return <Suspense fallback={<p className="py-20 text-center text-texto-suave">Carregando…</p>}>{children}</Suspense>
}

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Inicio />} />
        <Route path="verificar" element={<Carregando><VerificarPublico /></Carregando>} />

        <Route element={<RoleGuard permitidos={[Papel.Admin]} />}>
          <Route path="admin" element={<Carregando><Admin /></Carregando>} />
        </Route>

        <Route element={<RoleGuard permitidos={[Papel.Medico]} />}>
          <Route path="medico/nova" element={<Carregando><NovaReceita /></Carregando>} />
          <Route path="medico/receitas" element={<Carregando><MinhasReceitas /></Carregando>} />
        </Route>

        <Route element={<RoleGuard permitidos={[Papel.Farmacia]} />}>
          <Route path="farmacia/verificar" element={<Carregando><VerificarDispensar /></Carregando>} />
          <Route path="farmacia/historico" element={<Carregando><HistoricoFarmacia /></Carregando>} />
        </Route>

        <Route path="*" element={<NaoEncontrada />} />
      </Route>
    </Routes>
  )
}
