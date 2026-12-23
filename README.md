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
