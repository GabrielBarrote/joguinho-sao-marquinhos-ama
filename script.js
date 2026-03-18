// Global State
let numPlayers = 3;
let players = [];
let currentPlayerIndex = 0;
let gameState = 'home'; // home, setup, game, victory
const totalCells = 30;
let currentDiceRoll = 1;
let currentCardLevel = '';

// Icons for the organic board
const cellIcons = ['🌳', '♻️', '💧', '⚡'];

// Constants
const playerColors = [
    { bg: '#E74C3C', border: '#C0392B', name: 'Jogador 1' },
    { bg: '#3498DB', border: '#2980B9', name: 'Jogador 2' },
    { bg: '#9B59B6', border: '#8E44AD', name: 'Jogador 3' },
    { bg: '#E67E22', border: '#D35400', name: 'Jogador 4' }
];

// Elements
const screens = document.querySelectorAll('.screen');
const playerBtns = document.querySelectorAll('.player-btn');
const boardEl = document.getElementById('board');
const historyList = document.getElementById('history-list');
const diceEl = document.getElementById('dice');
const btnRollDice = document.getElementById('btn-roll-dice');
const cardActionEl = document.getElementById('card-action');
const questionCorrectEl = document.getElementById('question-correct');
const questionBonusEl = document.getElementById('question-bonus');
const currentPlayerIndicatorEl = document.getElementById('current-player-indicator');
const navBar = document.getElementById('navbar');

// Audio setup
let audioCtx;
function playSound(type) {
    try {
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx.state === 'suspended') audioCtx.resume();
        const osc = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        osc.connect(gainNode);
        gainNode.connect(audioCtx.destination);

        if (type === 'roll') {
            osc.frequency.setValueAtTime(200, audioCtx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(800, audioCtx.currentTime + 0.1);
            osc.type = 'sine';
            gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);
            osc.start();
            osc.stop(audioCtx.currentTime + 0.1);
        } else if (type === 'success') {
            osc.frequency.setValueAtTime(400, audioCtx.currentTime);
            osc.frequency.setValueAtTime(600, audioCtx.currentTime + 0.1);
            osc.type = 'triangle';
            gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
            osc.start();
            osc.stop(audioCtx.currentTime + 0.3);
        } else if (type === 'fail') {
            osc.frequency.setValueAtTime(300, audioCtx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(100, audioCtx.currentTime + 0.3);
            osc.type = 'sawtooth';
            gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
            osc.start();
            osc.stop(audioCtx.currentTime + 0.3);
        }
    } catch(e) { console.log('Audio error'); }
}

// Navigation
function showScreen(screenId) {
    screens.forEach(s => s.classList.remove('active'));
    document.getElementById(`screen-${screenId}`).classList.add('active');
    gameState = screenId;
    
    if(screenId === 'home') {
        navBar.style.display = 'block';
    } else {
        navBar.style.display = 'none';
    }
}

// Triggers for playing the game from Home
document.querySelectorAll('.btn-play-trigger').forEach(btn => {
    btn.addEventListener('click', () => {
        playSound('success');
        showScreen('setup');
    });
});

document.getElementById('btn-back-home').addEventListener('click', () => {
    playSound('fail');
    showScreen('home');
});

document.getElementById('btn-quit').addEventListener('click', () => {
    if(confirm('Tem certeza que deseja sair do jogo em andamento?')) {
        showScreen('home');
    }
});

document.getElementById('btn-victory-home').addEventListener('click', () => {
    playSound('success');
    showScreen('home');
});

document.getElementById('btn-play-again').addEventListener('click', () => {
    showScreen('setup');
    playSound('success');
});

// Setup Mechanics
playerBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
        playerBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        numPlayers = parseInt(btn.dataset.players);
        playSound('roll');
    });
});

document.getElementById('btn-start-game').addEventListener('click', () => {
    startGame();
    showScreen('game');
    playSound('success');
    
    // Auto-scroll board area to top/start
    setTimeout(() => {
        const boardArea = document.querySelector('.board-area');
        if(boardArea) boardArea.scrollTop = 0;
    }, 100);
});

function startGame() {
    players = [];
    let initialPlayers = [];
    for (let i = 0; i < numPlayers; i++) {
        initialPlayers.push({
            id: i,
            name: `${playerColors[i].name}`,
            bg: playerColors[i].bg,
            border: playerColors[i].border,
            position: 1
        });
    }
    
    players = initialPlayers.sort(() => Math.random() - 0.5);
    currentPlayerIndex = 0;
    historyList.innerHTML = '';
    
    let orderNames = players.map(p => p.name).join(' ➔ ');
    addHistoryLog(`Trilha iniciada! Ordem: <br><strong>${orderNames}</strong>`, 'info');

    generateBoard();
    updateBoard();
    updateTurnUI();
    
    setTimeout(() => {
        showTurnOverlay(players[currentPlayerIndex].name);
    }, 500);
}

function generateBoard() {
    boardEl.innerHTML = '';
    for (let i = 1; i <= totalCells; i++) {
        const cell = document.createElement('div');
        cell.className = 'cell';
        cell.id = `cell-${i}`;
        
        let innerHTML = '';

        if (i === 1) {
            cell.classList.add('start');
            innerHTML = `<div class="cell-icon">🏁</div><div class="cell-num">Início</div>`;
        } else if (i === totalCells) {
            cell.classList.add('end');
            innerHTML = `<div class="cell-icon">🏁</div><div class="cell-num">Fim</div>`;
        } else {
            let icon = cellIcons[(i-2) % cellIcons.length];
            innerHTML = `<div class="cell-icon">${icon}</div><div class="cell-num">${i}</div>`;
        }
        
        cell.innerHTML = innerHTML;
        
        // Zig-zag path logic
        let zeroIndexed = i - 1;
        let row = Math.floor(zeroIndexed / 6);
        let col = zeroIndexed % 6;
        let displayCol = (row % 2 === 0) ? (col + 1) : (6 - col);
        let displayRow = row + 1;
        cell.style.gridColumn = displayCol;
        cell.style.gridRow = displayRow;
        
        const piecesContainer = document.createElement('div');
        piecesContainer.className = 'pieces-container';
        cell.appendChild(piecesContainer);
        
        boardEl.appendChild(cell);
    }
}

function updateBoard() {
    document.querySelectorAll('.pieces-container').forEach(c => c.innerHTML = '');
    
    players.forEach((p, index) => {
        const cellId = `cell-${Math.min(p.position, totalCells)}`;
        const container = document.querySelector(`#${cellId} .pieces-container`);
        if (container) {
            const piece = document.createElement('div');
            piece.className = 'piece';
            if (index === currentPlayerIndex) piece.classList.add('active-piece');
            piece.style.backgroundColor = p.bg;
            piece.style.borderColor = p.border;
            piece.title = p.name;
            container.appendChild(piece);
        }
    });

    // Removed auto-scroll since layout is fixed grid
}

function updateTurnUI() {
    const cp = players[currentPlayerIndex];
    currentPlayerIndicatorEl.innerHTML = `
        <div class="player-dot" style="background-color: ${cp.bg}"></div>
        <span>Vez: <strong>${cp.name}</strong></span>
    `;
    
    btnRollDice.disabled = false;
    cardActionEl.classList.add('hidden');
    questionCorrectEl.classList.remove('hidden');
    questionBonusEl.classList.add('hidden');
    diceEl.innerText = '🎲';
    diceEl.classList.remove('rolling');
}

function addHistoryLog(msg, type = 'normal') {
    const item = document.createElement('div');
    item.className = 'history-item';
    
    if (type === 'info') item.style.borderLeftColor = 'var(--text-muted)';
    else if (type === 'success') item.style.borderLeftColor = 'var(--green-main)';
    else if (type === 'fail') item.style.borderLeftColor = 'var(--red-alert)';
    else {
        const cp = players[currentPlayerIndex];
        item.style.borderLeftColor = cp.bg;
    }
    
    item.innerHTML = msg;
    historyList.prepend(item);
}


// Dice Rolls
btnRollDice.addEventListener('click', () => {
    btnRollDice.disabled = true;
    diceEl.classList.add('rolling');
    
    let rolls = 0;
    const rollInterval = setInterval(() => {
        diceEl.innerText = Math.floor(Math.random() * 6) + 1;
        playSound('roll');
        rolls++;
        if (rolls > 12) {
            clearInterval(rollInterval);
            finishRoll();
        }
    }, 80);
});

function finishRoll() {
    diceEl.classList.remove('rolling');
    currentDiceRoll = Math.floor(Math.random() * 6) + 1;
    diceEl.innerText = currentDiceRoll;
    
    if (currentDiceRoll <= 2) currentCardLevel = 'Fácil';
    else if (currentDiceRoll <= 4) currentCardLevel = 'Média';
    else currentCardLevel = 'Difícil';
    
    document.getElementById('card-category').innerText = currentCardLevel;
    cardActionEl.classList.remove('hidden');
    
    addHistoryLog(`<strong>${players[currentPlayerIndex].name}</strong> tirou ${currentDiceRoll} (Carta ${currentCardLevel}).`);
}

// Question Mechanics
document.getElementById('btn-ans-yes').addEventListener('click', () => {
    playSound('success');
    questionCorrectEl.classList.add('hidden');
    questionBonusEl.classList.remove('hidden');
});

document.getElementById('btn-ans-no').addEventListener('click', () => {
    playSound('fail');
    addHistoryLog(`Decisão incorreta. Permanece na casa.`, 'fail');
    endTurn();
});

document.getElementById('btn-bonus-yes').addEventListener('click', () => {
    playSound('success');
    processAdvance(true);
});

document.getElementById('btn-bonus-no').addEventListener('click', () => {
    playSound('success');
    processAdvance(false);
});

async function processAdvance(bonus) {
    let spaces = 0;
    if (currentCardLevel === 'Fácil') spaces = 1;
    else if (currentCardLevel === 'Média') spaces = 2;
    else if (currentCardLevel === 'Difícil') spaces = 3;
    
    let bonusSpaces = bonus ? 2 : 0;
    let totalSpaces = spaces + bonusSpaces;
    
    const cp = players[currentPlayerIndex];
    let startPos = cp.position;
    let endPos = Math.min(startPos + totalSpaces, totalCells);
    
    let bonusMsg = bonus ? ` (+2 de bônus intelectual)` : '';
    addHistoryLog(`Avançou ${totalSpaces} casas ambientais${bonusMsg}.`, 'success');
    
    cardActionEl.classList.add('hidden'); // Disable UI
    
    // Animate walking
    for (let pos = startPos + 1; pos <= endPos; pos++) {
        cp.position = pos;
        updateBoard();
        playSound('success');
        await new Promise(resolve => setTimeout(resolve, 400));
    }
    
    if (cp.position >= totalCells) {
        triggerVictory(cp);
    } else {
        endTurn();
    }
}

function endTurn() {
    cardActionEl.classList.add('hidden');
    setTimeout(() => {
        currentPlayerIndex = (currentPlayerIndex + 1) % numPlayers;
        updateTurnUI();
        updateBoard();
        showTurnOverlay(players[currentPlayerIndex].name);
    }, 1500);
}

function showTurnOverlay(playerName) {
    const overlay = document.getElementById('turn-overlay');
    const text = document.getElementById('turn-text');
    
    text.innerHTML = `VEZ DO <br><span style="color:var(--yellow-main)">${playerName.toUpperCase()}</span>`;
    overlay.classList.remove('hidden');
    
    void overlay.offsetWidth; // trigger reflow
    overlay.classList.add('show');
    
    setTimeout(() => {
        overlay.classList.remove('show');
        setTimeout(() => overlay.classList.add('hidden'), 500);
    }, 2000);
}

// Confetti System
function startConfetti() {
    const container = document.getElementById('confetti-container');
    container.innerHTML = '';
    const colors = ['#2ECC71', '#F1C40F', '#E74C3C', '#3498DB', '#9B59B6', '#12CC66'];
    
    for(let i = 0; i < 120; i++) {
        let conf = document.createElement('div');
        conf.className = 'confetti-piece';
        conf.style.left = (Math.random() * 100) + 'vw';
        conf.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
        conf.style.animationDuration = (Math.random() * 3 + 2) + 's';
        conf.style.animationDelay = (Math.random() * 2) + 's';
        
        // Randomize shape (circles and squares)
        if(Math.random() > 0.5) conf.style.borderRadius = '50%';
        
        container.appendChild(conf);
    }
}

function triggerVictory(winner) {
    playSound('success');
    setTimeout(() => playSound('success'), 300);
    setTimeout(() => playSound('success'), 600);
    
    document.getElementById('winner-name').innerText = `${winner.name} Venceu!`;
    const avatar = document.getElementById('winner-avatar');
    avatar.style.backgroundColor = winner.bg;
    avatar.style.borderColor = winner.border;
    
    const numMatch = winner.name.match(/\d+/);
    avatar.innerText = numMatch ? `P${numMatch[0]}` : winner.name.charAt(0);
    
    addHistoryLog(`🏆 <strong>${winner.name}</strong> chegou à casa final e venceu a jornada sustentável!`, 'info');
    
    setTimeout(() => {
        showScreen('victory');
        startConfetti();
    }, 1200); 
}

// Init Navigation Logic
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const targetId = this.getAttribute('href').substring(1);
        const targetEl = document.getElementById(targetId);
        if(targetEl) {
            document.querySelector('.scrollable-page').scrollTo({
                top: targetEl.offsetTop - 70, // header offset
                behavior: 'smooth'
            });
        }
    });
});

showScreen('home');
