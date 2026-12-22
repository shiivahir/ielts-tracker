const { JSDOM, VirtualConsole } = require('jsdom');
const fs = require('fs');
const path = require('path');
const root = __dirname;   // verify.js lives at the project root — no need to go up a level
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const html = read('index.html')
  .replace(/<link rel="stylesheet" href="style\.css[^"]*">/, () => '<style>' + read('style.css') + '</style>')
  .replace(/<script src="([^"]+)"[^>]*><\/script>/g, (m, f) => '<script>' + read(f.split('?')[0]) + '</script>');
const errors = [], calls = [];
let override = null; const queue = [];
const vc = new VirtualConsole();
vc.on('jsdomError', e => errors.push('jsdomError: ' + e.message));
vc.on('error', e => errors.push('console.error: ' + e));
const ctxStub = new Proxy({}, { get: (t, k) => k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : () => {}, set: () => true });

const WRITING_OK = { bands: { TA: 6, CC: 6.5, LR: 6.5, GRA: 6 }, strengths: ['Clear position'], fixes: ['Tense errors'], rewrite: 'A better sentence.' };
const READING_OK = { passage: 'Urban farming is growing in cities.\nIt uses rooftops.', questions: [
  { q: 'Q1', answer: 'TRUE', why: 'w1' }, { q: 'Q2', answer: 'FALSE', why: 'w2' }, { q: 'Q3', answer: 'NOT GIVEN', why: 'w3' },
  { q: 'Q4', answer: 'true', why: 'w4' }, { q: 'Q5', answer: 'FALSE', why: 'w5' }, { q: 'Q6', answer: 'NOT GIVEN', why: 'w6' } ] };

function userText(url, body) {
  if (url.includes('anthropic')) return body.messages[0].content;
  if (url.includes('/interactions')) return body.input;
  if (url.includes('generativelanguage')) return body.contents[0].parts[0].text;
  return body.messages[1] ? body.messages[1].content : body.messages[0].content;
}
function wrap(url, text) {
  if (url.includes('anthropic')) return { content: [{ type: 'text', text }] };
  if (url.includes('/interactions')) return { steps: [{ type: 'thought' }, { type: 'model_output', content: [{ type: 'text', text }] }] };
  if (url.includes('generativelanguage')) return { candidates: [{ content: { parts: [{ text }] } }] };
  return { choices: [{ message: { content: text } }] };
}
async function mockFetch(url, opts) {
  const body = JSON.parse(opts.body); calls.push({ url, headers: opts.headers, body });
  if (queue.length) return queue.shift()(url, body);
  if (override) { const o = override; override = null; return o(url, body); }
  const u = userText(url, body); let text = 'OK';
  if (u.includes('Student answer')) text = '```json\n' + JSON.stringify(WRITING_OK) + '\n```';
  else if (u.includes('Writing Task')) text = 'Sure! {"prompt":"Some people think X. Discuss both views."}';
  else if (u.includes('True/False/Not Given statements')) text = JSON.stringify(READING_OK);
  else if (u.includes('vocabulary')) text = JSON.stringify({ words: [{ w: 'mitigate', m: 'reduce', ex: 'e', col: 'mitigate risk' }, { w: 'resilient', m: 'dup', ex: '', col: '' }] });
  return { ok: true, status: 200, json: async () => wrap(url, text) };
}

const dom = new JSDOM(html, {
  runScripts: 'dangerously', url: 'http://localhost/', pretendToBeVisual: true, virtualConsole: vc,
  beforeParse(w) {
    w.fetch = mockFetch;
    w.HTMLCanvasElement.prototype.getContext = () => ctxStub;
    w.localStorage.setItem('ielts30_tracker_v1', JSON.stringify({ 1: { done: true, ov: '6', t2: '5.5', notes: 'old note', skills: { l: 'weak' } } }));
    w.Element.prototype.scrollIntoView = () => {};
    w.URL.createObjectURL = b => { w.__blob = b; return 'blob:x'; };
    w.HTMLAnchorElement.prototype.click = function () { w.__dl = this.download; };
  }
});
const w = dom.window, d = w.document, $ = s => d.querySelector(s);
const tick = (ms = 25) => new Promise(r => setTimeout(r, ms));
let pass = 0, fail = 0;
const ok = (name, cond, extra) => { cond ? pass++ : fail++; console.log((cond ? 'PASS ' : 'FAIL ') + name + (cond ? '' : '  -> ' + (extra || ''))); };
const type = (sel, v) => { const e = $(sel); e.value = v; e.dispatchEvent(new w.Event('input', { bubbles: true })); };
const click = sel => $(sel).click();
const tab = t => d.querySelector(`#ai-panel nav button[data-t="${t}"]`).click();
const saveKey = async (key, prov = 'auto', model = '') => { $('#ai-prov').value = prov; $('#ai-model').value = model; $('#ai-key').value = key; click('#ai-save'); await tick(); };

(async () => {
  await tick(50);
  // ---- old progress + tracker ----
  ok('no script errors on load', errors.length === 0, errors.join(' | '));
  ok('30 sidebar days', d.querySelectorAll('.day-item').length === 30);
  ok('old progress loaded: 1/30 days', $('#prog-label').textContent === '1 / 30 days');
  ok('old progress: day 1 marked done with band', $('#ditem-1').classList.contains('done') && $('#ditem-1').textContent.includes('Band 6'));
  ok('old progress: notes + T2 + skill restored', $('#notes-input').value === 'old note' && $('#sc-t2').value === '5.5' && $('#sk-l .weak'));
  d.getElementById('ditem-5').click();
  ok('switch to day 5', $('#v-title').textContent === 'Writing Task 1');
  type('#sc-ov', '7'); 
  ok('autosave writes localStorage', JSON.parse(w.localStorage.getItem('ielts30_tracker_v1'))[5].ov === '7');
  type('#notes-input', 'a, "quoted" <img src=x onerror=alert(1)>');
  click('#save-btn');
  ok('mark day complete -> 2/30', $('#prog-label').textContent === '2 / 30 days');
  ok('review table escapes HTML (no injected img)', !$('#review-table-wrap img') && $('#review-table-wrap').innerHTML.includes('&lt;img'));
  // click the last .export-btn which is the actual CSV export (not the new Sample Data button)
  const exportBtns = [...d.querySelectorAll('.export-btn')];
  const csvBtn = exportBtns.find(b => b.textContent.includes('Export')) || exportBtns[exportBtns.length - 1];
  if (csvBtn) csvBtn.click(); await tick();
  // jsdom@25 stores Blob data at blob[Symbol('impl')]._buffer (a Node Buffer)
  let csv = '';
  if (w.__blob) {
    try {
      const implSym = Object.getOwnPropertySymbols(w.__blob).find(s => s.toString() === 'Symbol(impl)');
      csv = implSym ? w.__blob[implSym]._buffer.toString('utf8') : '';
    } catch(e) { csv = ''; }
  }
  ok('CSV export: filename + valid quote escaping (no double-escaping)', w.__dl === 'IELTS_30Day_Tracker.csv' && csv.includes('a, ""quoted""') && !csv.includes('""""quoted""""') && csv.split('\n').length === 31, csv.slice(0, 200));

  // ---- AI lab shell ----
  ok('AI Lab button + hidden panel', $('#ai-fab') && $('#ai-panel').hidden);
  click('#ai-fab'); ok('panel opens with Coming Soon notification', !$('#ai-panel').hidden && !$('#ai-notice').hidden && $('#ai-notice').textContent.includes('Coming Soon'));
  ok('7 tabs', d.querySelectorAll('#ai-panel nav button').length === 7);
  tab('tests'); click('#ai-runtests');
  const tr = $('#ai-tres').textContent;
  ok('in-app self-tests all pass', /(\d+) \/ \1 passed/.test(tr) && !tr.includes('✗'), tr.slice(-120));
  // ---- offline practice (no key at all, no network) ----
  tab('writing'); calls.length = 0; click('#ai-gen'); await tick(30);
  ok('offline writing: question from the bank', $('#ai-q').textContent.includes('Offline practice') && $('#ai-q').textContent.length > 80 && calls.length === 0, $('#ai-q').textContent);
  type('#ai-essay', 'too short'); click('#ai-check'); await tick(30);
  ok('offline writing: short answer blocked', $('#ai-res').textContent.includes('at least 50 words'));
  const para = 'However, this is an important issue for example in many countries. ';
  type('#ai-essay', [para.repeat(8), para.repeat(8), para.repeat(8), 'In conclusion, therefore, I agree. ' + para.repeat(2)].join('\n\n')); click('#ai-check'); await tick(30);
  ok('offline writing: checklist + plan, no band score, no network', $('#ai-res').textContent.includes('Self-check:') && $('#ai-res').textContent.includes('not a band score') && d.querySelectorAll('#ai-res ul li').length === 4 && $('#ai-push').hidden && calls.length === 0, $('#ai-res').textContent.slice(0, 200));
  $('#ai-type').value = '1'; click('#ai-gen'); await tick(30);
  ok('offline writing: Task 1 question has a table', $('#ai-q').textContent.includes('table') && !$('#ai-q').textContent.includes('Summarise the information') === false);
  $('#ai-type').value = '2';
  tab('reading'); click('#ai-rgen'); await tick(30);
  const firstPassage = $('#ai-rbox .card').textContent;
  ok('offline reading: 6 questions from the bank', d.querySelectorAll('#ai-rbox select').length === 6 && calls.length === 0);
  click('#ai-rgen'); await tick(30);
  ok('offline reading: next passage is a different one', $('#ai-rbox .card').textContent !== firstPassage);
  [...d.querySelectorAll('#ai-rbox select')].forEach(s => { s.value = 'TRUE'; }); click('#ai-rcheck');
  ok('offline reading: graded locally', /Score: \d \/ 6/.test($('#ai-rres').textContent) && calls.length === 0);
  tab('vocab'); click('#vc-ai'); await tick(30);
  ok('offline vocab: 6 suggestions from the bank', d.querySelectorAll('#vc-sug .card').length === 6 && calls.length === 0);
  tab('listening');
  ok('listening: 4 section cards + self-check, each with tips', d.querySelectorAll('#ls-list > .card').length === 5 && d.querySelectorAll('#ls-list ul').length === 4 && d.querySelectorAll('#ls-list input[type=checkbox]').length === 3);
  ok('listening: 8 YouTube search links (2 per section)', d.querySelectorAll('#ls-list a.yt').length === 8);

  // ---- providers ----
  tab('setup');
  await saveKey('sk-proj-abc');
  ok('rejects unknown key prefix', $('#ai-st').textContent.includes('Could not detect') && !w.sessionStorage.getItem('ielts_api_key'));
  await saveKey(' "sk-ant-abc123" \n');
  ok('anthropic detected, whitespace/quotes stripped', w.sessionStorage.getItem('ielts_api_key') === 'sk-ant-abc123' && w.sessionStorage.getItem('ielts_prov') === 'anthropic');
  calls.length = 0; click('#ai-test'); await tick();
  let c = calls[0];
  ok('anthropic request shape', c && c.url === 'https://api.anthropic.com/v1/messages' && c.headers['x-api-key'] === 'sk-ant-abc123' && c.headers['anthropic-version'] && c.headers['anthropic-dangerous-direct-browser-access'] === 'true' && c.body.model === 'claude-sonnet-4-20250514' && c.body.system, JSON.stringify(c));
  ok('anthropic test shows Connected', $('#ai-st').textContent.includes('Connected') && $('#ai-st').textContent.includes('Anthropic'), $('#ai-st').textContent);
  await saveKey('AIzaSyTEST123'); calls.length = 0; click('#ai-test'); await tick(); c = calls[0];
  ok('gemini request shape', c && c.url === 'https://generativelanguage.googleapis.com/v1beta/interactions' && c.headers['x-goog-api-key'] === 'AIzaSyTEST123' && c.body.model === 'gemini-2.5-flash' && typeof c.body.input === 'string' && c.body.input.includes('Say OK'), JSON.stringify(c));
  ok('gemini test shows Connected', $('#ai-st').textContent.includes('Google Gemini'));
  await saveKey('xai-TEST123'); calls.length = 0; click('#ai-test'); await tick(); c = calls[0];
  ok('grok request shape', c && c.url === 'https://api.x.ai/v1/chat/completions' && c.headers.authorization === 'Bearer xai-TEST123' && c.body.model === 'grok-3-mini' && c.body.messages[0].role === 'system', JSON.stringify(c));
  await saveKey('xai-TEST123', 'auto', 'my-custom-model'); calls.length = 0; click('#ai-test'); await tick();
  ok('custom model override', calls[0] && calls[0].body.model === 'my-custom-model');
  await saveKey('AIzaSyTEST123', 'grok'); 
  ok('manual provider override wins', w.sessionStorage.getItem('ielts_prov') === 'grok');
  // errors
  await saveKey('sk-ant-abc123');
  override = async () => ({ ok: false, status: 401, json: async () => ({ error: { message: 'invalid x-api-key' } }) });
  click('#ai-test'); await tick();
  ok('401 shows real API message', $('#ai-st').textContent.includes('API error 401: invalid x-api-key'), $('#ai-st').textContent);
  override = async () => { throw new TypeError('Failed to fetch'); }; click('#ai-test'); await tick();
  ok('network failure message', $('#ai-st').textContent.includes('Network/browser error'), $('#ai-st').textContent);
  override = async () => { const e = new Error('x'); e.name = 'AbortError'; throw e; }; click('#ai-test'); await tick();
  ok('timeout message', $('#ai-st').textContent.includes('Timed out after 45s'), $('#ai-st').textContent);
  override = async () => ({ ok: false, status: 404, json: async () => ({ error: { message: 'model not found' } }) }); click('#ai-test'); await tick();
  ok('404 model message (Gemini-style) shown', $('#ai-st').textContent.includes('404') && $('#ai-st').textContent.includes('model not found'));
  // ---- writing ----
  tab('writing'); calls.length = 0; click('#ai-gen'); await tick();
  ok('question generated (JSON extracted from chatty reply)', $('#ai-q').textContent.includes('Discuss both views'), $('#ai-q').textContent);
  ok('writing gen requests JSON mode flag path ok', calls.length === 1);
  type('#ai-essay', ''); click('#ai-check'); await tick();
  ok('short essay blocked', $('#ai-res').textContent.includes('at least 50 words'));
  type('#ai-essay', Array(70).fill('word').join(' '));
  ok('word count live', $('#ai-wc').textContent === '70 words');
  click('#ai-check'); await tick();
  ok('4 criteria shown', d.querySelectorAll('#ai-res .g div').length === 4 && $('#ai-res').textContent.includes('Strengths'), $('#ai-res').textContent);
  ok('overall recomputed locally = 6.5', $('#ai-res').textContent.includes('Writing band: 6.5'));
  ok('push button visible', !$('#ai-push').hidden);
  d.getElementById('ditem-6').click(); // Writing Task 2 day; type=2 default
  click('#ai-push'); 
  ok('score pushed to Task 2 field + saved (feedback preserved)', $('#sc-t2').value === '6.5' && JSON.parse(w.localStorage.getItem('ielts30_tracker_v1'))[6].t2 === '6.5' && $('#ai-res').textContent.includes('Writing band: 6.5') && $('#ai-push-st').textContent.includes('Score added'));
  override = async (u) => ({ ok: true, status: 200, json: async () => wrap(u, JSON.stringify({ bands: { TA: 10, CC: 6, LR: 6, GRA: 6 } })) });
  click('#ai-check'); await tick();
  ok('invalid AI scores rejected', $('#ai-res').textContent.includes('invalid scores'), $('#ai-res').textContent);
  // gemini JSON mode on writing
  await saveKey('AIzaSyTEST123'); calls.length = 0; tab('writing'); click('#ai-gen'); await tick();
  ok('gemini writing call goes through Interactions API', calls[0] && calls[0].url.endsWith('/v1beta/interactions') && calls[0].body.input.includes('JSON'));
  // new AQ. key format + fallback to generateContent when interactions endpoint is 404
  await saveKey('AQ.fakeKey123'); 
  ok('AQ. key auto-detected as Gemini', w.sessionStorage.getItem('ielts_prov') === 'gemini');
  calls.length = 0; override = async () => ({ ok: false, status: 404, json: async () => ({ error: { message: 'not found' } }) });
  click('#ai-test'); await tick(60);
  ok('fallback to generateContent after interactions 404', calls.length === 2 && calls[1].url.includes(':generateContent') && calls[1].headers['x-goog-api-key'] === 'AQ.fakeKey123' && $('#ai-st').textContent.includes('Connected'), JSON.stringify(calls.map(x=>x.url)) + $('#ai-st').textContent);
  calls.length = 0; override = async () => ({ ok: false, status: 401, json: async () => ({ error: { message: 'bad key' } }) });
  click('#ai-test'); await tick(60);
  ok('401 does NOT fall back (shows real error)', calls.length === 1 && $('#ai-st').textContent.includes('401: bad key'));
  override = async () => ({ ok: true, status: 200, json: () => new Promise(r => setTimeout(() => r({}), 20)) });  // body never arrives
  ok('Testing... message shown immediately', (click('#ai-test'), $('#ai-st').textContent.includes('Testing')));
  await tick(30); override = null;
  await saveKey('sk-ant-abc123');
  // ---- reading ----
  tab('reading'); type('#ai-rtopic', 'urban farming'); click('#ai-rgen'); await tick();
  const sel = [...d.querySelectorAll('#ai-rbox select')];
  ok('reading: passage + 6 questions', $('#ai-rbox .card').textContent.includes('Urban farming') && sel.length === 6, $('#ai-rbox').textContent.slice(0, 100));
  click('#ai-rcheck'); ok('reading: must answer all', $('#ai-rres').textContent.includes('Answer every question'));
  const ans = ['TRUE', 'FALSE', 'NOT GIVEN', 'TRUE', 'FALSE', 'TRUE']; // last one wrong, Q4 'true' lowercase normalised
  sel.forEach((s, i) => { s.value = ans[i]; });
  click('#ai-rcheck');
  ok('reading: graded locally 5/6, band 7.5', $('#ai-rres').textContent.includes('Score: 5 / 6') && $('#ai-rres').textContent.includes('Rough band: 7.5'), $('#ai-rres').textContent);
  ok('reading: wrong answer reveals key + explanation', $('#ai-why5').textContent.includes('Answer: NOT GIVEN') && $('#ai-why5').textContent.includes('w6') && $('#ai-why0').textContent.includes('Correct'));
  click('#ai-rpush');
  ok('reading: band saved to tracker', $('#sc-rd').value === '7.5' && JSON.parse(w.localStorage.getItem('ielts30_tracker_v1'))[6].rd === '7.5');
  override = async (u) => ({ ok: true, status: 200, json: async () => wrap(u, JSON.stringify({ passage: 'p', questions: [{ q: 'a', answer: 'MAYBE' }] })) });
  click('#ai-rgen'); await tick();
  ok('reading: invalid test rejected', $('#ai-rbox').textContent.includes('invalid test'), $('#ai-rbox').textContent);
  // ---- listening / speaking ----
  tab('listening');
  ok('8 YouTube search links', d.querySelectorAll('#ai-panel a.yt').length === 8 && [...d.querySelectorAll('#ai-panel a.yt')].every(a => a.href.startsWith('https://www.youtube.com/results?search_query=') && a.rel.includes('noopener')));
  type('#ai-yt', 'https://youtu.be/dQw4w9WgXcQ');
  const f = $('#ai-player iframe');
  ok('iframe embed with referrerpolicy', f && f.src === 'https://www.youtube.com/embed/dQw4w9WgXcQ' && f.getAttribute('referrerpolicy') === 'strict-origin-when-cross-origin');
  ok('fallback open-on-YouTube link, no file:// warning on http', $('#ai-player a').href.includes('watch?v=dQw4w9WgXcQ') && !$('#ai-player').textContent.includes('file://'));
  type('#ai-yt', 'garbage'); ok('invalid link clears player', $('#ai-player').innerHTML === '');
  tab('speaking'); ok('speaking: coming soon, button disabled', $('section[data-t="speaking"]').textContent.includes('coming soon') && $('section[data-t="speaking"] button').disabled);
  // ---- security ----
  ok('no API key hardcoded in source', !/sk-ant-[A-Za-z0-9_-]{10,}|AIza[0-9A-Za-z_-]{20,}|xai-[A-Za-z0-9]{20,}/.test(html));
  // ---- demo mode (no key, no network) ----
  tab('setup'); click('#ai-demo');
  ok('demo mode enabled', w.sessionStorage.getItem('ielts_prov') === 'demo' && $('#ai-st').textContent.includes('Demo mode on'));
  calls.length = 0; click('#ai-test'); await tick(450);
  ok('demo: test connection works offline', $('#ai-st').textContent.includes('Connected') && calls.length === 0, $('#ai-st').textContent);
  tab('writing'); $('#ai-type').value = '1'; click('#ai-gen'); await tick(450);
  ok('demo: Task 1 question has a data table', $('#ai-q').textContent.includes('table') && calls.length === 0, $('#ai-q').textContent);
  $('#ai-type').value = '2'; click('#ai-gen'); await tick(450);
  ok('demo: Task 2 question', $('#ai-q').textContent.length > 40 && !$('#ai-q').textContent.includes('table'), $('#ai-q').textContent);
  type('#ai-essay', Array(120).fill('word').join(' ')); click('#ai-check'); await tick(450);
  ok('demo: feedback labelled (Demo), 4 valid bands', $('#ai-res').textContent.includes('(Demo)') && d.querySelectorAll('#ai-res .g div').length === 4 && calls.length === 0, $('#ai-res').textContent.slice(0, 120));
  tab('reading'); click('#ai-rgen'); await tick(450);
  ok('demo: reading test with 6 questions', d.querySelectorAll('#ai-rbox select').length === 6 && calls.length === 0);
  [...d.querySelectorAll('#ai-rbox select')].forEach(s => { s.value = 'TRUE'; }); click('#ai-rcheck');
  ok('demo: reading graded locally', /Score: \d \/ 6/.test($('#ai-rres').textContent));
  tab('vocab'); click('#vc-ai'); await tick(450);
  ok('demo: 6 vocabulary suggestions', d.querySelectorAll('#vc-sug .card').length === 6 && calls.length === 0);

  // ---- vocabulary notebook ----
  type('#vc-w', ' resilient '); type('#vc-m', 'able to recover quickly'); type('#vc-ex', 'She is resilient.'); type('#vc-col', 'resilient economy'); click('#vc-add');
  ok('vocab: word added', d.querySelectorAll('#vc-list [data-del]').length === 1 && $('#vc-list').textContent.includes('resilient'));
  ok('vocab: saved to localStorage', JSON.parse(w.localStorage.getItem('ielts30_vocab_v1'))[0].w === 'resilient');
  type('#vc-w', 'RESILIENT'); type('#vc-m', 'dup'); click('#vc-add');
  ok('vocab: duplicate rejected', d.querySelectorAll('#vc-list [data-del]').length === 1 && $('#vc-msg').textContent.includes('Enter a word'));
  type('#vc-w', '<b>x</b>'); type('#vc-m', 'html test'); click('#vc-add');
  ok('vocab: HTML is escaped', d.querySelectorAll('#vc-list [data-del]').length === 2 && !$('#vc-list b b') && $('#vc-list').innerHTML.includes('&lt;b&gt;x'));
  click('#vc-quiz');
  ok('flashcards: card 1 of 2 shown', $('#vc-card').textContent.includes('Card 1 / 2') && $('#vc-show'));
  click('#vc-show'); ok('flashcards: show word reveals answer', !!$('#vc-card .ok'));
  click('#vc-next'); ok('flashcards: next card, answer hidden again', $('#vc-card').textContent.includes('Card 2 / 2') && !$('#vc-card .ok'));
  click('#vc-stop'); ok('flashcards: stop closes the card', $('#vc-card').innerHTML === '');
  d.querySelector('#vc-list [data-del="1"]').click();
  ok('vocab: delete works and persists', d.querySelectorAll('#vc-list [data-del]').length === 1 && JSON.parse(w.localStorage.getItem('ielts30_vocab_v1')).length === 1);

  // ---- busy-server handling (503) ----
  w.IELTS_RETRY_MS = 0;
  const busy503 = async () => ({ ok: false, status: 503, json: async () => ({ error: { message: 'high demand' } }) });
  await saveKey('AQ.fakeKey123'); calls.length = 0; queue.push(busy503, busy503);
  click('#ai-test'); await tick(80);
  ok('503 x2 -> falls back to backup Gemini model and succeeds', calls.length === 3 && calls[0].body.model === 'gemini-2.5-flash' && calls[2].body.model === 'gemini-2.0-flash' && $('#ai-st').textContent.includes('Connected'), JSON.stringify(calls.map(x => x.body.model)) + $('#ai-st').textContent);
  calls.length = 0; queue.push(busy503, busy503);
  await saveKey('AQ.fakeKey123', 'auto', 'gemini-2.5-flash'); calls.length = 0; queue.push(busy503, busy503);
  click('#ai-test'); await tick(80);
  ok('custom model: retries once, no model switch, shows 503', calls.length === 2 && calls.every(x => x.body.model === 'gemini-2.5-flash') && $('#ai-st').textContent.includes('503'), $('#ai-st').textContent);
  queue.length = 0;
  await saveKey('AQ.fakeKey123'); calls.length = 0; queue.push(busy503, async (u) => ({ ok: true, status: 200, json: async () => wrap(u, 'OK') }));
  click('#ai-test'); await tick(80);
  ok('503 then success on retry (same model)', calls.length === 2 && calls[1].body.model === 'gemini-2.5-flash' && $('#ai-st').textContent.includes('Connected'));
  // ---- AI vocabulary suggestions (real provider path) ----
  await saveKey('sk-ant-abc123'); tab('vocab'); type('#vc-topic', 'environment'); click('#vc-ai'); await tick();
  ok('AI vocab: 2 suggestions shown', d.querySelectorAll('#vc-sug .card').length === 2, $('#vc-sug').textContent);
  const adds = d.querySelectorAll('#vc-sug [data-add]'); adds[0].click(); adds[1].click();
  ok('AI vocab: new word added, existing word flagged', adds[0].textContent === 'Added ✓' && adds[1].textContent === 'Already saved' && d.querySelectorAll('#vc-list [data-del]').length === 2);
  override = async (u) => ({ ok: true, status: 200, json: async () => wrap(u, JSON.stringify({ words: [] })) });
  click('#vc-ai'); await tick();
  ok('AI vocab: invalid list rejected', $('#vc-sug').textContent.includes('invalid word list'), $('#vc-sug').textContent);
  click('#ai-clear'); ok('clear removes key', !w.sessionStorage.getItem('ielts_api_key'));

  // ---- Phase 3 regression tests (security, band validation, mobile nav, provider fallback, offline lab tab sync) ----
  // 1. Mobile day select synced with showDay() and 30 options
  const mSel = $('#mobile-day-select');
  ok('mobile day select has 30 days and syncs with showDay', mSel && mSel.options.length === 30 && mSel.value === '6' && (mSel.value = '12', mSel.dispatchEvent(new w.Event('change')), $('#v-title').textContent.includes('Matching Headings')));
  // 2. Invalid band scores rejected from localStorage & CSV (BUG-07)
  d.getElementById('ditem-8').click();
  type('#sc-ov', '6.5');
  type('#sc-t1', '99'); type('#sc-t2', 'abc'); type('#sc-rd', '6.3');
  const d8 = JSON.parse(w.localStorage.getItem('ielts30_tracker_v1'))[8];
  ok('invalid bands (99, abc, 6.3) rejected while valid 6.5 saved', d8.ov === '6.5' && !d8.t1 && !d8.t2 && !d8.rd, JSON.stringify(d8));
  // 3. Stored XSS in localStorage day.ov escaped in renderSidebar (BUG-03)
  w.localStorage.setItem('ielts30_tracker_v1', JSON.stringify({ 1: { done: true, ov: '<img src=x onerror="window.__xssReg=1">' } }));
  w.loadData(); w.renderSidebar();
  ok('stored XSS in localStorage ov escaped in sidebar', !w.__xssReg && !$('#ditem-1 img'));
  // 4. Invalid ielts_prov falls back safely without crashing (AI provider fallback)
  w.sessionStorage.setItem('ielts_prov', 'bogus_provider');
  w.sessionStorage.setItem('ielts_api_key', 'sk-ant-abc123');
  calls.length = 0; click('#ai-test'); await tick();
  ok('invalid ielts_prov falls back safely to Anthropic', calls.length === 1 && calls[0].url.includes('anthropic.com') && $('#ai-st').textContent.includes('Connected'));
  // 5. Offline Lab close + reopen syncs active tab highlight (BUG-06)
  w.openOfflineLab();
  d.querySelector('#ol-topbar .ol-tab[data-tab="reading"]').click();
  $('#ol-close').click();
  w.openOfflineLab();
  ok('Offline Lab reopen resets tab highlight to Writing', d.querySelector('#ol-topbar .ol-tab.on').dataset.tab === 'writing' && $('#ol-body .ol-h1').textContent.includes('Writing'));
  // 6. Writing dataset picker has 50 prompts & loads chosen prompt
  const wp = $('#ol-wpick');
  ok('Offline Writing dataset picker has 50 items & selects #5', wp && wp.options.length === 50 && (wp.value = '4', wp.dispatchEvent(new w.Event('change')), $('#ol-wtask-label').textContent.includes('#5')));
  // 7. Reading 3 sections (20 T/F/NG + 30 Blanks + 30 Match = 80 total), dataset picker, Blanks & Match variations
  d.querySelector('#ol-topbar .ol-tab[data-tab="reading"]').click();
  ok('Offline Reading has 3 sections (20 T/F/NG, 30 Blanks, 30 Match)', d.querySelectorAll('.ol-rsec-btn').length === 3 && $('#ol-rpick').options.length === 20 && $('#ol-body .ol-sub').textContent.includes('80 academic passages'));
  d.querySelector('.ol-rsec-btn[data-rsec="blanks"]').click();
  $('#ol-rpick').value = '1'; $('#ol-rpick').dispatchEvent(new w.Event('change'));
  const blanksAns = w.PRACTICE.readingSections.blanks[1].questions.map(q => q.answer);
  [...d.querySelectorAll('.ol-rblank')].forEach((inp, i) => { inp.value = blanksAns[i]; });
  $('#ol-rcheck').click();
  ok('Offline Reading Fill-in-Blanks dataset select & grading (6/6)', $('#ol-rres').textContent.includes('6 / 6') && $('#ol-rpick').options.length === 30);
  d.querySelector('.ol-rsec-btn[data-rsec="matching"]').click();
  const hasAllVar = d.querySelectorAll('.ol-mvar-btn').length >= 4 && $('#ol-rpick').options.length === 30;
  d.querySelector('.ol-mvar-btn[data-mvar="headings"]').click();
  const hdCount = $('#ol-rpick').options.length;
  d.querySelector('.ol-mvar-btn[data-mvar="mcq"]').click();
  const mcqCount = d.querySelectorAll('.ol-mcq-opt').length;
  ok('Offline Reading Match A/B/C variations (sections, column, headings, mcq)', hasAllVar && hdCount === 7 && mcqCount === 24);
  // 8. Listening & Speaking dataset pickers + strict Listening grading + Escape closes Offline Lab
  d.querySelector('#ol-topbar .ol-tab[data-tab="listening"]').click();
  ok('Offline Listening dataset picker has 8 sections', $('#ol-lspick') && $('#ol-lspick').options.length === 8);
  const lsInps = [...d.querySelectorAll('#ol-ls-transcript .ol-gap-input')];
  if (lsInps.length) {
    lsInps[0].value = 'ha'; // 2-char substring of 'Khalil' must NOT be accepted
    lsInps[1].value = 'academic   preparation'; // whitespace-normalized exact match must pass
    $('#ol-lscheck').click();
  }
  ok('Listening grading rejects 2-char substring and accepts normalized match', lsInps.length >= 2 && $('#ol-lsres').textContent.includes('1 / 5'));
  d.querySelector('#ol-topbar .ol-tab[data-tab="speaking"]').click();
  ok('Offline Speaking dataset pickers have 50 options each', $('#ol-sp1pick').options.length === 50 && (d.querySelector('.ol-sptab[data-sp="2"]').click(), $('#ol-sp2pick').options.length === 50) && (d.querySelector('.ol-sptab[data-sp="3"]').click(), $('#ol-sp3pick').options.length === 50));
  d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  ok('Escape key closes Offline Lab', $('#ol-overlay').hidden);
  ok('practice.js vocab has 50 unique words', new Set(w.PRACTICE.vocab.map(x => x.w.toLowerCase())).size === 50);

  // 9. Help & Support: navigation, manual, 11 FAQs, feedback validation & mailto, XSS escaping, developer profile
  click('#help-btn');
  ok('Help & Support opens with 9 manual sections & 11 FAQs', !$('#hs-overlay').hidden && d.querySelectorAll('.hs-manual-item').length === 9 && d.querySelectorAll('.hs-faq-q').length === 11);
  click('#hs-faq-btn-0');
  ok('Help & Support FAQ accordion expands on click', $('#hs-faq-btn-0').getAttribute('aria-expanded') === 'true' && !$('#hs-faq-ans-0').hidden);
  $('#hs-fb-subj').value = '<img src=x onerror="window.__hsXss=1">';
  $('#hs-fb-desc').value = 'Short';
  $('#hs-fb-form').dispatchEvent(new w.Event('submit', { cancelable: true, bubbles: true }));
  ok('Feedback validation blocks short description', $('#hs-fb-status').textContent.includes('at least 10 characters'));
  $('#hs-fb-name').value = 'Test User';
  $('#hs-fb-cat').value = 'Bug Report';
  $('#hs-fb-desc').value = 'Detailed feedback description for mailto check.';
  $('#hs-fb-form').dispatchEvent(new w.Event('submit', { cancelable: true, bubbles: true }));
  const mailHref = $('#hs-fb-mailto-link') ? $('#hs-fb-mailto-link').getAttribute('href') : '';
  ok('Feedback generates safe mailto to shiivahir@gmail.com without XSS', !w.__hsXss && mailHref.startsWith('mailto:shiivahir@gmail.com?subject=') && mailHref.includes('Bug%20Report') && !$('#hs-fb-status img'));
  ok('Developer profile shows Shiv Ahir & email', $('#hs-sec-developer').textContent.includes('Shiv Ahir') && $('#hs-dev-email-link').getAttribute('href') === 'mailto:shiivahir@gmail.com');
  click('#hs-close');
  ok('Help & Support closes cleanly', $('#hs-overlay').hidden);

  ok('still no script errors at the end', errors.length === 0, errors.join(' | '));
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
