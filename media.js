/**
 * media.js
 * Custom Meme Media System + Built-in Video/Audio Orchestrator.
 * Stores uploaded blobs in IndexedDB for reliable persistence across reloads,
 * and stores lightweight preferences/metadata in localStorage via HangmanStorage.
 */
(function (global) {
    "use strict";

    const DB_NAME = "HangmanMediaDB";
    const DB_VERSION = 1;
    const STORE_NAME = "mediaFiles";

    const BUILTIN_MEDIA = {
        wrong: ["./meme1.mp4", "./meme2.mp4", "./meme3.mp4"],
        boss: ["./boss.mp4"],
        lose: ["./rage.mp4"],
        win: ["./reward.mp4"],
        special: ["./boss.mp4"]
    };

    const EVENT_LABELS = {
        correct: "✅ Correct Guess",
        wrong: "❌ Wrong Guess",
        lose: "💀 Losing / Game Over",
        win: "🎉 Winning Celebration",
        special: "⚡ Special Event (Boss / Power-Up / Record)"
    };

    const VALIDATION_RULES = {
        image: {
            extensions: [".png", ".jpg", ".jpeg", ".gif"],
            mimes: ["image/png", "image/jpeg", "image/gif"],
            maxBytes: 5 * 1024 * 1024,
            label: "5 MB"
        },
        video: {
            extensions: [".mp4", ".webm"],
            mimes: ["video/mp4", "video/webm"],
            maxBytes: 25 * 1024 * 1024,
            label: "25 MB"
        },
        audio: {
            extensions: [".mp3", ".wav", ".ogg"],
            mimes: ["audio/mpeg", "audio/mp3", "audio/wav", "audio/wave", "audio/x-wav", "audio/ogg", "application/ogg"],
            maxBytes: 10 * 1024 * 1024,
            label: "10 MB"
        }
    };

    let dbInstance = null;
    // In-memory registry of custom media items: { id, name, kind, mimeType, size, event, pairedAudioId, objectUrl }
    let mediaItems = [];
    let isInitialized = false;
    let activeAudioEl = null;
    let activePopupTimer = null;
    let activeImageModalTimer = null;
    let activeModalSkipTimer = null;
    let activeModalOnClose = null;

    function openDB() {
        return new Promise((resolve, reject) => {
            if (!("indexedDB" in global)) {
                reject(new Error("IndexedDB not supported"));
                return;
            }
            if (dbInstance) {
                resolve(dbInstance);
                return;
            }
            const req = indexedDB.open(DB_NAME, DB_VERSION);
            req.onupgradeneeded = (e) => {
                const db = e.target.result;
                if (!db.objectStoreNames.contains(STORE_NAME)) {
                    db.createObjectStore(STORE_NAME, { keyPath: "id" });
                }
            };
            req.onsuccess = (e) => {
                dbInstance = e.target.result;
                resolve(dbInstance);
            };
            req.onerror = (e) => reject(e.target.error || new Error("IndexedDB open failed"));
        });
    }

    async function dbPutFile(record) {
        const db = await openDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction(STORE_NAME, "readwrite");
            const store = tx.objectStore(STORE_NAME);
            const req = store.put(record);
            req.onsuccess = () => resolve(true);
            req.onerror = () => reject(req.error);
        });
    }

    async function dbGetAllFiles() {
        const db = await openDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction(STORE_NAME, "readonly");
            const store = tx.objectStore(STORE_NAME);
            const req = store.getAll();
            req.onsuccess = () => resolve(req.result || []);
            req.onerror = () => reject(req.error);
        });
    }

    async function dbDeleteFile(id) {
        const db = await openDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction(STORE_NAME, "readwrite");
            const store = tx.objectStore(STORE_NAME);
            const req = store.delete(id);
            req.onsuccess = () => resolve(true);
            req.onerror = () => reject(req.error);
        });
    }

    function detectKind(file) {
        const nameLower = (file.name || "").toLowerCase();
        const typeLower = (file.type || "").toLowerCase();
        for (const kind of ["image", "video", "audio"]) {
            const rule = VALIDATION_RULES[kind];
            if (rule.mimes.includes(typeLower) || rule.extensions.some((ext) => nameLower.endsWith(ext))) {
                return kind;
            }
        }
        return null;
    }

    function validateFile(file) {
        if (!file) return { valid: false, error: "No file selected." };
        const kind = detectKind(file);
        if (!kind) {
            return {
                valid: false,
                error: `"${file.name}" is not supported. Allowed: PNG, JPG, JPEG, GIF, MP4, WebM, MP3, WAV, OGG.`
            };
        }
        const rule = VALIDATION_RULES[kind];
        if (file.size <= 0) {
            return { valid: false, error: `"${file.name}" is empty.` };
        }
        if (file.size > rule.maxBytes) {
            return {
                valid: false,
                error: `"${file.name}" exceeds the ${rule.label} limit for ${kind} files.`
            };
        }
        return { valid: true, kind };
    }

    function formatBytes(bytes) {
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    }

    function syncMetaToStorage() {
        const meta = mediaItems.map((item) => ({
            id: item.id,
            name: item.name,
            kind: item.kind,
            mimeType: item.mimeType,
            size: item.size,
            event: item.event,
            pairedAudioId: item.pairedAudioId || ""
        }));
        global.HangmanStorage.saveMediaPrefs({ customItemsMeta: meta });
    }

    async function init() {
        if (isInitialized) return mediaItems;
        isInitialized = true;
        const prefs = global.HangmanStorage.getMediaPrefs();
        const savedMetaMap = new Map((prefs.customItemsMeta || []).map((m) => [m.id, m]));

        try {
            const records = await dbGetAllFiles();
            mediaItems = records
                .filter((rec) => rec && rec.blob)
                .map((rec) => {
                    const meta = savedMetaMap.get(rec.id) || {};
                    const objectUrl = URL.createObjectURL(rec.blob);
                    return {
                        id: rec.id,
                        name: meta.name || rec.name || "Custom Media",
                        kind: meta.kind || rec.kind || "image",
                        mimeType: meta.mimeType || rec.mimeType || rec.blob.type || "",
                        size: meta.size || rec.size || rec.blob.size || 0,
                        event: EVENT_LABELS[meta.event] ? meta.event : (rec.event || "wrong"),
                        pairedAudioId: meta.pairedAudioId || rec.pairedAudioId || "",
                        objectUrl
                    };
                });
            syncMetaToStorage();
        } catch (err) {
            console.warn("IndexedDB unavailable, custom media will be session-only:", err);
            mediaItems = [];
        }
        return mediaItems;
    }

    async function addMediaFiles(fileList, defaultEvent = "wrong", pairedAudioId = "") {
        const files = Array.from(fileList || []);
        await init();
        const added = [];
        const errors = [];

        for (const file of files) {
            const check = validateFile(file);
            if (!check.valid) {
                errors.push(check.error);
                continue;
            }

            const id = `media_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
            const record = {
                id,
                name: file.name,
                kind: check.kind,
                mimeType: file.type || "",
                size: file.size,
                event: EVENT_LABELS[defaultEvent] ? defaultEvent : "wrong",
                pairedAudioId: check.kind === "audio" ? "" : (pairedAudioId || ""),
                blob: file
            };

            try {
                await dbPutFile(record);
            } catch (err) {
                console.warn("Failed to persist media in IndexedDB, keeping in memory:", err);
            }

            const objectUrl = URL.createObjectURL(file);
            const item = {
                id: record.id,
                name: record.name,
                kind: record.kind,
                mimeType: record.mimeType,
                size: record.size,
                event: record.event,
                pairedAudioId: record.pairedAudioId,
                objectUrl
            };
            mediaItems.push(item);
            added.push(item);
        }

        syncMetaToStorage();
        return { added, errors };
    }

    async function updateMediaItem(id, updates) {
        const item = mediaItems.find((m) => m.id === id);
        if (!item) return null;

        if (updates.event && EVENT_LABELS[updates.event]) {
            item.event = updates.event;
        }
        if (typeof updates.pairedAudioId === "string" && item.kind !== "audio") {
            item.pairedAudioId = updates.pairedAudioId;
        }

        // Update metadata in IndexedDB if available
        try {
            const records = await dbGetAllFiles();
            const rec = records.find((r) => r.id === id);
            if (rec) {
                rec.event = item.event;
                rec.pairedAudioId = item.pairedAudioId;
                await dbPutFile(rec);
            }
        } catch (err) {
            // Non-fatal; localStorage meta still updated below
        }

        syncMetaToStorage();
        return item;
    }

    async function removeMediaItem(id) {
        const idx = mediaItems.findIndex((m) => m.id === id);
        if (idx === -1) return false;
        const [removed] = mediaItems.splice(idx, 1);
        if (removed.objectUrl) {
            try {
                URL.revokeObjectURL(removed.objectUrl);
            } catch (_) {}
        }

        // Clear any visual referencing this deleted audio
        mediaItems.forEach((m) => {
            if (m.pairedAudioId === id) {
                m.pairedAudioId = "";
            }
        });

        try {
            await dbDeleteFile(id);
        } catch (err) {
            console.warn("Could not delete item from IndexedDB:", err);
        }
        syncMetaToStorage();
        return true;
    }

    function getItems() {
        return [...mediaItems];
    }

    function getAudioItems() {
        return mediaItems.filter((m) => m.kind === "audio");
    }

    function pickRandom(arr) {
        if (!arr || arr.length === 0) return null;
        return arr[Math.floor(Math.random() * arr.length)];
    }

    function stopActiveAudio() {
        if (activeAudioEl) {
            try {
                activeAudioEl.pause();
                activeAudioEl.currentTime = 0;
            } catch (_) {}
        }
    }

    function playAudioSource(src) {
        if (!src) return;
        const prefs = global.HangmanStorage.getMediaPrefs();
        if (prefs.muted) return;

        stopActiveAudio();
        const audioEl = document.getElementById("memeAudio") || new Audio();
        activeAudioEl = audioEl;
        audioEl.src = src;
        audioEl.volume = prefs.volume ?? 0.85;
        audioEl.muted = false;
        audioEl.currentTime = 0;
        const p = audioEl.play();
        if (p && typeof p.catch === "function") {
            p.catch((err) => console.warn("Audio playback blocked or failed:", err));
        }
    }

    function resolvePairedAudio(visualItem, eventName) {
        if (visualItem && visualItem.pairedAudioId) {
            const specific = mediaItems.find((m) => m.id === visualItem.pairedAudioId && m.kind === "audio");
            if (specific) return specific;
        }
        const eventAudios = mediaItems.filter((m) => m.kind === "audio" && m.event === eventName);
        return pickRandom(eventAudios);
    }

    function getSelectionForEvent(eventName, isBoss = false) {
        const prefs = global.HangmanStorage.getMediaPrefs();
        const mode = prefs.playbackMode || "custom_first";

        const customVisuals = mediaItems.filter(
            (m) => (m.kind === "image" || m.kind === "video") && m.event === eventName
        );
        const customAudios = mediaItems.filter((m) => m.kind === "audio" && m.event === eventName);

        let builtinPool = [];
        if (eventName === "wrong") {
            builtinPool = isBoss ? BUILTIN_MEDIA.boss : BUILTIN_MEDIA.wrong;
        } else if (BUILTIN_MEDIA[eventName]) {
            builtinPool = BUILTIN_MEDIA[eventName];
        }

        let chosenVisual = null; // { type: "video"|"image", src: string, isCustom: boolean, item?: object }
        let chosenAudio = null;  // { src: string, item?: object }

        if (mode !== "builtin_only") {
            if (mode === "custom_first") {
                if (customVisuals.length > 0) {
                    const item = pickRandom(customVisuals);
                    chosenVisual = { type: item.kind, src: item.objectUrl, isCustom: true, item };
                } else if (builtinPool.length > 0 && prefs.useBuiltInMemes !== false) {
                    chosenVisual = { type: "video", src: pickRandom(builtinPool), isCustom: false };
                }
            } else if (mode === "mix") {
                const combined = [
                    ...customVisuals.map((item) => ({ type: item.kind, src: item.objectUrl, isCustom: true, item })),
                    ...(prefs.useBuiltInMemes !== false
                        ? builtinPool.map((src) => ({ type: "video", src, isCustom: false }))
                        : [])
                ];
                chosenVisual = pickRandom(combined);
            }
        } else if (builtinPool.length > 0) {
            chosenVisual = { type: "video", src: pickRandom(builtinPool), isCustom: false };
        }

        if (mode !== "builtin_only") {
            if (chosenVisual && chosenVisual.isCustom && chosenVisual.item) {
                const audioItem = resolvePairedAudio(chosenVisual.item, eventName);
                if (audioItem) {
                    chosenAudio = { src: audioItem.objectUrl, item: audioItem };
                }
            } else if (customAudios.length > 0) {
                const audioItem = pickRandom(customAudios);
                chosenAudio = { src: audioItem.objectUrl, item: audioItem };
            }
        }

        return { chosenVisual, chosenAudio };
    }

    function showCorrectMemePopup(visual, audio) {
        const popup = document.getElementById("correctMemePopup");
        const popupImg = document.getElementById("correctPopupImg");
        const popupVideo = document.getElementById("correctPopupVideo");
        const popupLabel = document.getElementById("correctPopupLabel");

        if (audio) {
            playAudioSource(audio.src);
        }
        if (!visual || !popup) return;

        clearTimeout(activePopupTimer);
        if (popupImg) {
            popupImg.style.display = "none";
            popupImg.removeAttribute("src");
        }
        if (popupVideo) {
            popupVideo.pause();
            popupVideo.style.display = "none";
            popupVideo.removeAttribute("src");
        }

        if (popupLabel) {
            popupLabel.textContent = visual.item ? visual.item.name : "Custom Meme!";
        }

        if (visual.type === "image" && popupImg) {
            popupImg.src = visual.src;
            popupImg.style.display = "block";
        } else if (visual.type === "video" && popupVideo) {
            const prefs = global.HangmanStorage.getMediaPrefs();
            popupVideo.src = visual.src;
            popupVideo.volume = prefs.volume ?? 0.85;
            popupVideo.muted = Boolean(prefs.muted || audio);
            popupVideo.style.display = "block";
            popupVideo.play().catch(() => {
                popupVideo.muted = true;
                popupVideo.play().catch(() => {});
            });
        }

        popup.classList.add("show");
        activePopupTimer = setTimeout(() => {
            popup.classList.remove("show");
            if (popupVideo) {
                popupVideo.pause();
                popupVideo.removeAttribute("src");
            }
        }, 2800);
    }

    function closeMediaModal() {
        clearInterval(activeModalSkipTimer);
        clearTimeout(activeModalSkipTimer);
        clearTimeout(activeImageModalTimer);

        const videoModal = document.getElementById("videoModal");
        const memeVideo = document.getElementById("memeVideo");
        const memeImage = document.getElementById("memeImage");

        if (videoModal) videoModal.classList.remove("active");
        if (memeVideo) {
            memeVideo.pause();
            memeVideo.currentTime = 0;
            memeVideo.classList.remove("has-video");
            memeVideo.removeAttribute("src");
            memeVideo.load();
        }
        if (memeImage) {
            memeImage.classList.remove("has-image");
            memeImage.removeAttribute("src");
        }
        stopActiveAudio();

        if (activeModalOnClose) {
            const cb = activeModalOnClose;
            activeModalOnClose = null;
            cb();
        }
    }

    function showMediaInModal(visual, audio, title, autoSkipSeconds = 3, onCloseCallback = null) {
        const videoModal = document.getElementById("videoModal");
        const videoModalTitle = document.getElementById("videoModalTitle");
        const memeVideo = document.getElementById("memeVideo");
        const memeImage = document.getElementById("memeImage");
        const videoFallback = document.getElementById("videoFallback");
        const fallbackTitle = document.getElementById("fallbackTitle");
        const fallbackMsg = document.getElementById("fallbackMsg");
        const skipVideoBtn = document.getElementById("skipVideoBtn");

        if (!videoModal) {
            if (onCloseCallback) onCloseCallback();
            return;
        }

        activeModalOnClose = onCloseCallback;
        videoModalTitle.textContent = title;
        clearInterval(activeModalSkipTimer);
        clearTimeout(activeModalSkipTimer);
        clearTimeout(activeImageModalTimer);

        const prefs = global.HangmanStorage.getMediaPrefs();

        // Reset media elements
        if (memeVideo) {
            memeVideo.pause();
            memeVideo.currentTime = 0;
            memeVideo.classList.remove("has-video");
            memeVideo.onloadeddata = null;
            memeVideo.oncanplay = null;
            memeVideo.onerror = null;
            memeVideo.onended = null;
        }
        if (memeImage) {
            memeImage.classList.remove("has-image");
            memeImage.removeAttribute("src");
        }
        if (videoFallback) {
            videoFallback.style.display = "none";
        }

        // Play accompanying custom sound effect if any
        if (audio) {
            playAudioSource(audio.src);
        }

        // If only audio was assigned and no visual exists
        if (!visual) {
            if (videoFallback) {
                videoFallback.style.display = "flex";
                fallbackTitle.textContent = title;
                fallbackMsg.textContent = audio
                    ? `🔊 Playing "${audio.item ? audio.item.name : "Custom Sound"}"`
                    : "Meme event triggered!";
            }
            let countdown = autoSkipSeconds;
            skipVideoBtn.textContent = `Skip (${countdown}s)`;
            activeModalSkipTimer = setInterval(() => {
                countdown--;
                if (countdown > 0) {
                    skipVideoBtn.textContent = `Skip (${countdown}s)`;
                } else {
                    clearInterval(activeModalSkipTimer);
                    closeMediaModal();
                }
            }, 1000);
            videoModal.classList.add("active");
            return;
        }

        if (visual.type === "image" && memeImage) {
            memeImage.src = visual.src;
            memeImage.classList.add("has-image");
            memeImage.onerror = () => {
                memeImage.classList.remove("has-image");
                if (videoFallback) {
                    videoFallback.style.display = "flex";
                    fallbackTitle.textContent = title;
                    fallbackMsg.textContent = "Could not display custom meme image.";
                }
            };

            let countdown = Math.max(2, autoSkipSeconds);
            skipVideoBtn.textContent = `Skip (${countdown}s)`;
            activeModalSkipTimer = setInterval(() => {
                countdown--;
                if (countdown > 0) {
                    skipVideoBtn.textContent = `Skip (${countdown}s)`;
                } else {
                    clearInterval(activeModalSkipTimer);
                    closeMediaModal();
                }
            }, 1000);
            videoModal.classList.add("active");
            return;
        }

        // Video playback (custom or built-in)
        if (memeVideo) {
            memeVideo.classList.add("has-video");
            memeVideo.volume = prefs.volume ?? 0.85;
            // Mute video track if user explicitly muted OR if custom paired audio is playing over it
            memeVideo.muted = Boolean(prefs.muted || audio);

            const fileName = visual.item ? visual.item.name : String(visual.src).split("/").pop();
            let started = false;
            const attemptPlay = () => {
                if (started) return;
                started = true;
                memeVideo.classList.add("has-video");
                if (videoFallback) videoFallback.style.display = "none";
                const p = memeVideo.play();
                if (p !== undefined) {
                    p.catch(() => {
                        memeVideo.muted = true;
                        memeVideo.play().catch(() => {});
                    });
                }
            };

            memeVideo.onloadeddata = attemptPlay;
            memeVideo.oncanplay = attemptPlay;
            memeVideo.onerror = () => {
                memeVideo.classList.remove("has-video");
                if (videoFallback) {
                    videoFallback.style.display = "flex";
                    fallbackTitle.textContent = title;
                    fallbackMsg.textContent = `Could not load ${fileName}.`;
                }
                let countdown = autoSkipSeconds;
                skipVideoBtn.textContent = `Skip (${countdown}s)`;
                clearInterval(activeModalSkipTimer);
                activeModalSkipTimer = setInterval(() => {
                    countdown--;
                    if (countdown > 0) {
                        skipVideoBtn.textContent = `Skip (${countdown}s)`;
                    } else {
                        clearInterval(activeModalSkipTimer);
                        closeMediaModal();
                    }
                }, 1000);
            };
            memeVideo.onended = () => {
                setTimeout(closeMediaModal, 350);
            };

            memeVideo.src = visual.src;
            memeVideo.load();
            if (memeVideo.readyState >= 2) {
                attemptPlay();
            }

            skipVideoBtn.textContent = "Skip";
            activeModalSkipTimer = setTimeout(() => {
                closeMediaModal();
            }, 15000);

            videoModal.classList.add("active");
        }
    }

    function triggerEvent(eventName, options = {}) {
        const {
            title = "🎬 MEME TIME!",
            isBoss = false,
            autoSkipSeconds = 3,
            onClose = null
        } = options;

        const { chosenVisual, chosenAudio } = getSelectionForEvent(eventName, isBoss);

        if (eventName === "correct") {
            // Non-blocking popup + audio so rapid guessing stays fluid
            if (chosenVisual || chosenAudio) {
                showCorrectMemePopup(chosenVisual, chosenAudio);
            }
            if (onClose) onClose();
            return;
        }

        if (!chosenVisual && !chosenAudio) {
            if (onClose) onClose();
            return;
        }

        showMediaInModal(chosenVisual, chosenAudio, title, autoSkipSeconds, onClose);
    }

    function previewItem(id) {
        const item = mediaItems.find((m) => m.id === id);
        if (!item) return;

        if (item.kind === "audio") {
            playAudioSource(item.objectUrl);
            return { type: "audio", name: item.name };
        }

        const paired = resolvePairedAudio(item, item.event);
        showMediaInModal(
            { type: item.kind, src: item.objectUrl, isCustom: true, item },
            paired ? { src: paired.objectUrl, item: paired } : null,
            `👁️ PREVIEW: ${item.name}`,
            4
        );
        return { type: item.kind, name: item.name };
    }

    function renderManagerUI(containerEl, onStatusCallback) {
        if (!containerEl) return;
        const prefs = global.HangmanStorage.getMediaPrefs();
        const audioOptions = getAudioItems();

        const modeSelect = document.getElementById("mediaPlaybackMode");
        if (modeSelect) modeSelect.value = prefs.playbackMode || "custom_first";

        const builtInToggle = document.getElementById("useBuiltInMemesToggle");
        if (builtInToggle) builtInToggle.checked = prefs.useBuiltInMemes !== false;

        const muteToggle = document.getElementById("mediaMuteToggle");
        if (muteToggle) muteToggle.checked = Boolean(prefs.muted);

        const volumeSlider = document.getElementById("mediaVolumeSlider");
        if (volumeSlider) volumeSlider.value = Math.round((prefs.volume ?? 0.85) * 100);

        containerEl.innerHTML = "";

        if (mediaItems.length === 0) {
            containerEl.innerHTML = `
                <div class="media-empty-state">
                    <span class="media-empty-icon">🎭</span>
                    <p>No custom memes uploaded yet.</p>
                    <small>Upload PNG, JPG, GIF, MP4, WebM, MP3, WAV, or OGG files above and assign them to game events!</small>
                </div>
            `;
            return;
        }

        mediaItems.forEach((item) => {
            const card = document.createElement("div");
            card.className = "media-item-card";

            const thumbWrap = document.createElement("div");
            thumbWrap.className = "media-thumb";
            if (item.kind === "image") {
                const img = document.createElement("img");
                img.src = item.objectUrl;
                img.alt = item.name;
                thumbWrap.appendChild(img);
            } else if (item.kind === "video") {
                const vid = document.createElement("video");
                vid.src = item.objectUrl;
                vid.muted = true;
                vid.preload = "metadata";
                thumbWrap.appendChild(vid);
            } else {
                const icon = document.createElement("div");
                icon.className = "media-audio-badge";
                icon.textContent = "🎵";
                thumbWrap.appendChild(icon);
            }

            const info = document.createElement("div");
            info.className = "media-item-info";

            const titleRow = document.createElement("div");
            titleRow.className = "media-item-title-row";
            titleRow.innerHTML = `
                <span class="media-item-name" title="${item.name}">${item.name}</span>
                <span class="media-kind-pill ${item.kind}">${item.kind.toUpperCase()} • ${formatBytes(item.size)}</span>
            `;

            const controlsRow = document.createElement("div");
            controlsRow.className = "media-item-controls";

            // Event selector
            const eventSelect = document.createElement("select");
            eventSelect.className = "media-mini-select";
            eventSelect.title = "Assign game event";
            Object.entries(EVENT_LABELS).forEach(([val, label]) => {
                const opt = document.createElement("option");
                opt.value = val;
                opt.textContent = label;
                if (item.event === val) opt.selected = true;
                eventSelect.appendChild(opt);
            });
            eventSelect.addEventListener("change", async (e) => {
                await updateMediaItem(item.id, { event: e.target.value });
                if (onStatusCallback) onStatusCallback(`Updated "${item.name}" → ${EVENT_LABELS[e.target.value]}`);
            });

            controlsRow.appendChild(eventSelect);

            // Sound pairing selector for images/videos
            if (item.kind !== "audio") {
                const pairSelect = document.createElement("select");
                pairSelect.className = "media-mini-select";
                pairSelect.title = "Pair with a custom sound effect";

                const autoOpt = document.createElement("option");
                autoOpt.value = "";
                autoOpt.textContent = "🔊 Sound: Auto (Event Match)";
                pairSelect.appendChild(autoOpt);

                audioOptions.forEach((aud) => {
                    const opt = document.createElement("option");
                    opt.value = aud.id;
                    opt.textContent = `🎵 ${aud.name}`;
                    if (item.pairedAudioId === aud.id) opt.selected = true;
                    pairSelect.appendChild(opt);
                });

                pairSelect.addEventListener("change", async (e) => {
                    await updateMediaItem(item.id, { pairedAudioId: e.target.value });
                    if (onStatusCallback) onStatusCallback(`Updated sound pairing for "${item.name}"`);
                });
                controlsRow.appendChild(pairSelect);
            }

            const actionsRow = document.createElement("div");
            actionsRow.className = "media-item-actions";

            const previewBtn = document.createElement("button");
            previewBtn.type = "button";
            previewBtn.className = "btn btn-secondary btn-xs";
            previewBtn.textContent = item.kind === "audio" ? "▶ Play" : "👁️ Preview";
            previewBtn.addEventListener("click", () => {
                previewItem(item.id);
                if (onStatusCallback && item.kind === "audio") {
                    onStatusCallback(`🔊 Playing "${item.name}"`);
                }
            });

            const removeBtn = document.createElement("button");
            removeBtn.type = "button";
            removeBtn.className = "btn btn-danger btn-xs";
            removeBtn.textContent = "🗑 Remove";
            removeBtn.addEventListener("click", async () => {
                await removeMediaItem(item.id);
                renderManagerUI(containerEl, onStatusCallback);
                if (onStatusCallback) onStatusCallback(`Removed "${item.name}"`);
            });

            actionsRow.appendChild(previewBtn);
            actionsRow.appendChild(removeBtn);

            info.appendChild(titleRow);
            info.appendChild(controlsRow);

            card.appendChild(thumbWrap);
            card.appendChild(info);
            card.appendChild(actionsRow);
            containerEl.appendChild(card);
        });
    }

    global.HangmanMedia = {
        init,
        addMediaFiles,
        updateMediaItem,
        removeMediaItem,
        getItems,
        getAudioItems,
        triggerEvent,
        previewItem,
        closeMediaModal,
        stopActiveAudio,
        renderManagerUI,
        EVENT_LABELS,
        BUILTIN_MEDIA
    };
})(window);
