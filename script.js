/**
 * script.js
 * Core Hangman Neon Arcade Engine.
 * Supports Classic Mode (endless rounds, escalating difficulty, boss rounds)
 * and Adventure Mode (10-stage Stickman restoration quest),
 * alongside IGN customization, persistent High Scores, and Custom Meme Media.
 */

const WORD_CATEGORIES = {
    Animals: [
        "LION", "TIGER", "ELEPHANT", "GIRAFFE", "MONKEY", "PENGUIN",
        "DOLPHIN", "KANGAROO", "CHEETAH", "ZEBRA", "PANDA", "KOALA",
        "FLAMINGO", "OCTOPUS", "CROCODILE", "GORILLA", "JAGUAR", "LEOPARD"
    ],
    Food: [
        "PIZZA", "BURGER", "SUSHI", "PASTA", "TACO", "PANCAKE",
        "WAFFLE", "BURRITO", "SANDWICH", "CHOCOLATE", "NOODLES",
        "DUMPLING", "SALAD", "LASAGNA", "POPCORN", "BROWNIE", "AVOCADO"
    ],
    Sports: [
        "SOCCER", "BASKETBALL", "TENNIS", "BASEBALL", "VOLLEYBALL",
        "CRICKET", "BADMINTON", "SWIMMING", "BOXING", "RUGBY",
        "HOCKEY", "ARCHERY", "SKATING", "BOWLING", "SURFING"
    ],
    Technology: [
        "SMARTPHONE", "COMPUTER", "INTERNET", "ROBOT", "BLUETOOTH",
        "SATELLITE", "KEYBOARD", "MONITOR", "CAMERA", "HARDWARE",
        "SOFTWARE", "NETWORK", "BATTERY", "CIRCUIT", "DATABASE"
    ],
    Programming: [
        "JAVASCRIPT", "PYTHON", "FUNCTION", "VARIABLE", "LOOP",
        "ARRAY", "OBJECT", "BOOLEAN", "STRING", "COMPILER",
        "DEBUGGER", "PROMISE", "FRAMEWORK", "SYNTAX", "ALGORITHM"
    ]
};

const BOSS_WORDS = [
    "ASYNCHRONOUS", "POLYMORPHISM", "ENCAPSULATION", "CRYPTOGRAPHY",
    "SUPERCOMPUTER", "MICROPROCESSOR", "CYBERSECURITY", "RATATOUILLE",
    "HIPPOPOTAMUS", "SNOWBOARDING", "WEIGHTLIFTING", "SERIALIZATION",
    "MULTITHREADING", "ARCHITECTURE", "QUANTUMCOMPUTING"
];

const MAX_LIVES = 6;
let gameMode = "classic"; // "classic" | "adventure"
let activeScreen = "menu"; // "menu" | "adventure" | "game"
let currentStageNumber = 1;

let currentWord = "";
let previousWord = "";
let currentCategory = "Animals";
let selectedCategoryOption = "Random";
let guessedLetters = new Set();
let wrongLetters = [];
let lives = MAX_LIVES;
let score = 0;
let round = 1;
let combo = 0;
let powerUpsRemaining = 3;
let isGameOver = false;
let isRoundWon = false;

let runStartHighScore = 0;
let newRecordNotifiedThisRun = false;

const hangmanPartIds = [
    "part-head",
    "part-body",
    "part-left-arm",
    "part-right-arm",
    "part-left-leg",
    "part-right-leg"
];

// ==================== DOM REFERENCES ====================
const mainMenuScreen = document.getElementById("mainMenuScreen");
const adventureHubScreen = document.getElementById("adventureHubScreen");
const gameContainer = document.getElementById("gameContainer");

// Main Menu Elements
const ignInput = document.getElementById("ignInput");
const saveIgnBtn = document.getElementById("saveIgnBtn");
const ignSavedBadge = document.getElementById("ignSavedBadge");
const menuPreviewNameTag = document.getElementById("menuPreviewNameTag");
const menuPreviewSvg = document.getElementById("menuPreviewSvg");
const themeSwatches = document.getElementById("themeSwatches");
const menuHighScoreValue = document.getElementById("menuHighScoreValue");
const menuHighScoreHolder = document.getElementById("menuHighScoreHolder");
const menuHighScoreMeta = document.getElementById("menuHighScoreMeta");
const menuHighScoreModePill = document.getElementById("menuHighScoreModePill");
const menuClassicBestRound = document.getElementById("menuClassicBestRound");
const menuAdventurePercent = document.getElementById("menuAdventurePercent");
const menuCategorySelect = document.getElementById("menuCategorySelect");
const startClassicBtn = document.getElementById("startClassicBtn");
const menuAdventureBar = document.getElementById("menuAdventureBar");
const menuAdventureText = document.getElementById("menuAdventureText");
const quickContinueAdventureBtn = document.getElementById("quickContinueAdventureBtn");
const openAdventureBtn = document.getElementById("openAdventureBtn");
const openMediaManagerBtn = document.getElementById("openMediaManagerBtn");
const menuMediaCountBadge = document.getElementById("menuMediaCountBadge");
const menuMuteBtn = document.getElementById("menuMuteBtn");

// Adventure Hub Elements
const advBackToMenuBtn = document.getElementById("advBackToMenuBtn");
const advHubScore = document.getElementById("advHubScore");
const resetAdventureBtn = document.getElementById("resetAdventureBtn");
const advProgressText = document.getElementById("advProgressText");
const advProgressBar = document.getElementById("advProgressBar");
const advContinueBtn = document.getElementById("advContinueBtn");
const adventureStickmanSvg = document.getElementById("adventureStickmanSvg");
const adventureStagesGrid = document.getElementById("adventureStagesGrid");

// Gameplay Elements
const backToMenuBtn = document.getElementById("backToMenuBtn");
const modeBadge = document.getElementById("modeBadge");
const bossBadge = document.getElementById("bossBadge");
const inGameMediaBtn = document.getElementById("inGameMediaBtn");
const inGameMuteBtn = document.getElementById("inGameMuteBtn");
const roundLabel = document.getElementById("roundLabel");
const roundDisplay = document.getElementById("roundDisplay");
const scoreDisplay = document.getElementById("scoreDisplay");
const highScoreDisplay = document.getElementById("highScoreDisplay");
const inGameRecordBanner = document.getElementById("inGameRecordBanner");
const recordBannerIgn = document.getElementById("recordBannerIgn");

const categorySelectorBox = document.getElementById("categorySelectorBox");
const categorySelect = document.getElementById("categorySelect");
const adventureStageBanner = document.getElementById("adventureStageBanner");
const stageBannerTitle = document.getElementById("stageBannerTitle");
const stageBannerReward = document.getElementById("stageBannerReward");
const activeCategoryName = document.getElementById("activeCategoryName");
const difficultyTag = document.getElementById("difficultyTag");

const comboBox = document.getElementById("comboBox");
const comboText = document.getElementById("comboText");
const reactionEmoji = document.getElementById("reactionEmoji");
const reactionStatus = document.getElementById("reactionStatus");
const heartsRow = document.getElementById("heartsRow");
const characterIgnDisplay = document.getElementById("characterIgnDisplay");
const hangmanSvg = document.getElementById("hangmanSvg");
const stickmanCaption = document.getElementById("stickmanCaption");
const wordBlanks = document.getElementById("wordBlanks");
const wrongLettersList = document.getElementById("wrongLettersList");
const powerUpBtn = document.getElementById("powerUpBtn");
const powerUpCount = document.getElementById("powerUpCount");
const keyboard = document.getElementById("keyboard");
const toast = document.getElementById("toast");

// Modals
const videoModal = document.getElementById("videoModal");
const skipVideoBtn = document.getElementById("skipVideoBtn");
const closeVideoBtn = document.getElementById("closeVideoBtn");

const winModal = document.getElementById("winModal");
const winRecordBanner = document.getElementById("winRecordBanner");
const winWordDisplay = document.getElementById("winWordDisplay");
const winRoundPoints = document.getElementById("winRoundPoints");
const winTotalScore = document.getElementById("winTotalScore");
const winHighScore = document.getElementById("winHighScore");
const winMenuBtn = document.getElementById("winMenuBtn");
const nextRoundBtn = document.getElementById("nextRoundBtn");

const adventureStageModal = document.getElementById("adventureStageModal");
const advStageIcon = document.getElementById("advStageIcon");
const advStageClearTitle = document.getElementById("advStageClearTitle");
const advRecordBanner = document.getElementById("advRecordBanner");
const advStageRewardSubtitle = document.getElementById("advStageRewardSubtitle");
const stageRewardStickmanSvg = document.getElementById("stageRewardStickmanSvg");
const advStageWordDisplay = document.getElementById("advStageWordDisplay");
const advStagePoints = document.getElementById("advStagePoints");
const advTotalScore = document.getElementById("advTotalScore");
const advProgressAfter = document.getElementById("advProgressAfter");
const advStageMenuBtn = document.getElementById("advStageMenuBtn");
const advStageMapBtn = document.getElementById("advStageMapBtn");
const advNextStageBtn = document.getElementById("advNextStageBtn");

const adventureCompleteModal = document.getElementById("adventureCompleteModal");
const advCompleteIgn = document.getElementById("advCompleteIgn");
const finalCompleteStickmanSvg = document.getElementById("finalCompleteStickmanSvg");
const advFinalTotalScore = document.getElementById("advFinalTotalScore");
const advFinalHighScore = document.getElementById("advFinalHighScore");
const advCompleteMenuBtn = document.getElementById("advCompleteMenuBtn");
const advCompleteMapBtn = document.getElementById("advCompleteMapBtn");

const gameOverModal = document.getElementById("gameOverModal");
const gameOverTitle = document.getElementById("gameOverTitle");
const loseNewRecordBanner = document.getElementById("loseNewRecordBanner");
const loseIgnText = document.getElementById("loseIgnText");
const loseWordDisplay = document.getElementById("loseWordDisplay");
const finalScore = document.getElementById("finalScore");
const losePrevHighScore = document.getElementById("losePrevHighScore");
const loseHighScore = document.getElementById("loseHighScore");
const roundsSurvivedWrap = document.getElementById("roundsSurvivedWrap");
const roundsSurvived = document.getElementById("roundsSurvived");
const gameOverMenuBtn = document.getElementById("gameOverMenuBtn");
const loseAdventureMapBtn = document.getElementById("loseAdventureMapBtn");
const playAgainBtn = document.getElementById("playAgainBtn");

// Custom Meme Media Studio Elements
const mediaManagerModal = document.getElementById("mediaManagerModal");
const closeMediaManagerBtn = document.getElementById("closeMediaManagerBtn");
const doneMediaManagerBtn = document.getElementById("doneMediaManagerBtn");
const mediaDropZone = document.getElementById("mediaDropZone");
const mediaUploadEventSelect = document.getElementById("mediaUploadEventSelect");
const mediaFileInput = document.getElementById("mediaFileInput");
const mediaSelectFilesBtn = document.getElementById("mediaSelectFilesBtn");
const mediaUploadFeedback = document.getElementById("mediaUploadFeedback");
const mediaPlaybackMode = document.getElementById("mediaPlaybackMode");
const useBuiltInMemesToggle = document.getElementById("useBuiltInMemesToggle");
const mediaMuteToggle = document.getElementById("mediaMuteToggle");
const mediaVolumeSlider = document.getElementById("mediaVolumeSlider");
const mediaItemsList = document.getElementById("mediaItemsList");

// ==================== INITIALIZATION ====================

async function initGame() {
    selectedCategoryOption = HangmanStorage.getSelectedCategory() || "Random";
    categorySelect.value = selectedCategoryOption;
    menuCategorySelect.value = selectedCategoryOption;

    buildKeyboard();
    setupEventListeners();

    await HangmanMedia.init();
    applyStickmanTheme(HangmanStorage.getStickmanTheme());
    refreshAllDisplays();
    showScreen("menu");
}

function showScreen(screenName) {
    activeScreen = screenName;
    mainMenuScreen.classList.toggle("active", screenName === "menu");
    adventureHubScreen.classList.toggle("active", screenName === "adventure");
    gameContainer.classList.toggle("active", screenName === "game");

    if (screenName === "menu") {
        refreshMainMenu();
    } else if (screenName === "adventure") {
        refreshAdventureHub();
    }
}

function refreshAllDisplays() {
    const username = HangmanStorage.getUsername();
    ignInput.value = username;
    menuPreviewNameTag.textContent = username;
    characterIgnDisplay.textContent = username;
    recordBannerIgn.textContent = username;
    loseIgnText.textContent = username;
    advCompleteIgn.textContent = username;

    refreshMuteUI();
    refreshMainMenu();
}

function refreshMuteUI() {
    const prefs = HangmanStorage.getMediaPrefs();
    const isMuted = Boolean(prefs.muted);
    if (menuMuteBtn) {
        menuMuteBtn.textContent = isMuted ? "🔇 Sound: OFF" : "🔊 Sound: ON";
    }
    if (inGameMuteBtn) {
        inGameMuteBtn.textContent = isMuted ? "🔇" : "🔊";
    }
    if (mediaMuteToggle) {
        mediaMuteToggle.checked = isMuted;
    }
}

function refreshMainMenu() {
    const hs = HangmanStorage.getHighScore();
    const classicStats = HangmanStorage.getClassicStats();
    const adv = HangmanStorage.getAdventureProgress();
    const username = HangmanStorage.getUsername();
    const completedCount = HangmanAdventure.getCompletedCount(adv);
    const percent = HangmanAdventure.getPercentComplete(adv);
    const customCount = HangmanMedia.getItems().length;

    menuPreviewNameTag.textContent = username;
    menuHighScoreValue.textContent = hs.score;
    menuHighScoreHolder.textContent = hs.username;
    menuHighScoreModePill.textContent = hs.mode === "adventure" ? "ADVENTURE" : "CLASSIC";
    menuHighScoreMeta.textContent =
        hs.score > 0
            ? `Reached on ${hs.mode === "adventure" ? "Stage" : "Round"} ${hs.round}`
            : "Play a round to set your first record!";

    menuClassicBestRound.textContent = `Round ${classicStats.bestRound || 1}`;
    menuAdventurePercent.textContent = `${percent}%`;
    menuAdventureBar.style.width = `${percent}%`;
    menuAdventureText.textContent = `${completedCount} / ${HangmanAdventure.STAGES.length} Stages Completed`;

    quickContinueAdventureBtn.textContent =
        completedCount >= HangmanAdventure.STAGES.length
            ? "🏆 REPLAY STAGE 10"
            : `▶ CONTINUE STAGE ${adv.unlockedStage}`;

    menuMediaCountBadge.textContent = `${customCount} Custom`;
    highScoreDisplay.textContent = hs.score;
}

function refreshAdventureHub() {
    const adv = HangmanStorage.getAdventureProgress();
    HangmanAdventure.renderAdventureHub({
        stagesGridEl: adventureStagesGrid,
        progressBarEl: advProgressBar,
        progressTextEl: advProgressText,
        stickmanSvgEl: adventureStickmanSvg,
        scoreDisplayEl: advHubScore,
        continueBtnEl: advContinueBtn,
        progress: adv,
        username: HangmanStorage.getUsername(),
        themeName: HangmanStorage.getStickmanTheme(),
        onPlayStage: (stageNum) => startAdventureStage(stageNum)
    });
}

function applyStickmanTheme(themeName) {
    const validTheme = ["cyan", "gold", "crimson", "green", "purple"].includes(themeName)
        ? themeName
        : "cyan";

    [menuPreviewSvg, hangmanSvg].forEach((svg) => {
        if (!svg) return;
        svg.classList.remove("theme-cyan", "theme-gold", "theme-crimson", "theme-green", "theme-purple");
        svg.classList.add(`theme-${validTheme}`);
    });

    if (themeSwatches) {
        themeSwatches.querySelectorAll(".theme-swatch").forEach((btn) => {
            btn.classList.toggle("active", btn.dataset.theme === validTheme);
        });
    }
}

// ==================== MODE LAUNCHERS ====================

function startClassicGame() {
    gameMode = "classic";
    score = 0;
    round = 1;
    powerUpsRemaining = 3;
    runStartHighScore = HangmanStorage.getHighScore().score;
    newRecordNotifiedThisRun = false;
    HangmanStorage.recordClassicGameStart();

    modeBadge.textContent = "CLASSIC";
    modeBadge.classList.remove("adventure");
    roundLabel.textContent = "ROUND";
    categorySelectorBox.style.display = "flex";
    adventureStageBanner.style.display = "none";
    inGameRecordBanner.classList.remove("show");

    showScreen("game");
    startNewRound();
}

function startAdventureStage(stageNum) {
    gameMode = "adventure";
    currentStageNumber = stageNum;
    const adv = HangmanStorage.getAdventureProgress();
    score = adv.currentScore || 0;
    round = stageNum;
    powerUpsRemaining = Math.max(powerUpsRemaining, 3);
    runStartHighScore = HangmanStorage.getHighScore().score;
    newRecordNotifiedThisRun = false;

    const stage = HangmanAdventure.getStage(stageNum);
    modeBadge.textContent = `STAGE ${stage.stage}/10`;
    modeBadge.classList.add("adventure");
    roundLabel.textContent = "STAGE";
    categorySelectorBox.style.display = "none";
    adventureStageBanner.style.display = "flex";
    stageBannerTitle.textContent = `Stage ${stage.stage}: ${stage.name}`;
    stageBannerReward.textContent = `Unlocks: ${stage.rewardIcon} ${stage.rewardPartName}`;
    inGameRecordBanner.classList.remove("show");

    showScreen("game");
    startNewRound();
}

// ==================== ROUND & DIFFICULTY ENGINE ====================

function isBossRound() {
    if (gameMode === "adventure") {
        return HangmanAdventure.getStage(currentStageNumber).isBoss;
    }
    return round % 5 === 0;
}

function getClassicDifficultyInfo() {
    if (isBossRound()) return { label: "Boss", minLen: 10, maxLen: 99 };
    if (round <= 2 && score < 500) return { label: "Easy", minLen: 4, maxLen: 6 };
    if (round <= 4 && score < 1500) return { label: "Normal", minLen: 5, maxLen: 8 };
    return { label: "Hard", minLen: 7, maxLen: 99 };
}

function startNewRound() {
    isGameOver = false;
    isRoundWon = false;
    lives = MAX_LIVES;
    combo = 0;
    guessedLetters.clear();
    wrongLetters = [];

    if (isBossRound()) {
        bossBadge.classList.add("show");
        gameContainer.classList.add("boss-active");
        showToast("🔥 BOSS ROUND: Harder word! Beware of boss punishment!");
    } else {
        bossBadge.classList.remove("show");
        gameContainer.classList.remove("boss-active");
    }

    pickWord();
    updateWordDisplay();
    updateHangmanGraphic();
    updateHearts();
    updateReaction();
    updateComboDisplay();
    updateWrongLettersDisplay();
    resetKeyboardKeys();
    updateStatsDisplay();
}

function pickWord() {
    if (gameMode === "adventure") {
        const stage = HangmanAdventure.getStage(currentStageNumber);
        currentCategory = stage.category;
        difficultyTag.textContent = stage.difficulty;
        let candidate = HangmanAdventure.pickStageWord(currentStageNumber);
        if (stage.words.length > 1 && candidate === previousWord) {
            candidate = HangmanAdventure.pickStageWord(currentStageNumber);
        }
        currentWord = candidate;
        previousWord = currentWord;
        activeCategoryName.textContent = currentCategory;
        return;
    }

    const diff = getClassicDifficultyInfo();
    difficultyTag.textContent = diff.label;

    if (isBossRound()) {
        currentCategory = "Boss Concept";
        const pool = BOSS_WORDS.filter((w) => w !== previousWord);
        const list = pool.length > 0 ? pool : BOSS_WORDS;
        currentWord = list[Math.floor(Math.random() * list.length)].toUpperCase();
    } else {
        if (selectedCategoryOption === "Random") {
            const categories = Object.keys(WORD_CATEGORIES);
            currentCategory = categories[Math.floor(Math.random() * categories.length)];
        } else {
            currentCategory = selectedCategoryOption;
        }
        const words = WORD_CATEGORIES[currentCategory];
        const diffFiltered = words.filter(
            (w) => w.length >= diff.minLen && w.length <= diff.maxLen && w !== previousWord
        );
        const fallbackPool = words.filter((w) => w !== previousWord);
        const pool = diffFiltered.length > 0 ? diffFiltered : (fallbackPool.length > 0 ? fallbackPool : words);
        currentWord = pool[Math.floor(Math.random() * pool.length)].toUpperCase();
    }

    previousWord = currentWord;
    activeCategoryName.textContent = currentCategory;
}

// ==================== UI RENDERING ====================

function updateWordDisplay() {
    wordBlanks.innerHTML = "";
    for (let i = 0; i < currentWord.length; i++) {
        const letter = currentWord[i];
        const slot = document.createElement("div");
        slot.className = "letter-slot";
        if (guessedLetters.has(letter)) {
            slot.textContent = letter;
            slot.classList.add("revealed");
        } else {
            slot.textContent = "";
        }
        wordBlanks.appendChild(slot);
    }
}

function updateHangmanGraphic() {
    const mistakes = MAX_LIVES - lives;

    if (lives <= 1) {
        hangmanSvg.classList.add("danger");
    } else {
        hangmanSvg.classList.remove("danger");
    }

    hangmanPartIds.forEach((partId, index) => {
        const part = document.getElementById(partId);
        if (part) {
            part.classList.toggle("visible", index < mistakes);
        }
    });

    const ign = HangmanStorage.getUsername();
    if (lives <= 0) {
        stickmanCaption.textContent = `${ign} couldn't make it!`;
    } else if (lives === 1) {
        stickmanCaption.textContent = `Save ${ign}! Last life!`;
    } else if (mistakes === 0) {
        stickmanCaption.textContent = `${ign} is safe so far!`;
    } else {
        stickmanCaption.textContent = `${ign} has ${lives} lives left`;
    }
}

function updateHearts() {
    const hearts = heartsRow.querySelectorAll(".heart");
    hearts.forEach((heart, index) => {
        heart.classList.toggle("lost", index >= lives);
    });
}

function updateComboDisplay() {
    let multiplier = 1;
    if (combo >= 5) multiplier = 3;
    else if (combo >= 3) multiplier = 2;

    comboText.textContent = `COMBO: ${combo} (x${multiplier})`;
    comboBox.classList.toggle("boosted", multiplier > 1);
}

function updateReaction() {
    if (isRoundWon) {
        reactionEmoji.textContent = "😎";
        reactionStatus.textContent = "Victory!";
        return;
    }
    if (lives <= 0) {
        reactionEmoji.textContent = "💀";
        reactionStatus.textContent = "Game Over!";
        return;
    }

    if (lives === 6) {
        reactionEmoji.textContent = "😐";
        reactionStatus.textContent = "Ready to play";
    } else if (lives >= 4) {
        reactionEmoji.textContent = "😕";
        reactionStatus.textContent = "Careful now...";
    } else if (lives >= 2) {
        reactionEmoji.textContent = "😠";
        reactionStatus.textContent = "Getting close!";
    } else if (lives === 1) {
        reactionEmoji.textContent = "😡";
        reactionStatus.textContent = "1 life left! Danger!";
    }
}

function updateWrongLettersDisplay() {
    if (wrongLetters.length === 0) {
        wrongLettersList.innerHTML = '<span class="none-text">None</span>';
        return;
    }
    wrongLettersList.innerHTML = "";
    wrongLetters.forEach((letter) => {
        const pill = document.createElement("span");
        pill.className = "wrong-letter-pill";
        pill.textContent = letter;
        wrongLettersList.appendChild(pill);
    });
}

function updateStatsDisplay() {
    roundDisplay.textContent = gameMode === "adventure" ? `${currentStageNumber}/10` : round;
    scoreDisplay.textContent = score;
    powerUpCount.textContent = `${powerUpsRemaining} LEFT`;
    powerUpBtn.disabled = powerUpsRemaining <= 0;

    const result = HangmanStorage.updateHighScore(score, gameMode, gameMode === "adventure" ? currentStageNumber : round);
    highScoreDisplay.textContent = result.highScore.score;

    if (result.isNewRecord && score > runStartHighScore && !newRecordNotifiedThisRun) {
        newRecordNotifiedThisRun = true;
        inGameRecordBanner.classList.add("show");
        showToast(`🏆 NEW HIGH SCORE RECORD: ${score}!`);
    }
}

// ==================== KEYBOARD ====================

const KEYBOARD_ROWS = [
    ["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P"],
    ["A", "S", "D", "F", "G", "H", "J", "K", "L"],
    ["Z", "X", "C", "V", "B", "N", "M"]
];

function buildKeyboard() {
    keyboard.innerHTML = "";
    KEYBOARD_ROWS.forEach((row) => {
        const rowDiv = document.createElement("div");
        rowDiv.className = "keyboard-row";
        row.forEach((letter) => {
            const btn = document.createElement("button");
            btn.className = "key-btn";
            btn.textContent = letter;
            btn.id = `key-${letter}`;
            btn.addEventListener("click", () => handleGuess(letter));
            rowDiv.appendChild(btn);
        });
        keyboard.appendChild(rowDiv);
    });
}

function resetKeyboardKeys() {
    const keys = keyboard.querySelectorAll(".key-btn");
    keys.forEach((btn) => {
        btn.disabled = false;
        btn.className = "key-btn";
    });
}

function disableKey(letter, statusClass) {
    const btn = document.getElementById(`key-${letter}`);
    if (btn) {
        btn.disabled = true;
        btn.classList.add(statusClass);
    }
}

// ==================== GUESSING & WIN/LOSE LOGIC ====================

function anyModalOpen() {
    return (
        videoModal.classList.contains("active") ||
        winModal.classList.contains("active") ||
        gameOverModal.classList.contains("active") ||
        adventureStageModal.classList.contains("active") ||
        adventureCompleteModal.classList.contains("active") ||
        mediaManagerModal.classList.contains("active")
    );
}

function handleGuess(letter) {
    if (activeScreen !== "game") return;
    if (isGameOver || isRoundWon || guessedLetters.has(letter) || wrongLetters.includes(letter)) {
        return;
    }
    if (anyModalOpen()) {
        return;
    }

    if (currentWord.includes(letter)) {
        guessedLetters.add(letter);
        disableKey(letter, "correct");

        combo++;
        let multiplier = 1;
        if (combo >= 5) multiplier = 3;
        else if (combo >= 3) multiplier = 2;

        const pointsEarned = 50 * multiplier;
        score += pointsEarned;

        updateWordDisplay();
        updateComboDisplay();
        updateStatsDisplay();

        // Trigger custom "correct" meme/audio if player added any
        HangmanMedia.triggerEvent("correct", {
            title: "✅ NICE GUESS!",
            isBoss: isBossRound()
        });

        checkWinCondition();
    } else {
        wrongLetters.push(letter);
        disableKey(letter, "wrong");

        combo = 0;
        updateComboDisplay();

        lives--;
        updateHangmanGraphic();
        updateHearts();
        updateReaction();
        updateWrongLettersDisplay();

        gameContainer.classList.add("shake");
        setTimeout(() => gameContainer.classList.remove("shake"), 400);

        if (lives <= 0) {
            handleGameOver();
        } else {
            triggerMemePunishment();
        }
    }
}

function checkWinCondition() {
    for (let i = 0; i < currentWord.length; i++) {
        if (!guessedLetters.has(currentWord[i])) {
            return;
        }
    }

    isRoundWon = true;
    updateReaction();

    let roundBonus = 200 + lives * 50;
    if (isBossRound()) {
        roundBonus += 1000;
    }
    if (gameMode === "adventure") {
        const stage = HangmanAdventure.getStage(currentStageNumber);
        roundBonus += stage.bonusPoints;
    }

    score += roundBonus;
    updateStatsDisplay();

    if (gameMode === "adventure") {
        const updatedProgress = HangmanStorage.saveAdventureStageResult(
            currentStageNumber,
            roundBonus,
            score,
            HangmanAdventure.STAGES.length
        );
        HangmanMedia.triggerEvent("win", {
            title: isBossRound() ? "👑 BOSS STAGE CLEARED!" : "🎉 STAGE CLEARED!",
            isBoss: isBossRound(),
            autoSkipSeconds: 3,
            onClose: () => showAdventureWinModal(roundBonus, updatedProgress)
        });
    } else {
        HangmanMedia.triggerEvent("win", {
            title: isBossRound() ? "👑 BOSS DEFEATED REWARD!" : "🎉 ROUND CLEARED REWARD!",
            isBoss: isBossRound(),
            autoSkipSeconds: 3,
            onClose: () => showClassicWinModal(roundBonus)
        });
    }
}

function showClassicWinModal(roundBonus) {
    const hs = HangmanStorage.getHighScore();
    winWordDisplay.textContent = currentWord;
    winRoundPoints.textContent = `+${roundBonus}`;
    winTotalScore.textContent = score;
    winHighScore.textContent = hs.score;
    winRecordBanner.style.display = score > runStartHighScore ? "inline-block" : "none";
    winModal.classList.add("active");
}

function showAdventureWinModal(stageBonus, progress) {
    const stage = HangmanAdventure.getStage(currentStageNumber);
    const hs = HangmanStorage.getHighScore();
    const percent = HangmanAdventure.getPercentComplete(progress);

    if (currentStageNumber >= HangmanAdventure.STAGES.length) {
        advCompleteIgn.textContent = HangmanStorage.getUsername();
        advFinalTotalScore.textContent = score;
        advFinalHighScore.textContent = hs.score;
        HangmanAdventure.renderGiantStickmanSVG(
            finalCompleteStickmanSvg,
            progress.completedStages,
            HangmanStorage.getUsername(),
            HangmanStorage.getStickmanTheme(),
            stage.stage
        );
        adventureCompleteModal.classList.add("active");
        return;
    }

    advStageIcon.textContent = stage.rewardIcon;
    advStageClearTitle.textContent = `STAGE ${stage.stage} CLEARED!`;
    advStageRewardSubtitle.textContent = `Unlocked: ${stage.rewardPartName}`;
    advRecordBanner.style.display = score > runStartHighScore ? "inline-block" : "none";
    advStageWordDisplay.textContent = currentWord;
    advStagePoints.textContent = `+${stageBonus}`;
    advTotalScore.textContent = score;
    advProgressAfter.textContent = `${percent}%`;

    HangmanAdventure.renderGiantStickmanSVG(
        stageRewardStickmanSvg,
        progress.completedStages,
        HangmanStorage.getUsername(),
        HangmanStorage.getStickmanTheme(),
        stage.stage
    );

    adventureStageModal.classList.add("active");
}

function handleGameOver() {
    isGameOver = true;
    updateReaction();
    updateStatsDisplay();

    const hs = HangmanStorage.getHighScore();
    const beatRecord = score > runStartHighScore;

    HangmanMedia.triggerEvent("lose", {
        title: "💀 RAGE QUIT PUNISHMENT",
        isBoss: isBossRound(),
        autoSkipSeconds: 3,
        onClose: () => {
            loseIgnText.textContent = HangmanStorage.getUsername();
            loseWordDisplay.textContent = currentWord;
            finalScore.textContent = score;
            losePrevHighScore.textContent = runStartHighScore;
            loseHighScore.textContent = hs.score;
            loseNewRecordBanner.style.display = beatRecord ? "inline-block" : "none";

            if (gameMode === "adventure") {
                gameOverTitle.textContent = `STAGE ${currentStageNumber} FAILED`;
                roundsSurvivedWrap.style.display = "none";
                loseAdventureMapBtn.style.display = "inline-flex";
                playAgainBtn.textContent = "RETRY STAGE 🔄";
            } else {
                gameOverTitle.textContent = "GAME OVER";
                roundsSurvivedWrap.style.display = "block";
                roundsSurvived.textContent = round;
                loseAdventureMapBtn.style.display = "none";
                playAgainBtn.textContent = "PLAY AGAIN 🔄";
            }

            gameOverModal.classList.add("active");
        }
    });
}

// ==================== POWER-UPS & MEME PUNISHMENTS ====================

function usePowerUp() {
    if (activeScreen !== "game" || isGameOver || isRoundWon) return;
    if (powerUpsRemaining <= 0) {
        showToast("⚠️ No power-ups remaining!");
        return;
    }

    powerUpsRemaining--;
    updateStatsDisplay();

    // If user assigned custom media to "special", trigger it for power-up activation
    const hasCustomSpecial = HangmanMedia.getItems().some((m) => m.event === "special");
    if (hasCustomSpecial) {
        HangmanMedia.triggerEvent("special", {
            title: "⚡ MYSTERY POWER-UP ACTIVATED!",
            autoSkipSeconds: 2,
            onClose: () => applyRandomPowerUpEffect()
        });
    } else {
        applyRandomPowerUpEffect();
    }
}

function applyRandomPowerUpEffect() {
    const effectIndex = Math.floor(Math.random() * 4);

    switch (effectIndex) {
        case 0: {
            const unrevealedLetters = [];
            for (let i = 0; i < currentWord.length; i++) {
                const char = currentWord[i];
                if (!guessedLetters.has(char) && !unrevealedLetters.includes(char)) {
                    unrevealedLetters.push(char);
                }
            }
            if (unrevealedLetters.length > 0) {
                const letterToReveal = unrevealedLetters[Math.floor(Math.random() * unrevealedLetters.length)];
                showToast(`⚡ Power-Up: Revealed letter "${letterToReveal}"!`);
                handleGuess(letterToReveal);
            } else {
                score += 150;
                showToast("⚡ Power-Up: All letters revealed! +150 Points!");
                updateStatsDisplay();
            }
            break;
        }
        case 1: {
            if (lives < MAX_LIVES) {
                lives++;
                updateHangmanGraphic();
                updateHearts();
                updateReaction();
                showToast("❤️ Power-Up: Restored 1 Life!");
            } else {
                score += 200;
                showToast("❤️ Power-Up: Max Lives! Converted to +200 Points!");
                updateStatsDisplay();
            }
            break;
        }
        case 2: {
            const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
            const candidates = alphabet.filter(
                (char) =>
                    !currentWord.includes(char) &&
                    !wrongLetters.includes(char) &&
                    !document.getElementById(`key-${char}`)?.classList.contains("eliminated")
            );
            if (candidates.length > 0) {
                candidates.sort(() => 0.5 - Math.random());
                const toRemove = candidates.slice(0, 3);
                toRemove.forEach((char) => disableKey(char, "eliminated"));
                showToast(`🚫 Power-Up: Eliminated wrong letters [${toRemove.join(", ")}]!`);
            } else {
                score += 100;
                showToast("🚫 Power-Up: No letters to remove! +100 Points!");
                updateStatsDisplay();
            }
            break;
        }
        case 3: {
            showToast("🔄 Power-Up: Rerolled a new word!");
            pickWord();
            guessedLetters.clear();
            wrongLetters = [];
            updateWordDisplay();
            updateWrongLettersDisplay();
            resetKeyboardKeys();
            break;
        }
    }
}

function triggerMemePunishment() {
    const boss = isBossRound();
    HangmanMedia.triggerEvent("wrong", {
        title: boss ? "👹 BOSS PUNISHMENT!" : "⚠️ YOU'RE WRONG!",
        isBoss: boss,
        autoSkipSeconds: 3
    });
}

// ==================== CUSTOM MEME MEDIA MANAGER UI ====================

function openMediaManager() {
    mediaUploadFeedback.textContent = "";
    mediaUploadFeedback.classList.remove("error");
    HangmanMedia.renderManagerUI(mediaItemsList, (msg) => {
        mediaUploadFeedback.classList.remove("error");
        mediaUploadFeedback.textContent = msg;
        refreshMainMenu();
    });
    mediaManagerModal.classList.add("active");
}

function closeMediaManager() {
    HangmanMedia.stopActiveAudio();
    mediaManagerModal.classList.remove("active");
    refreshMainMenu();
}

async function handleMediaUploadFiles(fileList) {
    if (!fileList || fileList.length === 0) return;
    const assignedEvent = mediaUploadEventSelect.value || "wrong";
    const { added, errors } = await HangmanMedia.addMediaFiles(fileList, assignedEvent);

    if (errors.length > 0) {
        mediaUploadFeedback.classList.add("error");
        mediaUploadFeedback.textContent = errors.join(" ");
    } else if (added.length > 0) {
        mediaUploadFeedback.classList.remove("error");
        mediaUploadFeedback.textContent = `Added ${added.length} file(s) to ${HangmanMedia.EVENT_LABELS[assignedEvent]}!`;
    }

    HangmanMedia.renderManagerUI(mediaItemsList, (msg) => {
        mediaUploadFeedback.classList.remove("error");
        mediaUploadFeedback.textContent = msg;
        refreshMainMenu();
    });
    refreshMainMenu();
}

// ==================== TOAST & EVENT LISTENERS ====================

let toastTimer = null;
function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 3000);
}

function handleSaveIgn() {
    const saved = HangmanStorage.setUsername(ignInput.value);
    ignInput.value = saved;
    refreshAllDisplays();
    ignSavedBadge.textContent = "✓ Saved!";
    setTimeout(() => {
        ignSavedBadge.textContent = "Saved";
    }, 1600);
    showToast(`🧑 Stickman IGN set to "${saved}"!`);
}

function toggleGlobalMute() {
    const prefs = HangmanStorage.getMediaPrefs();
    const nextMuted = !prefs.muted;
    HangmanStorage.saveMediaPrefs({ muted: nextMuted });
    if (nextMuted) HangmanMedia.stopActiveAudio();
    refreshMuteUI();
    showToast(nextMuted ? "🔇 Sound Muted" : "🔊 Sound Enabled");
}

function setupEventListeners() {
    // Physical keyboard typing during active gameplay only
    window.addEventListener("keydown", (e) => {
        const tag = document.activeElement?.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
            return;
        }
        if (activeScreen === "game" && /^[a-zA-Z]$/.test(e.key)) {
            handleGuess(e.key.toUpperCase());
        }
    });

    // Main Menu IGN & Theme
    saveIgnBtn.addEventListener("click", handleSaveIgn);
    ignInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
            e.preventDefault();
            handleSaveIgn();
        }
    });
    ignInput.addEventListener("input", () => {
        const preview = ignInput.value.trim() || "StickHero";
        menuPreviewNameTag.textContent = preview;
    });

    themeSwatches.addEventListener("click", (e) => {
        const btn = e.target.closest(".theme-swatch");
        if (!btn) return;
        const chosen = HangmanStorage.setStickmanTheme(btn.dataset.theme);
        applyStickmanTheme(chosen);
        showToast(`🎨 Stickman style updated!`);
    });

    // Category Sync
    menuCategorySelect.addEventListener("change", (e) => {
        selectedCategoryOption = e.target.value;
        categorySelect.value = selectedCategoryOption;
        HangmanStorage.setSelectedCategory(selectedCategoryOption);
    });

    categorySelect.addEventListener("change", (e) => {
        selectedCategoryOption = e.target.value;
        menuCategorySelect.value = selectedCategoryOption;
        HangmanStorage.setSelectedCategory(selectedCategoryOption);
        showToast(`Category set to: ${selectedCategoryOption}`);
        if (gameMode === "classic" && activeScreen === "game") {
            startNewRound();
        }
    });

    // Menu Navigation Buttons
    startClassicBtn.addEventListener("click", startClassicGame);
    openAdventureBtn.addEventListener("click", () => showScreen("adventure"));
    quickContinueAdventureBtn.addEventListener("click", () => {
        const adv = HangmanStorage.getAdventureProgress();
        const completed = HangmanAdventure.getCompletedCount(adv);
        const target = completed >= HangmanAdventure.STAGES.length ? HangmanAdventure.STAGES.length : adv.unlockedStage;
        startAdventureStage(target);
    });

    advBackToMenuBtn.addEventListener("click", () => showScreen("menu"));
    backToMenuBtn.addEventListener("click", () => {
        HangmanMedia.closeMediaModal();
        showScreen("menu");
    });

    resetAdventureBtn.addEventListener("click", () => {
        if (confirm("Reset Adventure Mode progress back to Stage 1? Your overall High Score record will be kept.")) {
            HangmanStorage.resetAdventureProgress();
            refreshAdventureHub();
            refreshMainMenu();
            showToast("↺ Adventure progress reset to Stage 1.");
        }
    });

    // Power-up & Video Modal Buttons
    powerUpBtn.addEventListener("click", usePowerUp);
    skipVideoBtn.addEventListener("click", () => HangmanMedia.closeMediaModal());
    closeVideoBtn.addEventListener("click", () => HangmanMedia.closeMediaModal());

    // Classic Win Modal
    nextRoundBtn.addEventListener("click", () => {
        winModal.classList.remove("active");
        round++;
        if (powerUpsRemaining < 3) {
            powerUpsRemaining++;
            showToast("🎁 Round Bonus: +1 Power-up gained!");
        }
        startNewRound();
    });
    winMenuBtn.addEventListener("click", () => {
        winModal.classList.remove("active");
        showScreen("menu");
    });

    // Adventure Stage Clear & Completion Modals
    advNextStageBtn.addEventListener("click", () => {
        adventureStageModal.classList.remove("active");
        if (powerUpsRemaining < 3) {
            powerUpsRemaining++;
        }
        const nextStage = Math.min(HangmanAdventure.STAGES.length, currentStageNumber + 1);
        startAdventureStage(nextStage);
    });
    advStageMapBtn.addEventListener("click", () => {
        adventureStageModal.classList.remove("active");
        showScreen("adventure");
    });
    advStageMenuBtn.addEventListener("click", () => {
        adventureStageModal.classList.remove("active");
        showScreen("menu");
    });

    advCompleteMapBtn.addEventListener("click", () => {
        adventureCompleteModal.classList.remove("active");
        showScreen("adventure");
    });
    advCompleteMenuBtn.addEventListener("click", () => {
        adventureCompleteModal.classList.remove("active");
        showScreen("menu");
    });

    // Game Over Modal
    playAgainBtn.addEventListener("click", () => {
        gameOverModal.classList.remove("active");
        if (gameMode === "adventure") {
            startAdventureStage(currentStageNumber);
        } else {
            startClassicGame();
        }
    });
    loseAdventureMapBtn.addEventListener("click", () => {
        gameOverModal.classList.remove("active");
        showScreen("adventure");
    });
    gameOverMenuBtn.addEventListener("click", () => {
        gameOverModal.classList.remove("active");
        showScreen("menu");
    });

    // Mute Buttons
    menuMuteBtn.addEventListener("click", toggleGlobalMute);
    inGameMuteBtn.addEventListener("click", toggleGlobalMute);

    // Custom Meme Media Studio Listeners
    openMediaManagerBtn.addEventListener("click", openMediaManager);
    inGameMediaBtn.addEventListener("click", openMediaManager);
    closeMediaManagerBtn.addEventListener("click", closeMediaManager);
    doneMediaManagerBtn.addEventListener("click", closeMediaManager);

    mediaSelectFilesBtn.addEventListener("click", () => mediaFileInput.click());
    mediaFileInput.addEventListener("change", async (e) => {
        const files = Array.from(e.target.files || []);
        mediaFileInput.value = "";
        await handleMediaUploadFiles(files);
    });

    mediaDropZone.addEventListener("dragover", (e) => {
        e.preventDefault();
        mediaDropZone.classList.add("drag-over");
    });
    mediaDropZone.addEventListener("dragleave", () => {
        mediaDropZone.classList.remove("drag-over");
    });
    mediaDropZone.addEventListener("drop", (e) => {
        e.preventDefault();
        mediaDropZone.classList.remove("drag-over");
        handleMediaUploadFiles(e.dataTransfer.files);
    });

    mediaPlaybackMode.addEventListener("change", (e) => {
        HangmanStorage.saveMediaPrefs({ playbackMode: e.target.value });
    });
    useBuiltInMemesToggle.addEventListener("change", (e) => {
        HangmanStorage.saveMediaPrefs({ useBuiltInMemes: e.target.checked });
    });
    mediaMuteToggle.addEventListener("change", (e) => {
        HangmanStorage.saveMediaPrefs({ muted: e.target.checked });
        if (e.target.checked) HangmanMedia.stopActiveAudio();
        refreshMuteUI();
    });
    mediaVolumeSlider.addEventListener("input", (e) => {
        HangmanStorage.saveMediaPrefs({ volume: Number(e.target.value) / 100 });
    });
}

window.addEventListener("DOMContentLoaded", initGame);
