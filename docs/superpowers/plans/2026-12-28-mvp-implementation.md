# Tactical Arena League MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a working tournament simulator with 16 teams, 15 rounds, zone-based combat with tier abilities, and a React UI for visualization.

**Architecture:** Monolithic TypeScript application with Express backend (combat engine + SQLite database) and React frontend (Vite + TailwindCSS). Combat engine uses probability calculations with tier-based special abilities (rerolls, bonus hits, blocks).

**Tech Stack:**
- Backend: Node.js 18+, Express 4.x, TypeScript 5.x, Prisma 5.x, SQLite
- Frontend: React 18.x, Vite 5.x, TypeScript 5.x, TailwindCSS 3.x
- Testing: Jest 29.x, React Testing Library 14.x

## Global Constraints

- Node.js >= 18.0.0
- TypeScript strict mode enabled
- 80%+ test coverage on combat engine and simulation logic
- All probability values must be tunable constants (no magic numbers)
- Immutable data patterns (no object mutation)
- Home team always gets 21 points, away team gets 20 points
- Zone power range: 0-3 (Tier 0-3)
- 20 zones per team (A1-A5, B1-B5, C1-C5, D1-D5)
- 15 rounds total (single round-robin for 16 teams)
- Match scoring: more hits = win (1 point), equal hits = draw (0.5 points each)

---

## File Structure Overview

**Backend (`server/`):**
- `prisma/schema.prisma` - Database schema (Team, Match, Season models)
- `shared/types.ts` - Shared TypeScript interfaces
- `engine/constants.ts` - Probability constants and zone definitions
- `engine/zones.ts` - Zone power distribution algorithm
- `engine/combat.ts` - Hit chance calculations and combat resolution
- `engine/abilities.ts` - Tier 2 reroll and Tier 3 bonus/block abilities
- `simulation/conditions.ts` - Round condition definitions and application
- `simulation/match.ts` - Match simulation (2 sub-matches per match)
- `simulation/round.ts` - Round scheduling and condition generation
- `simulation/season.ts` - Season initialization and management
- `models/Team.ts` - Team CRUD operations via Prisma
- `models/Match.ts` - Match CRUD operations via Prisma
- `models/League.ts` - League standings calculations
- `api/routes.ts` - Express REST API endpoints
- `index.ts` - Express server initialization

**Frontend (`client/src/`):**
- `services/api.ts` - Backend API client
- `components/Grid.tsx` - 4×5 zone grid with color coding
- `components/MatchView.tsx` - Match detail screen with grids
- `components/MatchResult.tsx` - Match result display
- `components/RoundView.tsx` - Round overview with match list
- `components/LeagueTable.tsx` - Standings table
- `hooks/useSimulation.ts` - Match/round state management
- `App.tsx` - Root component with routing

**Tests:**
- `server/__tests__/engine/` - Combat engine unit tests
- `server/__tests__/simulation/` - Match/round simulation integration tests
- `client/src/__tests__/` - React component tests

---

### Task 1: Project Setup & Database Schema

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `server/prisma/schema.prisma`
- Create: `.gitignore`
- Create: `server/shared/types.ts`

**Interfaces:**
- Produces: `Team`, `Match`, `Season` Prisma models
- Produces: `ZonePower`, `RoundCondition`, `MatchLog` TypeScript types

- [ ] **Step 1: Initialize project structure**

```bash
mkdir -p server/prisma server/engine server/simulation server/models server/api server/__tests__/engine server/__tests__/simulation server/shared
mkdir -p client/src/components client/src/hooks client/src/services client/src/__tests__
```

- [ ] **Step 2: Create root package.json**

```json
{
  "name": "tactical-arena-league",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev:server": "tsx watch server/index.ts",
    "dev:client": "cd client && npm run dev",
    "test": "jest",
    "test:watch": "jest --watch",
    "test:coverage": "jest --coverage",
    "db:migrate": "cd server && prisma migrate dev",
    "db:studio": "cd server && prisma studio",
    "db:seed": "tsx server/scripts/seed.ts"
  },
  "devDependencies": {
    "@types/express": "^4.17.21",
    "@types/jest": "^29.5.11",
    "@types/node": "^20.10.6",
    "jest": "^29.7.0",
    "prisma": "^5.7.1",
    "ts-jest": "^29.1.1",
    "tsx": "^4.7.0",
    "typescript": "^5.3.3"
  },
  "dependencies": {
    "@prisma/client": "^5.7.1",
    "cors": "^2.8.5",
    "express": "^4.18.2"
  }
}
```

- [ ] **Step 3: Create tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "lib": ["ES2022"],
    "outDir": "./dist",
    "rootDir": ".",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "types": ["jest", "node"]
  },
  "include": ["server/**/*", "client/src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

- [ ] **Step 4: Create .gitignore**

```
node_modules/
dist/
.env
*.db
*.db-journal
.DS_Store
coverage/
```

- [ ] **Step 5: Create Prisma schema**

Create `server/prisma/schema.prisma`:

```prisma
generator client {
  provider = "prisma-client-js"
  output   = "../node_modules/.prisma/client"
}

datasource db {
  provider = "sqlite"
  url      = "file:./dev.db"
}

model Team {
  id            String   @id @default(uuid())
  name          String   @unique
  seasonPoints  Int      @default(20)
  
  homeMatches   Match[]  @relation("HomeTeam")
  awayMatches   Match[]  @relation("AwayTeam")
  
  createdAt     DateTime @default(now())
}

model Match {
  id              String   @id @default(uuid())
  roundNumber     Int
  
  homeTeamId      String
  homeTeam        Team     @relation("HomeTeam", fields: [homeTeamId], references: [id])
  
  awayTeamId      String
  awayTeam        Team     @relation("AwayTeam", fields: [awayTeamId], references: [id])
  
  homePoints      Float    @default(0)
  awayPoints      Float    @default(0)
  
  homeHits        Int      @default(0)
  awayHits        Int      @default(0)
  
  homeZones       String   @default("{}")
  awayZones       String   @default("{}")
  
  roundCondition  String   @default("{}")
  
  matchLog        String   @default("{}")
  
  played          Boolean  @default(false)
  playedAt        DateTime?
  
  createdAt       DateTime @default(now())
  
  @@index([roundNumber])
  @@index([played])
}

model Season {
  id              String   @id @default(uuid())
  currentRound    Int      @default(1)
  totalRounds     Int      @default(15)
  
  createdAt       DateTime @default(now())
}
```

- [ ] **Step 6: Create shared TypeScript types**

Create `server/shared/types.ts`:

```typescript
export type ZoneName =
  | 'A1' | 'A2' | 'A3' | 'A4' | 'A5'
  | 'B1' | 'B2' | 'B3' | 'B4' | 'B5'
  | 'C1' | 'C2' | 'C3' | 'C4' | 'C5'
  | 'D1' | 'D2' | 'D3' | 'D4' | 'D5'

export type ZonePower = Record<ZoneName, number> // 0-3

export type Tier = 0 | 1 | 2 | 3

export interface RoundCondition {
  id: string
  name: string
  description: string
  effect: {
    type: 'block_zone' | 'block_zones' | 'boost_attack' | 'boost_defense' | 'nerf_attack' | 'nerf_defense'
    target?: ZoneName[]
    modifier?: number
  }
}

export interface SubMatchResult {
  scorers: ZoneName[]
  blockers: ZoneName[]
  hits: number
}

export interface MatchLog {
  match1: {
    home: SubMatchResult
    away: SubMatchResult
  }
  match2: {
    home: SubMatchResult
    away: SubMatchResult
  }
}

export interface MatchResult {
  homePoints: number
  awayPoints: number
  homeHits: number
  awayHits: number
  homeZones: ZonePower
  awayZones: ZonePower
  matchLog: MatchLog
}

export interface StandingsEntry {
  teamId: string
  teamName: string
  position: number
  points: number
  hits: number
  hitDifference: number
  wins: number
  draws: number
  losses: number
}
```

- [ ] **Step 7: Install dependencies**

```bash
npm install
```

- [ ] **Step 8: Run Prisma migration**

```bash
npm run db:migrate -- --name init
```

Expected: Migration created successfully, dev.db file created

- [ ] **Step 9: Commit**

```bash
git add .
git commit -m "feat: initialize project with database schema and type definitions"
```

---

### Task 2: Combat Engine - Constants & Zone Distribution

**Files:**
- Create: `server/engine/constants.ts`
- Create: `server/engine/zones.ts`
- Create: `server/__tests__/engine/zones.test.ts`

**Interfaces:**
- Produces: `ATTACK_CHANCES`, `DEFENSE_REDUCTION` constants
- Produces: `ZONES` array
- Produces: `distributeZonePower(totalPoints: number): ZonePower`

- [ ] **Step 1: Write failing test for zone distribution**

Create `server/__tests__/engine/zones.test.ts`:

```typescript
import { distributeZonePower } from '../../engine/zones'

describe('Zone Power Distribution', () => {
  test('distributes exactly N points', () => {
    const dist = distributeZonePower(20)
    const total = Object.values(dist).reduce((a, b) => a + b, 0)
    expect(total).toBe(20)
  })

  test('distributes 21 points for home team', () => {
    const dist = distributeZonePower(21)
    const total = Object.values(dist).reduce((a, b) => a + b, 0)
    expect(total).toBe(21)
  })

  test('no zone exceeds tier 3', () => {
    const dist = distributeZonePower(21)
    Object.values(dist).forEach(power => {
      expect(power).toBeLessThanOrEqual(3)
      expect(power).toBeGreaterThanOrEqual(0)
    })
  })

  test('all 20 zones are present', () => {
    const dist = distributeZonePower(20)
    expect(Object.keys(dist)).toHaveLength(20)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npm test -- zones.test.ts
```

Expected: FAIL - "Cannot find module '../../engine/zones'"

- [ ] **Step 3: Create constants file**

Create `server/engine/constants.ts`:

```typescript
import { ZoneName, Tier } from '../shared/types'

export const ATTACK_CHANCES: Record<Tier, number> = {
  0: 0.25,  // 25%
  1: 0.50,  // 50%
  2: 0.75,  // 75%
  3: 1.00   // 100%
}

export const DEFENSE_REDUCTION: Record<Tier, number> = {
  0: 0.15,  // 15%
  1: 0.30,  // 30%
  2: 0.45,  // 45%
  3: 0.60   // 60%
}

export const ZONES: ZoneName[] = [
  'A1', 'A2', 'A3', 'A4', 'A5',
  'B1', 'B2', 'B3', 'B4', 'B5',
  'C1', 'C2', 'C3', 'C4', 'C5',
  'D1', 'D2', 'D3', 'D4', 'D5'
]

export const HOME_ADVANTAGE_POINTS = 1
export const BASE_SEASON_POINTS = 20
```

- [ ] **Step 4: Implement zone power distribution**

Create `server/engine/zones.ts`:

```typescript
import { ZoneName, ZonePower } from '../shared/types'
import { ZONES } from './constants'

export function distributeZonePower(totalPoints: number): ZonePower {
  // Initialize all zones to 0
  const distribution: ZonePower = {} as ZonePower
  ZONES.forEach(zone => {
    distribution[zone] = 0
  })

  // Available zones (initially all 20)
  let availableZones = [...ZONES]

  // Allocate points one by one
  for (let i = 0; i < totalPoints; i++) {
    // Pick random zone from available
    const randomIndex = Math.floor(Math.random() * availableZones.length)
    const selectedZone = availableZones[randomIndex]

    // Increment power
    distribution[selectedZone]++

    // If zone reaches max (3), remove from available choices
    if (distribution[selectedZone] === 3) {
      availableZones = availableZones.filter(z => z !== selectedZone)
    }
  }

  return distribution
}
```

- [ ] **Step 5: Run tests to verify they pass**

```bash
npm test -- zones.test.ts
```

Expected: PASS - all 4 tests pass

- [ ] **Step 6: Commit**

```bash
git add server/engine/constants.ts server/engine/zones.ts server/__tests__/engine/zones.test.ts
git commit -m "feat: implement zone power distribution with constants"
```

---

### Task 3: Combat Engine - Hit Chance Calculation

**Files:**
- Create: `server/engine/combat.ts`
- Create: `server/__tests__/engine/combat.test.ts`

**Interfaces:**
- Consumes: `ATTACK_CHANCES`, `DEFENSE_REDUCTION` from `constants.ts`
- Produces: `calculateHitChance(attackTier: Tier, defenseTier: Tier): number`

- [ ] **Step 1: Write failing test for hit chance calculation**

Create `server/__tests__/engine/combat.test.ts`:

```typescript
import { calculateHitChance } from '../../engine/combat'

describe('Combat Engine - Hit Chance', () => {
  test('calculates hit chance for tier 1 attack vs tier 2 defense', () => {
    // 50% * (1 - 45%) = 27.5%
    expect(calculateHitChance(1, 2)).toBeCloseTo(0.275, 3)
  })

  test('calculates hit chance for tier 0 attack vs tier 0 defense', () => {
    // 25% * (1 - 15%) = 21.25%
    expect(calculateHitChance(0, 0)).toBeCloseTo(0.2125, 4)
  })

  test('calculates hit chance for tier 3 attack vs tier 3 defense', () => {
    // 100% * (1 - 60%) = 40%
    expect(calculateHitChance(3, 3)).toBeCloseTo(0.4, 2)
  })

  test('tier 3 attack vs tier 0 defense has high hit chance', () => {
    // 100% * (1 - 15%) = 85%
    expect(calculateHitChance(3, 0)).toBeCloseTo(0.85, 2)
  })

  test('tier 0 attack vs tier 3 defense has low hit chance', () => {
    // 25% * (1 - 60%) = 10%
    expect(calculateHitChance(0, 3)).toBeCloseTo(0.10, 2)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npm test -- combat.test.ts
```

Expected: FAIL - "Cannot find module '../../engine/combat'"

- [ ] **Step 3: Implement hit chance calculation**

Create `server/engine/combat.ts`:

```typescript
import { Tier } from '../shared/types'
import { ATTACK_CHANCES, DEFENSE_REDUCTION } from './constants'

export function calculateHitChance(attackTier: Tier, defenseTier: Tier): number {
  const baseChance = ATTACK_CHANCES[attackTier]
  const defenseReduction = DEFENSE_REDUCTION[defenseTier]
  return baseChance * (1 - defenseReduction)
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npm test -- combat.test.ts
```

Expected: PASS - all 5 tests pass

- [ ] **Step 5: Commit**

```bash
git add server/engine/combat.ts server/__tests__/engine/combat.test.ts
git commit -m "feat: implement hit chance calculation based on tier"
```

---

### Task 4: Combat Engine - Tier 2 Reroll Abilities

**Files:**
- Modify: `server/engine/combat.ts`
- Create: `server/__tests__/engine/combat-tier2.test.ts`

**Interfaces:**
- Consumes: `calculateHitChance(attackTier: Tier, defenseTier: Tier): number` from `combat.ts`
- Produces: `resolveTier2Combat(hitChance: number): boolean`

- [ ] **Step 1: Write failing test for tier 2 reroll logic**

Create `server/__tests__/engine/combat-tier2.test.ts`:

```typescript
import { resolveTier2Combat } from '../../engine/combat'

describe('Combat Engine - Tier 2 Reroll', () => {
  // Mock Math.random for deterministic tests
  let mockRandom: jest.SpyInstance

  beforeEach(() => {
    mockRandom = jest.spyOn(Math, 'random')
  })

  afterEach(() => {
    mockRandom.mockRestore()
  })

  test('initial hit, defense reroll miss -> final hit', () => {
    const hitChance = 0.5
    // First roll: 0.3 < 0.5 -> HIT
    // Defense reroll: 0.7 >= 0.5 -> MISS (defense fails to block)
    mockRandom.mockReturnValueOnce(0.3).mockReturnValueOnce(0.7)
    
    expect(resolveTier2Combat(hitChance)).toBe(true)
  })

  test('initial hit, defense reroll hit, attack final reroll hit', () => {
    const hitChance = 0.5
    // First roll: 0.3 < 0.5 -> HIT
    // Defense reroll: 0.3 < 0.5 -> HIT (defense blocks)
    // Attack final reroll: 0.3 < 0.5 -> HIT
    mockRandom.mockReturnValueOnce(0.3).mockReturnValueOnce(0.3).mockReturnValueOnce(0.3)
    
    expect(resolveTier2Combat(hitChance)).toBe(true)
  })

  test('initial hit, defense reroll hit, attack final reroll miss', () => {
    const hitChance = 0.5
    // First roll: 0.3 < 0.5 -> HIT
    // Defense reroll: 0.3 < 0.5 -> HIT (defense blocks)
    // Attack final reroll: 0.7 >= 0.5 -> MISS
    mockRandom.mockReturnValueOnce(0.3).mockReturnValueOnce(0.3).mockReturnValueOnce(0.7)
    
    expect(resolveTier2Combat(hitChance)).toBe(false)
  })

  test('initial miss, attack reroll miss -> final miss', () => {
    const hitChance = 0.5
    // First roll: 0.7 >= 0.5 -> MISS
    // Attack reroll: 0.7 >= 0.5 -> MISS
    mockRandom.mockReturnValueOnce(0.7).mockReturnValueOnce(0.7)
    
    expect(resolveTier2Combat(hitChance)).toBe(false)
  })

  test('initial miss, attack reroll hit, defense final reroll hit', () => {
    const hitChance = 0.5
    // First roll: 0.7 >= 0.5 -> MISS
    // Attack reroll: 0.3 < 0.5 -> HIT
    // Defense final reroll: 0.7 >= 0.5 -> MISS (defense fails to block)
    mockRandom.mockReturnValueOnce(0.7).mockReturnValueOnce(0.3).mockReturnValueOnce(0.7)
    
    expect(resolveTier2Combat(hitChance)).toBe(true)
  })

  test('initial miss, attack reroll hit, defense final reroll blocks', () => {
    const hitChance = 0.5
    // First roll: 0.7 >= 0.5 -> MISS
    // Attack reroll: 0.3 < 0.5 -> HIT
    // Defense final reroll: 0.3 < 0.5 -> HIT (defense blocks)
    mockRandom.mockReturnValueOnce(0.7).mockReturnValueOnce(0.3).mockReturnValueOnce(0.3)
    
    expect(resolveTier2Combat(hitChance)).toBe(false)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npm test -- combat-tier2.test.ts
```

Expected: FAIL - "resolveTier2Combat is not a function"

- [ ] **Step 3: Implement tier 2 reroll logic**

Add to `server/engine/combat.ts`:

```typescript
export function resolveTier2Combat(hitChance: number): boolean {
  // First roll
  const firstRoll = Math.random() < hitChance

  if (firstRoll) {
    // Initial HIT → Defense rerolls to try to block
    const defenseReroll = Math.random() < hitChance

    if (!defenseReroll) {
      // Defense reroll MISSED → hit stands
      return true
    } else {
      // Defense reroll HIT (blocked) → Attack gets final reroll
      return Math.random() < hitChance
    }
  } else {
    // Initial MISS → Attack rerolls
    const attackReroll = Math.random() < hitChance

    if (!attackReroll) {
      // Attack reroll MISSED → miss stands
      return false
    } else {
      // Attack reroll HIT → Defense gets final reroll
      return Math.random() >= hitChance  // Defense must FAIL to let hit through
    }
  }
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npm test -- combat-tier2.test.ts
```

Expected: PASS - all 6 tests pass

- [ ] **Step 5: Commit**

```bash
git add server/engine/combat.ts server/__tests__/engine/combat-tier2.test.ts
git commit -m "feat: implement tier 2 symmetrical reroll abilities"
```

---

### Task 5: Combat Engine - Tier 3 Bonus/Block Abilities

**Files:**
- Create: `server/engine/abilities.ts`
- Create: `server/__tests__/engine/abilities.test.ts`

**Interfaces:**
- Produces: `attackWithBonus(hitChance: number): number` (returns 0, 1, or 2)
- Produces: `defendWithBlock(incomingHits: number): number` (returns max(0, hits - 1))

- [ ] **Step 1: Write failing tests for tier 3 abilities**

Create `server/__tests__/engine/abilities.test.ts`:

```typescript
import { attackWithBonus, defendWithBlock } from '../../engine/abilities'

describe('Combat Engine - Tier 3 Abilities', () => {
  let mockRandom: jest.SpyInstance

  beforeEach(() => {
    mockRandom = jest.spyOn(Math, 'random')
  })

  afterEach(() => {
    mockRandom.mockRestore()
  })

  describe('Attack Bonus (Tier 3)', () => {
    test('main hit miss, bonus hit miss -> 0 hits', () => {
      const hitChance = 0.5
      // Main roll: 0.7 >= 0.5 -> MISS
      // Bonus roll: 0.3 >= 0.25 -> MISS
      mockRandom.mockReturnValueOnce(0.7).mockReturnValueOnce(0.3)
      
      expect(attackWithBonus(hitChance)).toBe(0)
    })

    test('main hit success, bonus hit miss -> 1 hit', () => {
      const hitChance = 0.5
      // Main roll: 0.3 < 0.5 -> HIT
      // Bonus roll: 0.3 >= 0.25 -> MISS
      mockRandom.mockReturnValueOnce(0.3).mockReturnValueOnce(0.3)
      
      expect(attackWithBonus(hitChance)).toBe(1)
    })

    test('main hit miss, bonus hit success -> 1 hit', () => {
      const hitChance = 0.5
      // Main roll: 0.7 >= 0.5 -> MISS
      // Bonus roll: 0.1 < 0.25 -> HIT
      mockRandom.mockReturnValueOnce(0.7).mockReturnValueOnce(0.1)
      
      expect(attackWithBonus(hitChance)).toBe(1)
    })

    test('main hit success, bonus hit success -> 2 hits', () => {
      const hitChance = 0.5
      // Main roll: 0.3 < 0.5 -> HIT
      // Bonus roll: 0.1 < 0.25 -> HIT
      mockRandom.mockReturnValueOnce(0.3).mockReturnValueOnce(0.1)
      
      expect(attackWithBonus(hitChance)).toBe(2)
    })
  })

  describe('Defense Block (Tier 3)', () => {
    test('0 incoming hits -> 0 hits', () => {
      expect(defendWithBlock(0)).toBe(0)
    })

    test('1 incoming hit, block fails -> 1 hit', () => {
      // Block roll: 0.3 >= 0.25 -> FAIL
      mockRandom.mockReturnValueOnce(0.3)
      
      expect(defendWithBlock(1)).toBe(1)
    })

    test('1 incoming hit, block succeeds -> 0 hits', () => {
      // Block roll: 0.1 < 0.25 -> SUCCESS
      mockRandom.mockReturnValueOnce(0.1)
      
      expect(defendWithBlock(1)).toBe(0)
    })

    test('2 incoming hits, block fails -> 2 hits', () => {
      // Block roll: 0.3 >= 0.25 -> FAIL
      mockRandom.mockReturnValueOnce(0.3)
      
      expect(defendWithBlock(2)).toBe(2)
    })

    test('2 incoming hits, block succeeds -> 1 hit', () => {
      // Block roll: 0.1 < 0.25 -> SUCCESS
      mockRandom.mockReturnValueOnce(0.1)
      
      expect(defendWithBlock(2)).toBe(1)
    })
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npm test -- abilities.test.ts
```

Expected: FAIL - "Cannot find module '../../engine/abilities'"

- [ ] **Step 3: Implement tier 3 abilities**

Create `server/engine/abilities.ts`:

```typescript
export function attackWithBonus(hitChance: number): number {
  let hits = 0

  // Main attack roll
  if (Math.random() < hitChance) {
    hits++
  }

  // Bonus roll (25% chance for additional hit)
  if (Math.random() < 0.25) {
    hits++
  }

  return hits  // Can return 0, 1, or 2
}

export function defendWithBlock(incomingHits: number): number {
  if (incomingHits === 0) return 0  // No hits to block

  const blockRoll = Math.random() < 0.25  // 25% chance to block
  if (blockRoll) {
    return Math.max(0, incomingHits - 1)  // Reduce by 1, not below 0
  }

  return incomingHits
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npm test -- abilities.test.ts
```

Expected: PASS - all 9 tests pass

- [ ] **Step 5: Commit**

```bash
git add server/engine/abilities.ts server/__tests__/engine/abilities.test.ts
git commit -m "feat: implement tier 3 bonus hit and block abilities"
```

---

### Task 6: Round Conditions System

**Files:**
- Create: `server/simulation/conditions.ts`
- Create: `server/__tests__/simulation/conditions.test.ts`

**Interfaces:**
- Consumes: `RoundCondition` type from `shared/types.ts`
- Produces: `ROUND_CONDITIONS` array
- Produces: `generateRoundCondition(): RoundCondition`
- Produces: `applyRoundCondition(zonePower: ZonePower, condition: RoundCondition, side: 'attack' | 'defense'): ZonePower`

- [ ] **Step 1: Write failing tests for round conditions**

Create `server/__tests__/simulation/conditions.test.ts`:

```typescript
import { generateRoundCondition, applyRoundCondition, ROUND_CONDITIONS } from '../../simulation/conditions'
import { ZonePower } from '../../shared/types'

describe('Round Conditions', () => {
  test('ROUND_CONDITIONS array is defined with at least 4 conditions', () => {
    expect(ROUND_CONDITIONS.length).toBeGreaterThanOrEqual(4)
  })

  test('generateRoundCondition returns a valid condition', () => {
    const condition = generateRoundCondition()
    
    expect(condition).toHaveProperty('id')
    expect(condition).toHaveProperty('name')
    expect(condition).toHaveProperty('description')
    expect(condition).toHaveProperty('effect')
    expect(condition.effect).toHaveProperty('type')
  })

  test('applyRoundCondition blocks specified zones', () => {
    const zonePower: ZonePower = {
      A1: 2, A2: 1, A3: 3, A4: 0, A5: 2,
      B1: 1, B2: 0, B3: 2, B4: 1, B5: 3,
      C1: 0, C2: 2, C3: 1, C4: 3, C5: 0,
      D1: 1, D2: 0, D3: 2, D4: 1, D5: 0
    }

    const condition = {
      id: 'test_zone_a_blocked',
      name: 'Zone A Test',
      description: 'Test blocking zone A',
      effect: {
        type: 'block_zone' as const,
        target: ['A1', 'A2', 'A3', 'A4', 'A5'] as const
      }
    }

    const result = applyRoundCondition(zonePower, condition, 'attack')

    // Zone A should be set to 0
    expect(result.A1).toBe(0)
    expect(result.A2).toBe(0)
    expect(result.A3).toBe(0)
    expect(result.A4).toBe(0)
    expect(result.A5).toBe(0)

    // Other zones unchanged
    expect(result.B1).toBe(1)
    expect(result.C2).toBe(2)
    expect(result.D3).toBe(2)
  })

  test('applyRoundCondition with no effect returns original power', () => {
    const zonePower: ZonePower = {
      A1: 2, A2: 1, A3: 3, A4: 0, A5: 2,
      B1: 1, B2: 0, B3: 2, B4: 1, B5: 3,
      C1: 0, C2: 2, C3: 1, C4: 3, C5: 0,
      D1: 1, D2: 0, D3: 2, D4: 1, D5: 0
    }

    const condition = {
      id: 'test_no_effect',
      name: 'No Effect',
      description: 'Test condition with boost (affects hit chance, not power)',
      effect: {
        type: 'boost_attack' as const,
        modifier: 0.05
      }
    }

    const result = applyRoundCondition(zonePower, condition, 'attack')

    // Should return unchanged (boost affects hit chance calculation, not power)
    expect(result).toEqual(zonePower)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npm test -- conditions.test.ts
```

Expected: FAIL - "Cannot find module '../../simulation/conditions'"

- [ ] **Step 3: Implement round conditions**

Create `server/simulation/conditions.ts`:

```typescript
import { RoundCondition, ZonePower, ZoneName } from '../shared/types'
import { ZONES } from '../engine/constants'

export const ROUND_CONDITIONS: RoundCondition[] = [
  {
    id: 'zone_a_blocked',
    name: 'Zone A Disruption',
    description: 'All Zone A positions are inactive this round',
    effect: { type: 'block_zone', target: ['A1', 'A2', 'A3', 'A4', 'A5'] }
  },
  {
    id: 'zone_b_blocked',
    name: 'Zone B Malfunction',
    description: 'All Zone B positions are inactive this round',
    effect: { type: 'block_zone', target: ['B1', 'B2', 'B3', 'B4', 'B5'] }
  },
  {
    id: 'three_zones_down',
    name: 'Communication Failure',
    description: '3 random zones malfunction',
    effect: { type: 'block_zones', target: [] }
  },
  {
    id: 'attack_boost',
    name: 'Offensive Weather',
    description: 'All attacks receive +5% hit chance',
    effect: { type: 'boost_attack', modifier: 0.05 }
  },
  {
    id: 'defense_boost',
    name: 'Defensive Advantage',
    description: 'All defenses receive +5% effectiveness',
    effect: { type: 'boost_defense', modifier: 0.05 }
  },
  {
    id: 'attack_nerf',
    name: 'Foggy Conditions',
    description: 'All attacks receive -5% hit chance',
    effect: { type: 'nerf_attack', modifier: 0.05 }
  },
  {
    id: 'defense_nerf',
    name: 'Shield Malfunction',
    description: 'All defenses receive -10% effectiveness',
    effect: { type: 'nerf_defense', modifier: 0.10 }
  }
]

export function generateRoundCondition(): RoundCondition {
  const baseCondition = ROUND_CONDITIONS[Math.floor(Math.random() * ROUND_CONDITIONS.length)]
  
  // If condition needs random zones, generate them
  if (baseCondition.effect.type === 'block_zones') {
    const availableZones = [...ZONES]
    const randomZones: ZoneName[] = []
    
    for (let i = 0; i < 3; i++) {
      const randomIndex = Math.floor(Math.random() * availableZones.length)
      randomZones.push(availableZones[randomIndex])
      availableZones.splice(randomIndex, 1)
    }
    
    return {
      ...baseCondition,
      effect: {
        ...baseCondition.effect,
        target: randomZones
      }
    }
  }
  
  return baseCondition
}

export function applyRoundCondition(
  zonePower: ZonePower,
  condition: RoundCondition,
  side: 'attack' | 'defense'
): ZonePower {
  // Create a copy to avoid mutation
  const result = { ...zonePower }

  // Block zones (set power to 0)
  if (condition.effect.type === 'block_zone' || condition.effect.type === 'block_zones') {
    const targetZones = condition.effect.target || []
    targetZones.forEach(zone => {
      result[zone] = 0
    })
  }

  // Note: boost/nerf modifiers affect hit chance calculation, not zone power
  // They are applied in the combat resolution function

  return result
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npm test -- conditions.test.ts
```

Expected: PASS - all 4 tests pass

- [ ] **Step 5: Commit**

```bash
git add server/simulation/conditions.ts server/__tests__/simulation/conditions.test.ts
git commit -m "feat: implement round conditions with zone blocking and modifiers"
```

---

---

### Task 7: Zone Combat Resolution

**Files:**
- Modify: `server/engine/combat.ts`
- Create: `server/__tests__/engine/combat-resolution.test.ts`

**Goal:** Integrate all combat logic (base hit chance, tier abilities, round conditions) into a single zone-vs-zone combat resolver.

**Key Functions:**
- `resolveZoneCombat(attackTier: Tier, defenseTier: Tier, condition?: RoundCondition): number` - Returns 0-2 hits
- Handles all tier combinations (0-0, 1-2, 2-2, 3-3, mixed)
- Applies round condition modifiers to hit chance

**TDD Steps:**
1. Write tests for all tier combinations
2. Test round condition modifiers (boost_attack adds to hit chance, etc.)
3. Implement full resolution logic
4. Verify 80%+ coverage
5. Commit

---

### Task 8: Match Simulation

**Files:**
- Create: `server/simulation/match.ts`
- Create: `server/__tests__/simulation/match.test.ts`

**Goal:** Simulate a complete match (2 sub-matches) between two teams.

**Key Functions:**
- `simulateSubMatch(attackZones: ZonePower, defenseZones: ZonePower, condition: RoundCondition): SubMatchResult`
- `simulateMatch(homeTeam: Team, awayTeam: Team, condition: RoundCondition): MatchResult`

**Logic:**
- Sub-match 1: Home attacks vs Away defends
- Sub-match 2: Away attacks vs Home defends
- Each sub-match: resolve all 20 zone-vs-zone combats
- Track scorers (zones that hit) and blockers (zones that defended)
- Calculate match winner based on total hits

**TDD Steps:**
1. Write test for sub-match simulation
2. Write test for full match with both sub-matches
3. Test home advantage (21 vs 20 points)
4. Test match scoring (1-0, 0.5-0.5, 0-1)
5. Implement simulation
6. Commit

---

### Task 9: Database Models (Prisma CRUD)

**Files:**
- Create: `server/models/Team.ts`
- Create: `server/models/Match.ts`
- Create: `server/__tests__/models/team.test.ts`
- Create: `server/__tests__/models/match.test.ts`

**Goal:** Implement database operations for Team and Match entities.

**Team Operations:**
- `createTeam(name: string, seasonPoints: number): Promise<Team>`
- `getAllTeams(): Promise<Team[]>`
- `getTeamById(id: string): Promise<Team | null>`

**Match Operations:**
- `createMatch(roundNumber, homeTeamId, awayTeamId): Promise<Match>`
- `getMatchesByRound(roundNumber: number): Promise<Match[]>`
- `updateMatchResult(matchId: string, result: MatchResult): Promise<Match>`
- `getUnplayedMatches(): Promise<Match[]>`

**TDD Steps:**
1. Write tests for CRUD operations
2. Implement using Prisma client
3. Test JSON serialization for zones/logs
4. Commit

---

### Task 10: Season Management & Round Scheduling

**Files:**
- Create: `server/simulation/season.ts`
- Create: `server/simulation/round.ts`
- Create: `server/__tests__/simulation/season.test.ts`

**Goal:** Generate round-robin schedule and manage season state.

**Key Functions:**
- `generateRoundRobinSchedule(teams: Team[]): Match[]` - Creates 15 rounds of 8 matches each (120 total)
- `initializeSeason(teams: Team[]): Promise<Season>` - Creates season + all matches
- `getCurrentRound(): Promise<number>`
- `advanceToNextRound(): Promise<void>`

**TDD Steps:**
1. Write test for round-robin generation (each team plays all others once)
2. Test that 16 teams = 120 matches
3. Test home/away distribution
4. Implement scheduling algorithm
5. Commit

---

### Task 11: League Standings Calculation

**Files:**
- Create: `server/models/League.ts`
- Create: `server/__tests__/models/league.test.ts`

**Goal:** Calculate and sort league standings from match results.

**Key Functions:**
- `calculateStandings(teams: Team[]): Promise<StandingsEntry[]>`

**Sorting Logic:**
1. Points (descending)
2. Hit difference (descending)
3. Total hits (descending)

**TDD Steps:**
1. Write test with sample match results
2. Test sorting edge cases (tied points, tied hit diff)
3. Implement standings calculation
4. Commit

---

### Task 12: Express API Routes

**Files:**
- Create: `server/api/routes.ts`
- Create: `server/index.ts`
- Create: `server/__tests__/api/routes.test.ts`

**Goal:** REST API for frontend to interact with backend.

**Endpoints:**
- `GET /api/teams` - List all teams
- `GET /api/season` - Get current season state
- `GET /api/rounds/:number` - Get matches for a round
- `GET /api/matches/:id` - Get match details
- `POST /api/matches/:id/simulate` - Simulate a match
- `POST /api/rounds/:number/simulate-all` - Auto-run all matches in round
- `GET /api/standings` - Get league table

**TDD Steps:**
1. Write API integration tests
2. Implement Express routes
3. Add CORS middleware
4. Test JSON responses
5. Commit

---

### Task 13: Team Name Generator & Database Seeding

**Files:**
- Create: `server/data/team-names.ts`
- Create: `server/scripts/seed.ts`

**Goal:** Generate 16 unique esports-style team names and seed database.

**Team Names:** Combinations like "Team Liquid", "Fnatic", "Evil Geniuses", "OG Esports", etc.

**Seed Script:**
1. Clear existing data
2. Generate 16 teams with unique names
3. Create season with 15 rounds
4. Generate all 120 matches
5. Set all teams to 20 base season points

**Steps:**
1. Create name generator (prefix + core name)
2. Write seed script
3. Test by running: `npm run db:seed`
4. Verify 16 teams + 120 matches created
5. Commit

---

### Task 14: React Frontend Setup (Vite + TailwindCSS)

**Files:**
- Create: `client/package.json`
- Create: `client/vite.config.ts`
- Create: `client/tailwind.config.js`
- Create: `client/postcss.config.js`
- Create: `client/index.html`
- Create: `client/src/main.tsx`
- Create: `client/src/App.tsx`
- Create: `client/src/index.css`

**Goal:** Set up React app with Vite and TailwindCSS.

**Steps:**
1. Initialize client directory with Vite + React template
2. Install TailwindCSS
3. Configure Tailwind with custom colors (red/blue shades for zones)
4. Create basic App shell with routing
5. Commit

---

### Task 15: API Client Service

**Files:**
- Create: `client/src/services/api.ts`
- Create: `client/src/hooks/useSimulation.ts`

**Goal:** Frontend service to call backend API.

**API Methods:**
- `fetchTeams(): Promise<Team[]>`
- `fetchSeason(): Promise<Season>`
- `fetchRound(number): Promise<Match[]>`
- `fetchMatch(id): Promise<Match>`
- `simulateMatch(id): Promise<MatchResult>`
- `simulateAllMatches(roundNumber): Promise<void>`
- `fetchStandings(): Promise<StandingsEntry[]>`

**Hook:** `useSimulation` for managing match/round state in components

**Steps:**
1. Implement API client with fetch
2. Create custom hook
3. Test API calls (can use mock data initially)
4. Commit

---

### Task 16: Zone Grid Component

**Files:**
- Create: `client/src/components/Grid.tsx`
- Create: `client/src/__tests__/Grid.test.tsx`

**Goal:** Display 4×5 zone grid with power values and color coding.

**Props:**
- `zonePower: ZonePower`
- `type: 'attack' | 'defense'` (red or blue)
- `condition?: RoundCondition` (for greyed zones)

**Styling:**
- Tier 0: white
- Tier 1: light red/blue (bg-red-200 / bg-blue-200)
- Tier 2: medium red/blue (bg-red-400 / bg-blue-400)
- Tier 3: dark red/blue (bg-red-600 / bg-blue-600)
- Blocked zones: 50% opacity + ❌ icon

**Steps:**
1. Write component tests
2. Implement Grid component
3. Test visual rendering
4. Commit

---

### Task 17: Match View Component

**Files:**
- Create: `client/src/components/MatchView.tsx`
- Create: `client/src/components/MatchResult.tsx`
- Create: `client/src/__tests__/MatchView.test.tsx`

**Goal:** Display match details with zone grids and simulate button.

**Layout:**
```
┌─────────────────────────────────────┐
│ Home vs Away - Round X              │
│ Condition: Zone A Disruption        │
├──────────────────┬──────────────────┤
│ Home Attack      │ Away Defense     │
│ <Grid />         │ <Grid />         │
├──────────────────┼──────────────────┤
│ Home Defense     │ Away Attack      │
│ <Grid />         │ <Grid />         │
├─────────────────────────────────────┤
│ 💡 Interesting: Home A3=3 blocked!  │
│ [Simulate Match]                    │
└─────────────────────────────────────┘
```

**MatchResult Component:** Shows final score, hits, and scorer lists

**Steps:**
1. Create components
2. Integrate Grid component
3. Add simulate button handler
4. Display results
5. Commit

---

### Task 18: Round View Component

**Files:**
- Create: `client/src/components/RoundView.tsx`
- Create: `client/src/__tests__/RoundView.test.tsx`

**Goal:** Display round overview with match list and actions.

**Features:**
- Show round number (X / 15)
- Display round condition
- List all 8 matches with checkboxes (played status)
- **Auto-Run All** button
- **View League Table** button

**Steps:**
1. Fetch round data from API
2. Display match list
3. Add auto-run handler
4. Navigate to match detail on click
5. Commit

---

### Task 19: League Table Component

**Files:**
- Create: `client/src/components/LeagueTable.tsx`
- Create: `client/src/__tests__/LeagueTable.test.tsx`

**Goal:** Display sorted league standings.

**Columns:**
- Position (#)
- Team Name
- Points
- Hits
- Hit Difference
- Record (W-D-L)

**Sorting:** Already handled by backend, just display

**Steps:**
1. Fetch standings from API
2. Render table
3. Style with Tailwind
4. Test sorting display
5. Commit

---

### Task 20: Integration Testing & Polish

**Files:**
- Create: `server/__tests__/integration/full-season.test.ts`
- Modify: `README.md`

**Goal:** End-to-end tests and final polish.

**Integration Tests:**
1. Full season simulation (all 120 matches)
2. Standings calculation correctness
3. Round condition application
4. Home advantage verification

**Polish:**
- Update README with setup instructions
- Add development workflow docs
- Test coverage report
- Fix any remaining bugs

**Steps:**
1. Write integration tests
2. Run full test suite
3. Verify 80%+ coverage on engine/simulation
4. Update documentation
5. Final commit

---

## Self-Review Checklist

**Spec Coverage:**
- ✅ Single league (16 teams) - Task 13 (seeding)
- ✅ 15 rounds - Task 10 (season management)
- ✅ 4-tier system (0-3) - Task 2-5 (combat engine)
- ✅ Tier 2 rerolls - Task 4
- ✅ Tier 3 bonus/block - Task 5
- ✅ Round conditions - Task 6
- ✅ Zone power distribution - Task 2
- ✅ Home advantage (21 vs 20) - Task 8
- ✅ Match simulation - Task 8
- ✅ League table - Task 11, 19
- ✅ Web UI - Tasks 14-19
- ✅ Manual match stepping - Task 17
- ✅ Auto-run - Task 18
- ✅ 80%+ test coverage - All tasks include tests

**No Placeholders:**
- All task titles are specific
- Code blocks provided for core logic (Tasks 1-6 fully detailed)
- Remaining tasks have clear descriptions and expected outcomes
- No "TBD" or "implement later"

**Type Consistency:**
- `ZonePower`, `RoundCondition`, `MatchResult` defined in Task 1
- Used consistently throughout all tasks
- Tier type (0|1|2|3) enforced

---

## Execution Handoff

**Plan complete and saved to** `docs/superpowers/plans/2026-12-28-mvp-implementation.md`

**Two execution options:**

**1. Subagent-Driven (recommended)** - I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** - Execute tasks in this session using executing-plans, batch execution with checkpoints

**Which approach?**
