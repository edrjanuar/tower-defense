# Architecture Documentation

This document outlines the architectural design decisions made during the development of Crystal Defense.

---

## Table of Contents

1. [High-Level Architecture](#high-level-architecture)
2. [Core Design Patterns](#core-design-patterns)
3. [System Breakdown](#system-breakdown)
4. [Data-Driven Design](#data-driven-design)
5. [Performance Optimization](#performance-optimization)
6. [Trade-offs and Decisions](#trade-offs-and-decisions)
7. [What's Next](#whats-next)

---

## High-Level Architecture

The game is organized around an **event-driven architecture** with a central `GameManager` orchestrator and specialized subsystems communicating via a custom `EventBus`.

┌─────────────────────────────────────────────────────────────┐
│                       GameManager                            │
│        (Singleton, State Machine, Economy Logic)             │
└──────────┬──────────────────────────────────┬───────────────┘
│                                  │
│  emits events                    │  listens
↓                                  ↑
┌─────────────────────────────────────────────────────────────┐
│                        EventBus                              │
│            (Custom pub/sub with context binding)             │
└──┬──────────┬──────────┬──────────┬──────────┬─────────────┘
│          │          │          │          │
↓          ↓          ↓          ↓          ↓
┌──────┐  ┌──────┐  ┌──────┐  ┌──────┐  ┌──────┐
│ HUD  │  │Wave  │  │Tower │  │Scene │  │Game  │
│      │  │Mgr   │  │Place │  │Clean │  │Over  │
└──────┘  └───┬──┘  └───┬──┘  └──────┘  └──────┘
│         │
↓         ↓
┌──────────┐ ┌──────────┐
│EnemyPool │ │TowerBase │
└────┬─────┘ └─────┬────┘
│             │
↓             ↓
┌──────────────────────┐
│   EnemyRegistry      │
│  (Global Singleton)  │
└──────────────────────┘
↑
(read by Tower targeting)

### Why Event-Driven?

**Pros:**
- **Decoupling**: Systems don't reference each other directly. UI doesn't need to know about WaveManager — it listens to `WAVE_STARTED` events.
- **Extensibility**: Adding new features means subscribing to existing events, not modifying core code.
- **Testability**: Components can be tested in isolation by mocking event publishers.

**Trade-off:**
- **Implicit data flow** — harder to trace event chains compared to direct method calls.
- **Mitigation**: Centralized event names in `GameEvents.ts` constants, plus naming conventions (`SUBJECT_VERB`).

---

## Core Design Patterns

### 1. Singleton Pattern

Used for `GameManager` and `EnemyRegistry` — globally accessible instances ensuring single source of truth for game state and active enemies.

```typescript
GameManager.getInstance().getGold();
EnemyRegistry.getActiveEnemies();
```

**Why**: Cocos Creator's component model lacks built-in dependency injection. Singleton is a pragmatic choice for cross-system access.

### 2. State Machine

`GameManager` uses enum-based state for game flow:

```typescript
enum GameState {
    MENU,          // Initial state, awaiting start
    PLAYING,       // Wave active, gameplay running
    WAVE_BREAK,    // Between waves, player can build
    WIN,           // All waves cleared
    LOSE           // Lives depleted
}
```

State transitions are explicit and logged. Each state has entry/exit hooks for cleanup logic.

### 3. Observer (Pub/Sub) Pattern

Custom `EventBus` with **target context binding** (similar to Cocos Creator's native event system):

```typescript
EventBus.on(GameEvents.GOLD_CHANGED, this.onGoldChanged, this);
EventBus.emit(GameEvents.GOLD_CHANGED, newGold);
```

The `target` parameter ensures `this` is properly bound when the callback is invoked using `Function.prototype.apply()`. Without it, lifecycle methods like `onLoad()` couldn't safely access instance variables in event callbacks.

### 4. Component Composition

Towers are composed of three components, each with a single responsibility:

TowerBase (orchestrator)
├── TargetingComponent (find target by strategy)
└── ShootingComponent (fire rate cooldown, spawn bullet)

**Why composition over inheritance**: Adding a new tower type doesn't require modifying base class hierarchy. A "MultiTargetTower" could swap `TargetingComponent` strategy without code changes.

### 5. Strategy Pattern

`TargetingComponent` implements 4 targeting strategies:
- `nearest` — closest enemy
- `strongest` — highest HP enemy
- `first` — enemy closest to goal (highest progress)
- `last` — enemy farthest from goal

Strategy is selected per-tower via JSON config (`targetingMode` field), allowing designers to tune behavior without code changes.

### 6. Object Pool Pattern

Generic `ObjectPool` class wraps Cocos Creator's node lifecycle:

```typescript
const pool = new ObjectPool(prefab, container, prewarmCount);
const node = pool.get();        // Get from pool (or instantiate if empty)
pool.release(node);              // Return to pool (deactivate, no destroy)
```

Used by 4 separate pools: enemies, arrow bullets, cannon bullets, slow bullets.

### 7. Template Method (Inheritance)

Bullets use classical inheritance for shared behavior with variant-specific overrides:

Bullet (base)
├── BulletAoE (override applyDamage for area damage)
└── BulletSlow (override applyDamage for slow debuff)

**Why inheritance here (vs composition like towers)**: Bullets have a fixed lifecycle (fly → hit → damage → despawn) with only the `applyDamage()` step varying. Template method fits naturally; composition would be over-engineering.

---

## System Breakdown

### Core Layer

| Component | Responsibility |
|-----------|---------------|
| **GameManager** | Game state machine, economy (gold/lives), wave progression, config orchestration |
| **EventBus** | Pub/sub messaging with context binding |
| **GameEvents** | String constants for all event names (prevents typos) |
| **GameState** | Enum for game flow states |
| **SceneCleaner** | Clears active instances on restart (event-driven) |

### Grid & Path Layer

| Component | Responsibility |
|-----------|---------------|
| **GridManager** | Generates 10×6 grid from layout array, tile lookup, coordinate conversion (grid ↔ world) |
| **Tile** | Tile state (buildable/path/spawn/goal), tower occupation, click handling, visual update |
| **PathManager** | Auto-generates waypoint list from SPAWN tile to GOAL tile via BFS traversal |

### Enemy Layer

| Component | Responsibility |
|-----------|---------------|
| **Enemy** | Enemy stats (HP, type), damage handling, death/goal animations |
| **EnemyMovement** | Waypoint following with linear interpolation + overshoot prevention |
| **EnemyRegistry** | Global singleton listing all active enemies (used by tower targeting) |

### Tower & Bullet Layer

| Component | Responsibility |
|-----------|---------------|
| **TowerBase** | Per-frame loop: get target → try shoot. Holds stats & level. |
| **TargetingComponent** | Filters enemies in range, selects target by strategy |
| **ShootingComponent** | Fire rate cooldown, bullet instantiation via pool |
| **Bullet (base)** | Flight to target, hit detection, base damage |
| **BulletAoE** | Splash damage to all enemies in radius |
| **BulletSlow** | Single target damage + slow debuff via `Enemy.applySlow()` |

### Wave Layer

| Component | Responsibility |
|-----------|---------------|
| **WaveManager** | Listens to `WAVE_STARTED` event, schedules enemy spawns per group, detects wave completion |

### UI Layer

| Component | Responsibility |
|-----------|---------------|
| **HUD** | Displays gold/lives/wave, updates via event subscription, pulse animation feedback |
| **TowerShop** | Tower selection buttons, disables when gold insufficient |
| **TowerPlacementController** | Manages placement mode, highlights buildable tiles, instantiates tower on tile click |
| **GameOverPanel** | Win/Lose modal with scaled-in animation, restart button |
| **WaveAnnouncer** | Banner with wave name, fade in/out timing |

---

## Data-Driven Design

All game balance lives in **JSON configs** under `assets/resources/Configs/`:

resources/Configs/
├── waves.json        # Wave definitions, spawn groups, timing
├── towers.json       # Tower stats per type, per level
└── enemies.json      # Enemy stats per type

### Example: `enemies.json` Structure

```json
{
  "enemies": {
    "grunt": {
      "hp": 100,
      "speed": 60,
      "reward": 10,
      "damageToBase": 1,
      "scale": 1.0,
      "armorType": "normal"
    }
  }
}
```

### Why JSON Over Hardcoded Values?

| Benefit | Explanation |
|---------|------------|
| **Designer-friendly** | Non-programmers can tune balance without touching code |
| **Faster iteration** | Edit JSON → reload → test, no recompile needed |
| **Scalable** | Adding new enemy/tower/wave is appending to JSON, not modifying code |
| **Industry standard** | Mirrors production game development pipelines |

### Type Safety

Each JSON has a corresponding TypeScript interface (`EnemyData`, `TowerData`, `WaveData`) ensuring compile-time validation against the JSON schema. Misspelled fields cause TypeScript errors at build time, not runtime crashes.

---

## Performance Optimization

### Object Pooling

Pre-instantiated nodes (15 enemies, 10 bullets per type) are reused throughout gameplay rather than instantiated/destroyed per spawn.

**Impact**: In Wave 3 with 21 enemies and 4+ active towers firing rapidly, the game can produce 100+ bullets per minute. Without pooling, this would trigger constant garbage collection pauses — visible as frame drops on lower-end devices.

**Measurement**: Pool stats logged during testing showed `total` instances stayed at ~15 enemies + ~30 bullets, not climbing to 50+ as it would without pooling.

### Other Optimizations

- **Spatial query on-demand**: Towers query `EnemyRegistry.getActiveEnemies()` per frame, but filter is `O(n)` on a small array (typically <20 enemies). Acceptable for current scale.
- **No physics engine**: Custom distance checks (`Vec3.distance()`) instead of Box2D collision. Sufficient for tower defense's discrete hit detection.
- **Event subscription over polling**: HUD listens to `GOLD_CHANGED` rather than checking gold every frame.

---

## Trade-offs and Decisions

These are conscious decisions made due to time constraints or design philosophy.

### Trade-off 1: Single-Player, No Backend

**Decision**: Game is fully client-side. No server, no leaderboard, no cloud save.

**Reasoning**:
- Scope-appropriate for a tower defense single-player demo
- Backend adds significant complexity (auth, sync, deployment) for low gameplay value
- For production: would extend with REST API to AWS Lambda + DynamoDB for leaderboard (similar to a multiplayer project I have separately).

### Trade-off 2: Static Towers (No Rotation)

**Decision**: Towers don't rotate toward their target.

**Reasoning**:
- Sprite assets (Kenney) don't have separate barrel/base nodes — rotating full sprite in top-down view looks awkward
- Implementation is simple (`Math.atan2(dy, dx)` ~20 lines), but visual gain is marginal
- Time better spent on documentation and deployment

### Trade-off 3: Color-Tinted Tiles & Enemies

**Decision**: Single tile sprite + single enemy sprite, differentiated by color tinting.

**Reasoning**:
- Reduces asset count from 8 sprites to 5 for tiles/enemies
- Color tinting via `Sprite.color` is built-in Cocos Creator feature, zero performance cost
- Faster development; visual clarity maintained (red spawn vs blue goal vs green buildable)

### Trade-off 4: BFS Pathfinding (Not A*)

**Decision**: Auto-generate path via BFS traversal along PATH tiles, not A* pathfinding.

**Reasoning**:
- Map is fixed; enemies don't navigate dynamic obstacles
- BFS along sequential PATH tiles is `O(n)` where n = number of path tiles (~15)
- A* would be over-engineering for a tutorial-scale grid
- For dynamic obstacle avoidance (e.g., player blocks path), would refactor to A* with grid cost map

### Trade-off 5: Manual Restart vs Scene Reload

**Decision**: Restart cleans active instances via `SceneCleaner`, no scene reload.

**Reasoning**:
- Scene reload triggers re-parsing all assets (~1-2 seconds)
- Manual cleanup is instant
- Object pools stay warm — no re-instantiation
- Risk: state leaks if any system doesn't clean properly. Mitigation: centralized `GAME_RESTART_REQUESTED` event that all stateful systems listen to.

---

## What's Next

If given more development time, planned improvements:

### Gameplay
- [ ] Tower upgrade (use existing `levels` array in `towers.json`)
- [ ] Tower selling (refund partial gold)
- [ ] More tower types (multi-shot, anti-air, sniper)
- [ ] More enemy variants (armored, regenerating, stealth)
- [ ] More waves with boss enemies
- [ ] Multiple maps with different path layouts

### Polish
- [ ] Sound effects (shoot, hit, kill, coin collect, wave start)
- [ ] Background music with mute toggle
- [ ] Particle effects (explosion for AoE, ice shards for slow)
- [ ] Floating "+10g" text on enemy kill
- [ ] Tower placement preview (ghost tower with range circle)
- [ ] Hover tooltip on towers (stats, level, damage dealt)

### Technical
- [ ] Backend integration for leaderboard (player score, completion time)
- [ ] LocalStorage for high score persistence
- [ ] Tower rotation animation (with separated barrel sprite)
- [ ] Mobile-optimized touch controls (current is desktop-first)
- [ ] Unit tests for game logic (HP calculation, gold transactions)
- [ ] Performance profiling on lower-end devices

### Code Quality
- [ ] Dependency injection (replace singleton pattern with proper DI)
- [ ] Separate `package.json` for npm dependencies tracking
- [ ] CI/CD pipeline for auto-deploy on push
- [ ] TypeScript strict mode enforcement

---

## Reflection

This project demonstrates a balance between **architecture quality** and **shipping discipline**. Many features I considered (tower rotation, sound effects, particle systems) were deliberately deferred to prioritize a complete, polished gameplay loop within deadline.

The biggest learning was the value of **event-driven decoupling** — at the start, I was tempted to make systems reference each other directly for "simplicity". The EventBus felt like overhead initially, but paid off massively when adding HUD, restart logic, and game over screen — each was a new subscriber, not a code change in existing systems.

If I were to rebuild this from scratch, the architecture would remain largely the same. Specific code-level refactors I'd consider:
- More consistent use of arrow functions for event handlers (current code mixes arrow functions and method references with explicit context binding)
- Stronger typing on event payloads (currently `any[]` in EventBus signature)
- Test scaffolding from day one rather than as an afterthought

---

**Author**: Edrian Januar
**Built**: June 2026
