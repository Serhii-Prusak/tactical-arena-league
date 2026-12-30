import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import RoundView from './components/RoundView'
import MatchView from './components/MatchView'
import LeagueTable from './components/LeagueTable'
import TeamStats from './components/TeamStats'

function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-gray-100">
        <header className="bg-white shadow">
          <div className="max-w-7xl mx-auto px-4 py-6">
            <h1 className="text-3xl font-bold text-gray-900">Tactical Arena League</h1>
          </div>
        </header>
        <main className="max-w-7xl mx-auto px-4 py-6">
          <Routes>
            <Route path="/" element={<Navigate to="/round/1" replace />} />
            <Route path="/round/:number" element={<RoundView />} />
            <Route path="/match/:id" element={<MatchView />} />
            <Route path="/standings" element={<LeagueTable />} />
            <Route path="/team/:teamId" element={<TeamStats />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  )
}

export default App
