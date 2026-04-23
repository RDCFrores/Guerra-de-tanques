const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const levelDisp = document.getElementById("levelDisplay");
const livesDisp = document.getElementById("livesDisplay");
const enemyLabel = document.getElementById("enemyLabel");
const enemyValue = document.getElementById("enemyValue");
const highScoreDisp = document.getElementById("highScoreDisplay");
const overlay = document.getElementById("overlay");

// Referencias de Audio
const sndLaser = document.getElementById("sndLaser");
const sndExplosion = document.getElementById("sndExplosion");
const sndGameOver = document.getElementById("sndGameOver");

const gridSize = 20;
const totalBlocks = canvas.width / gridSize;
const colorEnemy = "#2c351a";
const colorPlayer = "#2e5a88";
const colorBoss = "#6d1d1d";

let gameState = 'START';
let currentLevel = 1;
let lives = 3;
let enemiesRemaining = 0;
let bossActive = false;
let player = { x: 10, y: 18, dir: 'up' };
let enemies = [];
let bullets = [];

let highScore = localStorage.getItem("tankHighScore") || 1;
highScoreDisp.innerText = highScore;

// Función para reproducir sonidos sin retraso
function playSound(audio) {
    audio.currentTime = 0;
    audio.play();
}

function drawBlock(x, y, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x) * gridSize + 1, Math.floor(y) * gridSize + 1, gridSize - 2, gridSize - 2);
}

function drawTank(t, color) {
    const {x, y, dir, isBoss} = t;
    if (isBoss) {
        drawBlock(x, y, color); 
        drawBlock(x-1, y-1, color); drawBlock(x+1, y-1, color);
        drawBlock(x-1, y+1, color); drawBlock(x+1, y+1, color);
        drawBlock(x-2, y, color);   drawBlock(x+2, y, color);
        drawBlock(x, y+1, color);   drawBlock(x-1, y+2, color); drawBlock(x+1, y+2, color);
    } else {
        drawBlock(x, y, color);
        if (dir === 'up') {
            drawBlock(x, y-1, color); drawBlock(x-1, y, color); drawBlock(x+1, y, color);
            drawBlock(x-1, y+1, color); drawBlock(x+1, y+1, color);
        } else if (dir === 'down') {
            drawBlock(x, y+1, color); drawBlock(x-1, y, color); drawBlock(x+1, y, color);
            drawBlock(x-1, y-1, color); drawBlock(x+1, y-1, color);
        } else if (dir === 'left') {
            drawBlock(x-1, y, color); drawBlock(x, y-1, color); drawBlock(x, y+1, color);
            drawBlock(x+1, y-1, color); drawBlock(x+1, y+1, color);
        } else if (dir === 'right') {
            drawBlock(x+1, y, color); drawBlock(x, y-1, color); drawBlock(x, y+1, color);
            drawBlock(x-1, y-1, color); drawBlock(x-1, y+1, color);
        }
    }
}

function initLevel() {
    enemiesRemaining = 7 + currentLevel;
    bossActive = false;
    enemies = [];
    bullets = [];
    enemyLabel.innerText = "ENEMIGOS";
    for(let i=0; i<4; i++) spawnEnemy();
    updateUI();
}

function spawnEnemy() {
    if (enemiesRemaining > 0 && enemies.length < 4 && !bossActive) {
        enemies.push({ x: Math.floor(Math.random()*(totalBlocks-2))+1, y: 2, dir: 'down', hp: 1, isBoss: false });
    }
}

function spawnBoss() {
    bossActive = true;
    enemies = []; 
    enemyLabel.innerText = "JEFE HP";
    enemies.push({ x: 10, y: 3, dir: 'right', hp: 5 + (currentLevel * 2), isBoss: true });
    updateUI();
}

function updateUI() {
    levelDisp.innerText = currentLevel;
    livesDisp.innerText = lives;
    if (bossActive && enemies[0]) {
        enemyValue.innerText = enemies[0].hp;
    } else {
        enemyValue.innerText = enemiesRemaining;
    }
}

function update() {
    if (gameState !== 'PLAYING') return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawTank(player, colorPlayer);

    for (let i = bullets.length - 1; i >= 0; i--) {
        let b = bullets[i];
        b.dir === 'up' ? b.y-- : b.dir === 'down' ? b.y++ : b.dir === 'left' ? b.x-- : b.x++;
        drawBlock(b.x, b.y, colorEnemy);

        if (b.x < 0 || b.x >= totalBlocks || b.y < 0 || b.y >= totalBlocks) {
            bullets.splice(i, 1); continue;
        }

        // IMPACTO AL JUGADOR
        if (b.owner === 'enemy' && Math.floor(b.x) === player.x && Math.floor(b.y) === player.y) {
            bullets.splice(i, 1);
            lives--;
            updateUI();
            if (lives <= 0) {
                gameState = 'GAMEOVER';
                playSound(sndGameOver); // SONIDO GAME OVER
                overlay.innerHTML = "GAME OVER<br><br>Presiona Espacio<br>para reintentar";
                overlay.style.display = "flex";
            } else {
                playSound(sndExplosion); // SONIDO EXPLOSIÓN (jugador herido)
            }
            return;
        }

        // IMPACTO DEL JUGADOR A ENEMIGOS
        if (b.owner === 'player') {
            enemies.forEach((en, ei) => {
                let hitBoss = en.isBoss && Math.abs(b.x - en.x) <= 1 && Math.abs(b.y - en.y) <= 1;
                let hitNormal = !en.isBoss && b.x === en.x && b.y === en.y;

                if (hitBoss || hitNormal) {
                    en.hp--;
                    bullets.splice(i, 1);
                    playSound(sndExplosion); // SONIDO EXPLOSIÓN (enemigo impactado)
                    if (en.isBoss) updateUI();
                    if (en.hp <= 0) {
                        enemies.splice(ei, 1);
                        if (!en.isBoss) {
                            enemiesRemaining--;
                            updateUI();
                            if (enemiesRemaining <= 0) spawnBoss();
                            else spawnEnemy();
                        } else {
                            currentLevel++;
                            if(currentLevel > highScore) localStorage.setItem("tankHighScore", currentLevel);
                            initLevel();
                        }
                    }
                }
            });
        }
    }

    enemies.forEach(en => {
        drawTank(en, en.isBoss ? colorBoss : colorEnemy);
        if (en.isBoss) {
            if (en.dir === 'right') en.x += 0.5; else en.x -= 0.5;
            if (en.x >= totalBlocks - 3) en.dir = 'left';
            if (en.x <= 2) en.dir = 'right';
            if (Math.random() < 0.15) bullets.push({x: Math.floor(en.x), y: en.y + 2, dir: 'down', owner: 'enemy'});
        } else {
            if (Math.random() < 0.05) {
                const dirs = ['up', 'down', 'left', 'right'];
                en.dir = dirs[Math.floor(Math.random() * dirs.length)];
            }
            if (Math.random() < 0.08) bullets.push({x: en.x, y: en.y, dir: en.dir, owner: 'enemy'});
            let nX = en.x, nY = en.y;
            if (en.dir === 'up') nY--; else if (en.dir === 'down') nY++; else if (en.dir === 'left') nX--; else if (en.dir === 'right') nX++;
            if (nX >= 1 && nX < totalBlocks - 1 && nY >= 1 && nY < totalBlocks - 1) { en.x = nX; en.y = nY; }
        }
    });
}

window.addEventListener("keydown", e => {
    if (e.key === " ") {
        if (gameState !== 'PLAYING') {
            lives = 3; currentLevel = 1; initLevel();
            gameState = 'PLAYING'; overlay.style.display = "none";
        } else if (bullets.filter(b => b.owner === 'player').length < 2) {
            bullets.push({x: player.x, y: player.y, dir: player.dir, owner: 'player'});
            playSound(sndLaser); // SONIDO LÁSER
        }
    }
    if (gameState === 'PLAYING') {
        let nX = player.x, nY = player.y;
        if (e.key === "ArrowUp") { nY--; player.dir = 'up'; }
        else if (e.key === "ArrowDown") { nY++; player.dir = 'down'; }
        else if (e.key === "ArrowLeft") { nX--; player.dir = 'left'; }
        else if (e.key === "ArrowRight") { nX++; player.dir = 'right'; }
        if (nX >= 1 && nX < totalBlocks - 1 && nY >= 1 && nY < totalBlocks - 1) { player.x = nX; player.y = nY; }
    }
});

setInterval(update, 150);