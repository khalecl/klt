/* Khutbah Live Translator — quran/downloads-ui.js
   "⬇" button next to the reciter list opens one simple panel:
     • reciter picker (same 33 verified reciters)
     • "12 / 114 surahs downloaded · 85 MB" + progress bar
     • [⬇ This surah]  [⬇ Whole Quran ≈ X MB]   (Cancel while running, 🗑 Delete)
     • list of reciters that have downloads (tap to pick) + phone storage used
   Downloads run in the background; the panel can be closed meanwhile. */


function $(id) { return document.getElementById(id); }

// Panel text: Arabic for an Arabic UI, English otherwise.
const STR = {
    en: { title: '📥 Offline recitations', reciter: 'Reciter', sub: 'Downloaded', count: '{n} / 114 surahs downloaded',
        surah: '⬇ {s} ({k} ayahs)', surahDone: '✓ {s} is downloaded', all: '⬇ Whole Quran ≈ {mb}', allRest: '⬇ Remaining {r} surahs ≈ {mb}',
        allDone: '✓ Whole Quran downloaded', cancel: '■ Cancel', del: '🗑 Delete', empty: 'No recitations downloaded yet.',
        loading: 'Downloading {s} … {p}%', storage: 'Storage used by the app: {u} of {q} available',
        full: '⚠ Phone storage is full — download stopped.', offline: '⚠ No internet — download paused. Tap download again to continue.',
        network: '⚠ Download interrupted — tap download again to continue.',
        askAll: 'Download the whole Quran by {r}?\nAbout {mb} — Wi-Fi recommended. You can keep using the app meanwhile.',
        askDel: 'Delete the downloaded recitation of {r}?', btn: 'Download for offline' },
    ar: { title: '📥 تلاوات بدون إنترنت', reciter: 'القارئ', sub: 'المحمّل', count: '{n} من 114 سورة محمّلة',
        surah: '⬇ سورة {s} ({k} آية)', surahDone: '✓ سورة {s} محمّلة', all: '⬇ القرآن كاملاً ≈ {mb}', allRest: '⬇ السور المتبقية ({r}) ≈ {mb}',
        allDone: '✓ القرآن كاملاً محمّل', cancel: '■ إيقاف', del: '🗑 حذف', empty: 'لا توجد تلاوات محمّلة بعد.',
        loading: 'جارٍ تحميل سورة {s} … {p}%', storage: 'المساحة المستخدمة: {u} من {q} متاحة',
        full: '⚠ امتلأت ذاكرة الهاتف — توقف التحميل.', offline: '⚠ لا يوجد اتصال بالإنترنت — توقف التحميل. اضغط التحميل مرة أخرى للمتابعة.',
        network: '⚠ انقطع التحميل — اضغط التحميل مرة أخرى للمتابعة.',
        askAll: 'تحميل القرآن كاملاً بصوت {r}؟\nالحجم حوالي {mb} — يُفضّل استخدام Wi-Fi. يمكنك متابعة استخدام التطبيق أثناء التحميل.',
        askDel: 'حذف تلاوة {r} المحمّلة؟', btn: 'تحميل للاستماع بدون إنترنت' }
};
function S(key, vars) {
    const tbl = (window.currentLang || '') === 'ar' ? STR.ar : STR.en;
    let v = tbl[key] || STR.en[key] || key;
    Object.keys(vars || {}).forEach(k => { v = v.split('{' + k + '}').join(vars[k]); });
    return v;
}
function staticText() {
    const set = (sel, txt) => { const el = document.querySelector(sel); if (el) el.textContent = txt; };
    set('.qdl-head > span', S('title')); set('.qdl-label', S('reciter')); set('.qdl-sub', S('sub'));
    set('#qdlCancelBtn', S('cancel')); set('#qdlDeleteBtn', S('del'));
    const b = $('qaDlBtn'); if (b && !b.classList.contains('busy')) { b.title = S('btn'); b.setAttribute('aria-label', S('btn')); }
}
function mb(bytes) { return bytes >= 1e9 ? (bytes / 1e9).toFixed(1) + ' GB' : Math.max(1, Math.round(bytes / 1e6)) + ' MB'; }
function surahName(s) { return (window.SURAH_LIST && window.SURAH_LIST[s - 1]) || ('Surah ' + s); }
function currentSurah() { return +(($('surahSelect') || {}).value || 1) || 1; }
function panelReciter() { return window.normReciter(($('qdlReciter') || {}).value || window.getSelectedReciter()); }

/** Estimated bytes for the given number of ayahs (measured whole-Quran size per reciter). */
function estimate(id, ayahs) { return window.reciterSizeMB(id) * 1e6 * ayahs / window.TOTAL_AYAHS; }

function fillPanelReciters() {
    const sel = $('qdlReciter'); if (!sel) return;
    const cur = sel.value || window.getSelectedReciter();
    sel.innerHTML = '';
    window.RECITERS.forEach(r => {
        const o = document.createElement('option'); o.value = r[0];
        const n = window.dlInfo(r[0]).surahs.length;
        o.textContent = window.reciterName(r[0]) + (n ? '  (' + n + '/114)' : '  · ' + mb(window.reciterSizeMB(r[0]) * 1e6));
        sel.appendChild(o);
    });
    sel.value = window.normReciter(cur);
}

function renderList() {
    const box = $('qdlList'); if (!box) return;
    const rows = window.RECITERS.map(r => ({ id: r[0], info: window.dlInfo(r[0]) })).filter(x => x.info.surahs.length);
    if (!rows.length) { box.innerHTML = ''; const e = document.createElement('div'); e.className = 'qdl-empty'; e.textContent = S('empty'); box.appendChild(e); return; }
    box.innerHTML = '';
    rows.forEach(x => {
        const n = x.info.surahs.length;
        const row = document.createElement('button'); row.type = 'button'; row.className = 'qdl-row';
        row.innerHTML = '<span class="qdl-row-name"></span><span class="qdl-row-count"></span>' +
            '<span class="qdl-row-bar"><span style="width:' + (n / 114 * 100).toFixed(1) + '%"></span></span>';
        row.querySelector('.qdl-row-name').textContent = window.reciterName(x.id);
        row.querySelector('.qdl-row-count').textContent = (n === 114 ? '✓ ' : '') + n + '/114 · ' + mb(x.info.bytes);
        row.onclick = () => { $('qdlReciter').value = x.id; qdlRefresh(); };
        box.appendChild(row);
    });
}

async function renderStorage() {
    const el = $('qdlStorage'); if (!el) return;
    try {
        const e = navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate() : null;
        el.textContent = e && e.quota ? S('storage', { u: mb(e.usage || 0), q: mb(e.quota) }) : '';
    } catch (err) { el.textContent = ''; }
}

function qdlRefresh() {
    if (!$('qdlPanel')) return;
    const id = panelReciter(), st = window.dlState(), info = window.dlInfo(id);
    const n = info.surahs.length, s = currentSurah();
    const mine = st.running && st.id === id;
    staticText();
    $('qdlCount').textContent = S('count', { n: n }) + (info.bytes ? ' · ' + mb(info.bytes) : '');
    $('qdlBarFill').style.width = (n / 114 * 100).toFixed(1) + '%';

    const haveThis = info.surahs.indexOf(s) >= 0;
    const btnS = $('qdlSurahBtn'), btnA = $('qdlAllBtn');
    btnS.textContent = haveThis ? S('surahDone', { s: surahName(s) }) : S('surah', { s: surahName(s), k: window.ayahCount(s) });
    btnS.disabled = haveThis || st.running;
    const remainingAyahs = window.TOTAL_AYAHS - info.surahs.reduce((t, x) => t + window.ayahCount(x), 0);
    btnA.textContent = n === 114 ? S('allDone') : S(n ? 'allRest' : 'all', { r: 114 - n, mb: mb(estimate(id, remainingAyahs)) });
    btnA.disabled = n === 114 || st.running;

    const prog = $('qdlProgress');
    if (st.running) {
        prog.hidden = false;
        const pct = st.total ? Math.round(st.done / st.total * 100) : 0;
        $('qdlProgressText').textContent = (mine ? '' : window.reciterName(st.id) + ': ') + S('loading', { s: surahName(st.surah), p: pct });
        $('qdlProgressFill').style.width = pct + '%';
    } else {
        prog.hidden = !st.error;
        if (st.error) {
            $('qdlProgressText').textContent = S(st.error === 'full' ? 'full' : st.error === 'offline' ? 'offline' : 'network');
            $('qdlProgressFill').style.width = '0%';
        }
    }
    $('qdlCancelBtn').hidden = !st.running;
    $('qdlDeleteBtn').hidden = !n || mine;
    fillPanelReciters(); $('qdlReciter').value = id;
    renderList();
}

function qdlOpen() {
    const p = $('qdlPanel'); if (!p) return;
    fillPanelReciters(); $('qdlReciter').value = window.getSelectedReciter();
    p.classList.add('on'); qdlRefresh(); renderStorage();
}
function qdlClose() { const p = $('qdlPanel'); if (p) p.classList.remove('on'); }
function qdlDownloadSurah() { window.downloadReciter(panelReciter(), [currentSurah()]); }
function qdlDownloadAll() {
    const id = panelReciter(), info = window.dlInfo(id);
    const remainingAyahs = window.TOTAL_AYAHS - info.surahs.reduce((t, x) => t + window.ayahCount(x), 0);
    if (!confirm(S('askAll', { r: window.reciterName(id), mb: mb(estimate(id, remainingAyahs)) }))) return;
    const all = []; for (let s = 1; s <= 114; s++) all.push(s);
    window.downloadReciter(id, all);
}
async function qdlDelete() {
    const id = panelReciter();
    if (!confirm(S('askDel', { r: window.reciterName(id) }))) return;
    await window.deleteReciterDownloads(id); qdlRefresh(); renderStorage();
}
function qdlPick() {   // reciter changed in the panel → also select it in the player
    const sel = $('qaReciterSelect'), id = panelReciter();
    if (sel && sel.value !== id) { sel.value = id; if (window.qaChangeReciter) window.qaChangeReciter(); }
    qdlRefresh();
}

// Small badge on the ⬇ button while downloading.
window.addEventListener('khutbah:quran-dl', (e) => {
    const st = e.detail, b = $('qaDlBtn');
    if (b) { b.classList.toggle('busy', !!st.running); b.title = st.running ? ((st.total ? Math.round(st.done / st.total * 100) : 0) + '%') : S('btn'); }
    if ($('qdlPanel') && $('qdlPanel').classList.contains('on')) { qdlRefresh(); if (!st.running) renderStorage(); }
});
document.addEventListener('change', (e) => { if (e.target && e.target.id === 'surahSelect') qdlRefresh(); });
// UI language switch (i18n sets <html lang/dir>): re-label the player list and the panel.
try { new MutationObserver(() => { if (window.fillReciterSelect) window.fillReciterSelect(); staticText(); qdlRefresh(); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['lang', 'dir'] }); } catch (e) {}
setTimeout(staticText, 0);

Object.assign(window, { qdlOpen, qdlClose, qdlRefresh, qdlDownloadSurah, qdlDownloadAll, qdlDelete, qdlPick });
export { qdlOpen, qdlClose, qdlRefresh };
