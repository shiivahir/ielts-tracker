const DAY_NAMES = [
  "Diagnostic Test","Test Format Deep Dive","Listening Foundations","Reading Strategies","Writing Task 1",
  "Writing Task 2","Speaking Parts 1–3","Vocabulary Sprint","Grammar Clinic","Mini Mock + Review",
  "Listening: Sections 3–4","Reading: Matching Headings","Writing Task 2 Structure","Speaking Fluency Drills","Vocabulary in Context",
  "Listening + Reading Combo","Writing Task 1: Non-graphs","Speaking: Part 2 Mastery","Reading: True/False/NG","Writing Band 7+ Lexis",
  "Full Skills Day","Error Analysis Day","Full Mock Test 1","Mock 1 Review","Targeted Weak Skill",
  "Full Mock Test 2","Mock 2 Review","Rapid Skill Boost","Light Review + Confidence","Rest & Exam Ready"
];
const PHASES = [
  "Phase 1 · Foundation","Phase 1 · Foundation","Phase 1 · Foundation","Phase 1 · Foundation","Phase 1 · Foundation",
  "Phase 1 · Foundation","Phase 1 · Foundation","Phase 1 · Foundation","Phase 1 · Foundation","Phase 1 · Foundation",
  "Phase 2 · Skills Building","Phase 2 · Skills Building","Phase 2 · Skills Building","Phase 2 · Skills Building","Phase 2 · Skills Building",
  "Phase 2 · Skills Building","Phase 2 · Skills Building","Phase 2 · Skills Building","Phase 2 · Skills Building","Phase 2 · Skills Building",
  "Phase 2 · Skills Building","Phase 2 · Skills Building","Phase 3 · Full Test Practice","Phase 3 · Full Test Practice","Phase 3 · Full Test Practice",
  "Phase 3 · Full Test Practice","Phase 3 · Full Test Practice","Phase 3 · Full Test Practice","Phase 4 · Final Polish","Phase 4 · Final Polish"
];
const CLAUDE_NOTES = [
  "Your biggest issue is idea listing — cramming 6–7 points into one paragraph instead of developing one idea deeply. Your vocabulary instincts are good but word choice errors and tense inconsistency pull the score down. Focus: one paragraph = one idea, fully developed.",
  "The band descriptor tab is the most important thing to study today. Everything in IELTS is assessed against 4 criteria. Know them by heart before Day 3.",
  "Prediction before audio starts is the #1 Listening strategy most learners skip. Use every second of reading time to predict the type of answer expected.",
  "True/False/Not Given trips up almost every learner below Band 7. The key: NOT GIVEN means the passage is completely silent on the point — not that it's wrong.",
  "Task 1 vocabulary is a quick win. Learn 15 graph phrases today and you can use them in every future Task 1 response.",
  "Based on Day 1, Task 2 structure is your priority. Practice the 4-paragraph formula until it feels automatic — intro, body 1, body 2, conclusion.",
  "Speaking anxiety is normal. The examiner is trained to put you at ease. Focus on extending every answer — never give a one-sentence reply.",
  "A vocabulary notebook used consistently for 30 days beats any single strategy. Word, meaning, example sentence, collocations — four columns per word.",
  "Your grammar errors follow a pattern: subject-verb agreement and tense shifting. Fix these two consistently and your Grammar score jumps half a band.",
  "Compare today's score to Day 1 baseline. Any improvement — even one extra correct answer — is real progress worth noting.",
  "Section 4 is a university-style lecture with dense vocabulary and no repetition. Note-taking speed is the skill to build here.",
  "Matching headings: read the first and last sentence of each paragraph. The main idea almost always lives in one of those two sentences.",
  "Task 2 Coherence & Cohesion: every body paragraph needs a topic sentence, an explanation, a specific example, and a 'this shows that' closing sentence.",
  "Fluency beats accuracy in Speaking. A confident wrong sentence scores higher than a hesitant correct one. Keep talking.",
  "Learn vocabulary in context — from articles and podcasts — not just word lists. Collocations are what separate Band 6 from Band 7.",
  "Back-to-back Listening and Reading builds the stamina you need for the real exam. Mental fatigue is a real score killer.",
  "Maps and process diagrams are less practised by most learners — which means they're a scoring opportunity if you prepare them specifically.",
  "Part 2 cue card: use the full 1-minute prep. Write 3–4 quick notes, one per bullet point. Cover all bullets — examiners notice if you skip one.",
  "True/False/NG again: never assume because something sounds logical that it's TRUE. It must be explicitly stated in the passage.",
  "Lexical Resource is the fastest route from Band 5.5 to 6.5. Advanced opinion phrases and topic vocabulary signal sophistication immediately.",
  "A full skills day builds exam stamina. The real IELTS is mentally exhausting — training your focus muscle matters as much as English skill.",
  "Error analysis is where real learning happens. Identify your top 3 recurring errors. Write them down and check for them in every future response.",
  "Mock test 1: every shortcut you take today is a habit you'll carry into the real exam. Strict conditions only.",
  "Review days matter as much as test days. The learning is in the analysis, not the attempt. Spend at least 90 minutes going through every error.",
  "Focus today entirely on your weakest section. Two hours of targeted practice on your lowest score area will move the needle more than general revision.",
  "Mock test 2: apply every improvement from Mock 1. If your score doesn't improve, your review of Mock 1 wasn't deep enough.",
  "Compare Mock 1 vs Mock 2 scores carefully. Identify which section improved most and which is still resistant — that tells you where to focus in the final days.",
  "A 2-hour targeted session beats a 4-hour unfocused one. Be ruthless about what you practise today.",
  "Rest IS preparation. Your brain consolidates learning during sleep. No new material today — just confidence.",
  "You have done the work. Trust your preparation. Arrive 30 minutes early, bring your ID, and breathe. You are ready."
];

const STORAGE_KEY = 'ielts30_tracker_v1';   // unchanged, so progress saved by the old version still loads
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let data = {};
let currentDay = 1;

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) data = parsed;
  } catch (e) {}
}
function saveData() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch (e) {} }

function cleanBand(s) {
  const t = String(s == null ? '' : s).trim();
  return (t && isValidBand(t)) ? t : '';
}

function autoSave() {
  if (!data[currentDay]) data[currentDay] = {};
  const fields = [['t1','sc-t1'],['t2','sc-t2'],['wr','sc-wr'],['ov','sc-ov'],['li','sc-li'],['rd','sc-rd']];
  fields.forEach(([k, id]) => {
    const val = document.getElementById(id).value.trim();
    if (isValidBand(val)) data[currentDay][k] = val;
  });
  data[currentDay].notes = document.getElementById('notes-input').value;
  validateBandInputs();
  saveData(); renderSidebar(); renderProgress(); renderChart();
}

// Band score validation: valid values are 0, 0.5, 1, ..., 9
function isValidBand(s) {
  const t = String(s == null ? '' : s).trim();
  if (t === '') return true; // empty is OK
  if (!/^\d+(?:\.\d+)?$/.test(t)) return false;
  const n = Number(t);
  return n >= 0 && n <= 9 && (n * 2) % 1 === 0;
}
function validateBandInputs() {
  ['sc-t1','sc-t2','sc-wr','sc-ov','sc-li','sc-rd'].forEach(id => {
    const el = document.getElementById(id);
    const val = el.value.trim();
    el.style.color = (val && !isValidBand(val)) ? 'var(--danger)' : '';
    el.title = (val && !isValidBand(val)) ? 'Enter a valid IELTS band: 0–9 in 0.5 steps (e.g. 6.5)' : '';
  });
}

function setSkill(sk, val, btn) {
  document.querySelectorAll(`#sk-${sk} .skill-btn`).forEach(b => {
    b.className = 'skill-btn';
    b.setAttribute('aria-pressed', 'false');
  });
  btn.className = 'skill-btn ' + val;
  btn.setAttribute('aria-pressed', 'true');
  if (!data[currentDay]) data[currentDay] = {};
  if (!data[currentDay].skills) data[currentDay].skills = {};
  data[currentDay].skills[sk] = val;
  saveData(); renderSidebar();
}

function saveDay() {
  if (!data[currentDay]) data[currentDay] = {};
  data[currentDay].done = true;
  autoSave(); renderSidebar(); renderProgress(); renderReview();
  const btn = document.getElementById('save-btn'), msg = document.getElementById('save-msg');
  btn.textContent = 'Saved ✓'; btn.classList.add('saved'); msg.classList.add('show');
  setTimeout(() => { btn.textContent = 'Mark Day Complete'; btn.classList.remove('saved'); msg.classList.remove('show'); }, 2000);
}

function showDay(d) {
  currentDay = d;
  document.getElementById('v-daynum').textContent = 'Day ' + d;
  document.getElementById('v-title').textContent = DAY_NAMES[d-1];
  document.getElementById('v-phase').textContent = PHASES[d-1];
  document.getElementById('v-claude-note').textContent = CLAUDE_NOTES[d-1];
  const day = data[d] || {};
  document.getElementById('sc-t1').value = cleanBand(day.t1);
  document.getElementById('sc-t2').value = cleanBand(day.t2);
  document.getElementById('sc-wr').value = cleanBand(day.wr);
  document.getElementById('sc-ov').value = cleanBand(day.ov);
  document.getElementById('sc-li').value = cleanBand(day.li);
  document.getElementById('sc-rd').value = cleanBand(day.rd);
  document.getElementById('notes-input').value = day.notes || '';
  validateBandInputs();
  ['l','r','w','s'].forEach(sk => {
    document.querySelectorAll(`#sk-${sk} .skill-btn`).forEach(b => {
      const match = !!(day.skills && day.skills[sk] && b.textContent.toLowerCase() === day.skills[sk]);
      b.className = match ? 'skill-btn ' + day.skills[sk] : 'skill-btn';
      b.setAttribute('aria-pressed', String(match));
    });
  });
  document.querySelectorAll('.day-item').forEach(el => {
    el.classList.remove('active');
    el.removeAttribute('aria-current');
  });
  const item = document.getElementById('ditem-' + d);
  if (item) {
    item.classList.add('active');
    item.setAttribute('aria-current', 'page');
    item.scrollIntoView && item.scrollIntoView({block:'nearest'});
  }
  const mSel = document.getElementById('mobile-day-select');
  if (mSel) mSel.value = String(d);
  document.getElementById('save-btn').textContent = 'Mark Day Complete';
  document.getElementById('save-btn').classList.remove('saved');
}

function syncMobileDaySelect() {
  const sel = document.getElementById('mobile-day-select');
  if (!sel) return;
  sel.innerHTML = '';
  for (let d = 1; d <= 30; d++) {
    const day = data[d] || {};
    const ov = cleanBand(day.ov);
    const suffix = ov ? ` (Band ${ov})` : day.done ? ' ✓' : '';
    const opt = document.createElement('option');
    opt.value = String(d);
    opt.textContent = `Day ${d} — ${DAY_NAMES[d-1]}${suffix}`;
    sel.appendChild(opt);
  }
  sel.value = String(currentDay);
}

function renderSidebar() {
  const phases = [
    {label:'Phase 1 — Foundation', days:[1,10]}, {label:'Phase 2 — Skills Building', days:[11,22]},
    {label:'Phase 3 — Full Tests', days:[23,28]}, {label:'Phase 4 — Final Polish', days:[29,30]},
  ];
  const sb = document.getElementById('sidebar');
  sb.innerHTML = '';
  phases.forEach(ph => {
    const lbl = document.createElement('div');
    lbl.className = 'phase-label'; lbl.textContent = ph.label; sb.appendChild(lbl);
    for (let d = ph.days[0]; d <= ph.days[1]; d++) {
      const day = data[d] || {};
      const ov = cleanBand(day.ov);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'day-item' + (day.done ? ' done' : '') + (d === currentDay ? ' active' : '');
      btn.id = 'ditem-' + d;
      if (d === currentDay) btn.setAttribute('aria-current', 'page');
      btn.onclick = () => showDay(d);
      btn.innerHTML = `<div class="day-item-num">${d}</div><div class="day-item-info"><div class="day-item-name">${esc(DAY_NAMES[d-1])}</div><div class="day-item-band">${ov ? 'Band ' + esc(ov) : day.done ? 'Done' : ''}</div></div>`;
      sb.appendChild(btn);
    }
  });
  syncMobileDaySelect();
}

function renderProgress() {
  const done = Object.values(data).filter(d => d.done).length;
  document.getElementById('prog-fill').style.width = Math.round(done/30*100) + '%';
  document.getElementById('prog-label').textContent = done + ' / 30 days';
}

function renderReview() {
  const wrap = document.getElementById('review-table-wrap');
  const entries = [];
  for (let d = 1; d <= 30; d++) if (data[d] && data[d].done) entries.push({d, ...data[d]});
  if (!entries.length) { wrap.innerHTML = '<div class="empty-state">No days completed yet.</div>'; return; }
  const skillNames = {l:'Listening', r:'Reading', w:'Writing', s:'Speaking'};
  let html = `<table class="review-table"><thead><tr><th>Day</th><th>Focus</th><th>T1</th><th>T2</th><th>Overall</th><th>Skills</th><th>Notes</th></tr></thead><tbody>`;
  entries.forEach(e => {
    const skills = e.skills || {};
    const skillHtml = ['l','r','w','s'].map(sk => {
      const sv = ['weak','ok','strong'].includes(skills[sk]) ? skills[sk] : '';
      return sv ? `<span class="tag tag-${sv}">${skillNames[sk][0]}: ${sv}</span>` : '';
    }).join('');
    const notes = esc((e.notes || '').slice(0, 50) + (e.notes && e.notes.length > 50 ? '…' : ''));
    const t1 = cleanBand(e.t1), t2 = cleanBand(e.t2), ov = cleanBand(e.ov);
    html += `<tr><td style="font-weight:600;color:var(--text2);">Day ${e.d}</td><td style="color:var(--text2);">${esc(DAY_NAMES[e.d-1])}</td><td><span class="band-pill">${esc(t1||'—')}</span></td><td><span class="band-pill">${esc(t2||'—')}</span></td><td><span class="band-pill" style="color:var(--accent);font-size:17px;">${esc(ov||'—')}</span></td><td>${skillHtml}</td><td style="font-size:11px;color:var(--text3);max-width:160px;">${notes}</td></tr>`;
  });
  wrap.innerHTML = html + '</tbody></table>';
}

function renderChart() {
  const canvas = document.getElementById('band-chart');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const W = canvas.parentElement.clientWidth || 600, H = 140;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  canvas.style.height = H + 'px';
  if (typeof ctx.setTransform === 'function') ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  const entries = [];
  for (let d = 1; d <= 30; d++) if (data[d] && data[d].done) { const ov = cleanBand(data[d].ov); if (ov) { const v = parseFloat(ov); if (!isNaN(v)) entries.push({d, v}); } }
  const pad = {l:36, r:20, t:16, b:24}, cw = W - pad.l - pad.r, ch = H - pad.t - pad.b;
  const minEntry = entries.length ? Math.min(...entries.map(e => e.v)) : 4;
  const minV = minEntry < 4 ? Math.max(0, Math.floor(minEntry)) : 4, maxV = 9;
  const ticks = minV < 4 ? [minV, Math.round((minV + 9) / 2), 9] : [5, 6, 7, 8, 9];
  ctx.strokeStyle = '#e2ddd5'; ctx.lineWidth = .5;
  ticks.forEach(v => {
    const y = pad.t + ch - ((v - minV)/(maxV - minV))*ch;
    ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(W - pad.r, y); ctx.stroke();
    ctx.fillStyle = '#a09d98'; ctx.font = '10px "DM Sans", sans-serif'; ctx.textAlign = 'right'; ctx.fillText(v, pad.l - 5, y + 3);
  });
  if (entries.length < 2) { ctx.fillStyle = '#a09d98'; ctx.font = '12px "DM Sans", sans-serif'; ctx.textAlign = 'center'; ctx.fillText('Complete more days to see your progress chart', W/2, H/2); return; }
  // Safe x-scale: avoid division by zero when all entries share the same day
  const minD = entries[0].d, maxD = entries[entries.length - 1].d;
  const dayRange = (maxD - minD) || 1;
  const xScale = d => pad.l + ((d - minD) / dayRange) * cw, yScale = v => pad.t + ch - ((v - minV)/(maxV - minV))*ch;
  ctx.beginPath(); ctx.moveTo(xScale(entries[0].d), yScale(entries[0].v));
  entries.forEach(e => ctx.lineTo(xScale(e.d), yScale(e.v)));
  ctx.lineTo(xScale(entries[entries.length-1].d), H - pad.b); ctx.lineTo(xScale(entries[0].d), H - pad.b); ctx.closePath();
  const grad = ctx.createLinearGradient(0, pad.t, 0, H);
  grad.addColorStop(0, 'rgba(45,106,79,0.15)'); grad.addColorStop(1, 'rgba(45,106,79,0)');
  ctx.fillStyle = grad; ctx.fill();
  ctx.beginPath(); ctx.strokeStyle = '#2d6a4f'; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  entries.forEach((e, i) => i === 0 ? ctx.moveTo(xScale(e.d), yScale(e.v)) : ctx.lineTo(xScale(e.d), yScale(e.v)));
  ctx.stroke();
  entries.forEach(e => {
    ctx.beginPath(); ctx.arc(xScale(e.d), yScale(e.v), 4, 0, Math.PI*2); ctx.fillStyle = '#2d6a4f'; ctx.fill();
    ctx.beginPath(); ctx.arc(xScale(e.d), yScale(e.v), 2, 0, Math.PI*2); ctx.fillStyle = '#fff'; ctx.fill();
  });
  ctx.fillStyle = '#a09d98'; ctx.font = '9px "DM Sans", sans-serif'; ctx.textAlign = 'center';
  entries.forEach(e => ctx.fillText('D'+e.d, xScale(e.d), H - 4));
}

function csvSafeCell(val) {
  let s = String(val == null ? '' : val);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
}

function exportCSV() {
  const rows = [['Day','Focus','Task 1','Task 2','Writing Overall','Listening Band','Reading Band','Est. Overall Band','Listening Skill','Reading Skill','Writing Skill','Speaking Skill','Notes']];
  for (let d = 1; d <= 30; d++) {
    const day = data[d] || {}, sk = day.skills || {};
    rows.push([d, DAY_NAMES[d-1], cleanBand(day.t1), cleanBand(day.t2), cleanBand(day.wr), cleanBand(day.li), cleanBand(day.rd), cleanBand(day.ov), sk.l||'', sk.r||'', sk.w||'', sk.s||'', (day.notes||'').replace(/[\r\n]+/g,' ')]);
  }
  const csv = rows.map(r => r.map(csvSafeCell).join(',')).join('\n');
  const url = URL.createObjectURL(new Blob([csv], {type:'text/csv;charset=utf-8'}));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'IELTS_30Day_Tracker.csv';
  a.click();
  setTimeout(() => { try { URL.revokeObjectURL(url); } catch (e) {} }, 1000);
}

loadData(); renderSidebar(); showDay(1); renderProgress(); renderReview(); renderChart();
let resizeTimer = null;
window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(renderChart, 150); });

