/* =====================================================================
   IELTS 30-Day Tracker — Help & Support Module
   Lightweight vanilla JS. No external dependencies.
   ===================================================================== */
(function () {
  'use strict';

  const DEV_EMAIL = 'shiivahir@gmail.com';
  const esc = s => String(s).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (sel, ctx) => (ctx || document).querySelector(sel);
  const $$ = (sel, ctx) => [...(ctx || document).querySelectorAll(sel)];

  const MANUAL_SECTIONS = [
    {
      num: '1',
      title: 'Getting Started with the 30-Day Tracker',
      steps: [
        'Open the app and start on Day 1 (Diagnostic Test), or pick any day from the left sidebar on desktop (or the Select Study Day dropdown on mobile).',
        'Enter your scores in the six score cards (0 to 9 in 0.5 increments). Invalid inputs such as 99 or letters are highlighted in red and are not saved.',
        'Select Weak, OK, or Strong for Listening, Reading, Writing, and Speaking, then record any reflections in Your Notes.',
        'Click Mark Day Complete to save the day as completed and update your overall progress.'
      ]
    },
    {
      num: '2',
      title: 'Understanding the Daily Study Schedule',
      steps: [
        'Phase 1 — Foundation (Days 1–10): Diagnostic baseline, test format awareness, core Reading/Listening/Writing/Speaking habits, and vocabulary sprint.',
        'Phase 2 — Skills Building (Days 11–22): Targeted drills for Sections 3–4 Listening, Matching Headings, True/False/Not Given, non-graph Task 1, Part 2 cue cards, and error analysis.',
        'Phase 3 — Full Tests (Days 23–28): Sitting Full Mock Tests 1 and 2, structured post-test review, and focused weak-skill drills.',
        'Phase 4 — Final Polish (Days 29–30): Light review, rest, and exam-day readiness.'
      ]
    },
    {
      num: '3',
      title: 'Completing Daily Tasks & Marking Progress',
      steps: [
        'Each day displays a targeted study Suggestion card tailored to that day’s focus.',
        'Band scores and notes auto-save as you type (valid bands only: 0–9 in 0.5 steps).',
        'Click Mark Day Complete to mark the day finished — its circle turns green in the sidebar, the top progress bar updates (X / 30 days), and the day appears in the Full 30-Day Log.'
      ]
    },
    {
      num: '4',
      title: 'Using Reading, Listening, Writing, and Speaking Practice',
      steps: [
        'Click 🧪 Offline Lab in the top bar to practise without internet or any API key.',
        'Writing: Choose Task 1 (50 prompts with data tables) or Task 2 (50 prompts with 4-step plans) via Random Question or the dataset dropdown, run the timer, review the structural self-check, and rate yourself with the 4-criterion Cambridge rubric.',
        'Reading: Switch between 3 real IELTS sections — True/False/NG (20 passages), Fill in Blanks (30 passages), and Match A, B, C & Selection (30 passages across Section A/B/C, Match Column, Headings i–vi, and Accurate Answer MCQ). Use Random Passage or the dataset selector and click Check answers for instant scoring.',
        'Listening: Pick any of the 8 sections across Sets 1 & 2, read exam tips or open YouTube practice searches, and complete the printed gap-fill transcripts with optional hints.',
        'Speaking: Practise Part 1 (50 sets), Part 2 (50 cue cards with 1-minute prep timer, 2-minute speak timer, and show/hide model answers), and Part 3 (50 discussion sets with hedging phrases).'
      ]
    },
    {
      num: '5',
      title: 'Taking Full Mock Tests',
      steps: [
        'Open 🧪 Offline Lab and click the 📋 Full Mock tab.',
        'Select Mock Exam 1, Mock Exam 2, or Mock Exam 3 to load its 4 timed sections: Listening (40 min), Reading (60 min across T/F/NG, Blanks, and Match A/B/C), Writing (60 min), and Speaking (15 min).',
        'Start each section timer and submit when finished. Once all 4 sections are completed, an end-of-exam report shows your auto-scored Listening and Reading bands, Writing word counts, and Speaking self-evaluation reminders.'
      ]
    },
    {
      num: '6',
      title: 'Understanding IELTS Band Scores & Evaluation',
      steps: [
        'IELTS bands run from 0 to 9 in 0.5 increments. Averages ending in .25 round up to .5, and .75 round up to the next whole band.',
        'Listening and Reading scores are automatically graded by scaling your correct answers to a 40-question official Academic band conversion table.',
        'Offline Writing and Speaking rely on guided self-assessment against official band criteria; live AI Writing evaluation requires your own API key in AI Lab.',
        'All scores in this app are practice estimates for study guidance only — never officially certified IELTS results.'
      ]
    },
    {
      num: '7',
      title: 'Using the AI Lab & Configuring AI Providers',
      steps: [
        'Click ✨ AI Lab (bottom-right button) to open the AI practice drawer.',
        'To test without a key, click Try demo mode (no key) in Setup for offline sample questions and sample feedback.',
        'To use live AI: obtain your own key from Anthropic, Google Gemini, or xAI Grok, paste it in Setup, choose Auto-detect (or select the provider manually), optionally specify a model name, click Save, and click Test connection.',
        'Once connected, generate AI Writing prompts, receive 4-criterion band estimates (and push scores straight to today’s tracker), generate Reading passages, or manage your personal Vocabulary Notebook and Flashcards.'
      ]
    },
    {
      num: '8',
      title: 'Tracking Completed Days & Viewing Saved Progress',
      steps: [
        'Your completed count appears at the top right (X / 30 days) and in the sidebar badges.',
        'Scroll below the daily form to inspect the Overall Band Progress line chart (drawn once 2 or more completed days have valid Estimated Overall bands) and the Full 30-Day Log table.'
      ]
    },
    {
      num: '9',
      title: 'Exporting or Managing Progress Data',
      steps: [
        'Click Export to Excel in the top bar at any time to download IELTS_30Day_Tracker.csv containing all 30 days, scores, skill ratings, and notes.',
        'Your tracker entries and personal vocabulary list stay stored locally in your browser (localStorage). API keys stay strictly in sessionStorage for the active tab only.'
      ]
    }
  ];

  const FAQS = [
    {
      q: 'How do I get started?',
      a: 'Start on Day 1 (Diagnostic Test) in the main tracker, open 🧪 Offline Lab for immediate zero-setup Reading, Writing, Listening, Speaking, or Full Mock practice, and mark Day 1 complete once you log your baseline bands.'
    },
    {
      q: 'Does the application work offline?',
      a: 'Yes. The 30-day tracker, CSV export, Vocabulary Notebook, AI Lab Demo mode, and the entire 🧪 Offline Lab (80 Reading passages, 100 Writing prompts, 8 Listening transcripts, 150 Speaking sets, and 3 Full Mock Exams) run locally in your browser without internet once loaded. Only live AI calls and YouTube streams require an internet connection.'
    },
    {
      q: 'How do I configure an AI API key?',
      a: 'Click ✨ AI Lab → Setup, paste your API key into the API key field, keep Provider on Auto-detect (or choose manually), click Save, and then click Test connection to confirm it connects.'
    },
    {
      q: 'Which AI providers are supported?',
      a: 'Anthropic (Claude, keys starting with sk-ant-), Google Gemini (keys starting with AIza or AQ.), and xAI Grok (keys starting with xai-).'
    },
    {
      q: 'Is an API key mandatory?',
      a: 'No. You can use the entire 30-day tracker, 🧪 Offline Lab, built-in offline practice banks, Vocabulary Notebook, and AI Lab Demo mode without any API key.'
    },
    {
      q: 'Why is my AI evaluation not working?',
      a: 'Common causes include an invalid or expired API key (401/400), rate limits or busy servers (429/503), an outdated or unavailable model name in the optional Model box, network/CORS restrictions, or essays shorter than 50 words. Check the Setup tab message after clicking Test connection, or try specifying a current model ID for your provider.'
    },
    {
      q: 'How accurate are the estimated IELTS band scores?',
      a: 'They are study estimates only — this application does NOT issue officially certified IELTS scores. Automated Reading and Listening scores scale your practice results to 40 questions using standard Academic conversion thresholds; Offline Writing uses structural checks plus your own Cambridge rubric ratings; AI Lab provides prompt-based LLM estimates; and Demo mode returns sample placeholder bands. Only trained examiners at an official IELTS test centre award certified scores.'
    },
    {
      q: 'Are offline test scores automatically evaluated?',
      a: 'Partially. Offline Reading (True/False/NG, Fill in Blanks, Match A/B/C) and Offline Listening gap-fills are automatically graded with explanations and estimated bands. Offline Writing provides automated structural checks (word count, paragraphs, linkers, overview/conclusion) alongside a self-assessment rubric, while Offline Speaking uses timers, model answers, and self-evaluation checklists.'
    },
    {
      q: 'Where is my progress saved?',
      a: 'Your 30-day tracker data (ielts30_tracker_v1) and Vocabulary Notebook (ielts30_vocab_v1) are saved locally in your browser’s localStorage. Your optional AI API key is stored only in sessionStorage for the current tab and clears when the tab closes.'
    },
    {
      q: 'Will my progress disappear if I clear browser data?',
      a: 'Yes. Clearing site data / localStorage in your browser will erase saved tracker days and vocabulary words because there is no remote database. Use Export to Excel regularly to back up your 30-day log as a CSV file.'
    },
    {
      q: 'Is my information shared with AI providers?',
      a: 'Nothing is sent to any server while using the 30-day tracker or 🧪 Offline Lab. When you actively configure an API key and trigger an AI Lab request (such as checking an essay or generating a passage), only that prompt/essay and your key are sent directly from your browser to the AI provider you selected — never to any third-party backend.'
    }
  ];

  const CSS = `
    .help-nav-btn{font-family:'DM Sans',sans-serif;font-size:12px;font-weight:500;padding:6px 12px;background:transparent;border:1px solid rgba(247,245,240,.3);color:#f7f5f0;border-radius:6px;cursor:pointer;transition:all .15s}
    .help-nav-btn:hover{background:rgba(247,245,240,.1)}
    .app-footer{margin-top:36px;padding:18px 0 12px;border-top:1px solid var(--border);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;font-size:12px;color:var(--text2)}
    .app-footer-links{display:flex;flex-wrap:wrap;gap:12px;align-items:center}
    .app-footer-link{background:none;border:none;padding:0;font:500 12px 'DM Sans',sans-serif;color:var(--accent);cursor:pointer;text-decoration:underline;text-underline-offset:2px}
    .app-footer-link:hover{color:#1f4f3b}

    #hs-overlay,#hs-overlay *{box-sizing:border-box}
    #hs-overlay{position:fixed;inset:0;z-index:110;background:var(--bg,#f7f5f0);color:var(--text,#1a1916);font:14px/1.6 'DM Sans',sans-serif;display:flex;flex-direction:column;overflow:hidden}
    #hs-overlay[hidden]{display:none!important}
    #hs-topbar{background:var(--text,#1a1916);color:#f7f5f0;padding:0 24px;min-height:52px;display:flex;align-items:center;gap:8px;flex-shrink:0}
    #hs-topbar-title{font-family:'DM Serif Display',serif;font-size:18px;margin-right:auto}
    .hs-tab{background:none;border:none;border-bottom:2px solid transparent;color:rgba(247,245,240,.72);font:500 12px 'DM Sans',sans-serif;padding:15px 12px;cursor:pointer;white-space:nowrap;transition:all .15s}
    .hs-tab:hover{color:#f7f5f0}
    .hs-tab.on{color:#6ee7b7;border-color:#6ee7b7}
    #hs-close{background:transparent;border:1px solid rgba(247,245,240,.3);color:#f7f5f0;border-radius:6px;padding:5px 12px;font:500 12px 'DM Sans',sans-serif;cursor:pointer;flex-shrink:0}
    #hs-close:hover{background:rgba(247,245,240,.12)}

    #hs-body{flex:1;overflow-y:auto;padding:28px 24px 64px;width:100%}
    .hs-container{max-width:820px;margin:0 auto}
    .hs-h1{font-family:'DM Serif Display',serif;font-size:28px;color:var(--text);margin-bottom:6px}
    .hs-lead{font-size:13px;color:var(--text2);margin-bottom:24px}
    .hs-sec{margin-bottom:32px;scroll-margin-top:16px}
    .hs-sec-title{font-family:'DM Serif Display',serif;font-size:21px;color:var(--text);margin-bottom:12px}
    .hs-card{background:var(--surface,#fff);border:1px solid var(--border,#e2ddd5);border-radius:10px;padding:16px 18px;margin-bottom:12px}

    .hs-manual-item h3{font-size:14px;font-weight:600;color:var(--text);margin-bottom:8px;display:flex;align-items:center;gap:8px}
    .hs-step-num{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:50%;background:var(--accent-light);color:var(--accent);font-size:11px;font-weight:600;flex-shrink:0}
    .hs-manual-item ol{padding-left:20px;color:var(--text2);font-size:13px;line-height:1.7}
    .hs-manual-item li{margin-bottom:4px}

    .hs-eval-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin:12px 0 18px}
    .hs-eval-cell{background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:12px 14px}
    .hs-eval-cell b{display:block;font-size:13px;color:var(--text);margin-bottom:4px}
    .hs-eval-cell p{font-size:12px;color:var(--text2);line-height:1.6}
    .hs-disclaimer{background:var(--warn-light);border:1px solid var(--warn-border);color:var(--warn);border-radius:10px;padding:12px 14px;font-size:12px;line-height:1.6;margin-bottom:16px}

    .hs-faq-item{background:var(--surface);border:1px solid var(--border);border-radius:10px;margin-bottom:8px;overflow:hidden}
    .hs-faq-q{width:100%;text-align:left;background:none;border:none;padding:13px 16px;font:600 13px 'DM Sans',sans-serif;color:var(--text);cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:12px}
    .hs-faq-q:hover{background:var(--surface2)}
    .hs-faq-q:focus-visible,.hs-tab:focus-visible,#hs-close:focus-visible,.help-nav-btn:focus-visible,.app-footer-link:focus-visible,.hs-btn:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
    .hs-faq-icon{font-size:15px;color:var(--text2);flex-shrink:0;transition:transform .15s}
    .hs-faq-q[aria-expanded="true"] .hs-faq-icon{transform:rotate(45deg)}
    .hs-faq-a{padding:0 16px 14px;font-size:13px;color:var(--text2);line-height:1.7;border-top:1px solid var(--border)}
    .hs-faq-a[hidden]{display:none}

    .hs-form-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
    .hs-field{margin-bottom:12px}
    .hs-field label{display:block;font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:.06em;color:var(--text3);margin-bottom:5px}
    .hs-field input,.hs-field select,.hs-field textarea{width:100%;font:13px 'DM Sans',sans-serif;color:var(--text);background:var(--bg);border:1px solid var(--border);border-radius:8px;padding:9px 11px;outline:none}
    .hs-field input:focus,.hs-field select:focus,.hs-field textarea:focus{border-color:var(--accent);background:var(--surface)}
    .hs-field textarea{min-height:110px;resize:vertical}
    .hs-btn{font:500 13px 'DM Sans',sans-serif;padding:9px 18px;border-radius:8px;border:none;cursor:pointer;transition:all .15s;display:inline-flex;align-items:center;gap:6px}
    .hs-btn-primary{background:var(--accent);color:#fff}
    .hs-btn-primary:hover{background:#1f4f3b}
    .hs-btn-secondary{background:var(--surface2);color:var(--text);border:1px solid var(--border)}
    .hs-btn-secondary:hover{border-color:var(--border2)}
    .hs-msg{margin-top:10px;padding:10px 12px;border-radius:8px;font-size:13px;line-height:1.6}
    .hs-msg-err{background:var(--danger-light);border:1px solid var(--danger-border);color:var(--danger)}
    .hs-msg-ok{background:var(--accent-light);border:1px solid var(--accent-border);color:var(--accent)}

    .hs-dev-card{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:16px}
    .hs-dev-name{font-family:'DM Serif Display',serif;font-size:20px;color:var(--text);margin-bottom:4px}
    .hs-dev-actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
    .hs-email-link{color:var(--accent);font-weight:500;text-decoration:underline;text-underline-offset:2px}

    @media(max-width:760px){
      #hs-topbar{flex-wrap:wrap;padding:8px 14px 0;gap:4px}
      #hs-topbar-title{flex:1 1 calc(100% - 110px);font-size:16px;order:1;padding-bottom:6px}
      #hs-close{order:2;margin-bottom:6px}
      .hs-tab{order:3;padding:9px 8px;font-size:12px}
      #hs-body{padding:20px 14px 48px}
      .hs-eval-grid,.hs-form-grid{grid-template-columns:1fr}
    }
  `;
  document.head.insertAdjacentHTML('beforeend', `<style>${CSS}</style>`);

  // Inject compact semantic footer into .content
  const contentEl = $('.content');
  if (contentEl) {
    contentEl.insertAdjacentHTML('beforeend', `
      <footer class="app-footer" aria-label="Application footer">
        <span>IELTS 30-Day Tracker · Built by <strong>Shiv Ahir</strong></span>
        <nav class="app-footer-links" aria-label="Help and support links">
          <button type="button" class="app-footer-link" data-hs-open="manual">User Manual</button>
          <button type="button" class="app-footer-link" data-hs-open="faq">FAQ</button>
          <button type="button" class="app-footer-link" data-hs-open="feedback">Feedback</button>
          <button type="button" class="app-footer-link" data-hs-open="developer">Contact Developer</button>
        </nav>
      </footer>
    `);
  }

  // Build Help & Support overlay matching the warm paper UI
  const overlayHTML = `
  <div id="hs-overlay" role="dialog" aria-modal="true" aria-labelledby="hs-topbar-title" hidden>
    <div id="hs-topbar">
      <span id="hs-topbar-title">Help &amp; Support</span>
      <button type="button" class="hs-tab on" data-hs-sec="manual">User Manual</button>
      <button type="button" class="hs-tab" data-hs-sec="faq">FAQ</button>
      <button type="button" class="hs-tab" data-hs-sec="feedback">Feedback</button>
      <button type="button" class="hs-tab" data-hs-sec="developer">Developer</button>
      <button type="button" id="hs-close" aria-label="Close Help and Support">← Back</button>
    </div>
    <div id="hs-body">
      <div class="hs-container">
        <h1 class="hs-h1">Help &amp; Support</h1>
        <p class="hs-lead">Step-by-step guide to the 30-day tracker, offline test modules, AI Lab setup, FAQs, feedback submission, and developer contact.</p>

        <section id="hs-sec-manual" class="hs-sec" aria-labelledby="hs-h-manual">
          <h2 id="hs-h-manual" class="hs-sec-title">User Manual</h2>
          ${MANUAL_SECTIONS.map(sec => `
            <article class="hs-card hs-manual-item">
              <h3><span class="hs-step-num">${esc(sec.num)}</span>${esc(sec.title)}</h3>
              <ol>${sec.steps.map(st => `<li>${esc(st)}</li>`).join('')}</ol>
            </article>
          `).join('')}
        </section>

        <section id="hs-sec-faq" class="hs-sec" aria-labelledby="hs-h-faq">
          <h2 id="hs-h-faq" class="hs-sec-title">Frequently Asked Questions</h2>
          <div class="hs-disclaimer">
            <strong>Scoring Disclaimer:</strong> This application does <strong>not</strong> provide officially certified IELTS scores. All band estimates are strictly for personal practice and study guidance.
          </div>
          <div class="hs-eval-grid" aria-label="Evaluation types explained">
            <div class="hs-eval-cell"><b>1. Automated Evaluation</b><p>Offline Reading and Listening gap-fills are scored locally against fixed answer keys and scaled to 40 questions.</p></div>
            <div class="hs-eval-cell"><b>2. Self-Assessment</b><p>Offline Writing (Cambridge 4-criterion rubric) and Speaking checklists help you evaluate your own performance.</p></div>
            <div class="hs-eval-cell"><b>3. AI &amp; Demo Sample Feedback</b><p>AI Lab gives prompt-based LLM estimates when you add an API key; Demo mode outputs offline sample feedback.</p></div>
            <div class="hs-eval-cell"><b>4. Official IELTS Examiner Scoring</b><p>Performed only by certified IELTS examiners at accredited test centres for official test results.</p></div>
          </div>
          <div id="hs-faq-list">
            ${FAQS.map((item, idx) => `
              <div class="hs-faq-item">
                <button type="button" class="hs-faq-q" aria-expanded="false" aria-controls="hs-faq-ans-${idx}" id="hs-faq-btn-${idx}">
                  <span>${esc(item.q)}</span>
                  <span class="hs-faq-icon" aria-hidden="true">+</span>
                </button>
                <div class="hs-faq-a" id="hs-faq-ans-${idx}" role="region" aria-labelledby="hs-faq-btn-${idx}" hidden>
                  ${esc(item.a)}
                </div>
              </div>
            `).join('')}
          </div>
        </section>

        <section id="hs-sec-feedback" class="hs-sec" aria-labelledby="hs-h-feedback">
          <h2 id="hs-h-feedback" class="hs-sec-title">Suggestions &amp; Feedback</h2>
          <form class="hs-card" id="hs-fb-form" novalidate>
            <p style="font-size:13px;color:var(--text2);margin-bottom:14px">Found a bug or have an idea to improve the tracker? Fill out the form below to prepare a pre-filled email to <strong>${esc(DEV_EMAIL)}</strong>.</p>
            <div class="hs-form-grid">
              <div class="hs-field">
                <label for="hs-fb-name">Name (optional)</label>
                <input id="hs-fb-name" type="text" maxlength="80" placeholder="Your name">
              </div>
              <div class="hs-field">
                <label for="hs-fb-email">Email Address (optional)</label>
                <input id="hs-fb-email" type="email" maxlength="120" placeholder="you@example.com">
              </div>
            </div>
            <div class="hs-form-grid">
              <div class="hs-field">
                <label for="hs-fb-cat">Feedback Category</label>
                <select id="hs-fb-cat" required>
                  <option value="Feature Suggestion">Feature Suggestion</option>
                  <option value="Bug Report">Bug Report</option>
                  <option value="General Feedback">General Feedback</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div class="hs-field">
                <label for="hs-fb-subj">Subject *</label>
                <input id="hs-fb-subj" type="text" maxlength="120" placeholder="Brief summary" required>
              </div>
            </div>
            <div class="hs-field">
              <label for="hs-fb-desc">Detailed Description *</label>
              <textarea id="hs-fb-desc" maxlength="2000" placeholder="Describe your suggestion or bug (including steps to reproduce if reporting an issue)..." required></textarea>
            </div>
            <button type="submit" class="hs-btn hs-btn-primary" id="hs-fb-submit">Submit Feedback</button>
            <div id="hs-fb-status" aria-live="polite"></div>
          </form>
        </section>

        <section id="hs-sec-developer" class="hs-sec" aria-labelledby="hs-h-dev">
          <h2 id="hs-h-dev" class="hs-sec-title">Contact the Developer</h2>
          <div class="hs-card hs-dev-card">
            <div style="flex:1 1 320px">
              <div class="hs-dev-name">Shiv Ahir</div>
              <p style="font-size:13px;color:var(--text2);line-height:1.7;margin-bottom:8px">
                Developer of the IELTS 30-Day Tracker. This tool is built as a fast, privacy-first, offline-friendly study companion for IELTS candidates. Suggestions, bug reports, and collaboration ideas are always welcome.
              </p>
              <div style="font-size:13px;color:var(--text)">Email: <a class="hs-email-link" id="hs-dev-email-link" href="mailto:${esc(DEV_EMAIL)}">${esc(DEV_EMAIL)}</a></div>
            </div>
            <div class="hs-dev-actions">
              <button type="button" class="hs-btn hs-btn-secondary" id="hs-copy-email">Copy Email</button>
              <a class="hs-btn hs-btn-primary" href="mailto:${esc(DEV_EMAIL)}?subject=${encodeURIComponent('IELTS 30-Day Tracker — Contact')}" style="text-decoration:none">Email Developer</a>
            </div>
            <div id="hs-copy-status" aria-live="polite" style="width:100%;font-size:12px;color:var(--accent)"></div>
          </div>
        </section>
      </div>
    </div>
  </div>`;
  document.body.insertAdjacentHTML('beforeend', overlayHTML);

  const overlay = $('#hs-overlay');
  const body = $('#hs-body');
  let lastTrigger = null;

  function setActiveNav(sec) {
    $$('.hs-tab').forEach(b => b.classList.toggle('on', b.dataset.hsSec === sec));
  }

  window.openHelpSupport = function (section) {
    lastTrigger = document.activeElement;
    overlay.hidden = false;
    const sec = section || 'manual';
    setActiveNav(sec);
    const target = $(`#hs-sec-${sec}`);
    if (section && target && target.scrollIntoView) {
      target.scrollIntoView({ behavior: 'auto', block: 'start' });
    } else {
      body.scrollTop = 0;
    }
    const closeBtn = $('#hs-close');
    if (closeBtn) closeBtn.focus();
  };

  function closeHelpSupport() {
    overlay.hidden = true;
    if (lastTrigger && typeof lastTrigger.focus === 'function') lastTrigger.focus();
  }

  $('#hs-close').onclick = closeHelpSupport;
  document.addEventListener('keydown', e => {
    if (overlay.hidden) return;
    if (e.key === 'Escape') { closeHelpSupport(); return; }
    if (e.key === 'Tab') {
      const focusables = $$('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])', overlay)
        .filter(el => !el.closest('[hidden]'));
      if (!focusables.length) return;
      const first = focusables[0], last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  $$('.hs-tab').forEach(btn => {
    btn.onclick = () => {
      const sec = btn.dataset.hsSec;
      setActiveNav(sec);
      const target = $(`#hs-sec-${sec}`);
      if (target && target.scrollIntoView) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
  });

  $$('[data-hs-open]').forEach(btn => {
    btn.onclick = () => window.openHelpSupport(btn.dataset.hsOpen);
  });

  // FAQ accordion behavior
  $$('.hs-faq-q').forEach(btn => {
    btn.onclick = () => {
      const expanded = btn.getAttribute('aria-expanded') === 'true';
      const panel = document.getElementById(btn.getAttribute('aria-controls'));
      btn.setAttribute('aria-expanded', String(!expanded));
      if (panel) panel.hidden = expanded;
    };
  });

  // Build mailto: feedback URL safely
  window.buildFeedbackMailto = function ({ name, email, category, subject, description }) {
    const cleanSubj = `[${category}] ${subject}`;
    const lines = [
      `Category: ${category}`,
      name ? `Name: ${name}` : null,
      email ? `Reply Email: ${email}` : null,
      '',
      'Feedback:',
      description
    ].filter(x => x !== null).join('\n');
    return `mailto:${DEV_EMAIL}?subject=${encodeURIComponent(cleanSubj)}&body=${encodeURIComponent(lines)}`;
  };

  // Feedback form submission via mailto:
  $('#hs-fb-form').onsubmit = e => {
    e.preventDefault();
    const name = $('#hs-fb-name').value.trim();
    const email = $('#hs-fb-email').value.trim();
    const category = $('#hs-fb-cat').value;
    const subject = $('#hs-fb-subj').value.trim();
    const description = $('#hs-fb-desc').value.trim();
    const status = $('#hs-fb-status');

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      status.innerHTML = `<div class="hs-msg hs-msg-err" role="alert">Please enter a valid email address or leave the email field blank.</div>`;
      $('#hs-fb-email').focus();
      return;
    }
    if (!subject) {
      status.innerHTML = `<div class="hs-msg hs-msg-err" role="alert">Please enter a subject for your feedback.</div>`;
      $('#hs-fb-subj').focus();
      return;
    }
    if (description.length < 10) {
      status.innerHTML = `<div class="hs-msg hs-msg-err" role="alert">Please write a detailed description (at least 10 characters).</div>`;
      $('#hs-fb-desc').focus();
      return;
    }

    const mailtoUrl = window.buildFeedbackMailto({ name, email, category, subject, description });
    status.innerHTML = `<div class="hs-msg hs-msg-ok" role="status">
      Opening your email client with a pre-filled draft to <strong>${esc(DEV_EMAIL)}</strong> for <strong>${esc(subject)}</strong>.
      Your feedback will be sent once you click Send in your email application.<br>
      <a class="hs-email-link" id="hs-fb-mailto-link" href="${esc(mailtoUrl)}">Click here if your email app did not open automatically</a>
    </div>`;

    try {
      const a = document.createElement('a');
      a.href = mailtoUrl;
      a.click();
    } catch (_) {}
  };

  // Copy developer email button
  $('#hs-copy-email').onclick = async () => {
    const out = $('#hs-copy-status');
    let copied = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(DEV_EMAIL);
        copied = true;
      }
    } catch (_) {}
    if (!copied) {
      try {
        const ta = document.createElement('textarea');
        ta.value = DEV_EMAIL;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        copied = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch (_) {}
    }
    out.textContent = copied
      ? `Copied ${DEV_EMAIL} to clipboard ✓`
      : `Could not auto-copy — please email ${DEV_EMAIL} directly.`;
  };
})();
