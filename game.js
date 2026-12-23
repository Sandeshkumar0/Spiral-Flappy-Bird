const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const difficultyControls = document.getElementById("difficulty-controls");
const difficultySelect = document.getElementById("difficulty");

// Load spaceship image
const spaceshipImg = new Image();
spaceshipImg.src = 'spaceship.png';

// Load black hole image
const blackHoleImg = new Image();
blackHoleImg.src = 'blackhole.png';

// Space background elements
let stars = [];
let meteors = [];
let planets = [];

// Initialize space background
function initSpaceBackground() {
  // Create stars
  stars = [];
  for (let i = 0; i < 200; i++) {
    stars.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      size: Math.random() * 2 + 0.5,
      brightness: Math.random(),
      blinkSpeed: Math.random() * 0.02 + 0.01
    });
  }

  // Create initial meteors
  meteors = [];

  // Create planets (solar system elements)
  planets = [];
  const planetCount = Math.floor(Math.random() * 3) + 2; // 2-4 planets
  for (let i = 0; i < planetCount; i++) {
    planets.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      size: Math.random() * 40 + 20,
      color: `hsl(${Math.random() * 360}, 70%, 60%)`,
      rings: Math.random() > 0.7 // 30% chance of rings
    });
  }
}

// Responsive Canvas
function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  initSpaceBackground();
}
window.addEventListener('resize', resize);
resize();

// --- Constants & Config ---
const TUNNEL_WIDTH = 180;     // Wider tunnel for more gap between spiral lines
const SPIRAL_GROWTH = 28.65;     // Adjusted for more equal visual spacing (180/2π ≈ 28.65)
const FLAP_STRENGTH = 4.5;    // Reduced flap strength for control
const GRAVITY = 0.2;         // Reduced gravity
const START_RADIUS = 150;     // Rendering start offset

const DIFFICULTIES = {
  easy: { baseSpeed: 0.009, maxSpeed: 0.032, speedStep: 0.003, gapOffset: 25 },
  classic: { baseSpeed: 0.012, maxSpeed: 0.045, speedStep: 0.005, gapOffset: 0 },
  hard: { baseSpeed: 0.016, maxSpeed: 0.050, speedStep: 0.005, gapOffset: -15 },
  expert: { baseSpeed: 0.020, maxSpeed: 0.055, speedStep: 0.006, gapOffset: -30 }
};

// --- State ---
let gameState;

// --- Input ---
function flap() {
  if (gameState.gameOver) {
    resetGame();
    return;
  }
  if (!gameState.gameStarted) {
    gameState.gameStarted = true;
    difficultySelect.disabled = true;
    gameState.velocity = FLAP_STRENGTH; // Initial hop
    return;
  }
  gameState.velocity = FLAP_STRENGTH;
}

window.addEventListener("keydown", e => {
  if (e.code === "Space" && !difficultyControls.contains(e.target)) {
    e.preventDefault();
    flap();
  }
});
window.addEventListener("mousedown", e => {
  if (!difficultyControls.contains(e.target)) flap();
});
window.addEventListener("touchstart", (e) => {
  if (difficultyControls.contains(e.target)) return;
  e.preventDefault(); // Prevent scrolling
  flap();
}, { passive: false });

difficultySelect.addEventListener("change", resetGame);

// --- Game Logic ---
function resetGame() {
  const mode = difficultySelect.value;
  const highScoreKey = mode === "classic"
    ? "spiralFlappyHighScore"
    : `spiralFlappyHighScore-${mode}`;

  gameState = {
    distance: 0,
    height: TUNNEL_WIDTH / 2,
    velocity: 0,
    obstacles: [],
    score: 0,
    gameOver: false,
    gameStarted: false,
    difficulty: DIFFICULTIES[mode],
    highScoreKey,
    highScore: Number(localStorage.getItem(highScoreKey)) || 0
  };
  difficultySelect.disabled = false;
  // Generate initial obstacles - start close to player for immediate visibility
  for (let i = 0; i < 5; i++) {
    addObstacle(Math.PI / 2 + i * Math.PI / 2.5); // Start obstacles very close
  }
}

function addObstacle(angle) {
  // Complex gap size progression based on score
  let gapSize = 135; // Starting gap

  if (gameState.score < 30) {
    // Score 0-29: Gradual decrease from 135px
    if (gameState.score >= 5) {
      const difficultyLevel = Math.floor(gameState.score / 5);
      gapSize = 135 - (difficultyLevel * 5);
    }
  } else if (gameState.score < 70) {
    // Score 30-69: Larger jumps (100, 90, 80)
    if (gameState.score < 40) {
      gapSize = 100;
    } else if (gameState.score < 55) {
      gapSize = 90;
    } else {
      gapSize = 80;
    }
  } else {
    // Score 70+: Decrease by 1px every 15 points
    const levelsAfter70 = Math.floor((gameState.score - 70) / 15);
    gapSize = 80 - levelsAfter70;
    gapSize = Math.max(gapSize, 50); // Minimum gap of 50px
  }

  // Keep room for both gate segments and enough clearance for the ship.
  gapSize = Math.max(35, Math.min(TUNNEL_WIDTH - 10, gapSize + gameState.difficulty.gapOffset));
  gameState.obstacles.push({
    angle: angle,
    gapSize: gapSize,
    gapPos: Math.random() * (TUNNEL_WIDTH - gapSize - 10) + 5, // Adjust for dynamic gap
    width: 0.1, // Angular width
    passed: false,
    color: `hsl(${Math.random() * 360}, 100%, 60%)` // Bright vibrant colors
  });
}

// --- Space Background Updates ---
function updateSpaceBackground() {
  // Update star brightness (blinking effect)
  stars.forEach(star => {
    star.brightness += star.blinkSpeed;
    if (star.brightness > 1 || star.brightness < 0.2) {
      star.blinkSpeed *= -1;
    }
  });

  // Spawn meteors randomly
  if (Math.random() < 0.02) { // 2% chance each frame
    meteors.push({
      x: canvas.width + 50,
      y: Math.random() * canvas.height,
      speed: Math.random() * 8 + 4,
      size: Math.random() * 3 + 2,
      angle: Math.random() * 0.5 - 0.25, // Slight angle variation
      trail: []
    });
  }

  // Update meteors
  meteors = meteors.filter(meteor => {
    meteor.x -= meteor.speed;
    meteor.y += Math.sin(meteor.angle) * meteor.speed * 0.3;

    // Add trail point
    meteor.trail.push({ x: meteor.x, y: meteor.y });
    if (meteor.trail.length > 15) meteor.trail.shift();

    return meteor.x > -100; // Remove off-screen meteors
  });
}

function update() {
  if (gameState.gameOver) return;

  // Update space background
  updateSpaceBackground();

  if (!gameState.gameStarted) {
    // Hover effect while waiting
    gameState.height = TUNNEL_WIDTH / 2 + Math.sin(Date.now() / 300) * 10;
    return;
  }

  const { baseSpeed, maxSpeed, speedStep } = gameState.difficulty;
  const speedLevels = Math.floor(gameState.score / 15);
  const currentScrollSpeed = Math.min(baseSpeed + speedLevels * speedStep, maxSpeed);

  // Physics
  gameState.velocity -= GRAVITY;
  gameState.height += gameState.velocity;
  gameState.distance += currentScrollSpeed;

  // Floor/Ceiling Collision
  if (gameState.height < 5 || gameState.height > TUNNEL_WIDTH - 5) {
    gameOver();
  }

  // Obstacle Logic
  // Remove old obstacles
  if (gameState.obstacles.length > 0 && gameState.obstacles[0].angle < gameState.distance - Math.PI) {
    gameState.obstacles.shift();
  }

  // Add new obstacles - more frequent spawning
  const lastObs = gameState.obstacles[gameState.obstacles.length - 1];
  if (lastObs.angle < gameState.distance + Math.PI * 3) {
    // Reduced spacing for more frequent obstacles
    addObstacle(lastObs.angle + Math.PI / 2.5 + Math.random() * 0.3);
  }

  // Check Obstacle Collision
  gameState.obstacles.forEach(obs => {
    // Check angular intersection
    const distToObs = obs.angle - gameState.distance;

    // Using a small tolerance for "hitting" the bar
    if (distToObs < 0.05 && distToObs > -0.05) {
      // We are inside the obstacle angular slice
      // Check if we are inside the gap
      // Obs gap is [gapPos, gapPos + gapSize] relative to floor
      // Player body is roughly 10px radius
      const pBottom = gameState.height - 8;
      const pTop = gameState.height + 8;
      const gBottom = obs.gapPos;
      const gTop = obs.gapPos + obs.gapSize;

      if (pBottom < gBottom || pTop > gTop) {
        gameOver();
      } else if (!obs.passed) {
        obs.passed = true;
        gameState.score++;
        if (gameState.score > gameState.highScore) {
          gameState.highScore = gameState.score;
          localStorage.setItem(gameState.highScoreKey, gameState.highScore);
        }
      }
    }
  });
}

function gameOver() {
  gameState.gameOver = true;
  difficultySelect.disabled = false;
  // Simple shake effect or just log for now
  console.log("Dead");
}

// --- Rendering ---
// Helper: Get Radius at Angle
function getSpiralRadius(theta) {
  return START_RADIUS + SPIRAL_GROWTH * theta;
}

function draw() {
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;

  // Clear with deep space background
  const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, canvas.width);
  gradient.addColorStop(0, '#0a0e27');
  gradient.addColorStop(1, '#000000');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Apply same zoom to background as spiral
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(0.8, 0.8); // Same zoom as spiral
  ctx.translate(-cx, -cy);

  // Draw stars (blinking)
  stars.forEach(star => {
    ctx.fillStyle = `rgba(255, 255, 255, ${star.brightness})`;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
    ctx.fill();

    // Add glow for brighter stars
    if (star.brightness > 0.7) {
      ctx.fillStyle = `rgba(255, 255, 255, ${(star.brightness - 0.7) * 0.3})`;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.size * 2, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // Draw planets (solar system elements)
  planets.forEach(planet => {
    // Planet body
    ctx.fillStyle = planet.color;
    ctx.shadowBlur = 20;
    ctx.shadowColor = planet.color;
    ctx.beginPath();
    ctx.arc(planet.x, planet.y, planet.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Add rings if applicable
    if (planet.rings) {
      ctx.strokeStyle = `${planet.color}88`;
      ctx.lineWidth = planet.size * 0.3;
      ctx.beginPath();
      ctx.ellipse(planet.x, planet.y, planet.size * 1.8, planet.size * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Add shine
    const shineGradient = ctx.createRadialGradient(
      planet.x - planet.size * 0.3, planet.y - planet.size * 0.3, 0,
      planet.x, planet.y, planet.size
    );
    shineGradient.addColorStop(0, 'rgba(255, 255, 255, 0.3)');
    shineGradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = shineGradient;
    ctx.beginPath();
    ctx.arc(planet.x, planet.y, planet.size, 0, Math.PI * 2);
    ctx.fill();
  });

  // Draw meteors with trails
  meteors.forEach(meteor => {
    // Draw trail
    if (meteor.trail.length > 1) {
      ctx.strokeStyle = 'rgba(255, 150, 50, 0.6)';
      ctx.lineWidth = meteor.size;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(meteor.trail[0].x, meteor.trail[0].y);
      for (let i = 1; i < meteor.trail.length; i++) {
        const alpha = i / meteor.trail.length;
        ctx.globalAlpha = alpha * 0.6;
        ctx.lineTo(meteor.trail[i].x, meteor.trail[i].y);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Draw meteor head
    ctx.fillStyle = '#ffaa44';
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#ffaa44';
    ctx.beginPath();
    ctx.arc(meteor.x, meteor.y, meteor.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  });

  ctx.restore(); // Restore after background zoom

  // Draw spiral and game elements
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(0.8, 0.8); // Scale to 80% to fit screen better

  const renderOffsetR = SPIRAL_GROWTH * gameState.distance;

  // Draw Tunnel Background
  const startTheta = gameState.distance - Math.PI;
  const endTheta = gameState.distance + 4 * Math.PI;
  const step = 0.05;

  // Dynamic neon color that shifts over time
  const neonHue = (Date.now() / 80) % 360; // Slowly rotating hue
  const neonColor = `hsl(${neonHue}, 100%, 50%)`;

  ctx.lineWidth = 3;
  ctx.strokeStyle = neonColor;
  ctx.shadowBlur = 15;
  ctx.shadowColor = neonColor;

  // Inner Wall
  ctx.beginPath();
  let first = true;
  for (let t = startTheta; t < endTheta; t += step) {
    const r = getSpiralRadius(t) - renderOffsetR;
    if (r < 10) continue;

    const x = r * Math.cos(t);
    const y = r * Math.sin(t);
    if (first) { ctx.moveTo(x, y); first = false; }
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Outer Wall
  ctx.beginPath();
  first = true;
  for (let t = startTheta; t < endTheta; t += step) {
    const r = getSpiralRadius(t) + TUNNEL_WIDTH - renderOffsetR;
    const x = r * Math.cos(t);
    const y = r * Math.sin(t);
    if (first) { ctx.moveTo(x, y); first = false; }
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Reset shadow for other elements
  ctx.shadowBlur = 0;

  // Draw Black Hole in the center using image
  if (blackHoleImg.complete) {
    const blackHoleSize = 200; // Size of the black hole image
    const time = Date.now() / 1000;

    ctx.save();

    // Rotate the black hole slowly for animation
    ctx.rotate(time * 0.2);

    // Add subtle glow effect that matches space theme
    ctx.shadowBlur = 50;
    ctx.shadowColor = 'rgba(100, 150, 255, 0.4)'; // Blue glow to match space

    // Use blend mode to integrate better with background
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = 0.9;

    // Draw the black hole image
    ctx.drawImage(
      blackHoleImg,
      -blackHoleSize / 2,
      -blackHoleSize / 2,
      blackHoleSize,
      blackHoleSize
    );

    // Reset blend mode and alpha
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;

    ctx.restore();
    ctx.shadowBlur = 0;

    // Add dark overlay in center to deepen the black hole
    const darkGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 40);
    darkGradient.addColorStop(0, 'rgba(0, 0, 0, 0.8)');
    darkGradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = darkGradient;
    ctx.beginPath();
    ctx.arc(0, 0, 40, 0, Math.PI * 2);
    ctx.fill();

  } else {
    // Fallback: draw simple black circle if image not loaded
    const blackHoleRadius = 60;
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(0, 0, blackHoleRadius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Reset shadow
  ctx.shadowBlur = 0;

  // Draw Obstacles
  for (let obs of gameState.obstacles) {
    if (obs.angle < startTheta || obs.angle > endTheta) continue;

    const rInner = getSpiralRadius(obs.angle) - renderOffsetR;
    const rOuter = rInner + TUNNEL_WIDTH;

    const gapStart = rInner + obs.gapPos;
    const gapEnd = gapStart + obs.gapSize;

    ctx.strokeStyle = obs.color;
    ctx.lineWidth = 25; // Even wider bars for better visibility
    ctx.lineCap = 'butt'; // Use butt to prevent extending beyond boundaries

    // Minimal padding so bars touch but don't cross boundaries
    const barPadding = 1; // Just 1px padding to prevent crossing

    // Segment 1 (Inner to Gap) - with padding
    ctx.beginPath();
    ctx.moveTo((rInner + barPadding) * Math.cos(obs.angle), (rInner + barPadding) * Math.sin(obs.angle));
    ctx.lineTo((gapStart - barPadding) * Math.cos(obs.angle), (gapStart - barPadding) * Math.sin(obs.angle));
    ctx.stroke();

    // Segment 2 (Gap to Outer) - with padding
    ctx.beginPath();
    ctx.moveTo((gapEnd + barPadding) * Math.cos(obs.angle), (gapEnd + barPadding) * Math.sin(obs.angle));
    ctx.lineTo((rOuter - barPadding) * Math.cos(obs.angle), (rOuter - barPadding) * Math.sin(obs.angle));
    ctx.stroke();
  }

  // Draw Player (Spaceship)
  const playerScreenR = START_RADIUS + gameState.height;
  const px = playerScreenR * Math.cos(gameState.distance);
  const py = playerScreenR * Math.sin(gameState.distance);

  ctx.save();
  ctx.translate(px, py);

  // Rotate spaceship to face the direction of movement
  const angle = gameState.distance + Math.PI / 2;
  ctx.rotate(angle);

  // Draw engine glow
  if (!gameState.gameOver) {
    ctx.fillStyle = 'rgba(100, 200, 255, 0.6)';
    ctx.shadowBlur = 15;
    ctx.shadowColor = '#44aaff';
    ctx.beginPath();
    ctx.arc(-12, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  // Draw spaceship with white border
  if (spaceshipImg.complete) {
    const shipSize = 32;

    // Draw white border
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.shadowBlur = 0;

    if (gameState.gameOver) {
      ctx.globalAlpha = 0.5;
    }

    // Draw border by stroking a rectangle around the ship
    ctx.strokeRect(-shipSize / 2 - 1, -shipSize / 2 - 1, shipSize + 2, shipSize + 2);

    // Draw spaceship image
    if (gameState.gameOver) {
      ctx.filter = 'brightness(0.5) saturate(0)';
    }
    ctx.drawImage(spaceshipImg, -shipSize / 2, -shipSize / 2, shipSize, shipSize);
    ctx.filter = 'none';
    ctx.globalAlpha = 1;
  } else {
    // Fallback if image not loaded - draw circle with white border
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = gameState.gameOver ? '#ff4444' : '#fff';
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  ctx.restore();

  // UI Overlay
  if (gameState.gameOver) {
    ctx.fillStyle = "rgba(0,0,0,0.7)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "white";
    ctx.textAlign = "center";

    // Show score above GAME OVER
    ctx.font = "bold 60px sans-serif";
    ctx.fillText(gameState.score, cx, cy - 60);

    ctx.font = "bold 40px sans-serif";
    ctx.fillText("GAME OVER", cx, cy);
    ctx.font = "20px sans-serif";
    ctx.fillText("Space or Tap to Restart", cx, cy + 40);
  } else if (!gameState.gameStarted) {
    ctx.fillStyle = "white";
    ctx.font = "bold 30px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Tap / Space to Start", cx, cy);
    ctx.font = "20px sans-serif";
    ctx.fillText(`Top Score: ${gameState.highScore}`, cx, cy + 40);
  } else {
    ctx.fillStyle = "white";
    ctx.font = "bold 40px sans-serif";
    ctx.fillText(gameState.score, 40, 50);
  }

  requestAnimationFrame(update);
  requestAnimationFrame(draw);
}

// Start
resetGame();
requestAnimationFrame(update);
requestAnimationFrame(draw);
