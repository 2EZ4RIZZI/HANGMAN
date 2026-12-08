/**
 * storage.js
 * Persistent localStorage manager for Hangman Neon Arcade Edition.
 * Handles player IGN, high scores, customization, Classic & Adventure progress,
 * and media preferences safely with backward compatibility.
 */
(function (global) {
    "use strict";

    const STORAGE_KEY = "hangman_save_v2";
    const LEGACY_HIGH_SCORE_KEY = "hangman_high_score";

    const DEFAULT_DATA = {
        username: "StickHero",
        stickmanTheme: "cyan",
        selectedCategory: "Random",
        highScore: {
            score: 0,
            username: "StickHero",
            mode: "classic",
            round: 1,
            achievedAt: null
        },
        classic: {
            bestScore: 0,
            bestRound: 1,
            gamesPlayed: 0
        },
        adventure: {
            unlockedStage: 1,
            completedStages: [],
            bestScore: 0,
            currentScore: 0,
            stageScores: {}
        },
        mediaPrefs: {
            playbackMode: "custom_first", // "custom_first" | "mix" | "builtin_only"
            useBuiltInMemes: true,
            volume: 0.85,
            muted: false,
            customItemsMeta: []
        }
    };

    function cloneDefaults() {
        return JSON.parse(JSON.stringify(DEFAULT_DATA));
    }

    function sanitizeUsername(name) {
        if (typeof name !== "string") return "StickHero";
        const cleaned = name.trim().replace(/\s+/g, " ").slice(0, 18);
        return cleaned.length > 0 ? cleaned : "StickHero";
    }

    function mergeWithDefaults(parsed) {
        const base = cloneDefaults();
        if (!parsed || typeof parsed !== "object") return base;

        base.username = sanitizeUsername(parsed.username);
        if (["cyan", "gold", "crimson", "green", "purple"].includes(parsed.stickmanTheme)) {
            base.stickmanTheme = parsed.stickmanTheme;
        }
        if (typeof parsed.selectedCategory === "string" && parsed.selectedCategory) {
            base.selectedCategory = parsed.selectedCategory;
        }

        if (parsed.highScore && typeof parsed.highScore === "object") {
            base.highScore.score = Math.max(0, parseInt(parsed.highScore.score, 10) || 0);
            base.highScore.username = sanitizeUsername(parsed.highScore.username || base.username);
            base.highScore.mode = parsed.highScore.mode === "adventure" ? "adventure" : "classic";
            base.highScore.round = Math.max(1, parseInt(parsed.highScore.round, 10) || 1);
            base.highScore.achievedAt = parsed.highScore.achievedAt || null;
        }

        if (parsed.classic && typeof parsed.classic === "object") {
            base.classic.bestScore = Math.max(0, parseInt(parsed.classic.bestScore, 10) || 0);
            base.classic.bestRound = Math.max(1, parseInt(parsed.classic.bestRound, 10) || 1);
            base.classic.gamesPlayed = Math.max(0, parseInt(parsed.classic.gamesPlayed, 10) || 0);
        }

        if (parsed.adventure && typeof parsed.adventure === "object") {
            const unlocked = parseInt(parsed.adventure.unlockedStage, 10) || 1;
            base.adventure.unlockedStage = Math.min(10, Math.max(1, unlocked));
            if (Array.isArray(parsed.adventure.completedStages)) {
                base.adventure.completedStages = Array.from(
                    new Set(
                        parsed.adventure.completedStages
                            .map((n) => parseInt(n, 10))
                            .filter((n) => n >= 1 && n <= 10)
                    )
                ).sort((a, b) => a - b);
            }
            base.adventure.bestScore = Math.max(0, parseInt(parsed.adventure.bestScore, 10) || 0);
            base.adventure.currentScore = Math.max(0, parseInt(parsed.adventure.currentScore, 10) || 0);
            if (parsed.adventure.stageScores && typeof parsed.adventure.stageScores === "object") {
                base.adventure.stageScores = { ...parsed.adventure.stageScores };
            }
        }

        if (parsed.mediaPrefs && typeof parsed.mediaPrefs === "object") {
            if (["custom_first", "mix", "builtin_only"].includes(parsed.mediaPrefs.playbackMode)) {
                base.mediaPrefs.playbackMode = parsed.mediaPrefs.playbackMode;
            }
            base.mediaPrefs.useBuiltInMemes = parsed.mediaPrefs.useBuiltInMemes !== false;
            const vol = Number(parsed.mediaPrefs.volume);
            base.mediaPrefs.volume = Number.isFinite(vol) ? Math.min(1, Math.max(0, vol)) : 0.85;
            base.mediaPrefs.muted = Boolean(parsed.mediaPrefs.muted);
            if (Array.isArray(parsed.mediaPrefs.customItemsMeta)) {
                base.mediaPrefs.customItemsMeta = parsed.mediaPrefs.customItemsMeta.filter(
                    (item) => item && typeof item.id === "string" && typeof item.name === "string"
                );
            }
        }

        return base;
    }

    function loadData() {
        let data = cloneDefaults();
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                data = mergeWithDefaults(JSON.parse(raw));
            }
            // Migrate legacy high score if higher
            const legacyRaw = localStorage.getItem(LEGACY_HIGH_SCORE_KEY);
            const legacyScore = parseInt(legacyRaw, 10) || 0;
            if (legacyScore > data.highScore.score) {
                data.highScore.score = legacyScore;
                data.highScore.username = data.username;
                data.classic.bestScore = Math.max(data.classic.bestScore, legacyScore);
            }
        } catch (err) {
            console.warn("Could not read localStorage save data, using defaults:", err);
        }
        return data;
    }

    function saveData(data) {
        try {
            const clean = mergeWithDefaults(data);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
            localStorage.setItem(LEGACY_HIGH_SCORE_KEY, String(clean.highScore.score));
            return true;
        } catch (err) {
            console.warn("Could not save to localStorage:", err);
            return false;
        }
    }

    let state = loadData();

    const HangmanStorage = {
        getState() {
            return state;
        },

        reload() {
            state = loadData();
            return state;
        },

        getUsername() {
            return state.username;
        },

        setUsername(name) {
            state.username = sanitizeUsername(name);
            saveData(state);
            return state.username;
        },

        getStickmanTheme() {
            return state.stickmanTheme;
        },

        setStickmanTheme(theme) {
            if (["cyan", "gold", "crimson", "green", "purple"].includes(theme)) {
                state.stickmanTheme = theme;
                saveData(state);
            }
            return state.stickmanTheme;
        },

        getSelectedCategory() {
            return state.selectedCategory;
        },

        setSelectedCategory(cat) {
            state.selectedCategory = cat || "Random";
            saveData(state);
        },

        getHighScore() {
            return { ...state.highScore };
        },

        updateHighScore(score, mode = "classic", round = 1) {
            const numericScore = Math.max(0, parseInt(score, 10) || 0);
            const previousScore = state.highScore.score;
            let isNewRecord = false;

            if (numericScore > state.highScore.score) {
                isNewRecord = true;
                state.highScore = {
                    score: numericScore,
                    username: state.username,
                    mode: mode === "adventure" ? "adventure" : "classic",
                    round: Math.max(1, parseInt(round, 10) || 1),
                    achievedAt: new Date().toISOString()
                };
            }

            if (mode === "classic") {
                if (numericScore > state.classic.bestScore) {
                    state.classic.bestScore = numericScore;
                }
                if (round > state.classic.bestRound) {
                    state.classic.bestRound = round;
                }
            } else if (mode === "adventure") {
                if (numericScore > state.adventure.bestScore) {
                    state.adventure.bestScore = numericScore;
                }
            }

            saveData(state);
            return {
                isNewRecord,
                previousScore,
                highScore: { ...state.highScore }
            };
        },

        recordClassicGameStart() {
            state.classic.gamesPlayed = (state.classic.gamesPlayed || 0) + 1;
            saveData(state);
        },

        getClassicStats() {
            return { ...state.classic };
        },

        getAdventureProgress() {
            return {
                unlockedStage: state.adventure.unlockedStage,
                completedStages: [...state.adventure.completedStages],
                bestScore: state.adventure.bestScore,
                currentScore: state.adventure.currentScore,
                stageScores: { ...state.adventure.stageScores }
            };
        },

        saveAdventureStageResult(stageNum, stageScore, totalCampaignScore, totalStages = 10) {
            const stage = Math.min(totalStages, Math.max(1, parseInt(stageNum, 10) || 1));
            if (!state.adventure.completedStages.includes(stage)) {
                state.adventure.completedStages.push(stage);
                state.adventure.completedStages.sort((a, b) => a - b);
            }
            if (stage >= state.adventure.unlockedStage && stage < totalStages) {
                state.adventure.unlockedStage = stage + 1;
            }
            const prevStageBest = parseInt(state.adventure.stageScores[stage], 10) || 0;
            if (stageScore > prevStageBest) {
                state.adventure.stageScores[stage] = stageScore;
            }
            state.adventure.currentScore = Math.max(0, parseInt(totalCampaignScore, 10) || 0);
            if (state.adventure.currentScore > state.adventure.bestScore) {
                state.adventure.bestScore = state.adventure.currentScore;
            }
            saveData(state);
            return this.getAdventureProgress();
        },

        setAdventureCurrentScore(score) {
            state.adventure.currentScore = Math.max(0, parseInt(score, 10) || 0);
            saveData(state);
        },

        resetAdventureProgress() {
            state.adventure.unlockedStage = 1;
            state.adventure.completedStages = [];
            state.adventure.currentScore = 0;
            state.adventure.stageScores = {};
            saveData(state);
            return this.getAdventureProgress();
        },

        getMediaPrefs() {
            return {
                ...state.mediaPrefs,
                customItemsMeta: [...state.mediaPrefs.customItemsMeta]
            };
        },

        saveMediaPrefs(partial) {
            state.mediaPrefs = {
                ...state.mediaPrefs,
                ...partial
            };
            saveData(state);
            return this.getMediaPrefs();
        }
    };

    global.HangmanStorage = HangmanStorage;
})(window);
