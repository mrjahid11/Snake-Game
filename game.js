// Game constants
const CANVAS_SIZE = 500;
const GRID_SIZE = 25;
const CELL_SIZE = CANVAS_SIZE / GRID_SIZE;
const INITIAL_SPEED = 150;
const SPEED_INCREMENT = 2;

// Difficulty settings
const DIFFICULTY_SETTINGS = {
    easy: { speed: 150, speedIncrement: 1, powerUpChance: 0.15 },
    medium: { speed: 100, speedIncrement: 2, powerUpChance: 0.10 },
    hard: { speed: 70, speedIncrement: 3, powerUpChance: 0.08 }
};

// Power-up types
const POWER_UPS = {
    SPEED: { icon: '⚡', color: '#ffd93d', duration: 5000, name: 'Speed Boost' },
    SHIELD: { icon: '🛡️', color: '#6bcf7f', duration: 3000, name: 'Shield' },
    DOUBLE: { icon: '⭐', color: '#ff6b9d', duration: 8000, name: 'Double Points' },
    MAGNET: { icon: '🎯', color: '#4facfe', duration: 6000, name: 'Magnet' }
};

// Game state
let canvas, ctx;
let snake = [];
let direction = { x: 1, y: 0 };
let nextDirection = { x: 1, y: 0 };
let food = {};
let powerUp = null;
let activePowerUp = null;
let powerUpTimeout = null;
let score = 0;
let highScore = 0;
let gameInterval;
let gameRunning = false;
let speed = INITIAL_SPEED;
let difficulty = 'easy';
let isInvincible = false;
let scoreMultiplier = 1;
let isPaused = false;
let foodEaten = 0;
let gameStartTime = 0;
let gameTimeInterval = null;

// Initialize game
function init() {
    canvas = document.getElementById('gameCanvas');
    ctx = canvas.getContext('2d');
    canvas.width = CANVAS_SIZE;
    canvas.height = CANVAS_SIZE;
    
    // Load high score from localStorage
    highScore = localStorage.getItem('snakeHighScore') || 0;
    document.getElementById('highScore').textContent = highScore;
    
    // Event listeners
    document.addEventListener('keydown', handleKeyPress);
    document.getElementById('startBtn').addEventListener('click', startGame);
    document.getElementById('restartBtn').addEventListener('click', restartGame);
    document.getElementById('pauseBtn').addEventListener('click', togglePause);
    
    // Touch controls
    document.querySelectorAll('.control-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const dir = btn.dataset.direction;
            handleDirectionChange(dir);
        });
    });
    
    // Difficulty selection
    document.querySelectorAll('.difficulty-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.difficulty-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            difficulty = btn.dataset.difficulty;
            document.getElementById('difficulty').textContent = difficulty.charAt(0).toUpperCase() + difficulty.slice(1);
        });
    });
}

// Start game
function startGame() {
    document.getElementById('startScreen').classList.add('hidden');
    document.getElementById('pauseBtn').classList.remove('hidden');
    resetGame();
    gameRunning = true;
    isPaused = false;
    gameStartTime = Date.now();
    startGameTimer();
    gameLoop();
}

// Reset game state
function resetGame() {
    snake = [
        { x: 12, y: 12 },
        { x: 11, y: 12 },
        { x: 10, y: 12 }
    ];
    direction = { x: 1, y: 0 };
    nextDirection = { x: 1, y: 0 };
    score = 0;
    foodEaten = 0;
    speed = DIFFICULTY_SETTINGS[difficulty].speed;
    powerUp = null;
    activePowerUp = null;
    isInvincible = false;
    scoreMultiplier = 1;
    if (powerUpTimeout) clearTimeout(powerUpTimeout);
    if (gameTimeInterval) clearInterval(gameTimeInterval);
    removeActivePowerUpDisplay();
    updateScore();
    updateStats();
    generateFood();
}

// Main game loop
function gameLoop() {
    if (!gameRunning || isPaused) return;
    
    clearTimeout(gameInterval);
    
    direction = { ...nextDirection };
    moveSnake();
    
    if (checkCollision()) {
        gameOver();
        return;
    }
    
    if (checkFoodCollision()) {
        eatFood();
    }
    
    if (powerUp && checkPowerUpCollision()) {
        collectPowerUp();
    }
    
    // Magnet power-up effect
    if (activePowerUp === 'MAGNET') {
        checkMagnetEffect();
    }
    
    draw();
    gameInterval = setTimeout(gameLoop, getCurrentSpeed());
}

// Move snake
function moveSnake() {
    const head = { 
        x: snake[0].x + direction.x, 
        y: snake[0].y + direction.y 
    };
    
    snake.unshift(head);
    snake.pop();
}

// Check collision with walls or self
function checkCollision() {
    if (isInvincible) return false;
    
    const head = snake[0];
    
    // Wall collision
    if (head.x < 0 || head.x >= GRID_SIZE || head.y < 0 || head.y >= GRID_SIZE) {
        return true;
    }
    
    // Self collision
    for (let i = 1; i < snake.length; i++) {
        if (head.x === snake[i].x && head.y === snake[i].y) {
            return true;
        }
    }
    
    return false;
}

// Check food collision
function checkFoodCollision() {
    return snake[0].x === food.x && snake[0].y === food.y;
}

// Eat food
function eatFood() {
    score += (10 * scoreMultiplier);
    foodEaten++;
    updateScore();
    updateStats();
    
    // Add segment to snake
    const tail = snake[snake.length - 1];
    snake.push({ ...tail });
    
    // Increase speed slightly
    const speedInc = DIFFICULTY_SETTINGS[difficulty].speedIncrement;
    speed = Math.max(50, speed - speedInc);
    
    generateFood();
    
    // Chance to spawn power-up
    if (!powerUp && Math.random() < DIFFICULTY_SETTINGS[difficulty].powerUpChance) {
        generatePowerUp();
    }
}

// Generate food
function generateFood() {
    do {
        food = {
            x: Math.floor(Math.random() * GRID_SIZE),
            y: Math.floor(Math.random() * GRID_SIZE)
        };
    } while (isFoodOnSnake());
}

// Check if food is on snake
function isFoodOnSnake() {
    return snake.some(segment => segment.x === food.x && segment.y === food.y);
}

// Generate power-up
function generatePowerUp() {
    const powerUpTypes = Object.keys(POWER_UPS);
    const randomType = powerUpTypes[Math.floor(Math.random() * powerUpTypes.length)];
    
    do {
        powerUp = {
            x: Math.floor(Math.random() * GRID_SIZE),
            y: Math.floor(Math.random() * GRID_SIZE),
            type: randomType
        };
    } while (isPowerUpOnSnake() || (powerUp.x === food.x && powerUp.y === food.y));
}

// Check if power-up is on snake
function isPowerUpOnSnake() {
    return snake.some(segment => segment.x === powerUp.x && segment.y === powerUp.y);
}

// Check power-up collision
function checkPowerUpCollision() {
    return snake[0].x === powerUp.x && snake[0].y === powerUp.y;
}

// Collect power-up
function collectPowerUp() {
    const type = powerUp.type;
    activePowerUp = type;
    
    // Clear previous power-up timeout
    if (powerUpTimeout) clearTimeout(powerUpTimeout);
    
    // Apply power-up effect
    switch(type) {
        case 'SPEED':
            // Speed boost handled in getCurrentSpeed()
            break;
        case 'SHIELD':
            isInvincible = true;
            break;
        case 'DOUBLE':
            scoreMultiplier = 2;
            break;
        case 'MAGNET':
            // Magnet effect handled in game loop
            break;
    }
    
    // Show active power-up
    showActivePowerUp(type);
    
    // Set timeout to deactivate
    powerUpTimeout = setTimeout(() => {
        deactivatePowerUp();
    }, POWER_UPS[type].duration);
    
    powerUp = null;
}

// Deactivate power-up
function deactivatePowerUp() {
    isInvincible = false;
    scoreMultiplier = 1;
    activePowerUp = null;
    removeActivePowerUpDisplay();
}

// Show active power-up display
function showActivePowerUp(type) {
    removeActivePowerUpDisplay();
    
    const powerUpInfo = POWER_UPS[type];
    const div = document.createElement('div');
    div.className = 'active-powerup';
    div.id = 'activePowerUpDisplay';
    div.innerHTML = `
        <span class="power-icon">${powerUpInfo.icon}</span>
        <div class="powerup-text">
            <span class="powerup-name">${powerUpInfo.name}</span>
            <span class="powerup-time">${powerUpInfo.duration / 1000}s</span>
        </div>
    `;
    document.body.appendChild(div);
}

// Remove active power-up display
function removeActivePowerUpDisplay() {
    const display = document.getElementById('activePowerUpDisplay');
    if (display) display.remove();
}

// Get current speed (considering power-ups)
function getCurrentSpeed() {
    if (activePowerUp === 'SPEED') {
        return speed * 0.6; // 40% faster
    }
    return speed;
}

// Check magnet effect
function checkMagnetEffect() {
    const head = snake[0];
    const distance = Math.abs(head.x - food.x) + Math.abs(head.y - food.y);
    
    // Auto-collect if within 3 cells
    if (distance <= 3) {
        food.x = head.x;
        food.y = head.y;
    }
}

// Draw everything
function draw() {
    // Clear canvas
    ctx.fillStyle = '#f8f9fa';
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    
    // Draw grid
    drawGrid();
    
    // Draw food
    drawFood();
    
    // Draw power-up
    if (powerUp) {
        drawPowerUp();
    }
    
    // Draw snake
    drawSnake();
}

// Draw grid
function drawGrid() {
    ctx.strokeStyle = '#e9ecef';
    ctx.lineWidth = 1;
    
    for (let i = 0; i <= GRID_SIZE; i++) {
        // Vertical lines
        ctx.beginPath();
        ctx.moveTo(i * CELL_SIZE, 0);
        ctx.lineTo(i * CELL_SIZE, CANVAS_SIZE);
        ctx.stroke();
        
        // Horizontal lines
        ctx.beginPath();
        ctx.moveTo(0, i * CELL_SIZE);
        ctx.lineTo(CANVAS_SIZE, i * CELL_SIZE);
        ctx.stroke();
    }
}

// Draw snake
function drawSnake() {
    snake.forEach((segment, index) => {
        const gradient = ctx.createLinearGradient(
            segment.x * CELL_SIZE,
            segment.y * CELL_SIZE,
            segment.x * CELL_SIZE + CELL_SIZE,
            segment.y * CELL_SIZE + CELL_SIZE
        );
        
        if (index === 0) {
            // Head - change color if shield is active
            if (isInvincible) {
                gradient.addColorStop(0, '#6bcf7f');
                gradient.addColorStop(1, '#42b883');
            } else {
                gradient.addColorStop(0, '#667eea');
                gradient.addColorStop(1, '#764ba2');
            }
        } else {
            // Body
            if (isInvincible) {
                gradient.addColorStop(0, '#7dd98f');
                gradient.addColorStop(1, '#5cc999');
            } else {
                gradient.addColorStop(0, '#7c8fef');
                gradient.addColorStop(1, '#8c61b5');
            }
        }
        
        ctx.fillStyle = gradient;
        ctx.fillRect(
            segment.x * CELL_SIZE + 1,
            segment.y * CELL_SIZE + 1,
            CELL_SIZE - 2,
            CELL_SIZE - 2
        );
        
        // Add shine effect on head
        if (index === 0) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
            ctx.fillRect(
                segment.x * CELL_SIZE + 2,
                segment.y * CELL_SIZE + 2,
                CELL_SIZE / 2,
                CELL_SIZE / 2
            );
        }
    });
}

// Draw food
function drawFood() {
    const gradient = ctx.createRadialGradient(
        food.x * CELL_SIZE + CELL_SIZE / 2,
        food.y * CELL_SIZE + CELL_SIZE / 2,
        2,
        food.x * CELL_SIZE + CELL_SIZE / 2,
        food.y * CELL_SIZE + CELL_SIZE / 2,
        CELL_SIZE / 2
    );
    
    gradient.addColorStop(0, '#ff6b6b');
    gradient.addColorStop(1, '#ee5a6f');
    
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(
        food.x * CELL_SIZE + CELL_SIZE / 2,
        food.y * CELL_SIZE + CELL_SIZE / 2,
        CELL_SIZE / 2 - 2,
        0,
        Math.PI * 2
    );
    ctx.fill();
    
    // Add shine
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.beginPath();
    ctx.arc(
        food.x * CELL_SIZE + CELL_SIZE / 3,
        food.y * CELL_SIZE + CELL_SIZE / 3,
        CELL_SIZE / 6,
        0,
        Math.PI * 2
    );
    ctx.fill();
}

// Draw power-up
function drawPowerUp() {
    const powerUpInfo = POWER_UPS[powerUp.type];
    
    // Draw background circle
    const gradient = ctx.createRadialGradient(
        powerUp.x * CELL_SIZE + CELL_SIZE / 2,
        powerUp.y * CELL_SIZE + CELL_SIZE / 2,
        2,
        powerUp.x * CELL_SIZE + CELL_SIZE / 2,
        powerUp.y * CELL_SIZE + CELL_SIZE / 2,
        CELL_SIZE / 2
    );
    
    gradient.addColorStop(0, powerUpInfo.color);
    gradient.addColorStop(1, powerUpInfo.color + '99');
    
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(
        powerUp.x * CELL_SIZE + CELL_SIZE / 2,
        powerUp.y * CELL_SIZE + CELL_SIZE / 2,
        CELL_SIZE / 2 - 2,
        0,
        Math.PI * 2
    );
    ctx.fill();
    
    // Draw icon
    ctx.font = `${CELL_SIZE - 8}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
        powerUpInfo.icon,
        powerUp.x * CELL_SIZE + CELL_SIZE / 2,
        powerUp.y * CELL_SIZE + CELL_SIZE / 2
    );
}

// Handle keyboard input
function handleKeyPress(e) {
    const key = e.key.toLowerCase();
    
    // Prevent default scroll behavior for arrow keys
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
        e.preventDefault();
    }
    
    // Pause/Resume with Space or P key
    if (key === ' ' || key === 'p') {
        e.preventDefault();
        togglePause();
        return;
    }
    
    // Don't process direction changes if paused
    if (isPaused) return;
    
    switch(key) {
        case 'arrowup':
        case 'w':
            handleDirectionChange('up');
            break;
        case 'arrowdown':
        case 's':
            handleDirectionChange('down');
            break;
        case 'arrowleft':
        case 'a':
            handleDirectionChange('left');
            break;
        case 'arrowright':
        case 'd':
            handleDirectionChange('right');
            break;
    }
}

// Handle direction change
function handleDirectionChange(dir) {
    switch(dir) {
        case 'up':
            if (direction.y === 0) nextDirection = { x: 0, y: -1 };
            break;
        case 'down':
            if (direction.y === 0) nextDirection = { x: 0, y: 1 };
            break;
        case 'left':
            if (direction.x === 0) nextDirection = { x: -1, y: 0 };
            break;
        case 'right':
            if (direction.x === 0) nextDirection = { x: 1, y: 0 };
            break;
    }
}

// Update score display
function updateScore() {
    document.getElementById('score').textContent = score;
    
    if (score > highScore) {
        highScore = score;
        localStorage.setItem('snakeHighScore', highScore);
        document.getElementById('highScore').textContent = highScore;
    }
}

// Game over
function gameOver() {
    gameRunning = false;
    isPaused = false;
    if (gameTimeInterval) clearInterval(gameTimeInterval);
    document.getElementById('pauseBtn').classList.add('hidden');
    document.getElementById('finalScore').textContent = score;
    document.getElementById('gameOver').classList.remove('hidden');
}

// Restart game
function restartGame() {
    document.getElementById('gameOver').classList.add('hidden');
    startGame();
}

// Toggle pause
function togglePause() {
    if (!gameRunning) return;
    
    isPaused = !isPaused;
    const pauseBtn = document.getElementById('pauseBtn');
    const pauseIcon = pauseBtn.querySelector('.pause-icon');
    const pauseText = pauseBtn.querySelector('.pause-text');
    
    if (isPaused) {
        pauseBtn.classList.add('paused');
        pauseIcon.textContent = '▶️';
        pauseText.textContent = 'Resume';
        if (gameTimeInterval) clearInterval(gameTimeInterval);
    } else {
        pauseBtn.classList.remove('paused');
        pauseIcon.textContent = '⏸️';
        pauseText.textContent = 'Pause';
        startGameTimer();
        gameLoop();
    }
}

// Update stats display
function updateStats() {
    document.getElementById('snakeLength').textContent = snake.length;
    document.getElementById('foodEaten').textContent = foodEaten;
    
    // Update speed display
    let speedText = 'Slow';
    if (speed < 80) speedText = 'Very Fast';
    else if (speed < 100) speedText = 'Fast';
    else if (speed < 130) speedText = 'Medium';
    document.getElementById('currentSpeed').textContent = speedText;
}

// Start game timer
function startGameTimer() {
    if (gameTimeInterval) clearInterval(gameTimeInterval);
    gameTimeInterval = setInterval(() => {
        if (!isPaused && gameRunning) {
            const elapsed = Math.floor((Date.now() - gameStartTime) / 1000);
            const minutes = Math.floor(elapsed / 60);
            const seconds = elapsed % 60;
            document.getElementById('gameTime').textContent = 
                `${minutes}:${seconds.toString().padStart(2, '0')}`;
        }
    }, 1000);
}

// Initialize when page loads
window.addEventListener('load', init);
