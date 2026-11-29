# gobble-undercover-turkey-run

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/jelogicid/gobble-undercover-turkey-run/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/jelogicid/gobble-undercover-turkey-run/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

**Gobble Undercover** is an original top-down 2D painterly turkey stealth-heist game built 100% offline in 18 modular ES files (HTML5 Canvas + Web Audio API) across **5 escalating illustrated stages** (*Autumn Barn Farmyard*, *Harvest Prep Pantry*, *The Roasting Kitchen*, *The Banquet Dining Hall*, and *Midnight Escape Yard*) plus an **Overtime Endless Mode** with 3-choice Courier Perk drafts.

### Highlights
- **4 Distinct Escape Verbs**: **Parcel Box Disguise (`Space`/`E`)**, **Turkey Hop (`F`/`Right Click` — vaults over Hot Gravy & Carving Knives)**, **Aimed Decoy Letters (`Left Click`)**, and **Feather Dash (`Shift`)** with golden wind aura & afterimages
- **Painterly Props & Roaring 450°F Ovens**: Textured timber crates, butcher-block kitchen counters, crimson banquet tables, blazing 450°F flame cones, and spinning forged carving knives with steel slash arcs
- **Raycasted Vision Cones & Stage 5 Searchlights** occluded by crates, banquet tables, butcher-block counters, and hay bales
- **Thumbnail-Proof High-Contrast HUD**: Escape Progress Bar (`%` to Escape Van), Stealth Combo Multiplier (`x1`–`x4`), Dash/Hop meters, dynamic `SPOTTED! / HOPPING! / HIDDEN` badges, and oversized glossy Hearts
- **Fair Suspicion Meter**, obstacle-avoiding farmer AI (`patrol` / `investigate` / `chase`), hitstop impact frames, comic steam puffs, and deterministic camera trauma
- **Side Missions per Stage**: Rescue Caged Turkey Buddies (who sprint away and distract farmers!) + Sabotage Dinner Menus (*Tofu Swap*) & Gas/Power Shutoff Valves
- **Procedural Web Audio Engine (`[M]`)**: Dynamic stealth/chase pizzicato bass groove, chase heartbeat, oven roars, gravy squelches, and tactile heist SFX
- **Heist Rank (`S+` / `S` / `A` / `B`)**, Run Timer, Best Score & Best Escape Time (`localStorage`), and 3 Mission Contract Stamps

## Run it

```sh
node serve.ts
# Open http://localhost:8080 in a desktop browser
# Build dossier output:
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Design References & Attribution
Written from scratch in vanilla ES modules. Game-feel, silhouette contrast, HUD hierarchy, and balancing checklists were informed by MIT-licensed design references:
- [gamedev-skills/awesome-gamedev-agent-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) (MIT License) — `game-feel` (trauma shake, hitstop, squash/stretch, silhouette rim glow) and `game-ui-ux` (thumbnail-legible HUD hierarchy)
- [Whaocaii/ai-game-skills](https://github.com/Whaocaii/ai-game-skills) (MIT License) — game feel, screen-shake curves, and HUD readability patterns
- [Betreazen/game-design-knowledge-skill](https://github.com/Betreazen/game-design-knowledge-skill) (MIT License) — MDA risk-reward loops and progression balance guidelines

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
