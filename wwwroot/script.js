console.log("WORDLE JS ZOSTAŁ ZAŁADOWANY");

const MIN_LENGTH = 3;
const MAX_LENGTH = 8;
const totalRows = 6;

const LETTER_REGEX = /^[A-ZĄĆĘŁŃÓŚŹŻ]$/;
const POLISH_REGEX = /^[ĄĆĘŁŃÓŚŹŻ]$/;

// Ustawienia użytkownika
const DEFAULT_SETTINGS = { theme: 'dark', sound: true, volume: 100 };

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
    if (themeName) themeName.innerText = isLight ? 'Jasny motyw' : 'Ciemny motyw';
    if (themeDesc) themeDesc.innerText = isLight ? 'Przełącz na ciemny' : 'Przełącz na jasny';
    if (soundInput) soundInput.checked = Boolean(appSettings.sound);

    const vol = Number.isFinite(Number(appSettings.volume)) ? Number(appSettings.volume) : 100;
    if (volumeInput) {
        volumeInput.value = vol;
        volumeInput.disabled = !appSettings.sound;
    }
    if (volumeValue) volumeValue.innerText = `${vol}%`;
    if (volumeRow) volumeRow.classList.toggle('is-disabled', !appSettings.sound);
}

// Efekty dźwiękowe (Web Audio API)
let audioCtx = null;

function playSound(type) {
    const volumeScale = (Number(appSettings.volume) || 0) / 100;
    if (!appSettings.sound || volumeScale <= 0) return;

    try {
        if (!audioCtx) {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            audioCtx = new AudioContext();
        }
        if (audioCtx.state === 'suspended') audioCtx.resume();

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
            osc.start(now); osc.stop(now + 0.05);
        } else if (type === 'backspace') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(360, now);
            gain.gain.setValueAtTime(0.05 * volumeScale, now);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
            osc.start(now); osc.stop(now + 0.05);
        } else if (type === 'error') {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(160, now);
            gain.gain.setValueAtTime(0.06 * volumeScale, now);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
            osc.start(now); osc.stop(now + 0.16);
        } else if (type === 'win') {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(523.25, now);
            osc.frequency.setValueAtTime(659.25, now + 0.1);
            osc.frequency.setValueAtTime(783.99, now + 0.2);
            gain.gain.setValueAtTime(0.08 * volumeScale, now);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
            osc.start(now); osc.stop(now + 0.4);
        } else if (type === 'loss') {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(320, now);
            osc.frequency.setValueAtTime(240, now + 0.15);
            gain.gain.setValueAtTime(0.08 * volumeScale, now);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
            osc.start(now); osc.stop(now + 0.35);
        }
    } catch {}
}

// Wysuwane menu boczne gry
function openGameDrawer() {
    const drawer = document.getElementById('game-drawer');
    const backdrop = document.getElementById('drawer-backdrop');
    const btn = document.getElementById('game-menu-btn');
    if (!drawer || !backdrop) return;
    drawer.classList.add('is-open');
    backdrop.classList.add('is-open');
    btn?.setAttribute('aria-expanded', 'true');
}

function closeGameDrawer() {
    const drawer = document.getElementById('game-drawer');
    const backdrop = document.getElementById('drawer-backdrop');
    const btn = document.getElementById('game-menu-btn');
    if (!drawer || !backdrop) return;
    drawer.classList.remove('is-open');
    backdrop.classList.remove('is-open');
    btn?.setAttribute('aria-expanded', 'false');
}

function toggleGameDrawer() {
    const drawer = document.getElementById('game-drawer');
    if (!drawer) return;
    if (drawer.classList.contains('is-open')) closeGameDrawer();
    else openGameDrawer();
}

// Logowanie (do podpięcia przez backend)
function openAuthModal() { closeGameDrawer(); document.getElementById('auth-modal')?.classList.remove('hidden'); }
function closeAuthModal() { document.getElementById('auth-modal')?.classList.add('hidden'); }
function getCurrentUser() { return null; }
function setCurrentUser(_user) {}
function handleGoogleSignIn() {
    const msgEl = document.getElementById('auth-message');
    if (!msgEl) return;
    msgEl.innerText = '';
    msgEl.classList.add('hidden');
}

// Ustawienia
function openSettingsModal() { closeGameDrawer(); applySettingsToDOM(); document.getElementById('settings-modal')?.classList.remove('hidden'); }
function closeSettingsModal() { document.getElementById('settings-modal')?.classList.add('hidden'); }

function toggleThemeSetting(isLight) {
    appSettings.theme = isLight ? 'light' : 'dark';
    saveSettings(); applySettingsToDOM(); playSound('type');
}

function toggleSoundSetting(isSoundEnabled) {
    appSettings.sound = isSoundEnabled;
    saveSettings(); applySettingsToDOM();
    if (isSoundEnabled) playSound('type');
}

let volumePreviewTimeout = null;
function changeVolumeSetting(value) {
    appSettings.volume = Math.min(100, Math.max(0, parseInt(value, 10) || 0));
    saveSettings(); applySettingsToDOM();
    clearTimeout(volumePreviewTimeout);
    volumePreviewTimeout = setTimeout(() => playSound('type'), 80);
}

// Stan gry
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

function showToast(message) {
    const toastEl = document.getElementById('game-toast');
    if (!toastEl) return;
    toastEl.innerText = message;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => toastEl.classList.remove('is-visible'), 1800);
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

function initGridState() {
    currentRow = 0;
    currentCol = 0;
    gameOver = false;
    isSubmitting = false;
    guessedWordGrid = Array.from({ length: totalRows }, () => Array(currentLength).fill(''));
    rowStatusesGrid = Array.from({ length: totalRows }, () => Array(currentLength).fill(''));
}

function resetKeyboardUI() {
    document.querySelectorAll('#keyboard .key').forEach((k) => k.classList.remove('is-correct', 'is-present', 'is-absent'));
}

function isGameScreenVisible() {
    const gameEl = document.getElementById('game');
    return Boolean(gameEl && !gameEl.classList.contains('hidden'));
}

function isAnyModalOpen() {
    const modalOpen = ['result-modal', 'settings-modal', 'auth-modal'].some((id) => {
        const el = document.getElementById(id);
        return Boolean(el && !el.classList.contains('hidden'));
    });
    const drawerOpen = Boolean(document.getElementById('game-drawer')?.classList.contains('is-open'));
    return modalOpen || drawerOpen;
}

function getBoardStorage() {
    try {
        const parsed = JSON.parse(localStorage.getItem('wordleBoards')) || {};
        return (parsed && typeof parsed === 'object') ? parsed : {};
    } catch { return {}; }
}

function saveCurrentBoardState() {
    const boards = getBoardStorage();
    boards[currentLength] = { length: currentLength, currentRow, currentCol, gameOver, guessedWordGrid, rowStatusesGrid };
    localStorage.setItem('wordleBoards', JSON.stringify(boards));
}

function getGameIds() {
    try {
        return JSON.parse(sessionStorage.getItem('wordleGameIds')) || {};
    } catch {
        return {};
    }
}

function saveGameId(length, gameId) {
    const games = getGameIds();
    games[length] = gameId;
    sessionStorage.setItem('wordleGameIds', JSON.stringify(games));
}

function isLengthCompleted(length) {
    if (length === currentLength && gameOver) return true;
    return Boolean(getBoardStorage()[length]?.gameOver);
}

function getCompletedLengthsCount() {
    let count = 0;
    for (let len = MIN_LENGTH; len <= MAX_LENGTH; len++) if (isLengthCompleted(len)) count++;
    return count;
}

function areAllLengthsCompleted() {
    return getCompletedLengthsCount() === (MAX_LENGTH - MIN_LENGTH + 1);
}

function getNextUncompletedLength(fromLength = currentLength) {
    for (let len = fromLength + 1; len <= MAX_LENGTH; len++) {
        if (!isLengthCompleted(len)) return len;
    }
    for (let len = MIN_LENGTH; len <= fromLength; len++) {
        if (!isLengthCompleted(len)) return len;
    }
    return null;
}

function resetAllBoardsAndStats() {
    const currentStreak = getStats().streak;

    // Usuwamy wszystkie zapisane plansze
    localStorage.removeItem('wordleBoards');

    // Usuwamy identyfikatory poprzednich gier
    sessionStorage.removeItem('wordleGameIds');
    sessionStorage.removeItem('gameId');
    currentGameId = null;

    // Resetujemy wyniki
    saveStats({ streak: currentStreak, byLength: {} });
}

function loadBoardStateForLength(length) {
    const saved = getBoardStorage()[length];
    if (!saved || !Array.isArray(saved.guessedWordGrid) || saved.guessedWordGrid.length !== totalRows) return false;
    if (!saved.guessedWordGrid.every((row) => Array.isArray(row) && row.length === length)) return false;

    currentRow = Math.min(totalRows - 1, Math.max(0, parseInt(saved.currentRow, 10) || 0));
    currentCol = Math.min(length, Math.max(0, parseInt(saved.currentCol, 10) || 0));
    gameOver = Boolean(saved.gameOver);
    isSubmitting = false;
    guessedWordGrid = saved.guessedWordGrid.map((row) => row.slice(0, length));
    rowStatusesGrid = Array.isArray(saved.rowStatusesGrid) && saved.rowStatusesGrid.length === totalRows
        ? saved.rowStatusesGrid.map((row) => Array.isArray(row) && row.length === length ? row.slice(0, length) : Array(length).fill(''))
        : Array.from({ length: totalRows }, () => Array(length).fill(''));
    return true;
}

async function startGame() {
    closeGameDrawer();

    currentGameId = getGameIds()[currentLength] || null;

    if (!currentGameId) {
        try {
            const response = await fetch('/api/game/new', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ length: currentLength })
            });

            if (!response.ok) throw new Error('API error');

            const data = await response.json();

            currentGameId = data.gameId;
            saveGameId(currentLength, currentGameId);
            sessionStorage.setItem('gameId', currentGameId);

        } catch (error) {
            console.error("Błąd uruchamiania gry:", error);
            currentGameId = null;
            showToast("Nie udało się połączyć z serwerem.");
            return;
         }
    } else {
         sessionStorage.setItem('gameId', currentGameId);
    }
    closeResultModal(); closeSettingsModal(); closeAuthModal();
    document.getElementById('menu')?.classList.add('hidden');
    document.getElementById('game')?.classList.remove('hidden');
    document.documentElement.classList.add('in-game');
    sessionStorage.setItem('screen', 'game');

    renderBoard(true);
    saveCurrentBoardState();
}

function showMenu() {
    closeGameDrawer();
    closeResultModal(); closeSettingsModal(); closeAuthModal();
    document.getElementById('menu')?.classList.remove('hidden');
    document.getElementById('game')?.classList.add('hidden');
    document.documentElement.classList.remove('in-game');
    sessionStorage.setItem('screen', 'menu');
    sessionStorage.removeItem('gameId');
    currentGameId = null;
}

function getBoardGap() {
    if (window.innerWidth <= 520) return 5;
    if (window.innerWidth <= 480) return 6;
    return 8;
}

function getResponsiveTileSize() {
    const isMobile = window.innerWidth <= 520;
    const horizontalPadding = isMobile ? 20 : 32;
    const availableWidth = Math.min(window.innerWidth - horizontalPadding, 620);
    const gap = getBoardGap();

    const byWidth = Math.floor((availableWidth - gap * (currentLength - 1)) / currentLength);
    const reservedHeight = isMobile ? 355 : 390;
    const availableHeight = Math.max(220, window.innerHeight - reservedHeight);
    const byHeight = Math.floor((availableHeight - gap * (totalRows - 1)) / totalRows);

    const minSize = currentLength >= 7 ? 28 : 34;
    return Math.min(62, Math.max(minSize, Math.min(byWidth, byHeight)));
}

function applyBoardLayout(board) {
    const tileSize = getResponsiveTileSize();
    const gap = getBoardGap();
    board.style.setProperty('--board-gap', `${gap}px`);
    board.style.setProperty('--tile-size', `${tileSize}px`);
    board.style.gridTemplateColumns = `repeat(${currentLength}, ${tileSize}px)`;
}

function applySavedStatusesToUI() {
    for (let r = 0; r < totalRows; r++) {
        const statuses = rowStatusesGrid[r] || [];
        const guess = guessedWordGrid[r].join('');
        if (statuses.some(Boolean)) applyRowEvaluation(r, guess, statuses);
    }
}

function renderBoard(restoreSaved = true) {
    resetKeyboardUI();
    if (!(restoreSaved && loadBoardStateForLength(currentLength))) initGridState();

    const board = document.getElementById('board');
    if (!board) return;

    board.innerHTML = '';
    applyBoardLayout(board);

    for (let i = 0; i < totalRows * currentLength; i++) {
        const tile = document.createElement('div');
        tile.classList.add('tile');
        board.appendChild(tile);
    }

    updateBoardUI();
    applySavedStatusesToUI();
}

function updateBoardUI() {
    const tiles = document.querySelectorAll('#board .tile');
    let index = 0;
    for (let r = 0; r < totalRows; r++) {
        for (let c = 0; c < currentLength; c++) {
            const tile = tiles[index++];
            if (tile) tile.innerText = guessedWordGrid[r][c] || '';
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
        if (tile) tile.classList.add(`is-${status}`);

        const letter = guess[c];
        const keyEl = document.querySelector(`#keyboard .key[data-key="${letter}"]`);
        if (!keyEl) return;

        const currentPriority = keyEl.classList.contains('is-correct') ? 3
            : keyEl.classList.contains('is-present') ? 2
            : keyEl.classList.contains('is-absent') ? 1 : 0;

        if ((priority[status] || 0) > currentPriority) {
            keyEl.classList.remove('is-correct', 'is-present', 'is-absent');
            keyEl.classList.add(`is-${status}`);
        }
    });
}



async function evaluateGuess(guess, isLastAttempt) {
    console.log("AKTUALNA DŁUGOŚĆ:", currentLength);
    console.log("AKTUALNE GAME ID:", currentGameId);
    if (!currentGameId) {
        throw new Error("Brak GameId. Rozpocznij nową grę.");
    }

    const response = await fetch('/api/game/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            gameId: currentGameId,
            guess,
            isLastAttempt
        })
    });

    const text = await response.text();

    console.log("STATUS CHECK:", response.status);
    console.log("ODPOWIEDŹ CHECK:", text);

    if (!response.ok) {
        let errorData;

        try {
            errorData = JSON.parse(text);
        } catch {
            errorData = { message: text };
        }

        const error = new Error(errorData.message || "Błąd API check");
        error.status = response.status;

        throw error;
    }
    return JSON.parse(text);
}

async function handleInput(key) {
    if (gameOver || isSubmitting || isAnyModalOpen()) return;
    key = key.normalize('NFC');

    if (key === 'BACKSPACE') {
        if (currentCol > 0) {
            currentCol--;
            guessedWordGrid[currentRow][currentCol] = '';
            updateBoardUI(); saveCurrentBoardState(); playSound('backspace');
        }
        return;
    }

    if (key === 'ENTER') {
        if (currentCol < currentLength) {
            showToast(`Wpisz ${currentLength}-literowe słowo`);
            shakeCurrentRow(); playSound('error');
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
                gameOver = true; playSound('win'); saveCurrentBoardState();
                recordGameResult({ length: currentLength, isWin: true, attempts: currentRow + 1, maxAttempts: totalRows });
                openResultModal({ title: 'Wygrana!', variant: 'win', secretWord: result.targetWord, targetLength: currentLength });
            } else if (currentRow < totalRows - 1) {
                currentRow++; currentCol = 0; saveCurrentBoardState(); playSound('type');
            } else {
                gameOver = true; playSound('loss'); saveCurrentBoardState();
                recordGameResult({ length: currentLength, isWin: false, attempts: totalRows, maxAttempts: totalRows });
                openResultModal({ title: 'Koniec gry', variant: 'loss', secretWord: result.targetWord, targetLength: currentLength });
            }
        } catch (error) {
            console.error("BŁĄD SPRAWDZANIA SŁOWA:", error);

            if (error.message === "Tego słowa nie ma w słowniku!") {

                // Czyści aktualny wiersz
                guessedWordGrid[currentRow] = Array(currentLength).fill('');

                // Przywraca możliwość wpisywania liter
                currentCol = 0;

                updateBoardUI();
                saveCurrentBoardState();

                showToast("Tego słowa nie ma w słowniku!");
                shakeCurrentRow();
                playSound('error');

            } else {
                showToast(error.message || 'Błąd połączenia z serwerem');
                playSound('error');
            }
        } finally {
            isSubmitting = false;
        }
        return;
    }

    if (LETTER_REGEX.test(key) && currentCol < currentLength) {
        guessedWordGrid[currentRow][currentCol] = key;
        currentCol++;
        updateBoardUI(); saveCurrentBoardState(); playSound('type');
    }
}

function setWordLength(newLength, restoreSaved = true) {
    currentLength = clampLength(newLength);
    sessionStorage.setItem('wordLength', currentLength);

    // Przywracamy ID gry dla wybranej długości
    const games = getGameIds();
    currentGameId = games[currentLength] || null;

    if (currentGameId) {
        sessionStorage.setItem('gameId', currentGameId);
    } else {
        sessionStorage.removeItem('gameId');
    }

    const lengthEl = document.getElementById('word-length');
    if (lengthEl) lengthEl.innerText = currentLength;

    renderBoard(restoreSaved);
}

function changeLength(direction) {
    const nextLength = currentLength + direction;

    if (nextLength < MIN_LENGTH || nextLength > MAX_LENGTH) return;

    playSound('type');

    setWordLength(nextLength, true);

    startGame();
}

function getStats() {
    try {
        const parsed = JSON.parse(localStorage.getItem('wordleStats')) || {};
        return {
            streak: Number.isFinite(Number(parsed.streak)) ? Math.max(0, parseInt(parsed.streak, 10)) : 0,
            byLength: (parsed.byLength && typeof parsed.byLength === 'object') ? parsed.byLength : {}
        };
    } catch { return { streak: 0, byLength: {} }; }
}

function saveStats(stats) { localStorage.setItem('wordleStats', JSON.stringify(stats)); }

function recordGameResult({ length, isWin, attempts, maxAttempts }) {
    const stats = getStats();
    stats.streak = isWin ? stats.streak + 1 : 0;
    stats.byLength[length] = { length, isWin, attempts, maxAttempts };
    saveStats(stats);
    return stats;
}

function renderStats(stats, targetLength = currentLength) {
    const listEl = document.getElementById('modal-history-list');
    if (!listEl) return;

    const item = stats.byLength ? stats.byLength[targetLength] : null;
    const totalLengths = MAX_LENGTH - MIN_LENGTH + 1;
    const completedCount = getCompletedLengthsCount();

    const streakRow = `<div class="history-item"><span>Seria:</span><span class="history-streak">${stats.streak}</span></div>`;
    const progressRow = `<div class="history-item"><span>Ukończone słowa (3–8):</span><span class="history-streak">${completedCount}/${totalLengths}</span></div>`;

    if (!item) {
        listEl.innerHTML = `<div class="history-empty">Brak zapisanego wyniku dla słowa ${targetLength}-literowego.</div>${streakRow}${progressRow}`;
        return;
    }

    const badgeText = item.isWin ? `${item.attempts}/${item.maxAttempts}` : `X/${item.maxAttempts}`;
    const badgeClass = item.isWin ? 'win' : 'loss';
    listEl.innerHTML = `<div class="history-item"><span>Ilość prób:</span><span class="history-tries ${badgeClass}">${badgeText}</span></div>${streakRow}${progressRow}`;
}

function openResultModal({ title, variant = 'neutral', secretWord = null, targetLength = currentLength }) {
    closeGameDrawer();
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
    }

    const stats = getStats();
    const bannerEl = document.getElementById('modal-banner');
    const wordBoxEl = document.getElementById('modal-word-box');
    const wordEl = document.getElementById('modal-word');
    const nextBtnEl = document.getElementById('modal-next');
    const playAgainBtnEl = document.getElementById('modal-play-again');
    const titleEl = document.getElementById('modal-title');
    const modalEl = document.getElementById('result-modal');

    const allCompleted = areAllLengthsCompleted();
    const isEndOfRound = variant === 'win' || variant === 'loss';

    if (titleEl) titleEl.innerText = title;
    if (bannerEl) {
        bannerEl.classList.remove('is-win', 'is-loss', 'is-neutral');
        bannerEl.classList.add(`is-${variant}`);
    }

    if (wordBoxEl && wordEl) {
        if (secretWord) { wordBoxEl.classList.remove('hidden'); wordEl.innerText = secretWord; }
        else wordBoxEl.classList.add('hidden');
    }

    renderStats(stats, targetLength);

    if (nextBtnEl) {
        nextBtnEl.innerText = 'Następne';
        nextBtnEl.classList.toggle('hidden', !isEndOfRound || allCompleted);
    }

    if (playAgainBtnEl) {
        playAgainBtnEl.innerText = 'Zagraj ponownie';
        playAgainBtnEl.classList.toggle('hidden', !allCompleted);
    }

    modalEl?.classList.remove('hidden');
}

function closeResultModal() { document.getElementById('result-modal')?.classList.add('hidden'); }

function goToNextWordFromModal() {
    const nextLength = getNextUncompletedLength(currentLength);
    closeResultModal();
    if (nextLength === null) return;

    playSound('type');
    setWordLength(nextLength, true);
    startGame();
}

async function playAgainFromModal() {
    if (!areAllLengthsCompleted()) {
        closeResultModal();
        return;
    }

    closeResultModal();

    resetAllBoardsAndStats();

    setWordLength(MIN_LENGTH, false);

    await startGame();
}

function showResults() { openResultModal({ title: 'Wyniki', variant: 'neutral', secretWord: null, targetLength: currentLength }); }

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        closeGameDrawer();
        ['settings-modal', 'result-modal', 'auth-modal'].forEach((id) => {
            const el = document.getElementById(id);
            if (el && !el.classList.contains('hidden')) el.classList.add('hidden');
        });
        return;
    }

    const resultModalOpen = Boolean(
        document.getElementById('result-modal') &&
        !document.getElementById('result-modal').classList.contains('hidden')
    );
    if (resultModalOpen && e.key === 'Enter') {
        e.preventDefault();
        return;
    }

    if (!isGameScreenVisible() || isAnyModalOpen()) return;
    const letter = e.key.normalize('NFC').toUpperCase();
    const isAltGr = e.getModifierState && e.getModifierState('AltGraph');
    const isPolishChar = POLISH_REGEX.test(letter);

    if (e.metaKey) return;
    if ((e.ctrlKey || e.altKey) && !isAltGr && !isPolishChar) return;

    if (e.key === 'Enter') { e.preventDefault(); handleInput('ENTER'); }
    else if (e.key === 'Backspace') handleInput('BACKSPACE');
    else if (e.key.length === 1 && LETTER_REGEX.test(letter)) handleInput(letter);
});

document.addEventListener('click', (e) => {
    if (e.target.id === 'drawer-backdrop') return closeGameDrawer();
    if (e.target.id === 'result-modal') return closeResultModal();
    if (e.target.id === 'settings-modal') return closeSettingsModal();
    if (e.target.id === 'auth-modal') return closeAuthModal();

    const keyEl = e.target.closest('.key');
    if (keyEl) { handleInput(keyEl.getAttribute('data-key')); keyEl.blur(); }
});

window.addEventListener('resize', () => {
    if (!isGameScreenVisible()) return;
    const board = document.getElementById('board');
    if (!board) return;
    applyBoardLayout(board);
});

applySettingsToDOM();
setCurrentUser(getCurrentUser());

const wordLengthEl = document.getElementById('word-length');
if (wordLengthEl) wordLengthEl.innerText = currentLength;


sessionStorage.setItem('screen', 'menu');
sessionStorage.removeItem('gameId');
currentGameId = null;
document.documentElement.classList.remove('in-game');
initGridState();