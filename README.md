# Tower Defense

A tower defense web game built with **Cocos Creator 3.8.8** and **TypeScript**, developed as a portfolio demonstration project for a Web Game Developer interview submission.

**[Play the game on itch.io](https://edrjanuar.itch.io/tower-defense)** | **[Architecture Documentation](./ARCHITECTURE.md)**

![Tower Defense Screenshot](./screenshot.PNG)

---

## Overview

Tower Defense is a single-player tower defense game where the player defends a base from 3 waves of enemies by strategically placing towers along a fixed path. Built from scratch with a focus on clean architecture, performance optimization, and maintainable code.

The game completes a full playthrough in approximately 2-3 minutes, making it ideal for a quick interview demo.

---

## Features

### Gameplay
- **3 Tower types** with distinct mechanics:
  - **Arrow Tower** — Fast single-target damage, balanced cost (50 gold)
  - **Cannon Tower** — Slow rate, area-of-effect splash damage (100 gold)
  - **Slow Tower** — Low damage, applies slow debuff to enemies (80 gold)
- **3 Enemy types** with varying stats:
  - **Grunt** — Balanced HP/speed (100 HP, speed 60)
  - **Scout (Fast)** — Low HP, high speed (60 HP, speed 120)
  - **Brute (Tank)** — High HP, low speed, multi-damage (350 HP, speed 35)
- **3 progressive waves** with increasing difficulty
- **Win/Lose conditions** with restart capability
- **Real-time HUD** showing gold, lives, and wave progress
- **Wave announcement banner** with smooth fade animations

### Technical Highlights
- **Event-driven architecture** with custom `EventBus` supporting context binding
- **Data-driven design** — all game balance in JSON configs (waves, towers, enemies)
- **Object pooling** for enemies and bullets (4 separate pools)
- **Component composition** for towers (TowerBase + Targeting + Shooting)
- **Inheritance hierarchy** for bullets (Base → AoE / Slow variants)
- **State machine** for game flow (MENU → PLAYING → WAVE_BREAK → WIN/LOSE)
- **Auto-pathfinding** along grid PATH tiles using BFS traversal
- **Event-based UI** — HUD listens to events, no per-frame polling

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Engine** | Cocos Creator 3.8.8 |
| **Language** | TypeScript |
| **Build Target** | Web Mobile (HTML5) |
| **Hosting** | itch.io |
| **Version Control** | Git + GitHub |

---

## How to Play

1. **Wait for Wave 1** to start (auto-starts ~2 seconds after load)
2. **Click a tower button** at the bottom of the screen (Arrow / Cannon / Slow)
3. **Click a green tile** to place the tower (buildable tiles are highlighted yellow)
4. **Defeat enemies** before they reach the crystal at the path's end
5. **Survive 3 waves** to win!

### Controls
- **Click on tower button** — Enter placement mode
- **Click on green (buildable) tile** — Place tower
- **Click on non-buildable tile** — Cancel placement mode
- **"Play Again" button** — Restart after win/lose

### Tips
- Place **Slow Towers** near path corners to maximize slow uptime
- **Cannon Towers** are most effective against grouped enemies
- **Arrow Towers** are cost-efficient for early waves
- Save gold during wave breaks to upgrade your defense

---

## Project Structure
tower-defense/
├── assets/
│   ├── Scenes/                    # Cocos Creator scene files
│   │   └── GameScene.scene
│   ├── Scripts/                   # All TypeScript source code
│   │   ├── Core/                  # Foundation (GameManager, EventBus, State)
│   │   ├── Grid/                  # Grid & Tile system
│   │   ├── Path/                  # Path generation & waypoints
│   │   ├── Enemy/                 # Enemy logic & movement
│   │   ├── Tower/                 # Tower system (base + components)
│   │   ├── Bullet/                # Bullet system (with inheritance)
│   │   ├── Wave/                  # Wave spawning logic
│   │   ├── Pooling/               # Generic object pooling
│   │   ├── UI/                    # HUD, shop, game over screens
│   │   └── Utils/                 # Singleton, JsonLoader
│   ├── Prefabs/                   # Reusable game objects
│   ├── Textures/                  # Sprite assets (Kenney CC0)
│   └── resources/Configs/         # JSON game configs
│       ├── waves.json
│       ├── towers.json
│       └── enemies.json
├── README.md
├── ARCHITECTURE.md                # Detailed architecture documentation
└── .gitignore

See [ARCHITECTURE.md](./ARCHITECTURE.md) for detailed design decisions and architectural reasoning.

---

## Running Locally

### Prerequisites
- [Cocos Creator 3.8.8](https://www.cocos.com/en/creator/download)

### Setup
1. Clone this repository:
```bash
   git clone https://github.com/edrjanuar/tower-defense.git
```
2. Open Cocos Creator → Open Project → Select cloned folder
3. Wait for project to import and compile
4. Open `assets/Scenes/GameScene.scene`
5. Click **Play** in the toolbar

### Building for Web
1. Menu: **Project → Build**
2. Platform: **Web Mobile**
3. Click **Build**
4. Output: `build/web-mobile/`

To test locally:
```bash
cd build/web-mobile
python -m http.server 8000
```
Open `http://localhost:8000` in browser.

---

## Development Notes

- **Time spent**: ~2 days from project setup to deployment
- **Approach**: Built from scratch with focus on architecture quality and extensibility
- **Editor**: Notepad++ for code editing, Cocos Creator IDE for scene/asset management
- **AI assistance**: Code review, debugging, and architectural discussions via Claude AI. All code typed manually and design decisions made by the developer.

---

## Credits

- **Engine**: [Cocos Creator](https://www.cocos.com/en/creator)
- **Visual Assets**: [Kenney.nl - Tower Defense (Top Down)](https://kenney.nl/assets/tower-defense-top-down) — CC0 License (free for commercial use, no attribution required, but credited for transparency)

---

## License

This project is a portfolio demonstration. Code is provided as-is for evaluation purposes.

---

**Author**: Edrian Januar  
**Built**: June 2026  
**Status**: Submitted for Web Game Developer interview