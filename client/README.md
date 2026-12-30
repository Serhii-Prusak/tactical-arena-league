# Tactical Arena League

A zone-based combat simulation game where teams compete in a 15-round season. Each team manages a 4×5 grid of zones with strategic power distribution and tier-based abilities.

## 🎮 Game Mechanics

### Zone System
- Each team has a 4×5 grid (20 zones: A1-A5, B1-B5, C1-C5, D1-D5)
- 20 season points distributed across zones (0-3 power per zone)
- Zone power determines tier: 0 (25% attack), 1 (50%), 2 (75%), 3 (100%)

### Combat
- Each match consists of 2 sub-matches with 20 attack attempts each
- Attack chance based on attacker's tier
- Defense reduces damage based on defender's tier
- Hits accumulate, winner determined by total hits

### Tier Abilities
- **Tier 2**: Symmetrical rerolls (both teams can reroll failed attacks)
- **Tier 3**: 
  - Bonus attacks (0-2 additional hits)
  - Defensive blocks (block opponent's bonus attacks)

### Round Conditions
- Random conditions modify gameplay each round
- Zone blocks: specific zones cannot attack/defend
- Stat modifiers: attack/defense bonuses for specific zones

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- npm

### Installation

```bash
# Install root dependencies
npm install

# Install frontend dependencies
cd client && npm install && cd ..
```

### Database Setup

```bash
# Run migrations
npm run db:migrate

# Seed database with 16 teams
npm run db:seed
```

### Running the Application

```bash
# Terminal 1: Start backend server (port 3001)
npm run dev:server

# Terminal 2: Start frontend dev server (port 5173)
npm run dev:client
```

Then open http://localhost:5173 in your browser.

## 🧪 Testing

```bash
# Run all backend tests (107 tests)
npm test -- --runInBand

# Run with coverage
npm run test:coverage

# Run frontend tests (16 tests)
cd client && npm test -- --run
```

## 📊 Features

### Backend
- **Game Engine**: Zone power distribution, combat resolution, tier abilities
- **Simulation**: Match and season simulation with round conditions
- **API**: 7 REST endpoints for teams, matches, seasons, and standings
- **Database**: SQLite with Prisma ORM

### Frontend
- **League Table**: Sorted standings with season points
- **Round View**: Current round with auto-run simulation
- **Match View**: Detailed match results with zone grids
- **Zone Grid**: Visual 4×5 grid with tier-based colors

## 🏗️ Architecture

```
tactical-arena-league/
├── server/
│   ├── engine/          # Core game logic (zones, combat, abilities)
│   ├── simulation/      # Match and season simulation
│   ├── models/          # Prisma database models
│   ├── api/             # Express REST API
│   ├── shared/          # Shared types
│   └── __tests__/       # Backend tests (107)
├── client/
│   ├── src/
│   │   ├── components/  # React components (Grid, MatchView, etc)
│   │   ├── services/    # API client
│   │   └── __tests__/   # Frontend tests (16)
│   └── public/
└── docs/                # Design specifications
```

## 🎯 Test Coverage

- **Engine**: 92%+ coverage on combat, zones, abilities
- **Simulation**: Full coverage on match and season logic
- **API**: Integration tests for all endpoints
- **Frontend**: Component tests for all views

## 🔧 Development

### Type Checking

```bash
# Backend
npx tsc --noEmit

# Frontend
cd client && npx tsc --noEmit
```

### Database Management

```bash
# Open Prisma Studio
npm run db:studio

# Create new migration
npm run db:migrate
```

## 📝 API Endpoints

- `GET /api/teams` - List all teams
- `GET /api/teams/:id` - Get team details
- `GET /api/matches` - List matches (optional ?roundNumber=N)
- `GET /api/matches/:id` - Get match details
- `POST /api/matches/:id/simulate` - Simulate a match
- `GET /api/season` - Get season info
- `POST /api/season/round/simulate` - Simulate current round

## 🎨 Tech Stack

**Backend:**
- Node.js 18+ with TypeScript
- Express 4.x
- Prisma 5.x with SQLite
- Jest for testing

**Frontend:**
- React 18 with TypeScript
- Vite 5.x
- React Router 6.x
- TailwindCSS 3.x
- Vitest for testing

## 📄 License

MIT
