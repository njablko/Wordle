console.log("WORDLE JS ZOSTAŁ ZAŁADOWANY");
console.log("TEST NOWEGO KODU 123");
const DEV_FALLBACK_WORDS = {
    3: "KOT",
    4: "DOMY",
    5: "KWIAT",
    6: "DRZEWO",
    7: "SAMOLOT",
    8: "KOMPUTER"
};

const MIN_LENGTH = 3;
const MAX_LENGTH = 8;
const totalRows = 6;

const LETTER_REGEX = /^[A-ZĄĆĘŁŃÓŚŹŻ]$/;
const POLISH_REGEX = /^[ĄĆĘŁŃÓŚŹŻ]$/;

// Ustawienia użytkownika

const DEFAULT_SETTINGS = {
    theme: 'dark',
    sound: true,
    volume: 100
};

function getSettings() {
    try {
        const parsed = JSON.parse(localStorage.getItem('wordleSettings')) || {};
        return { ...DEFAULT_SETTINGS, ...parsed };
    } catch {
        return { ...DEFAULT_SETTINGS };
    }
}

let appSettings = getSettings();

function saveSettings() {
    localStorage.setItem('wordleSettings', JSON.stringify(appSettings));
}

function applySettingsToDOM() {
    const isLight = appSettings.theme === 'light';
    document.documentElement.classList.toggle('light-theme', isLight);

    const themeInput = document.getElementById('setting-theme');
    const themeName = document.getElementById('setting-theme-name');
    const themeDesc = document.getElementById('setting-theme-desc');
    const soundInput = document.getElementById('setting-sound');
    const volumeInput = document.getElementById('setting-volume');
    const volumeValue = document.getElementById('setting-volume-value');
    const volumeRow = document.getElementById('volume-setting-row');

    if (themeInput) themeInput.checked = isLight;
    if (themeName) {
        themeName.innerText = isLight ? 'Jasny motyw' : 'Ciemny motyw';
    }
    if (themeDesc) {
        themeDesc.innerText = isLight ? 'Przełącz na ciemny' : 'Przełącz na jasny';
    }
    if (soundInput) soundInput.checked = Boolean(appSettings.sound);

    const vol = Number.isFinite(Number(appSettings.volume)) ? Number(appSettings.volume) : 100;
    if (volumeInput) {
        volumeInput.value = vol;
        volumeInput.disabled = !appSettings.sound;
    }
    if (volumeValue) {
        volumeValue.innerText = `${vol}%`;
    }
    if (volumeRow) {
        volumeRow.classList.toggle('is-disabled', !appSettings.sound);
    }
}

// Efekty dźwiękowe (Web Audio API - bez zewnętrznych plików)

let audioCtx = null;

function playSound(type) {
    const volumeScale = (Number(appSettings.volume) || 0) / 100;
    if (!appSettings.sound || volumeScale <= 0) return;

    try {
        if (!audioCtx) {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            audioCtx = new AudioContext();
        }
        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }

        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);

        const now = audioCtx.currentTime;

        if (type === 'type') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(520, now);
            gain.gain.setValueAtTime(0.05 * volumeScale, now);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
            osc.start(now);
            osc.stop(now + 0.05);
        } else if (type === 'backspace') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(360, now);
            gain.gain.setValueAtTime(0.05 * volumeScale, now);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
            osc.start(now);
            osc.stop(now + 0.05);
        } else if (type === 'error') {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(160, now);
            gain.gain.setValueAtTime(0.06 * volumeScale, now);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
            osc.start(now);
            osc.stop(now + 0.16);
        } else if (type === 'win') {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(523.25, now);
            osc.frequency.setValueAtTime(659.25, now + 0.1);
            osc.frequency.setValueAtTime(783.99, now + 0.2);
            gain.gain.setValueAtTime(0.08 * volumeScale, now);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
            osc.start(now);
            osc.stop(now + 0.4);
        } else if (type === 'loss') {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(320, now);
            osc.frequency.setValueAtTime(240, now + 0.15);
            gain.gain.setValueAtTime(0.08 * volumeScale, now);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
            osc.start(now);
            osc.stop(now + 0.35);
        }
    } catch {
        // Ignoruj błędy audio na zablokowanych przeglądarkach
    }
}

// Zarządzanie oknem logowania

function openAuthModal() {
    document.getElementById('auth-modal').classList.remove('hidden');
}

function closeAuthModal() {
    document.getElementById('auth-modal').classList.add('hidden');
}

function getCurrentUser() {
    return null;
}

function setCurrentUser(_user) {}

function handleGoogleSignIn() {}

// Zarządzanie oknem ustawień

function openSettingsModal() {
    applySettingsToDOM();
    document.getElementById('settings-modal').classList.remove('hidden');
}

function closeSettingsModal() {
    document.getElementById('settings-modal').classList.add('hidden');
}

function toggleThemeSetting(isLight) {
    appSettings.theme = isLight ? 'light' : 'dark';
    saveSettings();
    applySettingsToDOM();
    playSound('type');
}

function toggleSoundSetting(isSoundEnabled) {
    appSettings.sound = isSoundEnabled;
    saveSettings();
    applySettingsToDOM();
    if (isSoundEnabled) playSound('type');
}

let volumePreviewTimeout = null;

function changeVolumeSetting(value) {
    appSettings.volume = Math.min(100, Math.max(0, parseInt(value, 10) || 0));
    saveSettings();
    applySettingsToDOM();

    clearTimeout(volumePreviewTimeout);
    volumePreviewTimeout = setTimeout(() => {
        playSound('type');
    }, 80);
}

// Ekran Multiplayer (na sucho, bez backendu)

let mpRounds = 3;
let mpRoomCode = '';

function openMultiplayer() {
    console.log("ELEMENTY HTML:", {
        menu: document.getElementById('menu'),
        multiplayer: document.getElementById('multiplayer'),
        game: document.getElementById('game')
    });
    const menu = document.getElementById('menu');
    const multiplayer = document.getElementById('multiplayer');
    const game = document.getElementById('game');

    if (!menu || !multiplayer || !game) {
        console.error("BRAKUJĄCY ELEMENT HTML:", {
            menu,
            multiplayer,
            game
        });
        return;
    }

    menu.classList.add('hidden');
    multiplayer.classList.add('hidden');
    game.classList.remove('hidden');
    sessionStorage.setItem('screen', 'multiplayer');
    updateMpRoundsDisplay();
    setMpStatus('');
}

function updateMpRoundsDisplay() {
    const box = document.getElementById('mp-rounds-input');
    if (box) {
        box.innerText = mpRounds;
    }
}

function changeMpRounds(delta) {
    const next = mpRounds + delta;
    if (next < 1 || next > 10) return;
    mpRounds = next;
    updateMpRoundsDisplay();
    playSound('type');
}

function setMpStatus(text) {
    const el = document.getElementById('mp-status');
    if (!el) return;
    if (!text) {
        el.classList.add('hidden');
        el.innerText = '';
        return;
    }
    el.innerText = text;
    el.classList.remove('hidden');
}

function generateRoomCode(length = 4) {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    let code = '';
    for (let i = 0; i < length; i++) {
        const idx = Math.floor(Math.random() * chars.length);
        code += chars[idx];
    }
    return code;
}

function createMpRoom() {
    mpRoomCode = generateRoomCode(4);
    const input = document.getElementById('mp-code-input');
    if (input) {
        input.value = mpRoomCode;
    }
    playSound('type');
    setMpStatus(`Pokój ${mpRoomCode} (${mpRounds} rund) gotowy — czekam na serwer na RPi.`);
}

function joinMpRoom() {
    const input = document.getElementById('mp-code-input');
    const code = (input ? input.value : '').trim().toUpperCase();

    if (code.length < 4 || code.length > 5) {
        playSound('error');
        setMpStatus('Kod musi mieć 4 lub 5 liter.');
        return;
    }

    mpRoomCode = code;
    playSound('type');
    setMpStatus(`Dołączanie do pokoju ${mpRoomCode} (rund: ${mpRounds})...`);
}

// Logika gry

function clampLength(value) {
    const parsed = parseInt(value, 10);
    if (Number.isNaN(parsed)) return MIN_LENGTH;
    return Math.min(MAX_LENGTH, Math.max(MIN_LENGTH, parsed));
}

let currentLength = clampLength(sessionStorage.getItem('wordLength'));
let currentGameId = sessionStorage.getItem('gameId');
let currentRow = 0;
let currentCol = 0;
let gameOver = false;
let isSubmitting = false;
let guessedWordGrid = [];
let rowStatusesGrid = [];
let toastTimeout = null;

// Komunikat w grze (zamiast alert)

function showToast(message) {
    const toastEl = document.getElementById('game-toast');
    if (!toastEl) return;

    toastEl.innerText = message;
    toastEl.classList.add('is-visible');

    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
        toastEl.classList.remove('is-visible');
    }, 1800);
}

function shakeCurrentRow() {
    const tiles = document.querySelectorAll('#board .tile');
    const start = currentRow * currentLength;
    for (let c = 0; c < currentLength; c++) {
        const tile = tiles[start + c];
        if (!tile) continue;
        tile.classList.remove('is-shake');
        void tile.offsetWidth;
        tile.classList.add('is-shake');
    }
}

// Reset planszy i klawiatury

function initGridState() {
    currentRow = 0;
    currentCol = 0;
    gameOver = false;
    isSubmitting = false;
    guessedWordGrid = Array.from({ length: totalRows }, () => Array(currentLength).fill(''));
    rowStatusesGrid = Array.from({ length: totalRows }, () => Array(currentLength).fill(''));
}

function resetKeyboardUI() {
    document.querySelectorAll('#keyboard .key').forEach((keyEl) => {
        keyEl.classList.remove('is-correct', 'is-present', 'is-absent');
    });
}

function isGameScreenVisible() {
    return !document.getElementById('game').classList.contains('hidden');
}

function isAnyModalOpen() {
    const resultModal = document.getElementById('result-modal');
    const settingsModal = document.getElementById('settings-modal');
    const authModal = document.getElementById('auth-modal');

    const resultOpen = resultModal && !resultModal.classList.contains('hidden');
    const settingsOpen = settingsModal && !settingsModal.classList.contains('hidden');
    const authOpen = authModal && !authModal.classList.contains('hidden');

    return resultOpen || settingsOpen || authOpen;
}

// Zapisywanie stanu planszy dla każdej długości słowa

function getBoardStorage() {
    try {
        const parsed = JSON.parse(localStorage.getItem('wordleBoards')) || {};
        return (parsed && typeof parsed === 'object') ? parsed : {};
    } catch {
        return {};
    }
}

function saveCurrentBoardState() {
    const boards = getBoardStorage();
    boards[currentLength] = {
        length: currentLength,
        currentRow,
        currentCol,
        gameOver,
        guessedWordGrid,
        rowStatusesGrid
    };
    localStorage.setItem('wordleBoards', JSON.stringify(boards));
}

function isLengthCompleted(length) {
    if (length === currentLength && gameOver) return true;
    const boards = getBoardStorage();
    const saved = boards[length];
    return Boolean(saved && saved.gameOver);
}

function getCompletedLengthsCount() {
    let count = 0;
    for (let len = MIN_LENGTH; len <= MAX_LENGTH; len++) {
        if (isLengthCompleted(len)) count++;
    }
    return count;
}

function areAllLengthsCompleted() {
    return getCompletedLengthsCount() === (MAX_LENGTH - MIN_LENGTH + 1);
}

function resetAllBoardsAndStats() {
    const currentStreak = getStats().streak;
    localStorage.removeItem('wordleBoards');
    saveStats({
        streak: currentStreak,
        byLength: {}
    });
}

function loadBoardStateForLength(length) {
    const boards = getBoardStorage();
    const saved = boards[length];

    if (!saved || !Array.isArray(saved.guessedWordGrid) || saved.guessedWordGrid.length !== totalRows) {
        return false;
    }

    const validRows = saved.guessedWordGrid.every(
        (row) => Array.isArray(row) && row.length === length
    );
    if (!validRows) return false;

    currentRow = Math.min(totalRows - 1, Math.max(0, parseInt(saved.currentRow, 10) || 0));
    currentCol = Math.min(length, Math.max(0, parseInt(saved.currentCol, 10) || 0));
    gameOver = Boolean(saved.gameOver);
    isSubmitting = false;
    guessedWordGrid = saved.guessedWordGrid.map((row) => row.slice(0, length));
    rowStatusesGrid = Array.isArray(saved.rowStatusesGrid) && saved.rowStatusesGrid.length === totalRows
        ? saved.rowStatusesGrid.map((row) =>
            Array.isArray(row) && row.length === length ? row.slice(0, length) : Array(length).fill('')
        )
        : Array.from({ length: totalRows }, () => Array(length).fill(''));

    return true;
}

// Przełączanie ekranów

async function startGame() {
    // Backend na razie obsługuje tylko słowa 3-literowe
    if (currentLength !== 3) {
        showToast('Na razie dostępne są tylko słowa 3-literowe');
        setWordLength(3, false);
    }

    try {
        // Wysyła do backendu prośbę o utworzenie nowej gry
        const response = await fetch('/api/game/new', {
            method: 'POST'
        });

        // Jeśli serwer zwrócił błąd przerywa
        if (!response.ok) {
            throw new Error('Nie udało się utworzyć nowej gry');
        }

        // Odczytuje odpowiedź backendu w formacie JSON
        const data = await response.json();

        currentGameId = data.gameId;
        sessionStorage.setItem('gameId', currentGameId);
        console.log("Zapisane ID gry:", currentGameId);
        console.log("ID w sessionStorage:", sessionStorage.getItem('gameId'));

        // Przełącza ekran na grę
        document.getElementById('menu').classList.add('hidden');
        //document.getElementById('multiplayer').classList.add('hidden');
        document.getElementById('game').classList.remove('hidden');

        sessionStorage.setItem('screen', 'game');

        // Tworzy pustą planszę dla nowej gry
        renderBoard(false);

        // Zapisuje pusty stan planszy
        saveCurrentBoardState();

    } catch (err) {
        console.error('Błąd rozpoczynania gry:', err);
        showToast('Nie udało się połączyć z serwerem');
    }
}

function showMenu() {
    closeResultModal();
    closeSettingsModal();
    closeAuthModal();
    document.getElementById('menu').classList.remove('hidden');
    document.getElementById('multiplayer').classList.add('hidden');
    document.getElementById('game').classList.add('hidden');
    sessionStorage.setItem('screen', 'menu');
    document.documentElement.classList.remove('in-game', 'in-multiplayer');
}

// Plansza

function getResponsiveTileSize() {
    const availableWidth = Math.min(window.innerWidth - 32, 620);
    const gap = window.innerWidth <= 480 ? 6 : 8;
    const calculated = Math.floor((availableWidth - gap * (currentLength - 1)) / currentLength);
    return Math.min(62, Math.max(36, calculated));
}

function applySavedStatusesToUI() {
    for (let r = 0; r < totalRows; r++) {
        const statuses = rowStatusesGrid[r] || [];
        const guess = guessedWordGrid[r].join('');
        const hasStatuses = statuses.some((s) => Boolean(s));
        if (hasStatuses) {
            applyRowEvaluation(r, guess, statuses);
        }
    }
}

function renderBoard(restoreSaved = true) {
    resetKeyboardUI();

    const loaded = restoreSaved && loadBoardStateForLength(currentLength);
    if (!loaded) {
        initGridState();
    }

    const board = document.getElementById('board');
    const tileSize = getResponsiveTileSize();

    board.innerHTML = '';
    board.style.setProperty('--tile-size', `${tileSize}px`);
    board.style.gridTemplateColumns = `repeat(${currentLength}, ${tileSize}px)`;

    for (let i = 0; i < totalRows * currentLength; i++) {
        const tile = document.createElement('div');
        tile.classList.add('tile');
        board.appendChild(tile);
    }

    updateBoardUI();
    applySavedStatusesToUI();
}

function createBoard() {
    renderBoard(false);
    saveCurrentBoardState();
}

// Odświeżanie kafelków i kolorów

function updateBoardUI() {
    const tiles = document.querySelectorAll('#board .tile');
    let index = 0;
    for (let r = 0; r < totalRows; r++) {
        for (let c = 0; c < currentLength; c++) {
            const letter = guessedWordGrid[r][c] || '';
            const tile = tiles[index];
            tile.innerText = letter;
            index++;
        }
    }
}

function applyRowEvaluation(rowIndex, guess, statuses) {
    const tiles = document.querySelectorAll('#board .tile');
    const start = rowIndex * currentLength;
    const priority = { absent: 1, present: 2, correct: 3 };

    statuses.forEach((status, c) => {
        if (!status) return;
        const tile = tiles[start + c];
        if (tile) {
            tile.classList.add(`is-${status}`);
        }

        const letter = guess[c];
        const keyEl = document.querySelector(`#keyboard .key[data-key="${letter}"]`);
        if (!keyEl) return;

        const currentPriority = keyEl.classList.contains('is-correct') ? 3
            : keyEl.classList.contains('is-present') ? 2
            : keyEl.classList.contains('is-absent') ? 1
            : 0;

        if ((priority[status] || 0) > currentPriority) {
            keyEl.classList.remove('is-correct', 'is-present', 'is-absent');
            keyEl.classList.add(`is-${status}`);
        }
    });
}

async function evaluateGuess(guess, isLastAttempt) {
    // Sprawdza, czy mamy identyfikator aktualnej gry
   console.log("1. ID przed sprawdzeniem:", currentGameId);

    const requestData = {
        gameId: currentGameId,
        guess: guess,
        isLastAttempt: isLastAttempt
    };

    console.log("2. Dane do wysłania:", requestData);
    console.log("3. JSON:", JSON.stringify(requestData));

    // Wysyłamy ID gry, wpisane słowo i informację czy to ostatnia próba
    const response = await fetch('/api/game/check', {
        method: 'POST',

        // Informuje serwer, że wysyłamy JSON
        headers: {
            'Content-Type': 'application/json'
        },

        // Dane których backend potrzebuje do sprawdzenia słowa
        body: JSON.stringify({
            gameId: currentGameId,
            guess: guess,
            isLastAttempt: isLastAttempt
        })
    });

    if (!response.ok) {
        throw new Error('Serwer nie mógł sprawdzić słowa');
    }

    const result = await response.json();

    return result;
}

// Wpisywanie liter

async function handleInput(key) {
    if (gameOver || isSubmitting || isAnyModalOpen()) return;

    key = key.normalize('NFC');

    if (key === 'BACKSPACE') {
        if (currentCol > 0) {
            currentCol--;
            guessedWordGrid[currentRow][currentCol] = '';
            updateBoardUI();
            saveCurrentBoardState();
            playSound('backspace');
        }
        return;
    }

    if (key === 'ENTER') {
        if (currentCol < currentLength) {
            showToast(`Wpisz ${currentLength}-literowe słowo`);
            shakeCurrentRow();
            playSound('error');
            return;
        }

        const userWord = guessedWordGrid[currentRow].join('');
        const isLastAttempt = currentRow === totalRows - 1;
        isSubmitting = true;

        try {
            const result = await evaluateGuess(userWord, isLastAttempt);

            if (Array.isArray(result.statuses)) {
                rowStatusesGrid[currentRow] = result.statuses.slice(0, currentLength);
                applyRowEvaluation(currentRow, userWord, result.statuses);
            }

            if (result.isWin) {
                gameOver = true;
                playSound('win');
                const attempts = currentRow + 1;
                saveCurrentBoardState();
                recordGameResult({
                    length: currentLength,
                    isWin: true,
                    attempts,
                    maxAttempts: totalRows
                });
                openResultModal({
                    title: 'Wygrana!',
                    variant: 'win',
                    secretWord: result.targetWord,
                    targetLength: currentLength
                });
            } else if (currentRow < totalRows - 1) {
                currentRow++;
                currentCol = 0;
                saveCurrentBoardState();
                playSound('type');
            } else {
                gameOver = true;
                playSound('loss');
                saveCurrentBoardState();
                recordGameResult({
                    length: currentLength,
                    isWin: false,
                    attempts: totalRows,
                    maxAttempts: totalRows
                });
                openResultModal({
                    title: 'Koniec gry',
                    variant: 'loss',
                    secretWord: result.targetWord,
                    targetLength: currentLength
                });
            }
        } catch (err) {
            console.error('Błąd sprawdzania słowa:', err);
            showToast('Błąd połączenia z serwerem');
            playSound('error');
        } finally {
            isSubmitting = false;
        }
        return;
    }

    if (LETTER_REGEX.test(key) && currentCol < currentLength) {
        guessedWordGrid[currentRow][currentCol] = key;
        currentCol++;
        updateBoardUI();
        saveCurrentBoardState();
        playSound('type');
    }
}

// Zmiana długości słowa

function setWordLength(newLength, restoreSaved = true) {
    currentLength = clampLength(newLength);
    sessionStorage.setItem('wordLength', currentLength);
    document.getElementById('word-length').innerText = currentLength;
    renderBoard(restoreSaved);
}

function changeLength(direction) {
    const nextLength = currentLength + direction;
    if (nextLength < MIN_LENGTH || nextLength > MAX_LENGTH) {
        return;
    }
    playSound('type');
    setWordLength(nextLength, true);
}

// Zapisywanie wyników i serii (localStorage)

function getStats() {
    try {
        const parsed = JSON.parse(localStorage.getItem('wordleStats')) || {};
        return {
            streak: Number.isFinite(Number(parsed.streak)) ? Math.max(0, parseInt(parsed.streak, 10)) : 0,
            byLength: (parsed.byLength && typeof parsed.byLength === 'object') ? parsed.byLength : {}
        };
    } catch {
        return { streak: 0, byLength: {} };
    }
}

function saveStats(stats) {
    localStorage.setItem('wordleStats', JSON.stringify(stats));
}

function recordGameResult({ length, isWin, attempts, maxAttempts }) {
    const stats = getStats();

    if (isWin) {
        stats.streak += 1;
    } else {
        stats.streak = 0;
    }

    stats.byLength[length] = {
        length,
        isWin,
        attempts,
        maxAttempts
    };

    saveStats(stats);
    return stats;
}

function renderStats(stats, targetLength = currentLength) {
    const listEl = document.getElementById('modal-history-list');
    const item = stats.byLength ? stats.byLength[targetLength] : null;
    const totalLengths = MAX_LENGTH - MIN_LENGTH + 1;
    const completedCount = getCompletedLengthsCount();

    const streakRow = `
        <div class="history-item">
            <span>Seria:</span>
            <span class="history-streak">${stats.streak}</span>
        </div>
    `;

    const progressRow = `
        <div class="history-item">
            <span>Ukończone słowa (3–8):</span>
            <span class="history-streak">${completedCount}/${totalLengths}</span>
        </div>
    `;

    if (!item) {
        listEl.innerHTML = `
            <div class="history-empty">Brak zapisanego wyniku dla słowa ${targetLength}-literowego.</div>
            ${streakRow}
            ${progressRow}
        `;
        return;
    }

    const badgeText = item.isWin ? `${item.attempts}/${item.maxAttempts}` : `X/${item.maxAttempts}`;
    const badgeClass = item.isWin ? 'win' : 'loss';

    listEl.innerHTML = `
        <div class="history-item">
            <span>Ilość prób:</span>
            <span class="history-tries ${badgeClass}">${badgeText}</span>
        </div>
        ${streakRow}
        ${progressRow}
    `;
}

function openResultModal({ title, variant = 'neutral', secretWord = null, targetLength = currentLength }) {
    const stats = getStats();
    const bannerEl = document.getElementById('modal-banner');
    const wordBoxEl = document.getElementById('modal-word-box');
    const wordEl = document.getElementById('modal-word');
    const actionBtnEl = document.getElementById('modal-play-again');
    const allCompleted = areAllLengthsCompleted();

    document.getElementById('modal-title').innerText = title;
    bannerEl.classList.remove('is-win', 'is-loss', 'is-neutral');
    bannerEl.classList.add(`is-${variant}`);

    if (secretWord) {
        wordBoxEl.classList.remove('hidden');
        wordEl.innerText = secretWord;
    } else {
        wordBoxEl.classList.add('hidden');
    }

    renderStats(stats, targetLength);
    actionBtnEl.innerText = 'Zagraj ponownie';
    actionBtnEl.classList.toggle('hidden', !allCompleted);
    document.getElementById('result-modal').classList.remove('hidden');
}

function closeResultModal() {
    document.getElementById('result-modal').classList.add('hidden');
}

function playAgainFromModal() {
    if (!areAllLengthsCompleted()) {
        closeResultModal();
        return;
    }
    closeResultModal();
    resetAllBoardsAndStats();
    setWordLength(MIN_LENGTH, false);
}

function showResults() {
    openResultModal({
        title: 'Wyniki',
        variant: 'neutral',
        secretWord: null,
        targetLength: currentLength
    });
}

// Klawiatura fizyczna

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        if (!document.getElementById('settings-modal').classList.contains('hidden')) {
            closeSettingsModal();
            return;
        }
        if (!document.getElementById('result-modal').classList.contains('hidden')) {
            closeResultModal();
            return;
        }
        if (!document.getElementById('auth-modal').classList.contains('hidden')) {
            closeAuthModal();
            return;
        }
    }

    if (!isGameScreenVisible() || isAnyModalOpen()) return;

    const letter = e.key.normalize('NFC').toUpperCase();
    const isAltGr = e.getModifierState && e.getModifierState('AltGraph');
    const isPolishChar = POLISH_REGEX.test(letter);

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

// Myszka / dotyk (klawiatura na ekranie + kliknięcie poza modalem)

document.addEventListener('click', (e) => {
    if (e.target.id === 'result-modal') {
        closeResultModal();
        return;
    }

    if (e.target.id === 'settings-modal') {
        closeSettingsModal();
        return;
    }

    if (e.target.id === 'auth-modal') {
        closeAuthModal();
        return;
    }

    const keyEl = e.target.closest('.key');
    if (keyEl) {
        handleInput(keyEl.getAttribute('data-key'));
        keyEl.blur();
    }
});

// Dopasowanie rozmiaru kafelków przy zmianie szerokości okna

window.addEventListener('resize', () => {
    if (!isGameScreenVisible()) return;
    const board = document.getElementById('board');
    const tileSize = getResponsiveTileSize();
    board.style.setProperty('--tile-size', `${tileSize}px`);
    board.style.gridTemplateColumns = `repeat(${currentLength}, ${tileSize}px)`;
});

// Inicjalizacja

applySettingsToDOM();
setCurrentUser(getCurrentUser());
document.getElementById('word-length').innerText = currentLength;

if (sessionStorage.getItem('screen') === 'game') {
    // Jeśli strona została odświeżona wraca do menu żeby nie tworzyć przypadkiem kolejnej gry
    sessionStorage.setItem('screen', 'menu');
    sessionStorage.removeItem('gameId');
    currentGameId = null;
    initGridState();
} else if (sessionStorage.getItem('screen') === 'multiplayer') {
    initGridState();
    openMultiplayer();
} else {
    initGridState();
}