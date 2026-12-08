/**
 * adventure.js
 * Stage-by-stage Adventure Mode with progressive difficulty and
 * a multi-part Giant Stickman reward illustration.
 */
(function (global) {
    "use strict";

    const STAGES = [
        {
            stage: 1,
            name: "The Awakening",
            subtitle: "Warm-up trial in the neon arena",
            category: "Animals",
            difficulty: "Easy",
            isBoss: false,
            rewardPartName: "Neon Pedestal & Grid",
            rewardIcon: "🟦",
            bonusPoints: 250,
            words: ["LION", "PANDA", "ZEBRA", "KOALA", "TIGER"]
        },
        {
            stage: 2,
            name: "First Steps",
            subtitle: "Fuel up and stand your ground",
            category: "Food",
            difficulty: "Easy",
            isBoss: false,
            rewardPartName: "Cyber Boots & Legs",
            rewardIcon: "🦿",
            bonusPoints: 300,
            words: ["PIZZA", "SUSHI", "PASTA", "TACOS", "DONUT"]
        },
        {
            stage: 3,
            name: "Standing Tall",
            subtitle: "Build momentum on the field",
            category: "Sports",
            difficulty: "Medium",
            isBoss: false,
            rewardPartName: "Armored Torso & Core",
            rewardIcon: "🛡️",
            bonusPoints: 350,
            words: ["SOCCER", "TENNIS", "BOXING", "HOCKEY", "RUGBY"]
        },
        {
            stage: 4,
            name: "Iron Reach",
            subtitle: "Forge cybernetic defenses",
            category: "Technology",
            difficulty: "Medium",
            isBoss: false,
            rewardPartName: "Left Arm & Shield",
            rewardIcon: "🦾",
            bonusPoints: 400,
            words: ["ROBOT", "CAMERA", "CIRCUIT", "BATTERY", "MONITOR"]
        },
        {
            stage: 5,
            name: "Gatekeeper Boss",
            subtitle: "Defeat the mid-journey guardian!",
            category: "Boss Concept",
            difficulty: "Boss",
            isBoss: true,
            rewardPartName: "Right Arm & Plasma Blade",
            rewardIcon: "⚔️",
            bonusPoints: 800,
            words: ["HIPPOPOTAMUS", "RATATOUILLE", "SNOWBOARDING", "SUPERCOMPUTER"]
        },
        {
            stage: 6,
            name: "Mind Awakened",
            subtitle: "Unlock the Stickman's intellect",
            category: "Programming",
            difficulty: "Medium-Hard",
            isBoss: false,
            rewardPartName: "Head & Neon Visor",
            rewardIcon: "🕶️",
            bonusPoints: 450,
            words: ["PYTHON", "SYNTAX", "OBJECT", "BOOLEAN", "COMPILER"]
        },
        {
            stage: 7,
            name: "Crown of Sparks",
            subtitle: "Master tricky wildlife & feasts",
            category: "Animals",
            difficulty: "Hard",
            isBoss: false,
            rewardPartName: "Cyber Crown & Halo",
            rewardIcon: "👑",
            bonusPoints: 500,
            words: ["FLAMINGO", "ELEPHANT", "KANGAROO", "CROCODILE", "OCTOPUS"]
        },
        {
            stage: 8,
            name: "Wings of Velocity",
            subtitle: "Soar beyond the limits",
            category: "Technology",
            difficulty: "Hard",
            isBoss: false,
            rewardPartName: "Holo-Wings & Cape",
            rewardIcon: "🪽",
            bonusPoints: 600,
            words: ["SATELLITE", "BLUETOOTH", "SMARTPHONE", "KEYBOARD", "DATABASE"]
        },
        {
            stage: 9,
            name: "Power Surge",
            subtitle: "High-level code mastery",
            category: "Programming",
            difficulty: "Very Hard",
            isBoss: false,
            rewardPartName: "Companion Drone & Sparks",
            rewardIcon: "⚡",
            bonusPoints: 700,
            words: ["JAVASCRIPT", "ALGORITHM", "FRAMEWORK", "DEBUGGER", "FUNCTION"]
        },
        {
            stage: 10,
            name: "Final Boss: Legend",
            subtitle: "Complete the Stickman masterpiece!",
            category: "Boss Concept",
            difficulty: "Final Boss",
            isBoss: true,
            rewardPartName: "Heroic Aura & Legend Trophy",
            rewardIcon: "🏆",
            bonusPoints: 1500,
            words: ["ASYNCHRONOUS", "POLYMORPHISM", "CRYPTOGRAPHY", "CYBERSECURITY", "MULTITHREADING"]
        }
    ];

    const THEME_PALETTES = {
        cyan: { primary: "#00d2ff", secondary: "#00f59b", glow: "rgba(0, 210, 255, 0.55)" },
        gold: { primary: "#ffbe0b", secondary: "#ff7b00", glow: "rgba(255, 190, 11, 0.55)" },
        crimson: { primary: "#ff3366", secondary: "#ff758f", glow: "rgba(255, 51, 102, 0.55)" },
        green: { primary: "#00f59b", secondary: "#00bbf9", glow: "rgba(0, 245, 155, 0.55)" },
        purple: { primary: "#c77dff", secondary: "#00d2ff", glow: "rgba(199, 125, 255, 0.55)" }
    };

    function getStage(stageNum) {
        return STAGES.find((s) => s.stage === stageNum) || STAGES[0];
    }

    function pickStageWord(stageNum) {
        const stage = getStage(stageNum);
        const idx = Math.floor(Math.random() * stage.words.length);
        return stage.words[idx].toUpperCase();
    }

    function getCompletedCount(progress) {
        if (!progress || !Array.isArray(progress.completedStages)) return 0;
        return progress.completedStages.length;
    }

    function getPercentComplete(progress) {
        return Math.round((getCompletedCount(progress) / STAGES.length) * 100);
    }

    function getThemePalette(themeName) {
        return THEME_PALETTES[themeName] || THEME_PALETTES.cyan;
    }

    /**
     * Renders the multi-stage Giant Stickman illustration into an SVG element.
     * Each stage 1..10 unlocks a dedicated SVG <g> layer.
     */
    function renderGiantStickmanSVG(svgEl, completedStages = [], username = "StickHero", themeName = "cyan", newlyUnlockedStage = null) {
        if (!svgEl) return;
        const completedSet = new Set(completedStages);
        const palette = getThemePalette(themeName);
        const has = (stageNum) => completedSet.has(stageNum);

        const layerCls = (stageNum) => {
            const unlocked = has(stageNum);
            const justNew = newlyUnlockedStage === stageNum;
            return `giant-layer ${unlocked ? "unlocked" : "locked"} ${justNew ? "just-unlocked" : ""}`;
        };

        const safeName = String(username || "StickHero")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");

        svgEl.innerHTML = `
            <defs>
                <radialGradient id="giantAuraGrad" cx="50%" cy="48%" r="50%">
                    <stop offset="0%" stop-color="${palette.primary}" stop-opacity="0.35" />
                    <stop offset="60%" stop-color="${palette.secondary}" stop-opacity="0.12" />
                    <stop offset="100%" stop-color="#0a0e17" stop-opacity="0" />
                </radialGradient>
                <linearGradient id="giantBodyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="${palette.primary}" />
                    <stop offset="100%" stop-color="${palette.secondary}" />
                </linearGradient>
                <filter id="neonStickGlow" x="-30%" y="-30%" width="160%" height="160%">
                    <feGaussianBlur stdDeviation="3.5" result="blur" />
                    <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                    </feMerge>
                </filter>
            </defs>

            <!-- Stage 10: Full Heroic Background Aura & Trophy -->
            <g class="${layerCls(10)}" data-stage="10">
                <circle cx="160" cy="180" r="145" fill="url(#giantAuraGrad)" />
                <polygon points="45,45 49,55 60,55 51,61 54,72 45,65 36,72 39,61 30,55 41,55" fill="#ffbe0b" />
                <polygon points="275,55 278,63 287,63 280,68 282,76 275,71 268,76 270,68 263,63 272,63" fill="#ffbe0b" />
                <g transform="translate(248, 282)">
                    <path d="M8,0 L28,0 L26,18 C25,25 11,25 10,18 Z" fill="#ffbe0b" stroke="#fff4b8" stroke-width="1.5"/>
                    <path d="M8,4 C1,4 1,14 9,15 M28,4 C35,4 35,14 27,15" fill="none" stroke="#ffbe0b" stroke-width="2.5"/>
                    <rect x="15" y="23" width="6" height="8" fill="#ffbe0b"/>
                    <rect x="10" y="31" width="16" height="5" rx="2" fill="#ff7b00"/>
                </g>
            </g>

            <!-- Stage 8: Holo-Wings & Cape -->
            <g class="${layerCls(8)}" data-stage="8">
                <path d="M160,150 L95,115 L72,155 L112,175 L82,195 L138,195 Z"
                      fill="${palette.secondary}" fill-opacity="0.22" stroke="${palette.secondary}" stroke-width="3" stroke-linejoin="round" />
                <path d="M160,150 L225,115 L248,155 L208,175 L238,195 L182,195 Z"
                      fill="${palette.secondary}" fill-opacity="0.22" stroke="${palette.secondary}" stroke-width="3" stroke-linejoin="round" />
                <path d="M142,152 L118,262 L160,248 L202,262 L178,152 Z"
                      fill="${palette.primary}" fill-opacity="0.16" stroke="${palette.primary}" stroke-width="2.5" />
            </g>

            <!-- Stage 1: Neon Pedestal & Grid -->
            <g class="${layerCls(1)}" data-stage="1">
                <ellipse cx="160" cy="338" rx="115" ry="18" fill="${palette.primary}" fill-opacity="0.14" stroke="${palette.primary}" stroke-width="2.5" />
                <rect x="85" y="325" width="150" height="22" rx="11" fill="#131b2a" stroke="url(#giantBodyGrad)" stroke-width="3" />
                <text x="160" y="340" text-anchor="middle" fill="#ffffff" font-size="11" font-weight="800" letter-spacing="1.5">${safeName}</text>
            </g>

            <!-- Stage 2: Cyber Boots & Legs -->
            <g class="${layerCls(2)}" data-stage="2" filter="url(#neonStickGlow)">
                <line x1="160" y1="228" x2="125" y2="305" stroke="url(#giantBodyGrad)" stroke-width="10" stroke-linecap="round" />
                <line x1="160" y1="228" x2="195" y2="305" stroke="url(#giantBodyGrad)" stroke-width="10" stroke-linecap="round" />
                <path d="M110,305 L134,305 L134,322 L104,322 Q104,310 110,305 Z" fill="${palette.secondary}" stroke="#ffffff" stroke-width="2" />
                <path d="M186,305 L210,305 Q216,310 216,322 L186,322 Z" fill="${palette.secondary}" stroke="#ffffff" stroke-width="2" />
            </g>

            <!-- Stage 3: Armored Torso & Core -->
            <g class="${layerCls(3)}" data-stage="3" filter="url(#neonStickGlow)">
                <line x1="160" y1="138" x2="160" y2="232" stroke="url(#giantBodyGrad)" stroke-width="12" stroke-linecap="round" />
                <polygon points="134,146 186,146 175,208 145,208" fill="#131b2a" stroke="${palette.primary}" stroke-width="3.5" stroke-linejoin="round" />
                <circle cx="160" cy="174" r="11" fill="${palette.secondary}" stroke="#ffffff" stroke-width="2" />
                <circle cx="160" cy="174" r="5" fill="#ffffff" />
            </g>

            <!-- Stage 4: Left Arm & Shield Gauntlet -->
            <g class="${layerCls(4)}" data-stage="4" filter="url(#neonStickGlow)">
                <polyline points="145,152 108,182 96,214" fill="none" stroke="url(#giantBodyGrad)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" />
                <polygon points="78,195 108,195 108,224 93,238 78,224" fill="#1c2638" stroke="${palette.primary}" stroke-width="3" />
                <line x1="93" y1="203" x2="93" y2="227" stroke="${palette.secondary}" stroke-width="2.5" />
                <line x1="84" y1="212" x2="102" y2="212" stroke="${palette.secondary}" stroke-width="2.5" />
            </g>

            <!-- Stage 5: Right Arm & Plasma Blade -->
            <g class="${layerCls(5)}" data-stage="5" filter="url(#neonStickGlow)">
                <polyline points="175,152 214,178 232,155" fill="none" stroke="url(#giantBodyGrad)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" />
                <rect x="228" y="148" width="12" height="14" rx="3" fill="#ffbe0b" />
                <path d="M234,148 L244,78 L250,148 Z" fill="#00f59b" stroke="#ffffff" stroke-width="1.8" />
            </g>

            <!-- Stage 6: Head & Neon Visor -->
            <g class="${layerCls(6)}" data-stage="6" filter="url(#neonStickGlow)">
                <circle cx="160" cy="106" r="30" fill="#131b2a" stroke="url(#giantBodyGrad)" stroke-width="6" />
                <rect x="140" y="96" width="40" height="14" rx="7" fill="${palette.primary}" stroke="#ffffff" stroke-width="1.8" />
                <line x1="147" y1="103" x2="173" y2="103" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" />
                <path d="M149,120 Q160,128 171,120" fill="none" stroke="${palette.secondary}" stroke-width="3" stroke-linecap="round" />
            </g>

            <!-- Stage 7: Cyber Crown & Halo -->
            <g class="${layerCls(7)}" data-stage="7" filter="url(#neonStickGlow)">
                <ellipse cx="160" cy="60" rx="36" ry="7" fill="none" stroke="#ffbe0b" stroke-width="3" />
                <polygon points="136,79 142,57 153,71 160,51 167,71 178,57 184,79" fill="#ffbe0b" stroke="#fff4b8" stroke-width="2" stroke-linejoin="round" />
            </g>

            <!-- Stage 9: Companion Drone & Lightning Sparks -->
            <g class="${layerCls(9)}" data-stage="9" filter="url(#neonStickGlow)">
                <circle cx="72" cy="96" r="14" fill="#1c2638" stroke="${palette.primary}" stroke-width="3" />
                <circle cx="72" cy="96" r="5" fill="#00f59b" />
                <line x1="52" y1="96" x2="58" y2="96" stroke="${palette.secondary}" stroke-width="3" stroke-linecap="round" />
                <line x1="86" y1="96" x2="92" y2="96" stroke="${palette.secondary}" stroke-width="3" stroke-linecap="round" />
                <polyline points="260,210 248,225 262,228 249,246" fill="none" stroke="#ffbe0b" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
                <polyline points="56,245 68,258 54,264 68,280" fill="none" stroke="${palette.primary}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
            </g>
        `;
    }

    function renderAdventureHub(options) {
        const {
            stagesGridEl,
            progressBarEl,
            progressTextEl,
            stickmanSvgEl,
            scoreDisplayEl,
            continueBtnEl,
            progress,
            username,
            themeName,
            onPlayStage
        } = options;

        const completedCount = getCompletedCount(progress);
        const percent = getPercentComplete(progress);
        const unlockedStage = progress.unlockedStage || 1;
        const completedSet = new Set(progress.completedStages || []);

        if (progressBarEl) {
            progressBarEl.style.width = `${percent}%`;
        }
        if (progressTextEl) {
            progressTextEl.textContent = `${completedCount} / ${STAGES.length} Stages Completed (${percent}% Stickman Built)`;
        }
        if (scoreDisplayEl) {
            scoreDisplayEl.textContent = progress.currentScore || 0;
        }
        if (continueBtnEl) {
            const nextPlayable = completedCount >= STAGES.length ? STAGES.length : unlockedStage;
            continueBtnEl.textContent =
                completedCount >= STAGES.length
                    ? "🏆 Replay Final Stage 10"
                    : `▶ Continue Stage ${nextPlayable}`;
            continueBtnEl.onclick = () => onPlayStage(nextPlayable);
        }

        renderGiantStickmanSVG(stickmanSvgEl, progress.completedStages, username, themeName, null);

        if (!stagesGridEl) return;
        stagesGridEl.innerHTML = "";

        STAGES.forEach((st) => {
            const isCompleted = completedSet.has(st.stage);
            const isUnlocked = st.stage <= unlockedStage || isCompleted;

            const card = document.createElement("button");
            card.type = "button";
            card.className = `stage-card ${isCompleted ? "completed" : isUnlocked ? "unlocked" : "locked"} ${st.isBoss ? "boss-stage" : ""}`;
            card.disabled = !isUnlocked;

            const statusBadge = isCompleted
                ? "✅ Cleared"
                : isUnlocked
                ? "🔓 Playable"
                : "🔒 Locked";

            card.innerHTML = `
                <div class="stage-card-top">
                    <span class="stage-num">STAGE ${st.stage}</span>
                    <span class="stage-status-pill">${statusBadge}</span>
                </div>
                <div class="stage-name">${st.rewardIcon} ${st.name}</div>
                <div class="stage-meta">${st.category} • ${st.difficulty}</div>
                <div class="stage-reward-tag">Unlocks: ${st.rewardPartName}</div>
            `;

            if (isUnlocked) {
                card.addEventListener("click", () => onPlayStage(st.stage));
            }
            stagesGridEl.appendChild(card);
        });
    }

    global.HangmanAdventure = {
        STAGES,
        THEME_PALETTES,
        getStage,
        pickStageWord,
        getCompletedCount,
        getPercentComplete,
        getThemePalette,
        renderGiantStickmanSVG,
        renderAdventureHub
    };
})(window);
