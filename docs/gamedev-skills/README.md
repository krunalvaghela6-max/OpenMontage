# Game development in OpenMontage

Start a Codex session in this checkout. For playable game work, the
[project instructions](../../AGENTS.md) point to the
[router](../../.agents/skills/router/SKILL.md). It selects from 82 specialist
skills. Open only the guides needed for the current task. The
[routing table](../../.agents/skills/router/references/routing-table.md)
lists the available skills.

For example, ask “Fix the double jump in my Godot platformer” to start with
`godot-2d-movement`, or “Playtest my browser game on mobile” to use
`web-game-playtest`. A cinematic trailer still uses OpenMontage's video
pipeline. These are instructions for the coding agent. Engines and editor
connections are separate.

## Offline verification

With the project's PyYAML dependency installed, run this from the repository root.

```sh
python tests/contracts/test_gamedev_skills.py
```

The checks cover the router, all 82 listed specialists, their metadata and
local links. They require no credentials, generation services or paid credits.

## Source and license

The router and the 82 folders in its index come from
[the verified installation](https://github.com/krunalvaghela6-max/awesome-gamedev-agent-skills/tree/008b0c5a197b5837eccc3ef5b2a2293f20d85576/.agents/skills)
of [awesome-gamedev-agent-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills).
The imported files retain their original contents and bundled notices.
The [Apache 2.0 license](LICENSE) and [NOTICE](NOTICE) here apply to that
collection only. Existing OpenMontage skills keep their own licenses.
