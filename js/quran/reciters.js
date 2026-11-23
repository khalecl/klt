/* Khutbah Live Translator — quran/reciters.js
   Verse-by-verse recitations from EveryAyah (everyayah.com/data/<folder>/SSSAAA.mp3).
   EveryAyah sends CORS headers, so files can be stored for offline use
   (cdn.islamic.network, used before, does not).
   Every reciter below was checked 2026-11-23: first + last ayah of all 114 surahs
   (and every ayah of surahs 2, 18, 36, 67, 78 for a sample) returned 200.
   Removed: Mustafa Ismail (87 gaps), Ibrahim Akhdar 64 kbps (missing) → 32 kbps used.

   Downloads: Cache Storage 'klt-quran-audio' (kept by sw.js), per-reciter record
   in localStorage 'klt_qa_dl' = { folder: { s: [surahs complete], b: bytes } }.
   Selected reciter: localStorage 'klt_qa_reciter'. */

const QA_CACHE = 'klt-quran-audio';
const QA_BASE = 'https://everyayah.com/data/';
const DEFAULT_RECITER = 'Alafasy_64kbps';
const DL_KEY = 'klt_qa_dl';
const SEL_KEY = 'klt_qa_reciter';

const AYAH_COUNTS = [7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6];
const TOTAL_AYAHS = 6236;

// [folder, English name, Arabic name, whole-Quran size in MB (measured 2026-11-23, 1-in-20 sample of Content-Length)]
const RECITERS = [
    ['Alafasy_64kbps', 'Mishary Alafasy', 'مشاري العفاسي', 833],
    ['Abdurrahmaan_As-Sudais_64kbps', 'Abdurrahman As-Sudais', 'عبد الرحمن السديس', 587],
    ['Saood_ash-Shuraym_64kbps', 'Saud Ash-Shuraim', 'سعود الشريم', 518],
    ['Maher_AlMuaiqly_64kbps', 'Maher Al-Muaiqly', 'ماهر المعيقلي', 598],
    ['Ghamadi_40kbps', 'Saad Al-Ghamdi', 'سعد الغامدي', 429],
    ['Yasser_Ad-Dussary_128kbps', 'Yasser Ad-Dossari', 'ياسر الدوسري', 1463],
    ['Abdul_Basit_Murattal_64kbps', 'Abdul Basit (Murattal)', 'عبد الباسط عبد الصمد (مرتل)', 880],
    ['Abdul_Basit_Mujawwad_128kbps', 'Abdul Basit (Mujawwad)', 'عبد الباسط عبد الصمد (مجود)', 3294],
    ['Husary_64kbps', 'Mahmoud Al-Husary', 'محمود خليل الحصري', 1190],
    ['Husary_Mujawwad_64kbps', 'Al-Husary (Mujawwad)', 'الحصري (مجود)', 1736],
    ['Husary_Muallim_128kbps', 'Al-Husary (Teaching)', 'الحصري (المعلم)', 2670],
    ['Minshawy_Murattal_128kbps', 'Al-Minshawi (Murattal)', 'محمد صديق المنشاوي (مرتل)', 1611],
    ['Minshawy_Mujawwad_64kbps', 'Al-Minshawi (Mujawwad)', 'المنشاوي (مجود)', 1640],
    ['Hudhaify_64kbps', 'Ali Al-Hudhaifi', 'علي الحذيفي', 827],
    ['Abdullah_Basfar_64kbps', 'Abdullah Basfar', 'عبد الله بصفر', 832],
    ['AbdulSamad_64kbps_QuranExplorer.Com', 'Abdul Samad', 'عبد الصمد', 1677],
    ['Abu_Bakr_Ash-Shaatree_64kbps', 'Abu Bakr Ash-Shatri', 'أبو بكر الشاطري', 727],
    ['Ahmed_ibn_Ali_al-Ajamy_64kbps_QuranExplorer.Com', 'Ahmed Al-Ajmi', 'أحمد بن علي العجمي', 722],
    ['Hani_Rifai_64kbps', 'Hani Ar-Rifai', 'هاني الرفاعي', 715],
    ['Ibrahim_Akhdar_32kbps', 'Ibrahim Al-Akhdar', 'إبراهيم الأخضر', 471],
    ['Muhammad_Ayyoub_64kbps', 'Muhammad Ayyub', 'محمد أيوب', 892],
    ['Muhammad_Jibreel_64kbps', 'Muhammad Jibreel', 'محمد جبريل', 729],
    ['Mohammad_al_Tablaway_64kbps', 'Muhammad At-Tablawi', 'محمد الطبلاوي', 828],
    ['Nasser_Alqatami_128kbps', 'Nasser Al-Qatami', 'ناصر القطامي', 1163],
    ['Salah_Al_Budair_128kbps', 'Salah Al-Budair', 'صلاح البدير', 1270],
    ['Abdullaah_3awwaad_Al-Juhaynee_128kbps', 'Abdullah Al-Juhani', 'عبد الله الجهني', 1138],
    ['Abdullah_Matroud_128kbps', 'Abdullah Al-Matrood', 'عبد الله المطرود', 1568],
    ['Fares_Abbad_64kbps', 'Fares Abbad', 'فارس عباد', 592],
    ['Ali_Jaber_64kbps', 'Ali Jaber', 'علي جابر', 708],
    ['Salaah_AbdulRahman_Bukhatir_128kbps', 'Salah Bukhatir', 'صلاح بو خاطر', 1335],
    ['Akram_AlAlaqimy_128kbps', 'Akram Al-Alaqimi', 'أكرم العلاقمي', 1559],
    ['Ayman_Sowaid_64kbps', 'Ayman Suwaid', 'أيمن سويد', 1172],
    ['Parhizgar_48kbps', 'Shahriar Parhizgar', 'شهريار پرهيزگار', 578]
];

// Old alquran.cloud ids (saved in older versions) → EveryAyah folders.
const LEGACY = {
    'ar.alafasy': 'Alafasy_64kbps', 'ar.abdulbasitmurattal': 'Abdul_Basit_Murattal_64kbps', 'ar.hudhaify': 'Hudhaify_64kbps',
    'ar.minshawi': 'Minshawy_Murattal_128kbps', 'ar.abdurrahmaansudais': 'Abdurrahmaan_As-Sudais_64kbps',
    'ar.saaborehman': 'Ghamadi_40kbps', 'ar.maaborehman': 'Maher_AlMuaiqly_64kbps', 'ar.mahermuaiqly': 'Maher_AlMuaiqly_64kbps',
    'ar.abdullahbasfar': 'Abdullah_Basfar_64kbps', 'ar.abdulsamad': 'AbdulSamad_64kbps_QuranExplorer.Com',
    'ar.shaatree': 'Abu_Bakr_Ash-Shaatree_64kbps', 'ar.ahmedajamy': 'Ahmed_ibn_Ali_al-Ajamy_64kbps_QuranExplorer.Com',
    'ar.hanirifai': 'Hani_Rifai_64kbps', 'ar.husary': 'Husary_64kbps', 'ar.husarymujawwad': 'Husary_Mujawwad_64kbps',
    'ar.ibrahimakhbar': 'Ibrahim_Akhdar_32kbps', 'ar.minshawimujawwad': 'Minshawy_Mujawwad_64kbps',
    'ar.muhammadayyoub': 'Muhammad_Ayyoub_64kbps', 'ar.muhammadjibreel': 'Muhammad_Jibreel_64kbps',
    'ar.saoodshuraym': 'Saood_ash-Shuraym_64kbps', 'ar.parhizgar': 'Parhizgar_48kbps', 'ar.aymanswoaid': 'Ayman_Sowaid_64kbps'
};

const byId = {}; RECITERS.forEach(r => { byId[r[0]] = r; });

function normReciter(id) { if (byId[id]) return id; return LEGACY[id] || DEFAULT_RECITER; }
function uiArabic() { return (window.currentLang || '') === 'ar'; }
function reciterSizeMB(id) { const r = byId[normReciter(id)]; return (r && r[3]) || 800; }
function reciterName(id) { const r = byId[normReciter(id)]; return r ? (uiArabic() ? r[2] : r[1]) : id; }
function ayahCount(s) { return AYAH_COUNTS[(+s) - 1] || 0; }
function ayahUrl(id, s, a) { return QA_BASE + normReciter(id) + '/' + String(s).padStart(3, '0') + String(a).padStart(3, '0') + '.mp3'; }
function surahUrls(id, s) { const n = ayahCount(s), out = []; for (let a = 1; a <= n; a++) out.push(ayahUrl(id, s, a)); return out; }

function getSelectedReciter() {
    const sel = document.getElementById('qaReciterSelect');
    return normReciter((sel && sel.value) || localStorage.getItem(SEL_KEY) || DEFAULT_RECITER);
}

// ── Download record ──
function readDl() { try { return JSON.parse(localStorage.getItem(DL_KEY) || '{}') || {}; } catch (e) { return {}; } }
function writeDl(d) { try { localStorage.setItem(DL_KEY, JSON.stringify(d)); } catch (e) {} }
function dlInfo(id) { const r = readDl()[id] || {}; return { surahs: r.s || [], bytes: r.b || 0 }; }
function isSurahDownloaded(id, s) { return dlInfo(normReciter(id)).surahs.indexOf(+s) >= 0; }
function markSurah(id, s, bytes) {
    const d = readDl(); const r = d[id] || (d[id] = { s: [], b: 0 });
    if (r.s.indexOf(+s) < 0) r.s.push(+s); r.s.sort((x, y) => x - y); r.b = (r.b || 0) + bytes; writeDl(d);
}

/** Cached file → blob: URL, else the online URL. */
let lastBlob = null;
async function playableUrl(url) {
    try {
        if (!('caches' in window)) return url;
        const hit = await caches.match(url, { cacheName: QA_CACHE });
        if (!hit) return url;
        const blob = await hit.blob();
        if (lastBlob) URL.revokeObjectURL(lastBlob);
        lastBlob = URL.createObjectURL(blob);
        return lastBlob;
    } catch (e) { return url; }
}

// ── Downloader (one job at a time) ──
const dl = { running: false, cancel: false, id: null, surah: 0, done: 0, total: 0, queue: [], error: '' };

async function fetchToCache(cache, url) {
    for (let attempt = 0; attempt < 3; attempt++) {
        try {
            const res = await fetch(url, { mode: 'cors' });
            if (!res.ok) throw new Error('HTTP ' + res.status);
            const buf = await res.arrayBuffer();
            await cache.put(url, new Response(buf, { headers: { 'Content-Type': 'audio/mpeg' } }));
            return buf.byteLength;
        } catch (e) { if (attempt === 2) throw e; await new Promise(r => setTimeout(r, 800 * (attempt + 1))); }
    }
}

async function downloadSurahFiles(cache, id, s) {
    const urls = surahUrls(id, s); let bytes = 0, i = 0;
    async function worker() {
        while (i < urls.length && !dl.cancel) {
            const u = urls[i++];
            const have = await cache.match(u);
            if (!have) bytes += await fetchToCache(cache, u);
            dl.done++; dlEmit();
        }
    }
    await Promise.all([worker(), worker(), worker(), worker()]);
    if (!dl.cancel) markSurah(id, s, bytes);
}

/** Download surahs (array) for a reciter. Returns when finished or cancelled. */
async function downloadReciter(id, surahs) {
    id = normReciter(id);
    if (dl.running) return;
    if (!('caches' in window)) { alert('This browser cannot store audio for offline use.'); return; }
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
    const have = dlInfo(id).surahs;
    const todo = surahs.filter(s => have.indexOf(s) < 0);
    Object.assign(dl, { running: true, cancel: false, id: id, error: '', queue: todo, done: 0,
        total: todo.reduce((n, s) => n + ayahCount(s), 0) });
    dlEmit();
    try {
        const cache = await caches.open(QA_CACHE);
        for (const s of todo) {
            if (dl.cancel) break;
            if (navigator.onLine === false) { dl.error = 'offline'; break; }
            dl.surah = s; dlEmit();
            await downloadSurahFiles(cache, id, s);
        }
    } catch (e) {
        dl.error = (e && e.name === 'QuotaExceededError') ? 'full' : 'network';
        console.warn('[quran-dl]', e);
    }
    dl.running = false; dl.surah = 0; dlEmit();
}
function cancelDownload() { dl.cancel = true; }

async function deleteReciterDownloads(id) {
    id = normReciter(id);
    try {
        const cache = await caches.open(QA_CACHE);
        const keys = await cache.keys();
        const part = '/data/' + id + '/';
        await Promise.all(keys.filter(k => k.url.indexOf(part) >= 0).map(k => cache.delete(k)));
    } catch (e) {}
    const d = readDl(); delete d[id]; writeDl(d); dlEmit();
}

function dlEmit() { try { window.dispatchEvent(new CustomEvent('khutbah:quran-dl', { detail: Object.assign({}, dl) })); } catch (e) {} }
function dlState() { return Object.assign({}, dl); }

// ── Reciter <select> ──
function fillReciterSelect() {
    const sel = document.getElementById('qaReciterSelect'); if (!sel) return;
    // First fill: the saved choice wins over the placeholder option in index.html.
    const saved = localStorage.getItem(SEL_KEY);
    const cur = normReciter(sel.dataset.filled ? sel.value : (saved || sel.value || DEFAULT_RECITER));
    sel.dataset.filled = '1';
    const d = readDl();
    sel.innerHTML = '';
    RECITERS.forEach(r => {
        const o = document.createElement('option'); o.value = r[0];
        const n = (d[r[0]] && d[r[0]].s && d[r[0]].s.length) || 0;
        o.textContent = (uiArabic() ? r[2] : r[1]) + (n ? (n === 114 ? '  ✓' : '  ⬇' + n) : '');
        sel.appendChild(o);
    });
    sel.value = cur;
}
function rememberReciter() { try { localStorage.setItem(SEL_KEY, getSelectedReciter()); } catch (e) {} }

window.addEventListener('khutbah:quran-dl', (e) => { if (!e.detail.running) fillReciterSelect(); });
document.addEventListener('DOMContentLoaded', fillReciterSelect);
setTimeout(fillReciterSelect, 0);

const api = { reciterSizeMB, QA_CACHE, DEFAULT_RECITER, RECITERS, AYAH_COUNTS, TOTAL_AYAHS, normReciter, reciterName, ayahCount, ayahUrl, surahUrls,
    getSelectedReciter, dlInfo, isSurahDownloaded, playableUrl, downloadReciter, cancelDownload, deleteReciterDownloads,
    dlState, fillReciterSelect, rememberReciter };
Object.assign(window, api);
export { reciterSizeMB, QA_CACHE, DEFAULT_RECITER, RECITERS, AYAH_COUNTS, TOTAL_AYAHS, normReciter, reciterName, ayahCount, ayahUrl, surahUrls,
    getSelectedReciter, dlInfo, isSurahDownloaded, playableUrl, downloadReciter, cancelDownload, deleteReciterDownloads,
    dlState, fillReciterSelect, rememberReciter };
