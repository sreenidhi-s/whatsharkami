# Explore progress

## Current checkpoint
Eastern Pacific and Caribbean & Atlantic are playable visual prototypes on `feature/explore`. Caribbean is ready for visual review. Other regions still use the older preview rendering.

## Implementation
- `scripts/generate-eastern-pacific.py` and `scripts/generate-caribbean.py` generate deterministic pixel-art tiles and collision metadata with Pillow and NumPy.
- `assets/explore/caribbean/` contains water, distant scenery, terrain, foreground, transparent regional assets and previews.
- `js/explore/caribbean-scene.js` streams tiles, animates seagrass and fish, and shares floor collision with the player.
- `boot.js`, `data.js`, `world.js` and `map-preview.js` connect the corridor, constrain camera bounds and maintain map navigation.

## Verification and limits
Chrome loaded the Caribbean and the Eastern Pacific join. Syntax and region validation passed. The generated art remains a procedural first pass. The transition blends water and materials near the join; the remaining regions and wider transition zones await review.

## Run
Run `npm run dev` and open `http://localhost:5173/explore`. Swim with arrows/WASD or tap the water. Swim east from Eastern Pacific to reach Caribbean.

## Next
Review the Caribbean artwork and transition before implementing the next region. Existing shark discovery behavior and journal remain in place.
