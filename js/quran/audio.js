/* Khutbah Live Translator — quran/audio.js
   Recitation player: 21 reciters, auto-advance, floating controls.
   Extracted verbatim from index.html v4.6.1-baseline (Refactor Task 5). */

// Audio from EveryAyah via quran/reciters.js — URLs are built locally (no API call).
async function qaFetchAudio(surahNum, reciter) {
    const id = window.normReciter(reciter); const ck = `audio_${surahNum}_${id}`;
    if (quranCache[ck]) return quranCache[ck];
    const urls = window.surahUrls(id, surahNum); if (!urls.length) return null;
    quranCache[ck] = urls; return urls;
}

async function qaPlayFromAyah(ayahNum) {
    const surahNum = document.getElementById('surahSelect').value; if (!surahNum) return;
    const reciter = window.getSelectedReciter(); qaState.reciter = reciter; qaState.fallbackAyah = 0; qaState.surahNum = surahNum;
    document.getElementById('qaInfo').textContent = 'Loading audio...'; document.getElementById('qaPlayBtn').disabled = true;
    const urls = await qaFetchAudio(surahNum, reciter);
    if (!urls) { document.getElementById('qaInfo').textContent = 'Audio unavailable'; document.getElementById('qaPlayBtn').disabled = false; return; }
    qaState.audioUrls = urls; qaState.totalAyahs = urls.length; qaState.currentAyah = ayahNum; document.getElementById('qaPlayBtn').disabled = false;
    qaPlayCurrent();
}

// Toggle play/pause for specific ayah button
function qaToggleAyahPlay(ayahNum) {
    const floatingPlay = document.getElementById('qaFloatingPlay');
    // If playing this exact ayah, toggle pause/play
    if (qaState.playing && qaState.currentAyah === ayahNum) {
        qaTogglePlay();
        // Sync floating button to paused state
        if (floatingPlay) {
            floatingPlay.textContent = '▶';
            floatingPlay.classList.remove('playing');
        }
    } else if (qaState.paused && qaState.currentAyah === ayahNum) {
        // Resume from paused
        qaState.audio.play().catch(() => {});
        qaState.paused = false;
        qaState.playing = true;
        document.getElementById('qaPlayBtn').textContent = '⏸';
        document.getElementById('qaPlayBtn').classList.add('playing');
        // Sync floating button to playing state
        if (floatingPlay) {
            floatingPlay.textContent = '⏸';
            floatingPlay.classList.add('playing');
        }
        qaState.progressTimer = setInterval(qaUpdateProgress, 200);
    } else {
        // Start playing from this ayah
        qaPlayFromAyah(ayahNum);
        // Sync floating button to playing state
        if (floatingPlay) {
            floatingPlay.textContent = '⏸';
            floatingPlay.classList.add('playing');
        }
    }
}


// Update all ayah buttons to show correct state
function qaUpdateAyahButtons() {
    document.querySelectorAll('.ayah-play-btn').forEach(btn => {
        const card = btn.closest('.ayah-card');
        if (!card) return;
        const ayahNum = parseInt(card.dataset.ayah);

        if (qaState.playing && qaState.currentAyah === ayahNum) {
            btn.textContent = '⏸';
            btn.classList.add('playing');
        } else if (qaState.paused && qaState.currentAyah === ayahNum) {
            btn.textContent = '▶';
            btn.classList.remove('playing');
        } else {
            btn.textContent = '▶';
            btn.classList.remove('playing');
        }
    });
}

// Floating bar visibility and state management
function qaUpdateFloatingBar() {
    const floatingBar = document.getElementById('qaFloatingBar');
    const floatingPlay = document.getElementById('qaFloatingPlay');
    const floatingPrev = document.getElementById('qaFloatingPrev');
    const floatingNext = document.getElementById('qaFloatingNext');
    const floatingInfo = document.getElementById('qaFloatingInfo');

    if (!floatingBar) return;

    // Show floating bar when playing or paused, hide otherwise
    if (qaState.playing || qaState.paused) {
        floatingBar.classList.add('visible');
    } else {
        floatingBar.classList.remove('visible');
        // Clear info when hidden
        if (floatingInfo) floatingInfo.textContent = '—';
        return;
    }

    // Update play/pause button state
    if (floatingPlay) {
        if (qaState.playing) {
            floatingPlay.textContent = '⏸';
            floatingPlay.classList.add('playing');
        } else {
            floatingPlay.textContent = '▶';
            floatingPlay.classList.remove('playing');
        }
    }

    // Update info text
    if (floatingInfo) {
        const surahName = SURAH_LIST[qaState.surahNum - 1] || '';
        floatingInfo.textContent = `Ayah ${qaState.currentAyah}/${qaState.totalAyahs} · ${surahName}`;
    }
}

// Plays the downloaded copy when there is one. If a file fails for the chosen reciter,
// the same ayah is played once with the default reciter (DEFAULT_RECITER) instead of skipping.
let qaPlayToken = 0;
function qaPlayCurrent() {
    const idx = qaState.currentAyah - 1; if (idx < 0 || idx >= qaState.audioUrls.length) { qaStop(); return; }
    const token = ++qaPlayToken;
    const useFallback = qaState.fallbackAyah === qaState.currentAyah;
    const url = useFallback ? window.ayahUrl(window.DEFAULT_RECITER, qaState.surahNum, qaState.currentAyah) : qaState.audioUrls[idx];
    qaState.audio.pause(); qaState.playing = true; qaState.paused = false;
    const playBtn = document.getElementById('qaPlayBtn'); playBtn.textContent = '⏸'; playBtn.classList.add('playing');
    qaHighlightAyah(qaState.currentAyah); qaUpdateInfo(); qaUpdateAyahButtons(); qaUpdateFloatingBar();
    clearInterval(qaState.progressTimer); qaState.progressTimer = setInterval(qaUpdateProgress, 200);
    const next = () => { qaState.fallbackAyah = 0; if (qaState.currentAyah < qaState.totalAyahs) { qaState.currentAyah++; qaPlayCurrent(); } else qaStop(); };
    qaState.audio.onended = next;
    qaState.audio.onerror = () => {
        if (token !== qaPlayToken || !qaState.playing) return;
        if (!useFallback && window.normReciter(qaState.reciter) !== window.DEFAULT_RECITER) {
            qaState.fallbackAyah = qaState.currentAyah;
            document.getElementById('qaInfo').textContent = '⚠ ' + window.reciterName(qaState.reciter) + ' — ' + window.reciterName(window.DEFAULT_RECITER);
            setTimeout(() => { if (token === qaPlayToken) qaPlayCurrent(); }, 600);
            return;
        }
        document.getElementById('qaInfo').textContent = 'Audio error — skipping...';
        setTimeout(() => { if (token === qaPlayToken) next(); }, 1000);
    };
    window.playableUrl(url).then((src) => {
        if (token !== qaPlayToken) return;
        qaState.audio.src = src; qaState.audio.playbackRate = qaState.speed;
        qaState.audio.play().catch(() => {});
    });
}

function qaTogglePlay() { 
    if (!qaState.playing && !qaState.paused) { 
        qaPlayFromAyah(1); 
        return; 
    } 
    const floatingPlay = document.getElementById('qaFloatingPlay');
    if (qaState.paused) { 
        qaState.audio.play().catch(() => {}); 
        qaState.paused = false; 
        qaState.playing = true; 
        document.getElementById('qaPlayBtn').textContent = '⏸'; 
        document.getElementById('qaPlayBtn').classList.add('playing'); 
        if (floatingPlay) {
            floatingPlay.textContent = '⏸';
            floatingPlay.classList.add('playing');
        }
        qaState.progressTimer = setInterval(qaUpdateProgress, 200); 
        qaUpdateAyahButtons(); 
    } else { 
        qaState.audio.pause(); 
        qaState.paused = true; 
        qaState.playing = false; 
        document.getElementById('qaPlayBtn').textContent = '▶'; 
        document.getElementById('qaPlayBtn').classList.remove('playing'); 
        if (floatingPlay) {
            floatingPlay.textContent = '▶';
            floatingPlay.classList.remove('playing');
        }
        clearInterval(qaState.progressTimer); 
        qaUpdateAyahButtons(); 
    } 
}

function qaStop() {
    // Clear progress timer first to prevent any pending updates
    if (qaState.progressTimer) {
        clearInterval(qaState.progressTimer);
        qaState.progressTimer = null;
    }

    // Clear event handlers FIRST to prevent orphaned callbacks
    // This is critical - must clear before any audio operations
    qaState.audio.onended = null;
    qaState.audio.onerror = null;

    // Safely stop audio without triggering errors
    try {
        qaState.audio.pause();
    } catch (e) {
        // Ignore pause errors - audio might already be stopped
    }

    try {
        // Reset audio element completely
        qaState.audio.currentTime = 0;
        qaState.audio.src = '';
        qaState.audio.load(); // Force reload to clear any pending operations
    } catch (e) {
        // Ignore src clearing errors
    }

    // Reset state
    qaState.playing = false;
    qaState.paused = false;
    qaState.currentAyah = 0;
    qaState.audioUrls = [];

    // Update UI
    clearInterval(qaState.progressTimer);
    const playBtn = document.getElementById('qaPlayBtn');
    if (playBtn) {
        playBtn.textContent = '▶';
        playBtn.classList.remove('playing');
    }
    const floatingPlay = document.getElementById('qaFloatingPlay');
    if (floatingPlay) {
        floatingPlay.textContent = '▶';
        floatingPlay.classList.remove('playing');
    }
    const progressFill = document.getElementById('qaProgressFill');
    if (progressFill) progressFill.style.width = '0%';
    const qaInfo = document.getElementById('qaInfo');
    if (qaInfo) qaInfo.textContent = '—';
    document.querySelectorAll('.ayah-card.ayah-playing').forEach(el => el.classList.remove('ayah-playing'));
    qaUpdateAyahButtons();
    qaUpdateFloatingBar();
}
function qaPlayNext() { if (!qaState.playing && !qaState.paused) return; if (qaState.currentAyah < qaState.totalAyahs) { qaState.currentAyah++; qaPlayCurrent(); } }
function qaPlayPrev() { if (!qaState.playing && !qaState.paused) return; if (qaState.currentAyah > 1) { qaState.currentAyah--; qaPlayCurrent(); } }
function qaHighlightAyah(ayahNum) { document.querySelectorAll('.ayah-card.ayah-playing').forEach(el => el.classList.remove('ayah-playing')); const card = document.getElementById(`ayah-${ayahNum}`); if (card) { card.classList.add('ayah-playing'); card.scrollIntoView({ behavior: 'smooth', block: 'center' }); } }
function qaUpdateInfo() { const surahName = SURAH_LIST[qaState.surahNum - 1] || ''; const off = window.isSurahDownloaded && window.isSurahDownloaded(qaState.reciter, qaState.surahNum) ? ' · 📥' : ''; const fb = qaState.fallbackAyah === qaState.currentAyah ? ' · ' + window.reciterName(window.DEFAULT_RECITER) : ''; document.getElementById('qaInfo').textContent = `Ayah ${qaState.currentAyah}/${qaState.totalAyahs} · ${surahName}${off}${fb}`; }
function qaUpdateProgress() { const a = qaState.audio; if (a.duration) document.getElementById('qaProgressFill').style.width = (a.currentTime / a.duration) * 100 + '%'; }
function qaSeek(e) { const bar = e.currentTarget; const rect = bar.getBoundingClientRect(); const pct = (e.clientX - rect.left) / rect.width; if (qaState.audio.duration) qaState.audio.currentTime = pct * qaState.audio.duration; }
function qaCycleSpeed() { const idx = QA_SPEEDS.indexOf(qaState.speed); qaState.speed = QA_SPEEDS[(idx + 1) % QA_SPEEDS.length]; qaState.audio.playbackRate = qaState.speed; document.getElementById('qaSpeedBtn').textContent = qaState.speed + '×'; }
function qaChangeReciter() { window.rememberReciter(); if (window.qdlRefresh) window.qdlRefresh(); const wasPlaying = qaState.playing || qaState.paused; const currentAyah = qaState.currentAyah || 1; if (wasPlaying) { qaState.audio.pause(); qaState.playing = false; qaState.paused = false; clearInterval(qaState.progressTimer); qaPlayFromAyah(currentAyah); } }


// ══════════════════════════════════════════════
// DU'A TAB
// ══════════════════════════════════════════════


/* ── Global bridge: inline HTML handlers and cross-module calls
      resolve these through the global scope. Removed per-name as
      call sites migrate to explicit imports. ── */
Object.assign(window, { qaFetchAudio, qaPlayFromAyah, qaToggleAyahPlay, qaUpdateAyahButtons, qaUpdateFloatingBar, qaPlayCurrent, qaTogglePlay, qaStop, qaPlayNext, qaPlayPrev, qaHighlightAyah, qaUpdateInfo, qaUpdateProgress, qaSeek, qaCycleSpeed, qaChangeReciter });

export { qaFetchAudio, qaPlayFromAyah, qaToggleAyahPlay, qaUpdateAyahButtons, qaUpdateFloatingBar, qaPlayCurrent, qaTogglePlay, qaStop, qaPlayNext, qaPlayPrev, qaHighlightAyah, qaUpdateInfo, qaUpdateProgress, qaSeek, qaCycleSpeed, qaChangeReciter };
