# Mobile Game Creator

Open [Game Creator](game-creator.html) from the mobile studio. Pick a starter
level or edit the existing map. Select a brush and tap or drag across the map.
Tap with Player or Flag to move that object. Leave a clear path to the flag.
Custom maps can be impossible, so play through a level before sharing it.

Use the on-screen arrows and Jump together. With a keyboard, use the arrow
keys or A/D to move, Space or W to jump, and R to restart. The editor also
supports arrow keys and Enter on the focused map, plus Ctrl/Cmd+Z to undo.

The editor keeps one draft in local storage. Export a JSON project to save
a separate copy. Download playable HTML to share a standalone game including
the runtime. Only open standalone HTML from trusted sources. Project imports
accept JSON data only.

## Development

Serve this directory over HTTP, for example with
`python -m http.server 8000 --bind 127.0.0.1`, then open
`http://127.0.0.1:8000/game-creator.html`. No package installation, build,
model, key or paid service is required. The HTML exporter reads the runtime
and license from the same site, so use the served editor to create exports.

- `creator.js` handles level editing, project validation and export.
- `world.js` draws the original pixel art for the editor and game.
- `platform.js` runs the game with Phaser Arcade Physics.
- The [Phaser 3.90.0 Arcade build](https://github.com/phaserjs/phaser/blob/v3.90.0/dist/phaser-arcade-physics.min.js)
  is vendored unchanged under its [MIT license](vendor/PHASER-LICENSE.txt).
  Its Git blob is `dcd17e9119c1e9f2e2932aed32aa1bbd05f199e0`.

For a quick check, place a gem, undo, redo and reload. Try each starter with
the original settings. Get all three gems and reach the flag. Check that a
spike or a fall allows a retry with zero gems. Return to Edit, export both
formats, reload the JSON and open the exported HTML offline.
