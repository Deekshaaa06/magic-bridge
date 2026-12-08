# Magic Bridge

A 2D fantasy puzzle-platformer built with HTML5 Canvas, CSS, and vanilla JavaScript. Choose between the **Male Wizard** and **Female Witch**, channel limited **Spell Energy** to conjure luminous **Magic Bridges** across shattered sky-chasms, collect enchanted coins, and reach the Astral Portal across four handcrafted realms.

## How to Play

1. Open `index.html` directly in any modern web browser (Chrome, Edge, Firefox, or Safari), or serve the folder with a local static server.
2. On the start screen, select either **Male Wizard** or **Female Witch**, then click **Begin Quest** (or press `Enter`) to start **Level 1**.
3. Reach the glowing **Astral Portal** before the level timer runs out while avoiding the Astral Abyss and Void Thorns.

## Controls

| Action | Key(s) |
| --- | --- |
| Move Left / Right | `A` / `D` or `←` / `→` |
| Jump | `Space` (also `W` or `↑`) |
| Conjure Magic Bridge | `E` |
| Restart Level | `R` (or click **Restart** in the HUD) |
| Toggle Sound | `M` (or click the speaker button in the HUD) |
| Confirm Overlay Action | `Enter` |

## Game Mechanics

- **Playable Characters**: Choose between the **Male Wizard** (Arcane Mage) and **Female Witch** (Astral Enchantress) on the start screen. Each has a unique outfit, staff/wand, and animations while sharing identical movement, jumping, and spellcasting abilities across all 4 levels.
- **Magic Bridges & Preview**: A dashed preview ahead of your hero shows where the next narrow bridge (`100px` wide) will appear. Facing a platform ledge snaps the bridge cleanly to the edge.
- **Spell Energy Limits**: Each bridge costs **25 Spell Energy**. When your energy drops below 25, the preview turns red and casting is blocked until you restart or advance.
- **Coyote Time & Jump Buffering**: Forgiving jump timing helps you leap cleanly off narrow platforms, Magic Bridges, and Phase Platforms.
- **Platform Types**:
  - **Static Pillars & Floating Isles**: Narrowed arcane stone ledges.
  - **Moving Platforms** (`Lv 2–4`): Horizontal and vertical astral lifts that carry your hero.
  - **Phase Platforms** (`Lv 3–4`): Flicker with a golden warning glow before temporarily fading out.
- **Void Thorns** (`Lv 4`): Corrupted crimson spikes—jump cleanly over them.
- **Magical Coins & Scoring**: Collect spinning purple-and-gold enchanted coins (`+50` each, tracked in the HUD **COINS** counter) and earn **Clear**, **Mana Saved** (`unused energy × 6`), and **Time** (`remaining seconds × 10`) bonuses upon completing each level.

## Levels

1. **Level 1 — Whispering Chasm** (`Beginner`): `100` Spell Energy (4 bridges), `90s` timer. Learn movement, jumping, and bridging gaps.
2. **Level 2 — Shifting Astral Isles** (`Easy`): `75` Spell Energy (3 bridges), `65s` timer. Combines wide chasms with horizontal moving platforms.
3. **Level 3 — Chronoshift Citadel** (`Intermediate`): `50` Spell Energy (2 bridges), `75s` timer. Requires timing flickering Phase Platforms and casting leftward bridges on the upper tier.
4. **Level 4 — Shattered Sanctum** (`Final Challenge`): `75` Spell Energy (3 bridges), `65s` timer. Features Void Thorns, Phase Platforms, a vertical Astral Lift, and leftward high-altitude bridging.

## Project Structure

```text
magic_bridge/
├── index.html          # Game shell, HUD, and start/level-complete/game-over/victory overlays
├── styles.css          # Fantasy UI styling, HUD bar, energy meter, and responsive stage layout
├── README.md           # Gameplay and technical documentation
└── src/
    ├── audio.js        # Web Audio API synthesizer for fantasy sound effects
    ├── levels.js       # Physics constants and level definitions for Levels 1–4
    ├── entities.js     # Platform, MagicBridge, WizardPlayer, Portal, Gem, Hazard, Particles
    ├── renderer.js     # Twilight sky, moon, stars, silhouettes, mist, bridge preview, and hints
    └── game.js         # Core loop, physics/collision, HUD sync, scoring, and state machine
```
