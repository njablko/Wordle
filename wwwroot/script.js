const DEV_FALLBACK_WORD = "KOT";

let currentLength = 3;
const totalRows = 6;

const LETTER_REGEX = /^[A-ZĄĆĘŁŃÓŚŹŻ]$/;
const POLISH_REGEX = /^[ĄĆĘŁŃÓŚŹŻ]$/;

let currentRow = 0;
let currentCol = 0;
let gameOver = false;
let guessedWordGrid = [];

// Reset planszy

function initGridState() {
    currentRow = 0;
    currentCol = 0;
    gameOver = false;
    guessedWordGrid = Array(totalRows).fill().map(() => Array(currentLength).fill(''));
}

function isGameScreenVisible() {
    return !document.getElementById('game').classList.contains('hidden');
}

// Przelaczanie ekranow

function startGame() {
    document.getElementById('menu').classList.add('hidden');
    document.getElementById('game').classList.remove('hidden');
    sessionStorage.setItem('screen', 'game');
    createBoard();
}

function showMenu() {
    document.getElementById('menu').classList.remove('hidden');
    document.getElementById('game').classList.add('hidden');
    sessionStorage.setItem('screen', 'menu');
    document.documentElement.classList.remove('in-game');
}

// Plansza

function createBoard() {
    initGridState();

    const board = document.getElementById('board');
    board.innerHTML = '';

    board.style.display = 'grid';
    board.style.gridTemplateColumns = `repeat(${currentLength}, 62px)`;
    board.style.gap = '8px';
    board.style.justifyContent = 'center';

    for (let i = 0; i < totalRows * currentLength; i++) {
        const tile = document.createElement('div');
        tile.classList.add('tile');
        board.appendChild(tile);
    }
}

// Odswiezanie kafelkow

function updateBoardUI() {
    const tiles = document.querySelectorAll('.board .tile');
    let index = 0;
    for (let r = 0; r < totalRows; r++) {
        for (let c = 0; c < currentLength; c++) {
            tiles[index].innerText = guessedWordGrid[r][c] || '';
            index++;
        }
    }
}

// Tymczasowe sprawdzenie proby (do podmiany na fetch() do backendu)
async function evaluateGuess(guess) {
    try {
        const response = await fetch('/api/game/check', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                guess: guess
            })
        });

        if (!response.ok) {
            const error = await response.json();
            alert(error.message || 'Wystąpił błąd!');
            return null;
        }

        const result = await response.json();

        return result;

    } catch (error) {
        console.error('Błąd komunikacji z backendem:', error);
        alert('Nie udało się połączyć z serwerem.');
        return null;
    }
}

// Wpisywanie liter

async function handleInput(key) {
    if (gameOver) return;

    key = key.normalize('NFC');

    if (key === 'BACKSPACE') {
        if (currentCol > 0) {
            currentCol--;
            guessedWordGrid[currentRow][currentCol] = '';
            updateBoardUI();
        }
        return;
    }

    if (key === 'ENTER') {
        if (currentCol < currentLength) {
            alert("Za mało liter!");
            return;
        }

        const userWord = guessedWordGrid[currentRow].join('');
        const result = await evaluateGuess(userWord);

        if (result === null) return;

        if (result.isWin) {
            gameOver = true;
            alert("Brawo! Zgadłeś słowo!");
        } else if (currentRow < totalRows - 1) {
            currentRow++;
            currentCol = 0;
        } else {
            gameOver = true;
            alert("Nie pykło ci");
        }
        return;
    }

    if (LETTER_REGEX.test(key)) {
        if (currentCol < currentLength) {
            guessedWordGrid[currentRow][currentCol] = key;
            currentCol++;
            updateBoardUI();
        }
    }
}

// Przyciski, ktorych jeszcze nie ma

function changeLength(direction) {
    // zmiana dlugosci slowa (pozniej)
}

function showResults() {
    // ekran wynikow (pozniej)
}

// Klawiatura fizyczna

document.addEventListener('keydown', (e) => {
    if (!isGameScreenVisible()) return;

    const letter = e.key.normalize('NFC').toUpperCase();
    const isAltGr = e.getModifierState && e.getModifierState('AltGraph');
    const isPolishChar = POLISH_REGEX.test(letter);

    // Blokuj skroty (Ctrl+C itd.), ale przepusc AltGr / polskie znaki
    if (e.metaKey) return;
    if ((e.ctrlKey || e.altKey) && !isAltGr && !isPolishChar) return;

    if (e.key === 'Enter') {
        e.preventDefault();
        handleInput('ENTER');
    } else if (e.key === 'Backspace') {
        handleInput('BACKSPACE');
    } else if (e.key.length === 1 && LETTER_REGEX.test(letter)) {
        handleInput(letter);
    }
});

// Myszka / dotyk (klawiatura na ekranie)

document.addEventListener('click', (e) => {
    const keyEl = e.target.closest('.key');
    if (keyEl) {
        handleInput(keyEl.getAttribute('data-key'));
        keyEl.blur();
    }
});

initGridState();

// Po odswiezeniu wroc na ekran, na ktorym byles
if (sessionStorage.getItem('screen') === 'game') {
    startGame();
}