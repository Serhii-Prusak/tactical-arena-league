# Tactical Arena League - Design Specification

**Repository Name:** `tactical-arena-league`

**Version:** 1.0 (MVP)  
**Date:** 2026-12-25  
**Purpose:** Automated tournament simulator with experimental probability mechanics for zone-based tactical combat

---

## 1. Overview

Tactical Arena League is a **simulation engine** for running automated tournaments between teams using a zone-based combat system with probability mechanics. The system is designed for:

- **Automated tournament execution** (simulate entire seasons)
- **Probability experimentation** (tune combat formulas and analyze outcomes)
- **Statistical analysis** (track team performance, scorer statistics, match results)

**MVP Scope:**
- Single league with 16 teams
- 15 rounds (single round-robin, each team plays every other team once)
- 4-tier power system (0, 1, 2, 3) with special abilities
- Round conditions (random modifiers)
- Web UI for visualization and manual match stepping

---

## 2. System Architecture

### Technology Stack

- **Backend**: Node.js + Express + TypeScript
- **Frontend**: React 18 + Vite + TypeScript + TailwindCSS
- **Database**: SQLite + Prisma ORM
- **Testing**: Jest + React Testing Library
- **Build**: Turborepo monolithic structure

### Project Structure

```
tactical-arena-league/
├── server/
│   ├── prisma/
│   │   ├── schema.prisma          # Database schema
│   │   └── migrations/            # Schema migrations
│   ├── engine/
│   │   ├── combat.ts              # Probability calculations
│   │   ├── abilities.ts           # Tier 2/3 special abilities
│   │   └── zones.ts               # Zone power distribution
│   ├── simulation/
│   │   ├── match.ts               # Single match simulation
│   │   ├── round.ts               # Round conditions & scheduling
│   │   └── season.ts              # Season management
│   ├── models/
│   │   ├── Team.ts                # Team data operations
│   │   ├── Match.ts               # Match operations
│   │   └── League.ts              # League standings
│   ├── api/
│   │   └── routes.ts              # REST API endpoints
│   └── index.ts                   # Express server entry
├── client/
│   └── src/
│       ├── components/
│       │   ├── Grid.tsx           # 4×5 zone grid display
│       │   ├── MatchView.tsx      # Match details & controls
│       │   ├── RoundView.tsx      # Round overview
│       │   └── LeagueTable.tsx    # Standings table
│       ├── hooks/
│       │   └── useSimulation.ts   # Match/round state management
│       ├── services/
│       │   └── api.ts             # Backend API client
│       └── App.tsx                # Root component
├── shared/
│   └── types.ts                   # Shared TypeScript interfaces
├── package.json
└── README.md
```

---

## 3. Data Models

### Database Schema (Prisma)

```prisma
model Team {
  id            String   @id @default(uuid())
  name          String   @unique
  seasonPoints  Int      @default(20)      // Base power for season
  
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
  
  homePoints      Float    // Match result (0, 0.5, 1, 1.5)
  awayPoints      Float
  
  homeHits        Int      // Total successful hits
  awayHits        Int
  
  homeZones       Json     // Zone distribution {A1: 2, A2: 0, ...}
  awayZones       Json
  
  roundCondition  Json     // Round modifiers
  
  matchLog        Json     // Detailed scoring log {match1: {scorers: [...], blockers: [...]}, match2: {...}}
  
  played          Boolean  @default(false)
  playedAt        DateTime?
  
  createdAt       DateTime @default(now())
}

model Season {
  id              String   @id @default(uuid())
  currentRound    Int      @default(1)
  totalRounds     Int      @default(15)  // 16 teams = 15 rounds (single round-robin)
  
  createdAt       DateTime @default(now())
}
```

**Key Design Decisions:**
- `seasonPoints` stores base power (20 for MVP, later differentiated by team strength)
- `Json` fields for flexibility in zone distributions, conditions, and logs
- `played` boolean tracks simulation state
- Match results store both points (for standings) and hits (for tiebreakers)

---

## 4. Combat System

### 4.1 Zone Structure

Each team has **20 zones** organized as 4 blocks × 5 zones:

```
Team Grid (4×5):
┌───────────────┐
│ A1 A2 A3 A4 A5│
│ B1 B2 B3 B4 B5│
│ C1 C2 C3 C4 C5│
│ D1 D2 D3 D4 D5│
└───────────────┘
```

Each zone can have **0-3 power points**, which map to tiers:
- **0 points** = Tier 0 (25% base attack / 15% defense)
- **1 point** = Tier 1 (50% base attack / 30% defense)
- **2 points** = Tier 2 (75% base attack / 45% defense) + **Reroll ability**
- **3 points** = Tier 3 (100% base attack / 60% defense) + **Bonus roll ability**

### 4.2 Match Structure

A match consists of **two sub-matches** (not sequential, but logical halves):

```
┌─────────────────┬─────────────────┐
│  Home ATTACK    │  Away DEFENSE   │  ← Sub-match 1
│    (4×5)        │     (4×5)       │     (simultaneous)
├─────────────────┼─────────────────┤
│  Home DEFENSE   │  Away ATTACK    │  ← Sub-match 2
│    (4×5)        │     (4×5)       │     (simultaneous)
└─────────────────┴─────────────────┘
```

**Then play again** (positions swapped):
- Match 1: Calculate hits → Determine winner (1-0, 0-1, or 0.5-0.5)
- Match 2: New distribution → Calculate hits → Determine winner
- **Aggregate**: Sum points and hits (e.g., Home 1.5-0.5 Away, 28:24)

**Scoring:**
- More hits = win (1 point)
- Equal hits = draw (0.5 points each)

### 4.3 Power Distribution Algorithm

**Home Advantage:** Home team gets **21 points**, away team gets **20 points**.

**Distribution Logic:**
```typescript
function distributeZonePower(totalPoints: number): ZonePower {
  const zones = ['A1','A2','A3','A4','A5',
                 'B1','B2','B3','B4','B5',
                 'C1','C2','C3','C4','C5',
                 'D1','D2','D3','D4','D5']
  
  // Initialize all zones to 0
  const distribution: Record<string, number> = {}
  zones.forEach(zone => distribution[zone] = 0)
  
  // Available zones (initially all 20)
  let availableZones = [...zones]
  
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

**Key Properties:**
- Truly random allocation (no bias toward specific zones)
- Automatically respects tier 3 maximum
- Guarantees all points are distributed

### 4.4 Probability Calculations

**Base Hit Chances:**
```typescript
const ATTACK_CHANCES = {
  0: 0.25,  // 25%
  1: 0.50,  // 50%
  2: 0.75,  // 75%
  3: 1.00   // 100%
}

const DEFENSE_REDUCTION = {
  0: 0.15,  // 15%
  1: 0.30,  // 30%
  2: 0.45,  // 45%
  3: 0.60   // 60%
}

function calculateHitChance(attackTier: number, defenseTier: number): number {
  const baseChance = ATTACK_CHANCES[attackTier]
  const defenseReduction = DEFENSE_REDUCTION[defenseTier]
  return baseChance * (1 - defenseReduction)
}

// Example: Attack Tier 1 vs Defense Tier 2
// 0.50 * (1 - 0.45) = 0.275 (27.5% hit chance)
```

### 4.5 Special Abilities (Tier 2 & 3)

**Tier 2: Reroll Ability (Symmetrical)**

Both attack and defense get reroll opportunities when at Tier 2:

```typescript
function resolveTier2Combat(hitChance: number): boolean {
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

**Reroll Sequences:**

Scenario A (Initial HIT):
1. Roll: HIT ✓
2. Defense reroll: MISS → **Final: HIT**
3. Defense reroll: HIT (blocked) → Attack final reroll → **Result**

Scenario B (Initial MISS):
1. Roll: MISS ✗
2. Attack reroll: MISS → **Final: MISS**
3. Attack reroll: HIT → Defense final reroll → **Result**

**Tier 3: Bonus Roll (Attack) / Block Roll (Defense)**

```typescript
// Tier 3 Attack: +1 bonus roll with 25% chance for ADDITIONAL hit (can score 2 hits from one zone)
function attackWithBonus(hitChance: number): number {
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

// Tier 3 Defense: 25% chance to block 1 hit (reduces hits by 1, minimum 0)
function defendWithBlock(incomingHits: number): number {
  if (incomingHits === 0) return 0  // No hits to block
  
  const blockRoll = Math.random() < 0.25  // 25% chance to block
  if (blockRoll) {
    return Math.max(0, incomingHits - 1)  // Reduce by 1, not below 0
  }
  
  return incomingHits
}
```

### 4.6 Combat Resolution Flow

**For each zone matchup (Attack Zone vs Defense Zone):**

1. Determine tiers from power allocation
2. Calculate base hit chance
3. Apply tier abilities:
   - **Both Tier 2**: Use symmetrical reroll logic
   - **Attack Tier 3**: Apply bonus roll (can generate 0, 1, or 2 hits)
   - **Defense Tier 3**: Apply block roll (reduces hits by 1 if successful, minimum 0)
   - **Mixed tiers**: Apply relevant abilities
4. Record result (number of hits: 0, 1, or 2 for Tier 3 attack)
5. Track attacking zones as "scorers" with hit count
6. Track defending zones as "blockers" when they successfully defend
7. Sum all hits for each team
8. Compare totals to determine winner

---

## 5. Round Conditions

### 5.1 Random Event System

Each round generates **one random condition** that affects all matches in that round.

```typescript
interface RoundCondition {
  id: string
  name: string
  description: string
  effect: {
    type: 'block_zone' | 'block_zones' | 'boost_attack' | 'boost_defense' | 'nerf_attack' | 'nerf_defense'
    target?: string[]  // Zone names like ['A1', 'A2', 'A3', 'A4', 'A5']
    modifier?: number  // Percentage modifier (e.g., 0.05 for +5%)
  }
}
```

### 5.2 Condition Types

**Zone Blocks:**
```typescript
{
  id: 'zone_a_blocked',
  name: 'Zone A Disruption',
  description: 'All Zone A positions are inactive this round',
  effect: { type: 'block_zone', target: ['A1','A2','A3','A4','A5'] }
}

{
  id: 'three_zones_down',
  name: 'Communication Failure',
  description: '3 random attack zones malfunction',
  effect: { type: 'block_zones', target: [] } // Populated at runtime with 3 random zones
}
```

**Attack/Defense Modifiers:**
```typescript
{
  id: 'attack_boost',
  name: 'Offensive Weather',
  description: 'All attacks receive +5% hit chance',
  effect: { type: 'boost_attack', modifier: 0.05 }
}

{
  id: 'defense_nerf',
  name: 'Shield Malfunction',
  description: 'Defense effectiveness reduced by 10%',
  effect: { type: 'nerf_defense', modifier: 0.10 }
}
```

### 5.3 Application Logic

- **block_zone/block_zones**: Set affected zones to Tier 0 (0% hit chance) regardless of allocated power
- **boost_attack**: Add modifier to final hit chance (e.g., 27.5% → 32.5%)
- **nerf_defense**: Reduce defense reduction value in calculation
- **boost_defense**: Increase defense reduction value
- **nerf_attack**: Reduce attack base chance

---

## 6. User Interface

### 6.1 UI Views

**A) Round Overview Screen**
- Display current round number (X / 15)
- Show round condition with description
- List all matchups for the round (checkboxes for played status)
- Two action buttons:
  - **Auto-Run All**: Simulate all unplayed matches instantly
  - **View League Table**: Navigate to standings

**B) Match Detail Screen**
- Display team names (Home vs Away)
- Show round condition at top
- Display **two 4×5 grids side-by-side**:
  - Left: Home Attack (top) + Home Defense (bottom)
  - Right: Away Defense (top) + Away Attack (bottom)
- Each grid cell shows:
  - Zone name (A1, B2, etc.)
  - Power number (0-3)
  - Color coding (see 6.2)
  - Visual effects for round conditions (greyed zones, icons)
- **Interesting facts** callout (e.g., "Home has A3=3 but Zone A blocked!")
- Action button: **Simulate Match**

**C) Match Result Screen**
- Display final aggregate score (e.g., Home 1.5-0.5 Away)
- Display total hits (e.g., 28:24)
- Show breakdown:
  - **Match 1**: Score (1-0) and hits (16:12)
  - **Scorers list**: Zone names that hit successfully
  - **Match 2**: Score (0.5-0.5) and hits (12:12)
  - **Scorers list**
- Action buttons:
  - **Next Match**: Proceed to next unplayed match
  - **View League Table**: Navigate to standings

**D) League Table**
- Display all 16 teams
- Columns:
  - **Position** (#)
  - **Team Name**
  - **Points** (total match points)
  - **Hits** (total successful hits across all matches)
  - **Hit Difference** (hits scored - hits conceded)
  - **Record** (Wins-Draws-Losses)
- Sorting order:
  1. Points (descending)
  2. Hit difference (descending)
  3. Total hits (descending)

### 6.2 Zone Color Coding

**Attack Zones (Red shades):**
- **Tier 0 (0 points)**: White (`bg-white`)
- **Tier 1 (1 point)**: Light red (`bg-red-200`)
- **Tier 2 (2 points)**: Medium red (`bg-red-400`)
- **Tier 3 (3 points)**: Dark red (`bg-red-600`)

**Defense Zones (Blue shades):**
- **Tier 0 (0 points)**: White (`bg-white`)
- **Tier 1 (1 point)**: Light blue (`bg-blue-200`)
- **Tier 2 (2 points)**: Medium blue (`bg-blue-400`)
- **Tier 3 (3 points)**: Dark blue (`bg-blue-600`)

**Visual Effects:**
- **Blocked zones**: 50% opacity + diagonal strikethrough or ❌ icon overlay
- **Boosted zones**: Badge/icon with ↑ symbol
- **Nerfed zones**: Badge/icon with ↓ symbol

### 6.3 Navigation Flow

```
Round Overview
    ↓ (click match)
Match Detail
    ↓ (click "Simulate Match")
Match Result
    ↓ (click "Next Match")
Next Match Detail
    OR
    ↓ (click "View League Table")
League Table
    ↓ (click "Back to Rounds")
Round Overview
```

---

## 7. Testing Strategy

### 7.1 Unit Tests (Combat Engine)

```typescript
describe('Combat Engine', () => {
  test('calculates base hit chance correctly', () => {
    expect(calculateHitChance(1, 2)).toBe(0.275) // 50% * (1-45%)
    expect(calculateHitChance(0, 0)).toBe(0.2125) // 25% * (1-15%)
    expect(calculateHitChance(3, 3)).toBe(0.4) // 100% * (1-60%)
  })
  
  test('tier 2 reroll sequence: initial hit', () => {
    // Mock Math.random to control sequence
    // Test: Hit → Defense reroll miss → Final hit
    // Test: Hit → Defense reroll hit → Attack final reroll
  })
  
  test('tier 2 reroll sequence: initial miss', () => {
    // Test: Miss → Attack reroll miss → Final miss
    // Test: Miss → Attack reroll hit → Defense final reroll
  })
  
  test('tier 3 bonus roll adds extra hit chance', () => {
    // Test that tier 3 attack has higher success rate than base
  })
  
  test('tier 3 block negates hits 25% of time', () => {
    // Test that tier 3 defense blocks successful hits
  })
})
```

### 7.2 Unit Tests (Power Distribution)

```typescript
describe('Zone Power Distribution', () => {
  test('distributes exactly N points', () => {
    const dist = distributeZonePower(20)
    const total = Object.values(dist).reduce((a,b) => a+b, 0)
    expect(total).toBe(20)
  })
  
  test('no zone exceeds tier 3', () => {
    const dist = distributeZonePower(21)
    Object.values(dist).forEach(power => {
      expect(power).toBeLessThanOrEqual(3)
      expect(power).toBeGreaterThanOrEqual(0)
    })
  })
  
  test('all zones are represented', () => {
    const dist = distributeZonePower(20)
    expect(Object.keys(dist)).toHaveLength(20)
  })
})
```

### 7.3 Integration Tests (Match Simulation)

```typescript
describe('Match Simulation', () => {
  test('home team gets 21 points', () => {
    const match = simulateMatch(homeTeam, awayTeam, roundCondition)
    const homeTotal = Object.values(match.homeZones).reduce((a,b) => a+b, 0)
    expect(homeTotal).toBe(21)
  })
  
  test('away team gets 20 points', () => {
    const match = simulateMatch(homeTeam, awayTeam, roundCondition)
    const awayTotal = Object.values(match.awayZones).reduce((a,b) => a+b, 0)
    expect(awayTotal).toBe(20)
  })
  
  test('winner determined by total hits', () => {
    // Test that team with more hits gets 1 point
    // Test that equal hits results in 0.5 points each
  })
  
  test('tracks individual zone scorers', () => {
    const match = simulateMatch(homeTeam, awayTeam, roundCondition)
    expect(match.matchLog.match1.scorers).toBeDefined()
    expect(match.matchLog.match1.blockers).toBeDefined()
  })
  
  test('round conditions affect zone availability', () => {
    const condition = {
      effect: { type: 'block_zone', target: ['A1','A2','A3','A4','A5'] }
    }
    const match = simulateMatch(homeTeam, awayTeam, condition)
    // Verify blocked zones contributed 0 hits
  })
})
```

### 7.4 End-to-End Tests

```typescript
describe('Full Season Simulation', () => {
  test('generates all 120 matches for 16 teams', () => {
    // 16 teams = 8 matches per round × 15 rounds = 120 matches (single round-robin)
  })
  
  test('standings calculate correctly after all matches', () => {
    // Verify points, hits, hit difference sorting
  })
})
```

### 7.5 Manual Testing Checklist

- [ ] Match visualization shows correct zone colors
- [ ] Round conditions display properly
- [ ] Blocked zones are visually greyed out
- [ ] League table sorts correctly
- [ ] Auto-run simulates all matches
- [ ] Manual match stepping works
- [ ] Match logs show scorer details
- [ ] Interesting facts detect edge cases (high power in blocked zone)

**Coverage Goal:** 80%+ on combat engine and simulation logic.

---

## 8. Future Enhancements

### Phase 2: Multi-League System

**League Structure:**
- **League 1**: 16 teams (top tier)
- **League 2a**: 8 teams (second tier)
- **League 2b**: 8 teams (second tier)
- **Bench**: Reserve teams (not playing)

**Promotion/Relegation:**

After each season:

```
League 1 (Positions 13-16 relegated):
├─ 13th, 16th → League 2a
└─ 14th, 15th → League 2b

League 2a:
├─ 1st place → Promoted to League 1
└─ 7th, 8th → Relegated to Bench

League 2b:
├─ 1st place → Promoted to League 1
└─ 7th, 8th → Relegated to Bench

Bench (4 teams relegated + 4 new teams generated):
└─ Top 4 teams → Fill vacant spots in League 2a (2 teams) and League 2b (2 teams)
```

**Season Schedule:**
- **League 1**: 30 rounds (16 teams, home-and-away double round-robin)
- **League 2a/2b**: 14 rounds (8 teams, home-and-away double round-robin)
- Leagues run in parallel with shared round conditions
- **Note**: MVP starts with 15 rounds (single round-robin) for League 1; double round-robin added in Phase 2

### Phase 3: Team Progression System

**Team Strength Tiers:**
- Teams have different base `seasonPoints` (TBD: e.g., 15-25 range)
- Stronger teams start with more points
- Strength increases with goal completion

**Season Goals:**

Assigned at season start based on team strength and league:

**League 1:**
- **Elite teams**: "Finish in top 4"
- **Mid-tier teams**: "Finish in top half (8th or better)"
- **Weak teams**: "Avoid relegation (13th or better)"
- **No-pressure teams**: "No specific goal"

**League 2a/2b:**
- **Strong teams**: "Win league (1st place)"
- **Mid-tier teams**: "Finish in top half (4th or better)"
- **Weak teams**: "Avoid relegation (7th or better)"

**Goal Completion Bonuses:**
- **Goal achieved**: +2 permanent `seasonPoints` for next season
- **Goal failed**: No change

### Phase 4: Seasonal Bonuses (Temporary Points)

Bonuses reset each round:

- **Win streak (1 match)**: +1 temporary point for next round
- **Unbeaten streak (2 matches)**: +2 temporary points for next round (no losses, draws allowed)
- **Winless streak (3 matches)**: +3 temporary points for next round (comeback mechanic)

Temporary points are added on top of base `seasonPoints` for power distribution.

### Phase 5: Cup Competition

**Format:**
- Single-elimination knockout tournament
- All 32 teams (League 1 + League 2a + League 2b) participate
- Random draw for bracket
- Runs parallel to league (separate match days)

**Prizes:**
- **Winner**: +2 permanent `seasonPoints` for next season
- **Runner-up**: +1 permanent `seasonPoints` for next season

### Phase 6: Advanced Features

**Team Budgets:**
- Allocate points strategically before each round (manual distribution mode)
- Save/load team strategies

**Custom Conditions:**
- User-defined round modifiers
- Condition probability tuning

**Match Replays:**
- Turn-by-turn visualization of combat
- Slow-motion mode

**Statistics Dashboard:**
- Top scorers (zones with most hits)
- Best blockers (zones with most blocks)
- Team performance analytics
- Win rate by round condition

**Export/Import:**
- Save season state as JSON
- Load saved seasons
- Export statistics to CSV

---

## 9. Implementation Roadmap

### MVP (Phase 1) - Weeks 1-3

**Week 1: Core Engine**
- [ ] Set up project structure (monorepo, Prisma, React + Vite)
- [ ] Implement combat engine (probability calculations, tier abilities)
- [ ] Implement zone power distribution
- [ ] Write unit tests for combat engine (80%+ coverage)

**Week 2: Simulation & Database**
- [ ] Implement match simulation logic
- [ ] Implement round conditions system
- [ ] Set up SQLite + Prisma models
- [ ] Seed database with 16 generated teams
- [ ] Generate round-robin schedule (15 rounds, single round-robin)

**Week 3: UI & Testing**
- [ ] Build React components (Grid, MatchView, RoundView, LeagueTable)
- [ ] Implement API routes (Express)
- [ ] Connect frontend to backend
- [ ] Manual testing and probability tuning
- [ ] Bug fixes and polish

**Deliverables:**
- Working single-league tournament simulator
- Web UI for match visualization
- Auto-run and manual stepping modes
- League table with correct standings

### Post-MVP Phases

**Phase 2** (Multi-league): +2 weeks  
**Phase 3** (Team progression): +1 week  
**Phase 4** (Seasonal bonuses): +1 week  
**Phase 5** (Cup competition): +2 weeks  
**Phase 6** (Advanced features): +3 weeks  

---

## 10. Success Criteria

**MVP Success:**
- ✅ All 120 matches can be simulated (auto-run mode works)
- ✅ Manual match stepping works correctly
- ✅ League table calculates standings accurately
- ✅ Zone grids display power distribution with correct colors
- ✅ Round conditions apply correctly and are visualized
- ✅ Probability mechanics feel balanced (no single strategy dominates)
- ✅ Tier 3 attack can generate up to 2 hits per zone
- ✅ Tier 3 defense correctly reduces hits by 1 (not below 0)

**Testing Success:**
- ✅ 80%+ unit test coverage on combat engine
- ✅ Integration tests pass for match simulation
- ✅ No critical bugs in UI

**Experimentation Success:**
- ✅ Can easily tune probability values (attack/defense percentages)
- ✅ Can add new round conditions without code changes
- ✅ Statistical analysis reveals interesting patterns

---

## 11. Open Questions & Decisions TBD

1. **Team strength distribution** (Phase 3): What base point ranges for different tiers? (e.g., 15-18 for weak, 18-22 for strong)
2. **Round condition probability weights**: Should some conditions be rarer than others?
3. **UI polish**: Animations for zone hits? Sound effects?
4. **Statistics granularity**: Track individual zone performance across all matches?

---

## Appendix A: Team Name Generation

**Esports-Style Names:**

Use combinations of:
- **Prefixes**: Team, Squad, Esports, Gaming, (or none)
- **Core names**: Liquid, Spirit, Secret, Alliance, Vitality, Fnatic, NaVi, Complexity, OG, G2, Cloud9, etc.

**Examples:**
- Team Liquid
- Fnatic
- Evil Geniuses
- Team Spirit
- OG Esports
- Complexity Gaming
- Vitality
- G2 Esports
- Cloud9
- NaVi

Generate 32+ unique names for full 3-league system.

---

## Appendix B: Example Match Flow

**Setup:**
- Home: Team Liquid (21 points)
- Away: Fnatic (20 points)
- Round Condition: "Zone A Disruption" (all A zones blocked)

**Step 1: Power Distribution**
- Home gets random distribution across 20 zones (21 points total)
- Away gets random distribution (20 points total)
- Example: Home A3 = 3 (wasted due to block), Home B2 = 2, etc.

**Step 2: Match 1 Simulation**
- For each zone pair (Home Attack vs Away Defense):
  - Calculate hit chance based on tiers
  - Apply tier abilities (rerolls, bonus rolls)
  - Record hit/miss
- Sum hits: Home 16, Away 12
- Result: Home wins Match 1 (1-0, 16:12)

**Step 3: Match 2 Simulation**
- New power distribution for both teams
- Repeat combat calculations
- Sum hits: Home 12, Away 12
- Result: Draw (0.5-0.5, 12:12)

**Step 4: Aggregate Result**
- Total points: Home 1.5, Away 0.5
- Total hits: Home 28, Away 24
- Hit difference: Home +4

**Step 5: Update League Table**
- Add 1.5 points to Team Liquid
- Add 0.5 points to Fnatic
- Update hit totals and differences
- Re-sort standings

---

**End of Design Document**
