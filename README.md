# Radial Flappy

A canvas arcade game that uses radial movement, with a spaceship and black-hole artwork. The game runs in a browser with plain HTML, CSS and JavaScript.

![Radial Flappy game screen](docs/images/readme-preview.jpg)

## Play locally

With Python installed, start a static server from the repository root.

```sh
python -m http.server 8000
```

Open http://localhost:8000 to play. Pick Easy, Classic, Hard, or Expert before starting or after a run ends. Harder modes move faster and have narrower gates. Each mode tracks its own top score, and any existing top score carries over to Classic.

Press Space, click, or tap to start and flap. The game loop and input handling are in [game.js](game.js).

## Mechanics and implementation

- The player moves radially through a spiral tunnel; a flap pushes the ship outward against gravity.
- Obstacles appear ahead of the player, and speed increases during the run. Passing gates earns points.
- Four difficulty presets change initial and maximum speed, speed progression and gate width.
- Each mode retains its best score in localStorage; game state resets for a new run.

| File | Purpose |
| --- | --- |
| [index.html](index.html) | Canvas and difficulty selector |
| [game.js](game.js) | Input, animation loop, physics, obstacle generation, collision and scoring |
| [style.css](style.css) | Responsive canvas layout and controls |

No server logic, dependency installation or account is required. Clear site data to reset saved scores. To smoke-test changes, start each difficulty, try keyboard and pointer input, collide with an obstacle, retry and confirm the mode's best score persists.
