# MiMo Review

![MiMo API](https://img.shields.io/badge/MiMo-API-FF6900?style=for-the-badge)
![Vanilla JS](https://img.shields.io/badge/Vanilla-JS-F7DF1E?style=for-the-badge&logo=javascript&logoColor=000)
![License MIT](https://img.shields.io/badge/License-MIT-00d4aa?style=for-the-badge)

**MiMo Review** is a production-quality, single-page AI code review dashboard powered by Xiaomi MiMo's OpenAI-compatible API. Paste code, choose a language, and receive an executive-grade review with a score, severity breakdown, quality metrics, expandable issues, suggested fixes, review history, and a markdown AI summary.

## Screenshot Placeholders

> Add final screenshots after deployment.

- `screenshots/dashboard.png` — full desktop dashboard
- `screenshots/mobile.png` — responsive mobile layout
- `screenshots/settings.png` — MiMo settings modal

## Features

- **AI code review workflow:** code input → MiMo analysis → structured dashboard
- **Dark glassmorphism UI:** VS Code / GitHub Dark inspired with MiMo orange `#FF6900`
- **Syntax highlighted editor:** line numbers plus Highlight.js preview layer
- **Language selector:** JavaScript, Python, TypeScript, Rust, Go, Java, C++, HTML, CSS
- **Streaming MiMo integration:** consumes OpenAI-compatible Server-Sent Events
- **Structured JSON parsing:** score, metrics, issues, severity, line references, fixes, summary
- **Quality radar chart:** Chart.js metrics for readability, maintainability, performance, security, and best practices
- **Expandable issue cards:** severity color, line number, description, and collapsible suggested fix
- **Review history:** last 10 reviews stored in `localStorage`
- **Settings modal:** API key, model selection, and review depth
- **Responsive design:** optimized for desktop and mobile
- **Graceful offline demo mode:** local heuristic review renders if the API is unavailable, while clearly labeling the state

## Tech Stack

- HTML5
- CSS3
- Vanilla JavaScript
- Xiaomi MiMo API
- Highlight.js via CDN
- Marked.js via CDN
- Chart.js via CDN
- Browser `localStorage`

## Tools & Models

- Tool: Hermes Agent  
  Purpose: Project creation, implementation, documentation

- Model/API: Xiaomi MiMo `mimo-v2.5-pro`  
  Purpose: Deep AI-powered code review

- Model/API: Xiaomi MiMo `mimo-v2.5`  
  Purpose: Faster review option

- Library: Highlight.js 11.9.0  
  Purpose: Code syntax highlighting

- Library: Marked.js  
  Purpose: Markdown summary rendering

- Library: Chart.js  
  Purpose: Quality metrics visualization

## Getting Started

Because MiMo Review is a no-build single-page app, it can run from any static server.

```bash
cd /home/termius/projects/mimo-review
python3 -m http.server 8080
```

Open:

```text
http://localhost:8080
```

You can also deploy the folder to any static hosting provider.

## MiMo API Configuration

1. Open the app.
2. Click the settings gear in the top bar.
3. Paste your MiMo API key.
4. Choose a model:
   - `mimo-v2.5-pro` for deeper, higher-quality reviews
   - `mimo-v2.5` for faster reviews
5. Choose review depth:
   - **Quick:** highest-impact findings only
   - **Standard:** balanced production review
   - **Deep:** rigorous senior-engineer review
6. Save settings and click **Review Code**.

The API key is stored only in the browser's `localStorage` and sent directly to:

```text
https://token-plan-sgp.xiaomimimo.com/v1/chat/completions
```

## MiMo Response Contract

The app prompts MiMo to return valid JSON:

```json
{
  "score": 82,
  "metrics": {
    "readability": 8,
    "maintainability": 7,
    "performance": 8,
    "security": 6,
    "bestPractices": 8
  },
  "issues": [
    {
      "severity": "warning",
      "line": 12,
      "message": "Potential off-by-one loop boundary.",
      "fix": "Use i < items.length or iterate directly over items."
    }
  ],
  "summary": "Markdown-formatted overall assessment."
}
```

## How It Was Built

MiMo Review was built with a Hermes Agent + MiMo workflow:

1. **Product framing:** Hermes Agent translated the requirement into a dashboard-first AI review experience rather than a chat interface.
2. **Interface design:** The app uses a split-pane layout, glass cards, orange MiMo accent lighting, score visualization, quality metrics, and progressive reveal animations.
3. **MiMo integration:** The client sends an OpenAI-compatible streaming chat completion request to Xiaomi MiMo and parses the streamed JSON content.
4. **Structured dashboard rendering:** The response is transformed into score cards, severity counters, radar chart metrics, expandable issue cards, and markdown summary output.
5. **Persistence:** Settings and the last 10 reviews are stored locally for fast iteration during code review sessions.
6. **Documentation:** This README documents setup, API usage, response schema, workflow, and deployment.

## Project Structure

```text
mimo-review/
├── index.html   # Application markup and CDN imports
├── styles.css   # Dark responsive dashboard styling
├── app.js       # Editor, MiMo API streaming, rendering, history, settings
└── README.md    # Project documentation
```

## Security Notes

- The app is client-only, so API keys are visible to the browser runtime. For team or public deployments, place a small backend proxy in front of the MiMo API.
- The code review output is rendered with Markdown. Avoid pasting untrusted HTML summaries from non-MiMo sources.
- Review history is stored locally and may include pasted source code. Clear browser storage if using a shared machine.

## License

MIT License. See below:

```text
Copyright (c) 2026 MiMo Review contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
