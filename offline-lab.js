         /* =====================================================================
   IELTS Offline Test Lab — standalone module
   No API key, no internet required. All grading is done locally.
   Depends on window.PRACTICE (practice.js must be loaded first).
   ===================================================================== */
(function () {
  'use strict';

  /* ── helpers ──────────────────────────────────────────────────────── */
  const esc = s => String(s).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (sel, ctx) => (ctx || document).querySelector(sel);
  const $$ = (sel, ctx) => [...(ctx || document).querySelectorAll(sel)];
  const PR = () => window.PRACTICE || { writing: { t1: [], t2: [] }, reading: [], listening: [], speaking: { part1: [], part2: [], part3: [] }, writingRubric: {}, mock: { sections: [] } };
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const wordCount = t => (t.trim().match(/\S+/g) || []).length;
  const roundBand = a => Math.round(a * 2) / 2;
  const normAnswer = s => String(s || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().trim().replace(/\s+/g, ' ');

  /* ── timer utility ───────────────────────────────────────────────── */
  let timerInterval = null;
  function startTimer(secs, displayEl, onDone) {
    clearInterval(timerInterval);
    let remaining = secs;
    function tick() {
      const m = Math.floor(remaining / 60), s = remaining % 60;
      displayEl.textContent = `${m}:${s.toString().padStart(2, '0')}`;
      displayEl.style.color = remaining < 300 ? '#dc2626' : '#6ee7b7';
      if (remaining <= 0) { clearInterval(timerInterval); displayEl.textContent = '0:00'; if (onDone) onDone(); return; }
      remaining--;
    }
    tick();
    timerInterval = setInterval(tick, 1000);
  }
  function stopTimer() { clearInterval(timerInterval); timerInterval = null; }

  /* ══════════════════════════════════════════════════════════════════
     UI — Full-page overlay
  ══════════════════════════════════════════════════════════════════ */
  const CSS = `
    #ol-overlay,#ol-overlay *{box-sizing:border-box}
    #ol-overlay{position:fixed;inset:0;z-index:100;background:#0d0c0b;color:#f0ede6;font:14px/1.6 'DM Sans',sans-serif;display:flex;flex-direction:column;overflow:hidden}
    #ol-overlay[hidden]{display:none!important}
    #ol-topbar{display:flex;align-items:center;gap:0;background:#1a1916;border-bottom:1px solid #2d2c29;flex-shrink:0;padding:0 20px;min-height:52px}
    #ol-title{font-family:'DM Serif Display',serif;font-size:18px;margin-right:auto;color:#f7f5f0}
    #ol-topbar .ol-tab{background:none;border:none;color:#a09d98;font:500 12px 'DM Sans',sans-serif;padding:16px 14px;cursor:pointer;border-bottom:2px solid transparent;transition:.15s;white-space:nowrap}
    #ol-topbar .ol-tab:hover{color:#f7f5f0}
    #ol-topbar .ol-tab.on{color:#6ee7b7;border-color:#6ee7b7}
    #ol-close{background:none;border:none;color:#a09d98;font-size:22px;cursor:pointer;padding:0 0 0 14px;line-height:1;flex-shrink:0}
    #ol-close:hover{color:#f7f5f0}
    #ol-body{flex:1;overflow-y:auto;padding:28px 32px;max-width:860px;margin:0 auto;width:100%}
    .ol-h1{font-family:'DM Serif Display',serif;font-size:26px;margin-bottom:4px;color:#f7f5f0}
    .ol-sub{color:#a09d98;font-size:13px;margin-bottom:24px}
    .ol-card{background:#1a1916;border:1px solid #2d2c29;border-radius:12px;padding:18px 20px;margin-bottom:16px}
    .ol-card h3{font-size:14px;font-weight:600;margin-bottom:10px;color:#f7f5f0}
    .ol-card p,.ol-card li{font-size:13px;color:#c5c0b8;line-height:1.7}
    .ol-card ul{padding-left:18px;margin:6px 0}
    .ol-btn{display:inline-block;padding:9px 20px;border:none;border-radius:8px;font:500 13px 'DM Sans',sans-serif;cursor:pointer;transition:all .15s;margin:4px 6px 4px 0}
    .ol-btn-primary{background:#2d6a4f;color:#fff} .ol-btn-primary:hover{background:#1f4f3b}
    .ol-btn-secondary{background:#2d2c29;color:#f7f5f0} .ol-btn-secondary:hover{background:#3a3936}
    .ol-btn-danger{background:#7f1d1d;color:#fff} .ol-btn-danger:hover{background:#991b1b}
    .ol-btn:disabled{opacity:.45;cursor:not-allowed}
    /* Reading answer button — selected state: vivid teal with glow ring */
    .ol-ropt-sel{background:#059669 !important;color:#fff !important;box-shadow:0 0 0 3px rgba(6,214,160,.45),0 2px 8px rgba(5,150,105,.5) !important;transform:translateY(-1px);font-weight:700 !important}
    .ol-timer{font-family:'DM Serif Display',serif;font-size:36px;color:#6ee7b7;letter-spacing:.02em;display:block;margin:8px 0}
    .ol-badge{display:inline-block;padding:3px 10px;border-radius:20px;font-size:11px;font-weight:600;margin:2px 3px}
    .ol-badge-ok{background:rgba(45,106,79,.3);color:#6ee7b7;border:1px solid #2d6a4f}
    .ol-badge-err{background:rgba(127,29,29,.3);color:#fca5a5;border:1px solid #7f1d1d}
    .ol-badge-warn{background:rgba(120,80,20,.3);color:#fcd34d;border:1px solid #92400e}
    textarea.ol-ta{width:100%;min-height:220px;resize:vertical;padding:12px;background:#0d0c0b;border:1px solid #2d2c29;border-radius:8px;color:#f0ede6;font:14px/1.7 'DM Sans',sans-serif;outline:none}
    textarea.ol-ta:focus{border-color:#2d6a4f}
    .ol-band-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:12px 0}
    .ol-band-cell{background:#0d0c0b;border:1px solid #2d2c29;border-radius:8px;padding:12px;text-align:center}
    .ol-band-cell b{display:block;font-family:'DM Serif Display',serif;font-size:28px;color:#6ee7b7}
    .ol-band-cell small{font-size:11px;color:#a09d98}
    .ol-rubric{border:1px solid #2d2c29;border-radius:10px;overflow:hidden;margin:12px 0}
    .ol-rubric-row{display:grid;grid-template-columns:110px repeat(4,1fr);border-bottom:1px solid #2d2c29}
    .ol-rubric-row:last-child{border-bottom:none}
    .ol-rubric-cell{padding:10px 12px;font-size:12px;color:#c5c0b8;border-right:1px solid #2d2c29}
    .ol-rubric-cell:last-child{border-right:none}
    .ol-rubric-cell.head{background:#1a1916;font-weight:600;color:#f7f5f0;font-size:11px}
    .ol-rb-lbl{display:none;font-weight:600;color:#6ee7b7;font-size:11px;margin-bottom:2px}
    .ol-rubric-cell select,.ol-rubric-cell input{width:100%;background:#0d0c0b;border:1px solid #2d2c29;border-radius:6px;color:#f0ede6;padding:4px 6px;font:12px 'DM Sans',sans-serif}
    .ol-speaker{display:inline-block;font-size:10px;font-weight:600;padding:1px 8px;border-radius:4px;margin-right:6px;color:#f7f5f0}
    .ol-speaker-R{background:#1e3a8a} .ol-speaker-S{background:#2d6a4f} .ol-speaker-G{background:#92400e}
    .ol-speaker-T{background:#4c1d95} .ol-speaker-P{background:#065f46} .ol-speaker-D{background:#7c2d12}
    .ol-speaker-L{background:#1e3a8a}
    .ol-gap-input{background:#0d0c0b;border:none;border-bottom:2px solid #6ee7b7;color:#f0ede6;font:14px 'DM Sans',sans-serif;padding:2px 6px;width:140px;outline:none;border-radius:0}
    .ol-gap-input.ol-correct{border-color:#2d6a4f;color:#6ee7b7}
    .ol-gap-input.ol-wrong{border-color:#dc2626;color:#fca5a5}
    .ol-progress{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}
    .ol-dot{width:10px;height:10px;border-radius:50%;background:#2d2c29;transition:.2s}
    .ol-dot.done{background:#2d6a4f} .ol-dot.active{background:#6ee7b7;transform:scale(1.3)}
    .ol-speak-card{background:linear-gradient(135deg,#1a1916,#0d0c0b);border:1px solid #2d6a4f;border-radius:12px;padding:20px;margin:12px 0}
    .ol-speak-card h3{font-size:16px;color:#6ee7b7;margin-bottom:8px}
    .ol-speak-q{padding:10px 0;border-bottom:1px solid #2d2c29;font-size:14px;color:#f0ede6}
    .ol-speak-q:last-child{border-bottom:none}
    .ol-cue{background:#0d0c0b;border-radius:8px;padding:14px;margin:8px 0;font-size:13px;color:#f0ede6;line-height:1.8}
    .ol-self-check label{display:flex;align-items:flex-start;gap:8px;padding:7px 0;font-size:13px;color:#c5c0b8;cursor:pointer}
    .ol-self-check input[type=checkbox]{accent-color:#2d6a4f;width:16px;height:16px;flex-shrink:0;margin-top:2px}
    .ol-exam-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px;margin-bottom:28px}
    #ol-mock-section{display:grid;grid-template-columns:1fr 1fr;gap:12px}
    .ol-mock-card{background:#1a1916;border:1px solid #2d2c29;border-radius:12px;padding:20px;cursor:pointer;transition:.2s;text-align:center;width:100%;font:inherit;color:inherit;display:block}
    .ol-mock-card:hover{border-color:#2d6a4f;background:#1f2921}
    .ol-mock-card.done-card{border-color:#2d6a4f;opacity:.85}
    .ol-btn:focus-visible,#ol-topbar .ol-tab:focus-visible,#ol-close:focus-visible,.ol-mock-card:focus-visible,.ol-select:focus-visible,textarea.ol-ta:focus-visible,.ol-gap-input:focus-visible{outline:2px solid #6ee7b7;outline-offset:2px}
    .ol-mock-icon{font-size:32px;margin-bottom:8px}
    .ol-mock-label{font-size:15px;font-weight:600;color:#f7f5f0;margin-bottom:4px}
    .ol-mock-dur{font-size:12px;color:#a09d98}
    .ol-sp3-phrases{display:grid;grid-template-columns:1fr 1fr;gap:6px;font-size:12px}
    .ol-pick-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:16px}
    .ol-select{flex:1 1 220px;min-width:0;max-width:100%;background:#0d0c0b;border:1px solid #2d2c29;color:#f0ede6;padding:8px 10px;border-radius:8px;font:13px 'DM Sans',sans-serif;outline:none}
    .ol-select:focus{border-color:#2d6a4f}
    .ol-rsec-tabs{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px}
    .ol-match-sec{display:block;margin-bottom:10px;padding:10px 12px;background:#0d0c0b;border-left:3px solid #2d6a4f;border-radius:6px}
    .ol-col-box{background:#0d0c0b;border:1px solid #2d2c29;border-radius:8px;padding:12px 14px;margin-bottom:14px}
    .ol-col-item{font-size:13px;color:#e5e2dc;padding:3px 0}
    .ol-col-item b{color:#6ee7b7;margin-right:6px}
    .ol-mcq-opt{display:block;width:100%;text-align:left;padding:9px 12px;margin:5px 0;font-size:13px;line-height:1.45}
    @media(max-width:760px){
      #ol-topbar{flex-wrap:wrap;padding:8px 12px 0;gap:2px}
      #ol-title{flex:1 1 calc(100% - 44px);font-size:16px;order:1;padding-bottom:6px}
      #ol-close{order:2;padding:0 4px 6px 10px}
      #ol-topbar .ol-tab{order:3;padding:8px 9px;font-size:12px}
    }
    @media(max-width:700px){
      #ol-body{padding:16px}
      .ol-band-grid{grid-template-columns:repeat(2,1fr)}
      #ol-mock-section{grid-template-columns:1fr}
      .ol-rubric-row.ol-rubric-head{display:none}
      .ol-rubric-row{grid-template-columns:1fr}
      .ol-rubric-cell{border-right:none;border-bottom:1px solid #2d2c29}
      .ol-rubric-cell:last-child{border-bottom:none}
      .ol-rb-lbl{display:block}
      .ol-sp3-phrases{grid-template-columns:1fr}
    }
  `;
  document.head.insertAdjacentHTML('beforeend', `<style>${CSS}</style>`);

  const HTML = `
  <div id="ol-overlay" role="dialog" aria-modal="true" aria-labelledby="ol-title" hidden>
    <div id="ol-topbar">
      <span id="ol-title">🧪 Offline Test Lab</span>
      <button type="button" class="ol-tab on" data-tab="writing">✍️ Writing</button>
      <button type="button" class="ol-tab" data-tab="reading">📖 Reading</button>
      <button type="button" class="ol-tab" data-tab="listening">🎧 Listening</button>
      <button type="button" class="ol-tab" data-tab="speaking">🎙️ Speaking</button>
      <button type="button" class="ol-tab" data-tab="mock">📋 Full Mock</button>
      <button type="button" id="ol-close" title="Close lab" aria-label="Close Offline Test Lab">×</button>
    </div>
    <div id="ol-body">
      <!-- content injected per tab -->
    </div>
  </div>`;
  document.body.insertAdjacentHTML('beforeend', HTML);

  /* ── topbar tab routing ───────────────────────────────────────────── */
  const overlay = $('#ol-overlay');
  const body = $('#ol-body');
  let olLastTrigger = null;
  let activeMockProgress = null;

  function confirmLeaveMockIfNeeded() {
    if (!activeMockProgress) return true;
    const { doneCount, totalCount } = activeMockProgress;
    if (doneCount > 0 && doneCount < totalCount && typeof window.confirm === 'function') {
      return window.confirm('Leave your in-progress Mock Exam? Completed sections in this session will be reset.');
    }
    return true;
  }

  function closeOfflineLab() {
    if (!confirmLeaveMockIfNeeded()) return;
    activeMockProgress = null;
    overlay.hidden = true;
    stopTimer();
    if (olLastTrigger && typeof olLastTrigger.focus === 'function') olLastTrigger.focus();
  }

  window.openOfflineLab = function () {
    olLastTrigger = document.activeElement;
    overlay.hidden = false;
    renderTab('writing');
    const closeBtn = $('#ol-close');
    if (closeBtn) closeBtn.focus();
  };
  $('#ol-close').onclick = closeOfflineLab;
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !overlay.hidden) closeOfflineLab();
  });

  $$('#ol-topbar .ol-tab').forEach(btn => {
    btn.onclick = () => {
      if (btn.classList.contains('on')) return;
      if (!confirmLeaveMockIfNeeded()) return;
      activeMockProgress = null;
      $$('#ol-topbar .ol-tab').forEach(b => b.classList.remove('on'));
      btn.classList.add('on');
      renderTab(btn.dataset.tab);
    };
  });

  function renderTab(tab) {
    stopTimer();
    body.scrollTop = 0;
    $$('#ol-topbar .ol-tab').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
    switch (tab) {
      case 'writing':   renderWriting(); break;
      case 'reading':   renderReading(); break;
      case 'listening': renderListening(); break;
      case 'speaking':  renderSpeaking(); break;
      case 'mock':      renderMock(); break;
    }
  }

  /* ══════════════════════════════════════════════════════════════════
     WRITING TAB — timed essay + official 4-criterion self-assessment
  ══════════════════════════════════════════════════════════════════ */
  function renderWriting() {
    const pr = PR();
    body.innerHTML = `
      <h1 class="ol-h1">Writing Practice</h1>
      <p class="ol-sub">Timed essay with official Cambridge 4-criterion self-assessment. No internet required.</p>

      <div class="ol-card">
        <h3>Settings</h3>
        <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center">
          <label style="color:#a09d98;font-size:12px">Task:&nbsp;
            <select id="ol-wtype" style="background:#0d0c0b;border:1px solid #2d2c29;color:#f0ede6;padding:5px 8px;border-radius:6px">
              <option value="2">Task 2 — Essay (250+ words)</option>
              <option value="1">Task 1 — Report (150+ words)</option>
            </select>
          </label>
          <label style="color:#a09d98;font-size:12px">Timer:&nbsp;
            <select id="ol-wtime" style="background:#0d0c0b;border:1px solid #2d2c29;color:#f0ede6;padding:5px 8px;border-radius:6px">
              <option value="2400">40 min (exam)</option>
              <option value="3600">60 min (full writing block)</option>
              <option value="1200">20 min (Task 1)</option>
              <option value="0">No timer</option>
            </select>
          </label>
          <button class="ol-btn ol-btn-primary" id="ol-wgen">🎲 Random Question</button>
        </div>
        <div class="ol-pick-row" style="margin-top:10px;margin-bottom:0">
          <label for="ol-wpick" style="color:#a09d98;font-size:12px">From dataset:</label>
          <select id="ol-wpick" class="ol-select" aria-label="Select writing prompt from dataset"></select>
        </div>
      </div>

      <div class="ol-card" id="ol-wq" style="display:none">
        <h3>Question <span id="ol-wtask-label"></span></h3>
        <div id="ol-wq-text" style="color:#f0ede6;line-height:1.8"></div>
        <div style="margin-top:10px;display:flex;align-items:center;gap:16px">
          <button class="ol-btn ol-btn-secondary" id="ol-wstart">▶ Start Timer</button>
          <span class="ol-timer" id="ol-wtimerDisplay" style="font-size:24px;display:none">—</span>
        </div>
      </div>

      <div id="ol-wwrite" style="display:none">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
          <label for="ol-wtext" style="font-size:12px;color:#a09d98">Your answer</label>
          <span id="ol-wwc" style="font-size:12px;color:#6ee7b7;font-weight:600">0 words</span>
        </div>
        <textarea class="ol-ta" id="ol-wtext" placeholder="Write your answer here..."></textarea>
        <div style="margin-top:10px">
          <button class="ol-btn ol-btn-primary" id="ol-wcheck">Check my writing</button>
          <button class="ol-btn ol-btn-secondary" id="ol-wplan" style="display:none">📋 Show model plan</button>
        </div>
      </div>

      <div id="ol-wresult" style="display:none"></div>
    `;

    let curPrompt = null, curPlan = null;

    $('#ol-wtext').oninput = () => { $('#ol-wwc').textContent = wordCount($('#ol-wtext').value) + ' words'; };

    function getWritingPool() {
      return $('#ol-wtype').value === '1' ? (pr.writing.t1 || []) : (pr.writing.t2 || []);
    }
    function populateWritingPicker() {
      const pool = getWritingPool();
      const sel = $('#ol-wpick');
      sel.innerHTML = pool.map((item, i) => {
        const line = String(item.prompt || '').split('\n')[0].slice(0, 72);
        return `<option value="${i}">#${i + 1}: ${esc(line)}${line.length >= 72 ? '…' : ''}</option>`;
      }).join('');
    }
    function loadWritingQuestion(idx) {
      const t = $('#ol-wtype').value;
      const pool = getWritingPool();
      if (!pool.length) return;
      const safeIdx = Math.max(0, Math.min(idx, pool.length - 1));
      const item = pool[safeIdx];
      $('#ol-wpick').value = String(safeIdx);
      curPrompt = item.prompt; curPlan = item.plan;
      $('#ol-wtask-label').textContent = t === '1' ? `1 (Report #${safeIdx + 1})` : `2 (Essay #${safeIdx + 1})`;
      $('#ol-wq-text').innerHTML = esc(curPrompt).replace(/\n/g, '<br>');
      $('#ol-wq').style.display = '';
      $('#ol-wwrite').style.display = '';
      $('#ol-wplan').style.display = curPlan ? '' : 'none';
      $('#ol-wresult').style.display = 'none';
      $('#ol-wtext').value = '';
      $('#ol-wwc').textContent = '0 words';
      $('#ol-wtimerDisplay').style.display = 'none';
      stopTimer();
    }
    populateWritingPicker();
    $('#ol-wtype').onchange = () => {
      populateWritingPicker();
      if ($('#ol-wq').style.display !== 'none') loadWritingQuestion(0);
    };
    $('#ol-wpick').onchange = () => loadWritingQuestion(parseInt($('#ol-wpick').value, 10) || 0);
    $('#ol-wgen').onclick = () => {
      const pool = getWritingPool();
      if (!pool.length) return;
      loadWritingQuestion(Math.floor(Math.random() * pool.length));
    };

    $('#ol-wstart').onclick = () => {
      const secs = parseInt($('#ol-wtime').value);
      if (!secs) return;
      const disp = $('#ol-wtimerDisplay');
      disp.style.display = 'inline';
      startTimer(secs, disp, () => {
        disp.textContent = 'Time up!';
        disp.style.color = '#dc2626';
        $('#ol-wcheck').click();
      });
    };

    $('#ol-wplan').onclick = () => {
      if (!curPlan || $('#ol-wmodelplan-card')) return;
      const box = $('#ol-wresult');
      box.style.display = '';
      box.innerHTML += `<div class="ol-card" id="ol-wmodelplan-card"><h3>📋 Model Plan</h3><ul>${curPlan.map(p => `<li>${esc(p)}</li>`).join('')}</ul></div>`;
    };

    $('#ol-wcheck').onclick = () => {
      const text = $('#ol-wtext').value.trim();
      const t = $('#ol-wtype').value;
      const wc = wordCount(text);
      const min = t === '1' ? 150 : 250;
      if (wc < 50) { alert('Write at least 50 words first.'); return; }

      const LINKERS = ['however','moreover','furthermore','in addition','for example','for instance','on the other hand','as a result','therefore','in contrast','although','whereas','consequently','in conclusion','to sum up','overall'];
      const low = text.toLowerCase();
      const paras = text.split(/\n\s*\n/).filter(p => p.trim()).length;
      const linkers = LINKERS.filter(l => new RegExp('\\b' + l.replace(/\s+/g, '\\s+') + '\\b').test(low)).length;
      const sentences = text.split(/[.!?]+/).filter(s => s.trim()).length || 1;
      const avgSLen = Math.round(wc / sentences);
      const freq = {};
      (low.match(/[a-z']{5,}/g) || []).forEach(w => { freq[w] = (freq[w] || 0) + 1; });
      const top = Object.entries(freq).sort((a, b) => b[1] - a[1])[0];
      const checks = [
        { ok: wc >= min, msg: `Length: ${wc} words (minimum ${min})` },
        { ok: paras >= (t === '1' ? 3 : 4), msg: `Paragraphs: ${paras} (aim for ${t === '1' ? 3 : 4}+)` },
        { ok: linkers >= 3, msg: `Different linking words used: ${linkers} (aim for 3+)` },
        { ok: t === '1' ? /overall|in summary|to sum up/.test(low) : /in conclusion|to sum up|to conclude|overall|in summary/.test(low), msg: t === '1' ? 'Has an overview sentence' : 'Has a clear conclusion' },
        { ok: avgSLen >= 12 && avgSLen <= 28, msg: `Average sentence length: ${avgSLen} words (12–28 recommended)` },
        { ok: !top || top[1] <= 6, msg: top ? `Most repeated word: "${top[0]}" ×${top[1]} (try synonyms if over 6)` : 'Word variety looks fine' }
      ];
      const passed = checks.filter(c => c.ok).length;

      // Build official rubric self-assessment
      const rubric = pr.writingRubric || {};
      const criteriaKeys = ['TA', 'CC', 'LR', 'GRA'];
      let rubricHTML = `<div class="ol-card" style="margin-top:0">
        <h3>📊 Official IELTS Criteria — Self-Assessment</h3>
        <p style="font-size:12px;color:#a09d98;margin-bottom:12px">Rate your response honestly against each Cambridge band descriptor. The combined estimate is for reflection only.</p>
        <div class="ol-rubric">
          <div class="ol-rubric-row ol-rubric-head">
            <div class="ol-rubric-cell head">Criterion</div>
            <div class="ol-rubric-cell head">Band 5</div>
            <div class="ol-rubric-cell head">Band 6</div>
            <div class="ol-rubric-cell head">Band 7</div>
            <div class="ol-rubric-cell head">Band 8</div>
          </div>`;
      criteriaKeys.forEach(k => {
        const c = rubric[k] || { name: k, bands: { 5: '—', 6: '—', 7: '—', 8: '—' } };
        rubricHTML += `<div class="ol-rubric-row">
          <div class="ol-rubric-cell head" style="font-size:10px">${esc(c.name)}<br>
            <select id="ol-rb-${k}" aria-label="${esc(c.name)} band rating" style="margin-top:4px;width:100%">
              <option value="">Rate</option>
              ${[5,6,7,8].map(b => `<option value="${b}">Band ${b}</option>`).join('')}
            </select>
          </div>
          ${[5,6,7,8].map(b => `<div class="ol-rubric-cell"><span class="ol-rb-lbl">Band ${b}</span>${esc(c.bands[b] || '—')}</div>`).join('')}
        </div>`;
      });
      rubricHTML += `</div>
        <button class="ol-btn ol-btn-primary" id="ol-rbcalc" style="margin-top:12px">Calculate my estimated band</button>
        <div id="ol-rbresult" style="margin-top:8px"></div>
      </div>`;

      const box = $('#ol-wresult');
      box.style.display = '';
      box.innerHTML = `
        <div class="ol-card">
          <h3>✅ Self-check: ${passed} / ${checks.length} passed</h3>
          <small style="color:#a09d98">Rule-based structural checks. Use the rubric below for a band estimate.</small><br><br>
          ${checks.map(c => `<div class="${c.ok ? 'ol-badge ol-badge-ok' : 'ol-badge ol-badge-err'}" style="display:block;border-radius:6px;margin:4px 0;padding:6px 10px;font-size:12px">${c.ok ? '✓' : '✗'} ${esc(c.msg)}</div>`).join('')}
        </div>
        ${rubricHTML}
        ${curPlan ? `<div class="ol-card"><h3>📋 Model Plan</h3><ul>${curPlan.map(p => `<li>${esc(p)}</li>`).join('')}</ul></div>` : ''}
      `;

      $('#ol-rbcalc').onclick = () => {
        const scores = criteriaKeys.map(k => parseFloat($(`#ol-rb-${k}`).value)).filter(v => !isNaN(v));
        if (scores.length < 4) { $('#ol-rbresult').innerHTML = '<span style="color:#fca5a5;font-size:13px">Please rate all 4 criteria first.</span>'; return; }
        const avg = scores.reduce((a, b) => a + b, 0) / 4;
        const band = roundBand(avg);
        $('#ol-rbresult').innerHTML = `<div class="ol-band-grid">
          ${criteriaKeys.map((k, i) => `<div class="ol-band-cell"><b>${scores[i]}</b><small>${k}</small></div>`).join('')}
        </div>
        <div style="background:#0d0c0b;border:1px solid #2d6a4f;border-radius:8px;padding:12px;text-align:center">
          <div style="font-size:12px;color:#a09d98">Estimated Writing Band</div>
          <div style="font-family:'DM Serif Display',serif;font-size:48px;color:#6ee7b7;line-height:1">${band}</div>
          <div style="font-size:11px;color:#a09d98">Self-assessment — for reflection only. Real IELTS is marked by a trained examiner.</div>
        </div>`;
      };
    };
  }

  /* ══════════════════════════════════════════════════════════════════
     READING TAB — 3 sections (True/False/NG, Fill in Blanks, Match A/B/C)
  ══════════════════════════════════════════════════════════════════ */
  let rdCurrent = null;

  function renderReading() {
    const pr = PR();
    const rs = pr.readingSections || {};
    const matchAll = rs.matching || [];
    const sections = {
      tfng:     { label: '✓ True / False / NG', pool: rs.tfng || pr.reading || [], desc: 'True / False / Not Given — decide if each statement matches the passage.' },
      blanks:   { label: '✏️ Fill in Blanks',    pool: rs.blanks || [],            desc: 'Read the passage and complete each blank using exact words from the text.' },
      matching: { label: '🔗 Match A, B, C',     pool: matchAll,                   desc: 'Official IELTS matching & selection variations: Section A–C, Match Column, Headings i–vi, and Accurate Answer (MCQ).' }
    };
    const totalAll = sections.tfng.pool.length + sections.blanks.pool.length + sections.matching.pool.length;

    body.innerHTML = `
      <h1 class="ol-h1">Reading Practice</h1>
      <p class="ol-sub">${totalAll} academic passages across 3 real IELTS sections (${sections.tfng.pool.length} T/F/NG · ${sections.blanks.pool.length} Fill in Blanks · ${sections.matching.pool.length} Match &amp; Selection), graded instantly.</p>
      <div class="ol-rsec-tabs">
        ${Object.entries(sections).map(([k, s]) =>
          `<button class="ol-btn ${k === 'tfng' ? 'ol-btn-primary' : 'ol-btn-secondary'} ol-rsec-btn" data-rsec="${k}">${s.label} (${s.pool.length})</button>`
        ).join('')}
      </div>
      <div id="ol-mvar-bar" class="ol-rsec-tabs" style="display:none;margin-top:-4px">
        <button class="ol-btn ol-btn-primary ol-mvar-btn" data-mvar="all" style="font-size:12px;padding:6px 12px">All (${matchAll.length})</button>
        <button class="ol-btn ol-btn-secondary ol-mvar-btn" data-mvar="sections" style="font-size:12px;padding:6px 12px">📄 Section A/B/C (${matchAll.filter(x => (x.matchType||'sections')==='sections').length})</button>
        <button class="ol-btn ol-btn-secondary ol-mvar-btn" data-mvar="column" style="font-size:12px;padding:6px 12px">📊 Match Column (${matchAll.filter(x => x.matchType==='column').length})</button>
        <button class="ol-btn ol-btn-secondary ol-mvar-btn" data-mvar="headings" style="font-size:12px;padding:6px 12px">📑 Headings i–vi (${matchAll.filter(x => x.matchType==='headings').length})</button>
        <button class="ol-btn ol-btn-secondary ol-mvar-btn" data-mvar="mcq" style="font-size:12px;padding:6px 12px">☑️ Accurate Answer (${matchAll.filter(x => x.matchType==='mcq').length})</button>
      </div>
      <div class="ol-pick-row">
        <button class="ol-btn ol-btn-primary" id="ol-rgen">🎲 Random Passage</button>
        <select class="ol-select" id="ol-rpick" aria-label="Select reading passage from dataset"></select>
        <span id="ol-rpasscount" style="font-size:12px;color:#a09d98"></span>
      </div>
      <p id="ol-rsecdesc" style="font-size:12px;color:#a09d98;margin-bottom:14px"></p>
      <div id="ol-rbox"></div>
    `;

    let activeSec = 'tfng';
    let activeMVar = 'all';
    let seenBySec = { tfng: new Set(), blanks: new Set(), matching: new Set() };

    function getActivePool() {
      const base = sections[activeSec].pool;
      if (activeSec !== 'matching' || activeMVar === 'all') return base;
      return base.filter(x => (x.matchType || 'sections') === activeMVar);
    }

    function populateReadingPicker() {
      const pool = getActivePool();
      $('#ol-rpick').innerHTML = pool.map((p, i) => {
        const title = p.title || String(p.passage || '').slice(0, 56) + '…';
        return `<option value="${i}">Passage ${i + 1}: ${esc(title)}</option>`;
      }).join('');
      $('#ol-rsecdesc').textContent = sections[activeSec].desc;
    }

    function loadReadingAt(idx) {
      const pool = getActivePool();
      if (!pool.length) { $('#ol-rbox').innerHTML = '<div class="ol-card">No passages in this section.</div>'; return; }
      const safeIdx = Math.max(0, Math.min(idx, pool.length - 1));
      const seenKey = activeSec === 'matching' ? `matching:${activeMVar}` : activeSec;
      if (!seenBySec[seenKey]) seenBySec[seenKey] = new Set();
      seenBySec[seenKey].add(safeIdx);
      $('#ol-rpick').value = String(safeIdx);
      $('#ol-rpasscount').textContent = `Passage ${safeIdx + 1} of ${pool.length}`;
      rdCurrent = JSON.parse(JSON.stringify(pool[safeIdx]));
      rdCurrent.type = rdCurrent.type || activeSec;
      if (rdCurrent.type !== 'blanks' && rdCurrent.matchType !== 'headings') {
        rdCurrent.questions.forEach(q => { q.answer = String(q.answer).toUpperCase().trim(); });
      }
      showReadingPassage(rdCurrent);
    }

    function switchReadingSection(secKey) {
      activeSec = secKey;
      $$('.ol-rsec-btn').forEach(b => {
        const on = b.dataset.rsec === secKey;
        b.classList.toggle('ol-btn-primary', on);
        b.classList.toggle('ol-btn-secondary', !on);
      });
      $('#ol-mvar-bar').style.display = secKey === 'matching' ? 'flex' : 'none';
      populateReadingPicker();
      loadReadingAt(0);
    }

    $$('.ol-rsec-btn').forEach(btn => { btn.onclick = () => switchReadingSection(btn.dataset.rsec); });
    $$('.ol-mvar-btn').forEach(btn => {
      btn.onclick = () => {
        activeMVar = btn.dataset.mvar;
        $$('.ol-mvar-btn').forEach(b => {
          const on = b.dataset.mvar === activeMVar;
          b.classList.toggle('ol-btn-primary', on);
          b.classList.toggle('ol-btn-secondary', !on);
        });
        populateReadingPicker();
        loadReadingAt(0);
      };
    });
    $('#ol-rpick').onchange = () => loadReadingAt(parseInt($('#ol-rpick').value, 10) || 0);
    $('#ol-rgen').onclick = () => {
      const pool = getActivePool();
      if (!pool.length) return;
      const seenKey = activeSec === 'matching' ? `matching:${activeMVar}` : activeSec;
      if (!seenBySec[seenKey]) seenBySec[seenKey] = new Set();
      const seen = seenBySec[seenKey];
      if (seen.size >= pool.length) seen.clear();
      const availIdx = pool.map((_, i) => i).filter(i => !seen.has(i));
      loadReadingAt(pick(availIdx));
    };

    switchReadingSection('tfng');
  }

  function formatReadingPassageHTML(r) {
    const raw = String(r.passage || r.text || '');
    if (r.type === 'matching' && (!r.matchType || r.matchType === 'sections' || r.matchType === 'headings')) {
      const parts = raw.split(/\n\n+/);
      return parts.map(part => `<div class="ol-match-sec">${esc(part)}</div>`).join('');
    }
    return esc(raw).replace(/\n/g, '<br>');
  }

  function showReadingPassage(r) {
    const type = r.type || 'tfng';
    const mtype = r.matchType || 'sections';
    const opts = type === 'matching' ? (r.options || ['A', 'B', 'C']) : ['TRUE', 'FALSE', 'NOT GIVEN'];
    const varLabels = {
      sections: 'Section A/B/C Match',
      column:   'Match the Column',
      headings: 'Match Headings (i–vi)',
      mcq:      'Select Accurate Answer'
    };
    const badgeHtml = type === 'matching'
      ? `<span class="ol-badge ol-badge-ok" style="margin-bottom:10px">${esc(varLabels[mtype] || 'Matching')}</span>`
      : '';
    const titleHtml = r.title ? `<h3 style="color:#6ee7b7;margin-bottom:10px">${esc(r.title)}</h3>` : '';
    const instrHtml = type === 'blanks'
      ? `<div class="ol-badge ol-badge-warn" style="margin-bottom:12px">${esc(r.wordLimit || 'NO MORE THAN TWO WORDS')} from the passage</div>`
      : type === 'matching' && r.prompt
        ? `<div class="ol-badge ol-badge-ok" style="margin-bottom:12px">${esc(r.prompt)}</div>`
        : '';
    const colBoxHtml = (type === 'matching' && Array.isArray(r.columnList) && r.columnList.length)
      ? `<div class="ol-col-box">
          <div style="font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:.06em;color:#a09d98;margin-bottom:6px">${mtype === 'headings' ? 'List of Headings' : 'Column B — Options'}</div>
          ${r.columnList.map(c => `<div class="ol-col-item"><b>${esc(c.id)}.</b> ${esc(c.label)}</div>`).join('')}
        </div>`
      : '';

    $('#ol-rbox').innerHTML = `
      <div class="ol-card" style="font-size:14px;line-height:1.9;color:#f0ede6">${badgeHtml}${titleHtml}${formatReadingPassageHTML(r)}</div>
      ${colBoxHtml}
      ${instrHtml}
      ${r.questions.map((q, i) => {
        if (type === 'blanks') {
          const line = esc(q.q).replace(/_+\((\d+)\)_+/g, (_, num) =>
            `<input class="ol-gap-input ol-rblank" data-q="${i}" placeholder="(${num})" maxlength="40" aria-label="Blank ${num}">`);
          return `<div class="ol-card" style="padding:14px 16px">
            <div style="color:#f0ede6;line-height:2">${i + 1}. ${line}</div>
            <div id="ol-rfb${i}" style="margin-top:8px;font-size:12px"></div>
          </div>`;
        }
        if (type === 'matching' && mtype === 'mcq' && Array.isArray(q.choices)) {
          return `<div class="ol-card" style="padding:14px 16px">
            <div style="margin-bottom:8px;color:#f0ede6"><b>${i + 1}.</b> ${esc(q.q)}</div>
            <div>
              ${q.choices.map((ch, ci) => {
                const letter = opts[ci] || String.fromCharCode(65 + ci);
                return `<button class="ol-btn ol-btn-secondary ol-ropt ol-mcq-opt" data-q="${i}" data-val="${esc(letter)}">${esc(ch)}</button>`;
              }).join('')}
            </div>
            <div id="ol-rfb${i}" style="margin-top:8px;font-size:12px"></div>
          </div>`;
        }
        return `<div class="ol-card" style="padding:14px 16px">
          <div style="margin-bottom:8px;color:#f0ede6">${i + 1}. ${esc(q.q)}</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            ${opts.map(opt =>
              `<button class="ol-btn ol-btn-secondary ol-ropt" data-q="${i}" data-val="${esc(opt)}" style="font-size:12px;padding:6px 14px">${esc(opt)}</button>`
            ).join('')}
          </div>
          <div id="ol-rfb${i}" style="margin-top:8px;font-size:12px"></div>
        </div>`;
      }).join('')}
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px">
        <button class="ol-btn ol-btn-primary" id="ol-rcheck">Check answers</button>
        <div id="ol-rres" style="display:flex;align-items:center;gap:10px"></div>
      </div>
    `;

    const answers = {};
    if (type !== 'blanks') {
      $$('.ol-ropt', $('#ol-rbox')).forEach(btn => {
        btn.onclick = () => {
          const q = btn.dataset.q;
          answers[q] = btn.dataset.val;
          $$(`[data-q="${q}"]`, $('#ol-rbox')).forEach(b => b.classList.remove('ol-ropt-sel'));
          btn.classList.add('ol-ropt-sel');
        };
      });
    }

    $('#ol-rcheck').onclick = () => {
      if (type === 'blanks') {
        const inputs = $$('.ol-rblank');
        if (inputs.some(inp => !inp.value.trim())) {
          $('#ol-rres').innerHTML = '<span style="color:#fca5a5;font-size:13px">Fill in all blanks first.</span>';
          return;
        }
        let correct = 0;
        r.questions.forEach((q, i) => {
          const inp = inputs[i];
          const given = inp.value.trim().toLowerCase().replace(/\s+/g, ' ');
          const expected = String(q.answer).trim().toLowerCase();
          const ok = given === expected;
          inp.classList.toggle('ol-correct', ok);
          inp.classList.toggle('ol-wrong', !ok);
          if (ok) correct++;
          $(`#ol-rfb${i}`).innerHTML = `<span class="${ok ? 'ol-badge ol-badge-ok' : 'ol-badge ol-badge-err'}">${ok ? '✓ Correct' : '✗ Answer: ' + esc(q.answer)}</span> <span style="color:#a09d98">${esc(q.why || '')}</span>`;
        });
        const total = r.questions.length;
        const scaled = Math.round(correct / total * 40);
        const band = (PR().readingBand || ((n) => n >= 30 ? 7 : 6))(scaled);
        $('#ol-rres').innerHTML = `<div class="ol-card" style="padding:10px 16px;margin:0"><b style="font-size:16px;color:#6ee7b7">${correct} / ${total}</b> <span style="color:#a09d98;font-size:12px">Estimated band: <b style="color:#f0ede6">${band}</b> <small>(scaled to 40 questions)</small></span></div>`;
        return;
      }

      if (Object.keys(answers).length < r.questions.length) {
        $('#ol-rres').innerHTML = '<span style="color:#fca5a5;font-size:13px">Answer all questions first.</span>';
        return;
      }
      let correct = 0;
      r.questions.forEach((q, i) => {
        const ok = String(answers[i]).trim().toLowerCase() === String(q.answer).trim().toLowerCase();
        if (ok) correct++;
        $(`#ol-rfb${i}`).innerHTML = `<span class="${ok ? 'ol-badge ol-badge-ok' : 'ol-badge ol-badge-err'}">${ok ? '✓ Correct' : '✗ Answer: ' + esc(q.answer)}</span> <span style="color:#a09d98">${esc(q.why || '')}</span>`;
      });
      const total = r.questions.length;
      const scaled = Math.round(correct / total * 40);
      const band = (PR().readingBand || ((n) => n >= 30 ? 7 : 6))(scaled);
      $('#ol-rres').innerHTML = `<div class="ol-card" style="padding:10px 16px;margin:0"><b style="font-size:16px;color:#6ee7b7">${correct} / ${total}</b> <span style="color:#a09d98;font-size:12px">Estimated band: <b style="color:#f0ede6">${band}</b> <small>(scaled to 40 questions)</small></span></div>`;
    };
  }

  /* ══════════════════════════════════════════════════════════════════
     LISTENING TAB — gap-fill transcript practice + YouTube
  ══════════════════════════════════════════════════════════════════ */
  function renderListening() {
    const pr = PR();
    const sections = (pr.listening || []).concat(pr.listeningBank || []);
    body.innerHTML = `
      <h1 class="ol-h1">Listening Practice</h1>
      <p class="ol-sub">Gap-fill exercises with printed transcripts. No audio required. Or search YouTube for real IELTS audio.</p>
      <div class="ol-pick-row">
        <button class="ol-btn ol-btn-primary" id="ol-lsrand">🎲 Random Section</button>
        <select class="ol-select" id="ol-lspick" aria-label="Select listening section from dataset">
          ${sections.map((s, i) => `<option value="${i}">${i + 1}. ${esc(s.title)}</option>`).join('')}
        </select>
      </div>
      <div style="display:flex;gap:8px;margin-bottom:20px;flex-wrap:wrap">
        ${sections.map((s, i) => `<button class="ol-btn ol-btn-secondary ol-lstab" data-ls="${i}">${esc(s.title.split('—')[0].trim())}</button>`).join('')}
      </div>
      <div id="ol-lsbody"></div>
    `;
    let activeIdx = -1;
    function showSection(idx) {
      $$('.ol-lstab').forEach(b => b.classList.toggle('ol-btn-primary', parseInt(b.dataset.ls) === idx));
      $$('.ol-lstab').forEach(b => b.classList.toggle('ol-btn-secondary', parseInt(b.dataset.ls) !== idx));
      $('#ol-lspick').value = String(idx);
      activeIdx = idx;
      const s = sections[idx];
      if (!s) return;
      const gf = s.gapFill;
      const speakerColors = { Receptionist: 'R', Staff: 'R', Student: 'S', Caller: 'S', Guide: 'G', Tutor: 'T', Priya: 'P', Aisha: 'P', David: 'D', Tom: 'D', Lecturer: 'L', Professor: 'L' };

      $('#ol-lsbody').innerHTML = `
        <div class="ol-card">
          <h3>${esc(s.title)}</h3>
          <ul>${s.tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
          <div style="margin-top:10px">
            ${s.queries.map(q => `<a href="https://www.youtube.com/results?search_query=${encodeURIComponent(q)}" target="_blank" rel="noopener" style="display:block;padding:8px;margin:4px 0;border:1px solid #2d2c29;border-radius:6px;color:#6ee7b7;text-decoration:none;font-size:13px">▶ ${esc(q)}</a>`).join('')}
          </div>
        </div>
        ${gf ? `
        <div class="ol-card">
          <h3>📝 Gap-fill Exercise</h3>
          <p style="font-size:12px;color:#a09d98;margin-bottom:14px">${esc(gf.context)} Read the transcript and fill in the blanks.</p>
          <div id="ol-ls-transcript">
            ${gf.transcript.map((line, li) => {
              const colorKey = speakerColors[line.speaker] || 'S';
              const text = esc(line.text).replace(/_+\((\d+)\)_+/g, (_, num) =>
                `<input class="ol-gap-input" data-gap="${esc(num)}" placeholder="(${esc(num)})" maxlength="50" aria-label="Listening gap ${esc(num)}">`);
              return `<div style="margin-bottom:12px;display:flex;gap:8px">
                <span class="ol-speaker ol-speaker-${colorKey}">${esc(line.speaker)}</span>
                <span style="color:#f0ede6">${text}</span>
              </div>`;
            }).join('')}
          </div>
          <div style="margin-top:14px">
            <button class="ol-btn ol-btn-primary" id="ol-lscheck">Check answers</button>
            <div id="ol-lsres"></div>
          </div>
          <div id="ol-lshints" class="ol-card" style="display:none;margin-top:12px;background:#0d0c0b">
            <h3 style="margin-bottom:8px">Hints</h3>
            ${gf.hints.map(h => `<div style="font-size:12px;color:#a09d98;padding:2px 0">${esc(h)}</div>`).join('')}
          </div>
          <button class="ol-btn ol-btn-secondary" id="ol-lshint" style="margin-top:8px">💡 Show hints</button>
        </div>` : ''}
        <div class="ol-card" style="margin-top:4px">
          <h3>Self-check after listening</h3>
          <div class="ol-self-check">
            <label><input type="checkbox"> I predicted the answer type before each gap</label>
            <label><input type="checkbox"> I checked my spelling carefully</label>
            <label><input type="checkbox"> I stayed within the word limit for each answer</label>
            <label><input type="checkbox"> I did not change answers based on logic — only what I heard</label>
          </div>
        </div>
      `;

      if (gf) {
        $('#ol-lshint').onclick = () => { $('#ol-lshints').style.display = ''; $('#ol-lshint').style.display = 'none'; };
        $('#ol-lscheck').onclick = () => {
          const inputs = $$('.ol-gap-input', $('#ol-ls-transcript'));
          let correct = 0;
          inputs.forEach(inp => {
            const gapNum = inp.dataset.gap;
            const expected = normAnswer(gf.answers[parseInt(gapNum, 10) - 1] || '');
            const given = normAnswer(inp.value);
            const ok = Boolean(given && expected && given === expected);
            inp.classList.toggle('ol-correct', ok);
            inp.classList.toggle('ol-wrong', !ok && given.length > 0);
            if (ok) correct++;
          });
          const total = gf.answers.length;
          const pc = total ? Math.round(correct / total * 100) : 0;
          const scaledBand = (PR().listeningBand || ((n) => n >= 30 ? 7 : 6))(total ? Math.round(correct / total * 40) : 0);
          $('#ol-lsres').innerHTML = `<div style="margin-top:12px;padding:12px 16px;background:#0d0c0b;border-radius:8px">
            <b style="color:#6ee7b7">${correct} / ${total} correct</b> (${pc}%) — estimated band ~<b>${scaledBand}</b>
            <div style="margin-top:8px">${gf.answers.map((a, i) => `<div style="font-size:12px;color:#a09d98">(${i+1}) ${esc(a)}</div>`).join('')}</div>
          </div>`;
        };
      }
    }
    $$('.ol-lstab').forEach(btn => { btn.onclick = () => showSection(parseInt(btn.dataset.ls)); });
    $('#ol-lspick').onchange = () => showSection(parseInt($('#ol-lspick').value, 10) || 0);
    $('#ol-lsrand').onclick = () => { if (sections.length) showSection(Math.floor(Math.random() * sections.length)); };
    if (sections.length) showSection(0);
  }

  /* ══════════════════════════════════════════════════════════════════
     SPEAKING TAB — Part 1/2/3 with timers
  ══════════════════════════════════════════════════════════════════ */
  function renderSpeaking() {
    const pr = PR();
    const sp = pr.speaking || { part1: [], part2: [], part3: [] };
    body.innerHTML = `
      <h1 class="ol-h1">Speaking Practice</h1>
      <p class="ol-sub">Official IELTS Speaking structure with preparation and speaking timers. Self-evaluate with the checklist.</p>
      <div style="display:flex;gap:8px;margin-bottom:20px">
        <button class="ol-btn ol-btn-primary ol-sptab" data-sp="1">Part 1</button>
        <button class="ol-btn ol-btn-secondary ol-sptab" data-sp="2">Part 2</button>
        <button class="ol-btn ol-btn-secondary ol-sptab" data-sp="3">Part 3</button>
      </div>
      <div id="ol-spbody"></div>
    `;

    function showPart(part) {
      $$('.ol-sptab').forEach(b => {
        b.classList.toggle('ol-btn-primary', b.dataset.sp === String(part));
        b.classList.toggle('ol-btn-secondary', b.dataset.sp !== String(part));
      });
      stopTimer();
      if (part === 1) renderSP1(sp.part1 || []);
      if (part === 2) renderSP2(sp.part2 || []);
      if (part === 3) renderSP3(sp.part3 || []);
    }
    $$('.ol-sptab').forEach(btn => { btn.onclick = () => showPart(parseInt(btn.dataset.sp)); });
    showPart(1);
  }

  function renderSP1(topics, fixedIdx) {
    const list = topics || [];
    const idx = typeof fixedIdx === 'number' ? fixedIdx : Math.floor(Math.random() * Math.max(1, list.length));
    const topic = list[idx] || { topic: 'Your Home', questions: [] };
    $('#ol-spbody').innerHTML = `
      <div class="ol-card" style="margin-bottom:8px">
        <h3>Part 1 — Familiar Questions (4–5 minutes)</h3>
        <p>Answer each question with 2–3 sentences. Extend every answer. The examiner wants fluency, not just correctness.</p>
        <div class="ol-pick-row" style="margin-top:10px;margin-bottom:0">
          <button class="ol-btn ol-btn-secondary" id="ol-sp1new">🎲 Random topic</button>
          <select class="ol-select" id="ol-sp1pick" aria-label="Select Speaking Part 1 topic">
            ${list.map((t, i) => `<option value="${i}" ${i === idx ? 'selected' : ''}>#${i + 1}: ${esc(t.topic)}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="ol-speak-card">
        <h3>Topic: ${esc(topic.topic)}</h3>
        ${topic.questions.map((q, i) => `<div class="ol-speak-q">${i + 1}. ${esc(q)}</div>`).join('')}
      </div>
      <div class="ol-card">
        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
          <button class="ol-btn ol-btn-primary" id="ol-sp1timer">▶ Start 5-min timer</button>
          <span class="ol-timer" id="ol-sp1display" style="font-size:24px;display:none">—</span>
        </div>
      </div>
      ${speakChecklist(['I extended every answer to 2+ sentences', 'I used a variety of vocabulary', 'I answered in complete sentences, not one-word replies', 'I maintained a natural pace without long pauses'])}
    `;
    $('#ol-sp1timer').onclick = () => { $('#ol-sp1display').style.display = 'inline'; startTimer(300, $('#ol-sp1display')); };
    $('#ol-sp1new').onclick = () => renderSP1(PR().speaking ? PR().speaking.part1 : []);
    $('#ol-sp1pick').onchange = () => renderSP1(PR().speaking ? PR().speaking.part1 : [], parseInt($('#ol-sp1pick').value, 10) || 0);
  }

  function renderSP2(cues, fixedIdx) {
    const list = cues || [];
    const idx = typeof fixedIdx === 'number' ? fixedIdx : Math.floor(Math.random() * Math.max(1, list.length));
    const cue = list[idx] || { cue: 'Describe a place.', bullets: [], model: '' };
    $('#ol-spbody').innerHTML = `
      <div class="ol-card">
        <h3>Part 2 — Long Turn (1 min prep + 2 min speaking)</h3>
        <p>Read the cue card. Use 1 minute to make notes on each bullet. Then speak for up to 2 minutes without stopping.</p>
        <div class="ol-pick-row" style="margin-top:10px;margin-bottom:0">
          <button class="ol-btn ol-btn-secondary" id="ol-sp2new">🎲 Random cue card</button>
          <select class="ol-select" id="ol-sp2pick" aria-label="Select Speaking Part 2 cue card">
            ${list.map((c, i) => `<option value="${i}" ${i === idx ? 'selected' : ''}>#${i + 1}: ${esc(String(c.cue).slice(0, 64))}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="ol-cue">
        <b style="color:#6ee7b7">${esc(cue.cue)}</b><br><br>
        You should say:<br>
        <ul style="margin:8px 0 0 18px">${cue.bullets.map(b => `<li>${esc(b)}</li>`).join('')}</ul>
      </div>
      <div class="ol-card">
        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:8px">
          <button class="ol-btn ol-btn-secondary" id="ol-sp2prep">▶ Start 1-min prep</button>
          <button class="ol-btn ol-btn-primary" id="ol-sp2speak" disabled>🎙 Start speaking (2 min)</button>
          <span class="ol-timer" id="ol-sp2display" style="font-size:24px;display:none">—</span>
        </div>
        <textarea placeholder="Use this space for notes during preparation..." aria-label="Part 2 preparation notes" class="ol-ta" style="min-height:80px" id="ol-sp2notes"></textarea>
      </div>
      <div id="ol-sp2model" style="display:none" class="ol-card">
        <h3>Model Answer</h3>
        <p style="color:#c5c0b8;line-height:1.8">${esc(cue.model)}</p>
      </div>
      <div style="margin-top:8px">
        <button class="ol-btn ol-btn-secondary" id="ol-sp2showmodel">👁 Show model answer</button>
      </div>
      ${speakChecklist(['I covered all bullet points on the cue card', 'I spoke for at least 1.5 minutes without stopping', 'I used specific examples and details', 'I spoke fluently — I did not translate word-by-word in my head'])}
    `;
    $('#ol-sp2prep').onclick = () => {
      $('#ol-sp2display').style.display = 'inline';
      startTimer(60, $('#ol-sp2display'), () => { $('#ol-sp2speak').disabled = false; });
    };
    $('#ol-sp2speak').onclick = () => { startTimer(120, $('#ol-sp2display')); };
    $('#ol-sp2showmodel').onclick = () => { $('#ol-sp2model').style.display = ''; $('#ol-sp2showmodel').style.display = 'none'; };
    $('#ol-sp2new').onclick = () => renderSP2(PR().speaking ? PR().speaking.part2 : []);
    $('#ol-sp2pick').onchange = () => renderSP2(PR().speaking ? PR().speaking.part2 : [], parseInt($('#ol-sp2pick').value, 10) || 0);
  }

  function renderSP3(sets, fixedIdx) {
    const list = sets || [];
    const idx = typeof fixedIdx === 'number' ? fixedIdx : Math.floor(Math.random() * Math.max(1, list.length));
    const set = list[idx] || { topic: 'General', questions: [] };
    $('#ol-spbody').innerHTML = `
      <div class="ol-card">
        <h3>Part 3 — Discussion (4–5 minutes)</h3>
        <p>Give extended, abstract answers. Discuss ideas, not just personal experience. Use hedging phrases like "It could be argued that..." or "It depends on..."</p>
        <div class="ol-pick-row" style="margin-top:10px;margin-bottom:0">
          <button class="ol-btn ol-btn-secondary" id="ol-sp3new">🎲 Random topic</button>
          <select class="ol-select" id="ol-sp3pick" aria-label="Select Speaking Part 3 topic">
            ${list.map((s, i) => `<option value="${i}" ${i === idx ? 'selected' : ''}>#${i + 1}: ${esc(s.topic)}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="ol-speak-card">
        <h3>Topic: ${esc(set.topic)}</h3>
        ${set.questions.map((q, i) => `<div class="ol-speak-q">${i + 1}. ${esc(q)}</div>`).join('')}
      </div>
      <div class="ol-card">
        <button class="ol-btn ol-btn-primary" id="ol-sp3timer">▶ Start 5-min timer</button>
        <span class="ol-timer" id="ol-sp3display" style="font-size:24px;display:none">—</span>
      </div>
      <div class="ol-card">
        <h3>Useful phrases for Part 3</h3>
        <div class="ol-sp3-phrases">
          ${['It could be argued that...', 'It depends on...', 'On the other hand...', 'There is evidence to suggest...', 'In contrast to...', 'It is widely believed that...', 'From a different perspective...', 'In the long run...'].map(p => `<div style="padding:6px 8px;background:#0d0c0b;border-radius:4px;color:#a09d98">${esc(p)}</div>`).join('')}
        </div>
      </div>
      ${speakChecklist(['I gave abstract, analytical answers — not just personal opinions', 'I used hedging language appropriately', 'I developed each answer with reasons and examples', 'I maintained a formal register throughout'])}
    `;
    $('#ol-sp3timer').onclick = () => { $('#ol-sp3display').style.display = 'inline'; startTimer(300, $('#ol-sp3display')); };
    $('#ol-sp3new').onclick = () => renderSP3(PR().speaking ? PR().speaking.part3 : []);
    $('#ol-sp3pick').onchange = () => renderSP3(PR().speaking ? PR().speaking.part3 : [], parseInt($('#ol-sp3pick').value, 10) || 0);
  }

  function speakChecklist(items) {
    return `<div class="ol-card"><h3>Self-evaluation</h3><div class="ol-self-check">${items.map(t => `<label><input type="checkbox"> ${esc(t)}</label>`).join('')}</div></div>`;
  }

  /* ══════════════════════════════════════════════════════════════════
     FULL MOCK TAB — 3 selectable full-length exams
  ══════════════════════════════════════════════════════════════════ */
  function renderMock() {
    const pr = PR();
    const sections = (pr.mock || {}).sections || [];
    const exams = ['exam1','exam2','exam3'].map(k => (pr.mock||{})[k]).filter(Boolean);

    body.innerHTML = `
      <h1 class="ol-h1">📋 Full Mock Exams</h1>
      <p class="ol-sub">3 complete curated IELTS exams — each with 3 reading passages (~40 Qs), 4 listening sections, writing & speaking. Official timings. No internet needed.</p>
      <div class="ol-exam-grid">
        ${exams.map((ex,i)=>`
          <button type="button" class="ol-mock-card" data-examidx="${i}">
            <div class="ol-mock-icon">📄</div>
            <div class="ol-mock-label">${esc(ex.label)}</div>
            <div class="ol-mock-dur">4 sections · ~3 hrs</div>
            <div style="font-size:11px;color:#6ee7b7;margin-top:6px">Click to start</div>
          </button>`).join('')}
      </div>
      <div id="ol-mock-exam-area" style="display:none">
        <div class="ol-card" style="margin-bottom:16px">
          <h3 id="ol-mock-exam-title">Exam</h3>
          <div style="font-size:12px;color:#a09d98;margin-bottom:12px">Complete all 4 sections. The report appears after the last one.</div>
          <div id="ol-mock-section"></div>
        </div>
        <div id="ol-mock-active" style="display:none;margin-top:4px"></div>
        <div id="ol-mock-report" style="display:none;margin-top:24px"></div>
      </div>
      <div class="ol-card" style="margin-top:4px">
        <h3>⚠️ Exam Conditions</h3>
        <ul>
          <li>Sit in a quiet place with no distractions</li>
          <li>Do not pause the timer once started</li>
          <li>Complete all 4 sections — the report appears after the last one</li>
          <li>Do not check answers mid-exam</li>
        </ul>
      </div>
    `;

    $$('[data-examidx]').forEach(card => {
      card.onclick = () => {
        const idx = parseInt(card.dataset.examidx);
        const ex = exams[idx];
        if (!ex) return;
        $$('[data-examidx]').forEach(c => c.style.borderColor = '');
        card.style.borderColor = '#6ee7b7';
        loadExam(ex, sections);
      };
    });
  }

  function loadExam(exam, sections) {
    const done = {};
    activeMockProgress = { doneCount: 0, totalCount: sections.length };
    const area = $('#ol-mock-exam-area');
    area.style.display = '';
    $('#ol-mock-exam-title').textContent = exam.label;
    $('#ol-mock-active').style.display = 'none';
    $('#ol-mock-active').innerHTML = '';
    $('#ol-mock-report').style.display = 'none';
    $('#ol-mock-report').innerHTML = '';

    $('#ol-mock-section').innerHTML = sections.map(s=>`
      <button type="button" class="ol-mock-card" id="ol-mc-${s.id}" data-sid="${s.id}">
        <div class="ol-mock-icon">${s.icon}</div>
        <div class="ol-mock-label">${esc(s.label)}</div>
        <div class="ol-mock-dur">${s.duration} minutes</div>
        <div id="ol-mc-status-${s.id}" style="margin-top:8px;font-size:12px;color:#a09d98">Not started</div>
      </button>`).join('');

    area.scrollIntoView({ behavior:'smooth', block:'start' });

    $$('.ol-mock-card[data-sid]').forEach(card => {
      card.onclick = () => {
        const sid = card.dataset.sid;
        const sec = sections.find(s => s.id === sid);
        if (!sec || done[sid]) return;
        startMockSection(sec, exam, (result) => {
          done[sid] = result;
          activeMockProgress = { doneCount: Object.keys(done).length, totalCount: sections.length };
          $(`#ol-mc-status-${sid}`).textContent = 'Completed ✓';
          card.classList.add('done-card');
          card.disabled = true;
          card.style.borderColor = '#2d6a4f';
          $('#ol-mock-active').style.display = 'none';
          if (Object.keys(done).length === sections.length) {
            activeMockProgress = null;
            showMockReport(done, sections);
          }
        });
      };
    });
  }

  function startMockSection(sec, exam, onComplete) {
    stopTimer();
    const box = $('#ol-mock-active');
    box.style.display = '';
    box.scrollIntoView({ behavior:'smooth', block:'start' });

    if (sec.id === 'reading') {
      const pr = PR();
      let picked = (exam.reading && exam.reading.passages) ? JSON.parse(JSON.stringify(exam.reading.passages)) : [];
      if (!picked.length) {
        const pool = pr.reading || []; const used = new Set();
        while (picked.length < Math.min(3, pool.length)) {
          const i = Math.floor(Math.random()*pool.length);
          if (!used.has(i)) { used.add(i); picked.push(JSON.parse(JSON.stringify(pool[i]))); }
        }
      }
      picked.forEach(p => {
        if ((p.type || 'tfng') !== 'blanks' && p.matchType !== 'headings') p.questions.forEach(q => { q.answer = String(q.answer).toUpperCase().trim(); });
      });
      const totalQs = picked.reduce((s,p) => s+p.questions.length, 0);

      box.innerHTML = `
        <div class="ol-card">
          <h3>${sec.icon} ${esc(sec.label)} — ${sec.duration} minutes</h3>
          <p style="font-size:12px;color:#a09d98">${esc(sec.instructions)}</p>
          <p style="font-size:12px;color:#a09d98">This exam: <b style="color:#6ee7b7">${totalQs} questions</b> across ${picked.length} passages (T/F/NG, Fill in Blanks &amp; Match A/B/C).</p>
          <div style="display:flex;gap:10px;align-items:center;margin-top:10px">
            <button type="button" class="ol-btn ol-btn-danger" id="ol-mock-start">▶ Start timer &amp; begin</button>
            <span class="ol-timer" id="ol-mock-timer" style="font-size:24px;display:none">—</span>
          </div>
        </div>
        <div id="ol-mock-reading-body" style="display:none">
          ${picked.map((p,pi)=>{
            const ptype = p.type || 'tfng';
            const mtype = p.matchType || 'sections';
            const opts = ptype === 'matching' ? (p.options || ['A','B','C']) : ['TRUE','FALSE','NOT GIVEN'];
            const instr = ptype === 'blanks'
              ? `<div class="ol-badge ol-badge-warn" style="margin-bottom:12px">${esc(p.wordLimit || 'NO MORE THAN TWO WORDS')} from the passage</div>`
              : ptype === 'matching' && p.prompt
                ? `<div class="ol-badge ol-badge-ok" style="margin-bottom:12px">${esc(p.prompt)}</div>`
                : '';
            const colBox = (ptype === 'matching' && Array.isArray(p.columnList) && p.columnList.length)
              ? `<div class="ol-col-box">${p.columnList.map(c => `<div class="ol-col-item"><b>${esc(c.id)}.</b> ${esc(c.label)}</div>`).join('')}</div>`
              : '';
            const passageHtml = formatReadingPassageHTML(p);
            return `
            <div class="ol-card">
              <h3>${esc(p.label || 'Passage '+(pi+1))}</h3>
              <div style="font-size:13px;line-height:1.9;color:#f0ede6;margin-bottom:16px">${passageHtml}</div>
              ${colBox}
              ${instr}
              ${p.questions.map((q,qi)=>{
                if (ptype === 'blanks') {
                  const line = esc(q.q).replace(/_+\((\d+)\)_+/g, (_, num) =>
                    `<input class="ol-gap-input ol-mock-rblank" data-mblank="${pi}-${qi}" placeholder="(${esc(num)})" maxlength="40" aria-label="Mock reading blank ${esc(num)}">`);
                  return `<div style="margin-bottom:12px;font-size:13px;color:#f0ede6;line-height:2"><b>${qi+1}.</b> ${line}</div>`;
                }
                if (ptype === 'matching' && mtype === 'mcq' && Array.isArray(q.choices)) {
                  return `<div style="margin-bottom:12px">
                    <div style="font-size:13px;color:#f0ede6;margin-bottom:6px"><b>${qi+1}.</b> ${esc(q.q)}</div>
                    <div>
                      ${q.choices.map((ch, ci) => {
                        const letter = opts[ci] || String.fromCharCode(65 + ci);
                        return `<button type="button" class="ol-btn ol-btn-secondary ol-mcq-opt" data-mp="${pi}-${qi}" data-mval="${esc(letter)}">${esc(ch)}</button>`;
                      }).join('')}
                    </div>
                  </div>`;
                }
                return `<div style="margin-bottom:12px">
                  <div style="font-size:13px;color:#f0ede6;margin-bottom:6px"><b>${qi+1}.</b> ${esc(q.q)}</div>
                  <div style="display:flex;gap:6px;flex-wrap:wrap">
                    ${opts.map(opt=>
                      `<button type="button" class="ol-btn ol-btn-secondary" style="font-size:11px;padding:5px 10px" data-mp="${pi}-${qi}" data-mval="${esc(opt)}">${esc(opt)}</button>`
                    ).join('')}
                  </div>
                </div>`;
              }).join('')}
            </div>`;
          }).join('')}
          <button type="button" class="ol-btn ol-btn-primary" id="ol-mock-rdone" style="margin-top:8px">Submit Reading</button>
        </div>
      `;
      $('#ol-mock-start').onclick = () => {
        const disp = $('#ol-mock-timer');
        disp.style.display = 'inline';
        $('#ol-mock-reading-body').style.display = '';
        $('#ol-mock-start').disabled = true;
        const answers = {};
        $$('[data-mp]', box).forEach(btn => {
          btn.onclick = () => {
            const key = btn.dataset.mp;
            answers[key] = btn.dataset.mval;
            $$(`[data-mp="${key}"]`, box).forEach(b => b.classList.remove('ol-ropt-sel'));
            btn.classList.add('ol-ropt-sel');
          };
        });
        startTimer(sec.duration*60, disp, ()=>gradeReading());
        function gradeReading() {
          stopTimer();
          let correct=0, total=0;
          picked.forEach((p,pi) => {
            const ptype = p.type || 'tfng';
            p.questions.forEach((q,qi) => {
              total++;
              if (ptype === 'blanks') {
                const inp = $(`.ol-mock-rblank[data-mblank="${pi}-${qi}"]`);
                const given = inp ? normAnswer(inp.value) : '';
                if (given && given === normAnswer(q.answer)) correct++;
              } else if (normAnswer(answers[`${pi}-${qi}`]) === normAnswer(q.answer)) {
                correct++;
              }
            });
          });
          const scaled = total ? Math.round(correct/total*40) : 0;
          const band = (PR().readingBand||(()=>6))(scaled);
          onComplete({ section:'Reading', correct, total, scaled, band });
        }
        $('#ol-mock-rdone').onclick = gradeReading;
      };

    } else if (sec.id === 'listening') {
      const pr = PR();
      const ls = (pr.listening||[]).concat(pr.listeningBank||[]).filter(s=>s.gapFill);
      const useSet2 = exam.listening && exam.listening.sectionSet === 'Set 2';
      const lsSet = (useSet2 && ls.slice(4,8).length === 4) ? ls.slice(4,8) : ls.slice(0,4);
      const totalGaps = lsSet.reduce((s,sec)=>s+(sec.gapFill.answers||[]).length,0);

      box.innerHTML = `
        <div class="ol-card">
          <h3>${sec.icon} ${esc(sec.label)} — ${sec.duration} minutes</h3>
          <p style="font-size:12px;color:#a09d98">${esc(sec.instructions)}</p>
          <p style="font-size:12px;color:#a09d98">4 sections · ${totalGaps} gap-fill questions</p>
          <div style="display:flex;gap:10px;align-items:center;margin-top:10px">
            <button class="ol-btn ol-btn-danger" id="ol-mock-start">▶ Start timer &amp; begin</button>
            <span class="ol-timer" id="ol-mock-timer" style="font-size:24px;display:none">—</span>
          </div>
        </div>
        <div id="ol-mock-ls-body" style="display:none">
          ${lsSet.map((section,si)=>{
            const gf=section.gapFill;
            const transcript=gf.transcript.map(line=>{
              const text=esc(line.text).replace(/_+\((\d+)\)_+/g,(_,num)=>
                `<input class="ol-gap-input ol-mock-ls-gap" data-sec="${si}" data-gap="${esc(num)}" placeholder="(${esc(num)})" maxlength="60" aria-label="Section ${si + 1} gap ${esc(num)}" style="width:120px;padding:3px 6px;background:#0d0c0b;border:1px solid #2d2c29;border-radius:4px;color:#f0ede6;font-size:12px">`);
              return `<div style="margin-bottom:8px"><b style="color:#6ee7b7;font-size:12px">${esc(line.speaker)}: </b><span style="color:#f0ede6">${text}</span></div>`;
            }).join('');
            return `<div class="ol-card" style="margin-top:12px">
              <h3>${esc(section.title)}</h3>
              <p style="font-size:12px;color:#a09d98;margin-bottom:12px">${esc(gf.context)}</p>
              ${transcript}
            </div>`;
          }).join('')}
          <button class="ol-btn ol-btn-primary" id="ol-mock-lsdone" style="margin-top:12px">Submit Listening</button>
        </div>
      `;
      $('#ol-mock-start').onclick = () => {
        const disp = $('#ol-mock-timer');
        disp.style.display='inline';
        $('#ol-mock-ls-body').style.display='';
        $('#ol-mock-start').disabled=true;
        startTimer(sec.duration*60, disp, ()=>gradeListening());
        function gradeListening() {
          stopTimer();
          let correct=0, total=0;
          lsSet.forEach((section,si)=>{
            const gf=section.gapFill;
            gf.answers.forEach((expected,ai)=>{
              total++;
              const inp=document.querySelector(`.ol-mock-ls-gap[data-sec="${si}"][data-gap="${ai+1}"]`);
              if (!inp) return;
              const given=normAnswer(inp.value);
              const exp=normAnswer(expected);
              if (given && exp && given===exp) correct++;
            });
          });
          const scaled=total ? Math.round(correct/total*40) : 0;
          const band=(PR().listeningBand||(()=>6))(scaled);
          onComplete({ section:'Listening', correct, total, scaled, band });
        }
        $('#ol-mock-lsdone').onclick=gradeListening;
      };

    } else if (sec.id === 'writing') {
      const pr = PR();
      const wr = exam.writing||{};
      const t1prompt = wr.t1||(pick(pr.writing.t1||[])||{}).prompt||'Describe the data shown.';
      const t2prompt = wr.t2||(pick(pr.writing.t2||[])||{}).prompt||'Give your opinion on this topic.';
      box.innerHTML = `
        <div class="ol-card">
          <h3>${sec.icon} ${esc(sec.label)} — ${sec.duration} minutes</h3>
          <p style="font-size:12px;color:#a09d98">${esc(sec.instructions)}</p>
          <div style="display:flex;gap:10px;align-items:center;margin-top:10px">
            <button class="ol-btn ol-btn-danger" id="ol-mock-start">▶ Start timer &amp; begin</button>
            <span class="ol-timer" id="ol-mock-timer" style="font-size:24px;display:none">—</span>
          </div>
        </div>
        <div id="ol-mock-wr-body" style="display:none">
          <div class="ol-card">
            <h3>Task 1 — 20 min · 150+ words</h3>
            <div style="color:#f0ede6;font-size:13px;line-height:1.8;margin-bottom:10px;white-space:pre-line">${esc(t1prompt)}</div>
            <textarea class="ol-ta" id="ol-mock-t1" aria-label="Mock Writing Task 1 answer" placeholder="Write your Task 1 answer here..."></textarea>
            <div id="ol-mock-t1wc" style="font-size:12px;color:#6ee7b7;margin-top:4px">0 words</div>
          </div>
          <div class="ol-card">
            <h3>Task 2 — 40 min · 250+ words</h3>
            <div style="color:#f0ede6;font-size:13px;line-height:1.8;margin-bottom:10px;white-space:pre-line">${esc(t2prompt)}</div>
            <textarea class="ol-ta" id="ol-mock-t2" aria-label="Mock Writing Task 2 answer" placeholder="Write your Task 2 answer here..."></textarea>
            <div id="ol-mock-t2wc" style="font-size:12px;color:#6ee7b7;margin-top:4px">0 words</div>
          </div>
          <button class="ol-btn ol-btn-primary" id="ol-mock-wrdone" style="margin-top:8px">Submit Writing</button>
        </div>
      `;
      $('#ol-mock-start').onclick = () => {
        const disp=$('#ol-mock-timer');
        disp.style.display='inline';
        $('#ol-mock-wr-body').style.display='';
        $('#ol-mock-start').disabled=true;
        $('#ol-mock-t1').oninput=()=>{ $('#ol-mock-t1wc').textContent=wordCount($('#ol-mock-t1').value)+' words'; };
        $('#ol-mock-t2').oninput=()=>{ $('#ol-mock-t2wc').textContent=wordCount($('#ol-mock-t2').value)+' words'; };
        startTimer(sec.duration*60, disp, gradeWriting);
        function gradeWriting() {
          stopTimer();
          const t1wc=wordCount($('#ol-mock-t1').value);
          const t2wc=wordCount($('#ol-mock-t2').value);
          onComplete({ section:'Writing', t1wc, t2wc, note:`Task 1: ${t1wc} words · Task 2: ${t2wc} words. Use the Writing tab to self-assess with the official Cambridge rubric.` });
        }
        $('#ol-mock-wrdone').onclick=gradeWriting;
      };

    } else if (sec.id === 'speaking') {
      const pr = PR();
      const sp = pr.speaking||{};
      const exSp = exam.speaking||{};
      const p1 = exSp.part1||pick(sp.part1||[{ topic:'General', questions:['Tell me about yourself.'] }]);
      const p2 = exSp.part2||pick(sp.part2||[{ cue:'Describe something.', bullets:[], model:'' }]);
      const p3 = exSp.part3||pick(sp.part3||[{ topic:'General', questions:[] }]);
      box.innerHTML = `
        <div class="ol-card">
          <h3>${sec.icon} ${esc(sec.label)} — ${sec.duration} minutes total</h3>
          <p style="font-size:12px;color:#a09d98">${esc(sec.instructions)}</p>
          <div style="display:flex;gap:10px;align-items:center;margin-top:10px">
            <button class="ol-btn ol-btn-danger" id="ol-mock-start">▶ Start mock speaking</button>
          </div>
        </div>
        <div id="ol-mock-sp-body" style="display:none">
          <div class="ol-card">
            <h3>Part 1 — Familiar Questions &nbsp;<span id="ol-mock-sp1t" class="ol-timer" style="font-size:16px;display:inline-block">—</span></h3>
            <button class="ol-btn ol-btn-secondary" id="ol-mock-sp1start">▶ Start Part 1 (5 min)</button>
            <div style="margin-top:12px"><b style="color:#6ee7b7">Topic: ${esc(p1.topic)}</b>
              ${p1.questions.map((q,i)=>`<div style="color:#f0ede6;font-size:13px;padding:6px 0;border-bottom:1px solid #2d2c29">${i+1}. ${esc(q)}</div>`).join('')}
            </div>
          </div>
          <div class="ol-card">
            <h3>Part 2 — Long Turn &nbsp;<span id="ol-mock-sp2t" class="ol-timer" style="font-size:16px;display:inline-block">—</span></h3>
            <button class="ol-btn ol-btn-secondary" id="ol-mock-sp2prep">▶ Prep (1 min)</button>
            <button class="ol-btn ol-btn-primary" id="ol-mock-sp2speak" disabled>🎙 Speak (2 min)</button>
            <div style="margin-top:12px;color:#f0ede6;font-size:13px">
              <b style="color:#6ee7b7">${esc(p2.cue)}</b>
              <ul style="margin:8px 0 0 16px">${(p2.bullets||[]).map(b=>`<li>${esc(b)}</li>`).join('')}</ul>
            </div>
            <div id="ol-mock-p2model" style="display:none;margin-top:12px;padding:12px;background:#0d0c0b;border-radius:8px;font-size:12px;color:#a09d98">
              <b style="color:#6ee7b7;display:block;margin-bottom:4px">Model Answer:</b>${esc(p2.model||'')}
            </div>
            <button class="ol-btn ol-btn-secondary" id="ol-mock-p2model-btn" style="margin-top:8px;font-size:11px">Show Model Answer</button>
          </div>
          <div class="ol-card">
            <h3>Part 3 — Discussion &nbsp;<span id="ol-mock-sp3t" class="ol-timer" style="font-size:16px;display:inline-block">—</span></h3>
            <button class="ol-btn ol-btn-secondary" id="ol-mock-sp3start">▶ Start Part 3 (5 min)</button>
            <div style="margin-top:12px"><b style="color:#6ee7b7">Topic: ${esc(p3.topic)}</b>
              ${p3.questions.map((q,i)=>`<div style="color:#f0ede6;font-size:13px;padding:6px 0;border-bottom:1px solid #2d2c29">${i+1}. ${esc(q)}</div>`).join('')}
            </div>
          </div>
          <button class="ol-btn ol-btn-primary" id="ol-mock-spdone" style="margin-top:12px">Submit Speaking ✓</button>
        </div>
      `;
      $('#ol-mock-start').onclick = ()=>{ $('#ol-mock-sp-body').style.display=''; $('#ol-mock-start').disabled=true; };
      $('#ol-mock-sp1start').onclick = ()=>startTimer(300,$('#ol-mock-sp1t'));
      $('#ol-mock-sp2prep').onclick = ()=>startTimer(60,$('#ol-mock-sp2t'),()=>{ $('#ol-mock-sp2speak').disabled=false; });
      $('#ol-mock-sp2speak').onclick = ()=>startTimer(120,$('#ol-mock-sp2t'));
      $('#ol-mock-sp3start').onclick = ()=>startTimer(300,$('#ol-mock-sp3t'));
      $('#ol-mock-p2model-btn').onclick = ()=>{
        const m=$('#ol-mock-p2model');
        m.style.display=m.style.display==='none'?'':'none';
        $('#ol-mock-p2model-btn').textContent=m.style.display==='none'?'Show Model Answer':'Hide Model Answer';
      };
      $('#ol-mock-spdone').onclick = ()=>{
        stopTimer();
        onComplete({ section:'Speaking', note:'Self-evaluate: Fluency & Coherence, Lexical Resource, Grammatical Range & Accuracy, Pronunciation.' });
      };
    }
  }

  function showMockReport(done, sections) {
    const box = $('#ol-mock-report');
    box.style.display = '';
    const bands = Object.values(done).map(d=>d.band).filter(b=>b!=null);
    const overall = bands.length ? Math.round(bands.reduce((a,b)=>a+b,0)/bands.length*2)/2 : null;
    box.innerHTML = `
      <div class="ol-card">
        <h3>🎉 Mock Exam Complete!</h3>
        ${overall ? `<div style="text-align:center;padding:16px 0;border-bottom:1px solid #2d2c29;margin-bottom:16px">
          <div style="font-size:12px;color:#a09d98;margin-bottom:4px">Estimated Listening + Reading Average (auto-scored sections only)</div>
          <div style="font-family:'DM Serif Display',serif;font-size:52px;color:#6ee7b7;line-height:1">${overall}</div>
        </div>` : ''}
        <p style="color:#a09d98;font-size:13px;margin-bottom:16px">Listening & Reading are auto-scored. Writing & Speaking require self-assessment.</p>
        ${sections.map(s=>{
          const r=done[s.id]; if(!r) return '';
          let detail='';
          if (r.band!=null) detail=`<b style="color:#6ee7b7;font-size:16px">Band ${r.band}</b> &nbsp;<span style="color:#a09d98;font-size:12px">(${r.correct}/${r.total} · scaled ${r.scaled}/40)</span>`;
          else if (r.note) detail=`<span style="color:#a09d98;font-size:12px">${esc(r.note)}</span>`;
          return `<div style="display:flex;justify-content:space-between;align-items:center;padding:12px 0;border-bottom:1px solid #2d2c29">
            <span style="font-size:14px;font-weight:600;color:#f7f5f0">${s.icon} ${esc(s.label)}</span>
            <span style="text-align:right">${detail}</span>
          </div>`;
        }).join('')}
        <div style="margin-top:16px;padding:14px;background:#0d0c0b;border-radius:8px">
          <div style="font-size:12px;color:#a09d98;margin-bottom:6px">Next steps</div>
          <div style="font-size:13px;color:#f0ede6">1. Go to the <b style="color:#6ee7b7">Writing tab</b> and self-assess your essays against the Cambridge 4-criterion rubric.<br>2. Record yourself speaking — compare with the Part 2 model answers.<br>3. Review incorrect Reading and Listening answers to find weak areas.</div>
        </div>
      </div>
    `;
    box.scrollIntoView({ behavior:'smooth', block:'start' });
  }

  /* offline-lab-btn styles live in style.css to avoid post-paint layout shift */

})();
