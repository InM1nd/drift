# Combat sprite manifest

Production sprites use transparent indexed PNGs, binary alpha, fixed canvases, and at most 96 colors to match the existing combat asset set.

| Gameplay id | File | Canvas | Runtime state |
|---|---|---:|---|
| `signal-jammer` | `signal-jammer.png` | 64×64 | default |
| `pressure-loader` | `pressure-loader.png` | 64×64 | default |
| `corrosion-cutter` | `corrosion-cutter.png` | 64×64 | default |
| `telemetry-harvester` | `telemetry-harvester.png` | 64×64 | default |
| `failsafe-brute` | `failsafe-brute.png` | 64×64 | default |
| `corrosion-choir` | `corrosion-choir.png` | 96×96 | default |
| `overdrive-bailiff` | `overdrive-bailiff.png` | 96×96 | default |
| `null-choir-core` | `null-choir-core.png` | 160×160 | HP above its phase threshold |
| `null-choir-core` | `null-choir-core-corrupted.png` | 160×160 | HP at or below its phase threshold |

## Presentation handoff

- Add the eight gameplay ids to `ENEMY_SPRITES` in `src/components/CombatSprite.tsx`.
- Reuse `getEnemyById("null-choir-core").pattern.hpThreshold` when switching the boss image; do not duplicate the numeric threshold.
- Keep names, HP, intent, targeting, text, and HUD chrome in DOM/CSS/SVG. These PNGs are decorative actors only.
- Keep `image-rendering: pixelated` and the existing fixed sprite slots. No runtime scaling rule or layout change is required.

The source concepts were generated with the built-in image generator against the existing sprite contact sheet, exported from a flat chroma-key background, then reduced to the production canvases with nearest-neighbor sampling and indexed palettes.
