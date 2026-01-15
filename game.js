const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

// Responsive Canvas
function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

// --- Constants & Config ---
const TUNNEL_WIDTH = 180;     // Wider tunnel for more gap between spiral lines
const SPIRAL_GROWTH = 40;     // How fast spiral expands per radian
const FLAP_STRENGTH = 4.5;    // Reduced flap strength for control
const GRAVITY = 0.2;         // Reduced gravity
const SCROLL_SPEED = 0.025;   // Slightly faster scroll
const START_RADIUS = 150;     // Rendering start offset

// --- State ---
let gameState = {
  distance: 0,        // Total angle traveled (theta)
  height: TUNNEL_WIDTH / 2, // Player position inside tunnel (0 to TUNNEL_WIDTH)
  velocity: 0,        // Vertical speed (radial speed relative to tunnel)
  obstacles: [],      // Array of obstacles
  score: 0,
  gameOver: false,
  gameStarted: false, // New flag
  highScore: localStorage.getItem('spiralFlappyHighScore') || 0
};

// --- Input ---
function flap() {
  if (gameState.gameOver) {
    resetGame();
    return;
  }
  if (!gameState.gameStarted) {
    gameState.gameStarted = true;
    gameState.velocity = FLAP_STRENGTH; // Initial hop
    return;
  }
  gameState.velocity = FLAP_STRENGTH;
}

window.addEventListener("keydown", e => {
  if (e.code === "Space") flap();
});
window.addEventListener("mousedown", flap);
window.addEventListener("touchstart", (e) => {
  e.preventDefault(); // Prevent scrolling
  flap();
}, { passive: false });


// --- Game Logic ---
function resetGame() {
  gameState = {
    distance: 0,
    height: TUNNEL_WIDTH / 2,
    velocity: 0,
    obstacles: [],
    score: 0,
    gameOver: false,
    gameStarted: false,
    highScore: gameState.highScore
  };
  // Generate initial obstacles
  for (let i = 0; i < 5; i++) {
    addObstacle(Math.PI * 2 + i * Math.PI / 1.5); // Start spawning ahead
  }
}

function addObstacle(angle) {
  // Simple gate obstacle
  gameState.obstacles.push({
    angle: angle,
    gapSize: 75, // Larger gap for easier start
    gapPos: Math.random() * (TUNNEL_WIDTH - 95) + 10, // Avoid walls with larger gap
    width: 0.1, // Angular width
    passed: false,
    color: `hsl(${Math.random() * 360}, 70%, 60%)`
  });
}

function update() {
  if (gameState.gameOver) return;
  if (!gameState.gameStarted) {
    // Hover effect while waiting
    gameState.height = TUNNEL_WIDTH / 2 + Math.sin(Date.now() / 300) * 10;
    return;
  }

  // Physics
  gameState.velocity -= GRAVITY;
  gameState.height += gameState.velocity;
  gameState.distance += SCROLL_SPEED;

  // Floor/Ceiling Collision
  if (gameState.height < 5 || gameState.height > TUNNEL_WIDTH - 5) {
    gameOver();
  }

  // Obstacle Logic
  // Remove old obstacles
  if (gameState.obstacles.length > 0 && gameState.obstacles[0].angle < gameState.distance - Math.PI) {
    gameState.obstacles.shift();
  }

  // Add new obstacles
  const lastObs = gameState.obstacles[gameState.obstacles.length - 1];
  if (lastObs.angle < gameState.distance + Math.PI * 3) {
    addObstacle(lastObs.angle + Math.PI / 1.5 + Math.random() * 0.5);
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
          localStorage.setItem('spiralFlappyHighScore', gameState.highScore);
        }
        document.getElementById('hud').innerText = gameState.score;
      }
    }
  });
}

function gameOver() {
  gameState.gameOver = true;
  // Simple shake effect or just log for now
  console.log("Dead");
}

// --- Rendering ---
// Helper: Get Radius at Angle
function getSpiralRadius(theta) {
  // r = a + b * theta
  // We want the spiral to keep growing as we travel
  // But for rendering, we want the world to shift.
  // Let's model it: The WORLD is fixed. The player traverses it.
  // r(theta) = START_RADIUS + SPIRAL_GROWTH * theta
  // But theta can be huge. The visible spiral is just a window.
  return START_RADIUS + SPIRAL_GROWTH * theta;
}

function draw() {
  // Clear
  ctx.fillStyle = '#0b0f14';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const cx = canvas.width / 2;
  const cy = canvas.height / 2;

  // Viewport setup:
  // We want the player to seem stationary (or slightly bobbing)
  // while the world spins and shrinks/grows around them.
  // Actually, easiest valid visual for spiral is:
  // Rotate world by -gameState.distance
  // Translate so origin is center.

  ctx.save();
  ctx.translate(cx, cy);
  // Rotate so player is always at angle 0 (Right side)
  // Or maybe -PI/2 (Top). Let's do -PI/2 to match flappy bird feel (flying right, but here flying clockwise?)
  // If angle increases clockwise, rotating by -distance keeps current angle at 0.
  ctx.rotate(-gameState.distance - Math.PI / 2);

  // We also need to scale or translate to keep player in view?
  // In a spiral, r grows. If we just rotate, the player will drift off screen.
  // We need to translate the context opposite to the player's radius.
  // But wait, the center of the spiral IS the center of the screen.
  // If player moves out, the spiral stays put, player leaves.
  // To keep player in view, we must scale down the world?
  // Polar Flappy usually maintains constant screen size for the tunnel width.
  // This means it's a "Logarithmic Spiral" visual trick, or we simply shift the radius function.

  // Better approach for "infinite tunnel":
  // The Radius function shifts based on time.
  // r(theta_local) = Base + Growth * theta_local
  // This creates a static spiral.
  // To simulate movement forward, we don't just change angle, we must make the tunnel appear to travel.
  // Actually simplest is:
  // Player is at real absolute angle `A`.
  // Spiral is fixed $r = b * \theta$.
  // Player r is $b * A + height$.
  // To keep player at fixed screen distance, we must translate the whole world by $-(b*A)$.
  // So: Render Radius = (RealRadius - Offset).

  const renderOffsetR = SPIRAL_GROWTH * gameState.distance;
  // Wait, if we subtract linearly, the tunnel width stays constant in linear spiral. Correct.
  // $r_1 = b\theta$. $r_2 = b\theta + w$. diff is $w$.

  // Draw Tunnel Background
  // We draw 3-4 loops of the spiral.
  // Range: from playerAngle - PI to playerAngle + 3*PI
  const startTheta = gameState.distance - Math.PI;
  const endTheta = gameState.distance + 4 * Math.PI;
  const step = 0.05;

  ctx.lineWidth = 2;
  ctx.strokeStyle = '#333';

  // Inner Wall
  ctx.beginPath();
  let first = true;
  for (let t = startTheta; t < endTheta; t += step) {
    const r = getSpiralRadius(t) - renderOffsetR;
    // If r is too small, clamp or skip (center hole)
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

  // Draw Obstacles
  for (let obs of gameState.obstacles) {
    if (obs.angle < startTheta || obs.angle > endTheta) continue;

    const rInner = getSpiralRadius(obs.angle) - renderOffsetR;
    const rOuter = rInner + TUNNEL_WIDTH;

    const beamStart = rInner;
    const beamEnd = rOuter;

    // We draw the bar in two pieces: top and bottom (gap in middle)
    // Gap is from [gapPos] to [gapPos + gapSize] relative to rInner
    const gapStart = rInner + obs.gapPos;
    const gapEnd = gapStart + obs.gapSize;

    ctx.strokeStyle = obs.color;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';

    // Segment 1 (Inner to Gap)
    ctx.beginPath();
    ctx.moveTo(rInner * Math.cos(obs.angle), rInner * Math.sin(obs.angle));
    ctx.lineTo(gapStart * Math.cos(obs.angle), gapStart * Math.sin(obs.angle));
    ctx.stroke();

    // Segment 2 (Gap to Outer)
    ctx.beginPath();
    ctx.moveTo(gapEnd * Math.cos(obs.angle), gapEnd * Math.sin(obs.angle));
    ctx.lineTo(rOuter * Math.cos(obs.angle), rOuter * Math.sin(obs.angle));
    ctx.stroke();
  }

  // Draw Player
  // Player is always at angle `gameState.distance`
  // Radius is fixed visually relative to the start of tunnel at that angle?
  // Player Height is relative to inner wall.
  // RenderRadius = (InnerWallRadius at Distance) - Offset + Height
  // = (Start_R + Growth*Dist) - (Growth*Dist) + Height
  // = Start_R + Height.
  // This keeps player at constant screen radius! Perfect logic.

  const playerScreenR = START_RADIUS + gameState.height;
  const px = playerScreenR * Math.cos(gameState.distance);
  const py = playerScreenR * Math.sin(gameState.distance);

  ctx.fillStyle = '#fff';
  if (gameState.gameOver) ctx.fillStyle = '#ff4444';

  ctx.beginPath();
  ctx.arc(px, py, 8, 0, Math.PI * 2);
  ctx.fill();

  // Eye/trail (visual flair)
  ctx.fillStyle = 'rgba(255,255,255,0.3)';
  ctx.beginPath();
  ctx.arc(px, py, 12, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // UI Overlay
  if (gameState.gameOver) {
    ctx.fillStyle = "rgba(0,0,0,0.7)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "white";
    ctx.font = "bold 40px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("GAME OVER", cx, cy - 20);
    ctx.font = "20px sans-serif";
    ctx.fillText("Space or Tap to Restart", cx, cy + 30);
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