import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Shell } from '@/components/Shell.tsx'
import { LocaleProvider } from '@/lib/locale.tsx'
import { ChannelsPage } from '@/pages/ChannelsPage.tsx'
import { CodingTheoremPage } from '@/pages/CodingTheoremPage.tsx'
import { CompressionPage } from '@/pages/CompressionPage.tsx'
import { DiversityPage } from '@/pages/DiversityPage.tsx'
import { DownlinkPage } from '@/pages/DownlinkPage.tsx'
import { EntropyPage } from '@/pages/EntropyPage.tsx'
import { FadingPage } from '@/pages/FadingPage.tsx'
import { FastFadingPage } from '@/pages/FastFadingPage.tsx'
import { FormulasPage } from '@/pages/FormulasPage.tsx'
import { GaussianPage } from '@/pages/GaussianPage.tsx'
import { HomePage } from '@/pages/HomePage.tsx'
import { ManyUsersPage } from '@/pages/ManyUsersPage.tsx'
import { NotFoundPage } from '@/pages/NotFoundPage.tsx'
import { ParallelPage } from '@/pages/ParallelPage.tsx'
import { ProblemPage } from '@/pages/ProblemPage.tsx'
import { ProblemsPage } from '@/pages/ProblemsPage.tsx'
import { UplinkPage } from '@/pages/UplinkPage.tsx'

function AppRoutes() {
  return (
    <LocaleProvider>
      <Routes>
        <Route element={<Shell />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/entropy" element={<EntropyPage />} />
          <Route path="/compression" element={<CompressionPage />} />
          <Route path="/channels" element={<ChannelsPage />} />
          <Route path="/coding-theorem" element={<CodingTheoremPage />} />
          <Route path="/gaussian" element={<GaussianPage />} />
          <Route path="/parallel" element={<ParallelPage />} />
          <Route path="/fading" element={<FadingPage />} />
          <Route path="/diversity" element={<DiversityPage />} />
          <Route path="/fast-fading" element={<FastFadingPage />} />
          <Route path="/uplink" element={<UplinkPage />} />
          <Route path="/downlink" element={<DownlinkPage />} />
          <Route path="/many-users" element={<ManyUsersPage />} />
          <Route path="/problems" element={<ProblemsPage />} />
          <Route path="/problems/:id" element={<ProblemPage />} />
          <Route path="/formulas" element={<FormulasPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </LocaleProvider>
  )
}

function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  )
}

export { AppRoutes }
export default App
