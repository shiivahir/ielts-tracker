# IELTS Tracker &#

## 30-Day Master Plan for IELTS

A lightweight, offline-capable IELTS preparation platform built with **Vanilla HTML, CSS, and JavaScript**. It combines a structured 30-day study plan, offline practice tests, mock examinations, and optional AI-powered evaluation — without frameworks, build tools, or runtime dependencies.

**Developer:** Shiv Ahir
**Contact:** [shiivahir@gmail.com](mailto\:shiivahir@gmail.com)
**License:** MIT

---

## ✨ Features

### 1. 30-Day Study Tracker

*Powered by `app.js`*

A structured preparation roadmap divided into four phases:

- Foundation
- Skills Building
- Full Tests
- Final Polish

**Tracking capabilities:**

- Daily score tracking for Writing Task 1, Writing Task 2, Writing Overall, Listening, Reading, and Estimated Overall Band.
- Band validation in 0.5 increments, from 0 to 9.
- Individual skill assessments: Weak, OK, and Strong.
- Daily reflection notes.
- Interactive progress bar and overall band progress chart.
- 30-day performance review table.
- One-click CSV export with safe data escaping.
- Persistent progress storage using browser `localStorage`.

### 2. Offline Test Lab

*Powered by `offline-lab.js` and `practice.js`*

⚠️Works without an API key

Access the full-screen practice environment through **Offline Lab** in the top navigation.

**✍️ Writing**

- 50 IELTS Academic Task 1 prompts with inline data tables.
- 50 Task 2 prompts with four-step model plans.
- Countdown timer and live word counter.
- Structural self-check.
- Four-criterion rubric-based self-assessment:
  - Task Achievement / Task Response (TA/TR)
  - Coherence and Cohesion (CC)
  - Lexical Resource (LR)
  - Grammatical Range and Accuracy (GRA)

**📖 Reading**

- 60 academic passages.
- Six True / False / Not Given questions per passage.
- Interactive answer selection.
- Instant local grading with explanations.
- IELTS band estimation using the configured conversion table.

**🎧 Listening**

- Eight practice sections across two sets.
- Transcript-based gap-fill exercises.
- Hints and local answer checking.
- YouTube links for additional listening practice.

**🎙️ Speaking**

- 50 topic sets for each of the three speaking parts.
- Part 1: Introduction and interview.
- Part 2: Cue cards with preparation and speaking timers.
- Part 3: Discussion questions and useful hedging phrases.
- Model answers with show/hide controls.

**📋 Full Mock Examinations**

Three curated mock examinations:

- Mock Exam 1
- Mock Exam 2
- Mock Exam 3

Each mock includes:

- Three Reading passages with approximately 39–40 questions.
- Four-section Listening gap-fill practice.
- Writing Task 1 and Task 2.
- Speaking Parts 1, 2, and 3.
- Section timers and an end-of-exam summary report.

*Note: Offline Writing and Speaking activities include self-assessment components. The mock report does not represent a complete examiner-validated IELTS overall score.*

### 3. AI Practice Lab

*Powered by `ai-lab.js`*

Access the AI Practice Lab through the floating button at the bottom-right of the application.

**Demo Mode**

- Practice without an API key.
- Works without an internet connection.
- Provides sample feedback for exploring the interface.

**Bring Your Own Key (BYOK)**

Supported AI providers:

- Anthropic Claude
- Google Gemini
- xAI Grok

API keys are stored in browser `sessionStorage` and are cleared when the browser tab session ends.

**AI-powered features:**

- IELTS Writing prompt generation.
- Writing evaluation against four IELTS assessment criteria.
- Ability to transfer evaluated scores into the 30-day tracker.
- AI-generated Reading practice.
- Academic vocabulary bank with 50 words.
- Personal vocabulary flashcards.
- YouTube listening resources and embeds.
- Built-in AI Lab self-tests.

*AI-generated band scores are estimates and should not be treated as official IELTS results.*

---

## 🛠️ Technology Stack

| Technology         | Purpose                            |
| ------------------ | ---------------------------------- |
| HTML5              | Application structure              |
| CSS3               | Styling and responsive layout      |
| Vanilla JavaScript | Application logic and interactions |
| LocalStorage       | Persistent study progress          |
| SessionStorage     | Temporary AI API key storage       |
| JSDOM              | Automated development testing      |
| External AI APIs   | Optional AI evaluation             |

**Architecture:** Client-side single-page application (SPA).

- No frontend framework.
- No build step.
- Zero runtime dependencies.
- Static hosting compatible.

---

## 📁 Project Structure

```text
ielts-tracker-v2/
├── index.html       # Main HTML application shell
├── style.css        # Layout, styling and responsive design
├── app.js           # Tracker, charts, persistence and CSV export
├── practice.js      # Offline IELTS practice datasets
├── offline-lab.js   # Offline practice and mock exam engine
├── ai-lab.js        # AI integration and vocabulary tools
├── verify.js        # Automated JSDOM test suite
├── package.json     # Project metadata and test scripts
├── .gitignore       # Git exclusion rules
├── LICENSE          # MIT License
└── README.md        # Project documentation
```

---

## 🚀 Getting Started

### Prerequisites

- A modern web browser.
- Python 3 or Node.js (for a local development server).
- An AI API key only if you want to use live AI evaluation.
- Or visit https://ielts-tracker-wheat.vercel.app

### Option A: Python

Python is commonly available on macOS and Linux.

```bash
cd ielts-tracker-v2
python3 -m http.server 8000
```

Open:

```text
http://localhost:8000
```

### Option B: Node.js

```bash
cd ielts-tracker-v2
npm start
```

Open:

```text
http://localhost:8000
```

### Option C: VS Code Live Server

1. Open the project folder in VS Code.
2. Install the Live Server extension if needed.
3. Right-click `index.html`.
4. Select **Open with Live Server**.

---

## 🧪 Automated Testing

Automated tests are intended for development and verification.

Install development dependencies:

```bash
npm install
```

Run the test suite:

```bash
npm test
```

The application itself does not require `npm install` to run as a static website.

---

## 🔐 Privacy and Data Handling

- Study progress is stored in the browser's local storage.
- AI API keys are stored temporarily in session storage.
- Live AI features send relevant prompts and user-provided content to the selected AI provider.
- Offline practice and local grading do not require AI API calls.
- Clearing browser data may permanently remove locally stored progress.

Users should avoid submitting sensitive personal information to external AI providers.

---

## 📄 License

This project is licensed under the **MIT License**.

You are free to use, modify, distribute, and adapt the software subject to the terms of the license.

See the [LICENSE](LICENSE) file for details.

---

## 👨‍💻 Developer

**Shiv Ahir**

BTech Information Technology Student | Developer of IELTS Tracker

For suggestions, bug reports, feedback, or collaboration:

📧 [**shiivahir@gmail.com**](mailto\:shiivahir@gmail.com)

---

*Built to make structured IELTS preparation more accessible, practical, and affordable.*
