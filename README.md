# 📝 Assignment Feedback Generator

A full-stack MERN application that uses LLM APIs to assess student submissions against rubric criteria (HD / D / C / P / Fail grading scale) and generates downloadable feedback reports.

---

## Features

- **Upload rubric + student answer** — supports PDF, DOCX, and plain text
- **AI-powered assessment** — evaluates each criterion with grade, marks, feedback, strengths, and improvement actions
- **Multi-provider LLM** — Google Gemini (free), Groq (free), OpenRouter (free), or Anthropic Claude
- **Automatic mark totalling** — pre-save hooks compute total marks, percentage, and overall grade
- **Downloadable DOCX feedback report** — professional Word document with grade table and detailed feedback
- **Assessment history** — all past assessments stored in MongoDB
- **Configurable** — variable rubric criteria, adjustable total marks (default 20)

---

## Architecture

```
┌──────────────┐     ┌──────────────────┐     ┌──────────────┐
│  React App   │────▶│  Express API     │────▶│  LLM API     │
│  (Port 3000) │◀────│  (Port 5000)     │◀────│  (Gemini /   │
│              │     │                  │     │   Claude)    │
│  - Upload    │     │  - File extract  │     └──────────────┘
│  - Results   │     │  - LLM call      │
│  - History   │     │  - JSON parse    │     ┌──────────────┐
│  - Download  │     │  - Mark totals   │────▶│  MongoDB     │
└──────────────┘     │  - DOCX report   │◀────│              │
                     └──────────────────┘     └──────────────┘
```

### Data Pipeline

```
① Upload rubric + student answer (PDF/DOCX/TXT)
② File text extraction (mammoth for DOCX, pdf-parse for PDF)
③ LLM API call with structured prompt → returns JSON
④ JSON parsing + validation + sanitization
⑤ Pre-save hook: compute total_awarded, percentage, overall_grade
⑥ Store in MongoDB
⑦ Display results with charts in React
⑧ Generate downloadable DOCX feedback report
```

### LLM JSON Output Structure

The LLM returns structured JSON that gets parsed and stored:

```json
{
  "criterion_scores": [
    {
      "criterion_name": "Network Architecture Design",
      "criterion_number": 1,
      "max_marks": 5,
      "awarded_grade": "D",
      "awarded_marks": 3.8,
      "feedback": "Strong three-tier design with good VLAN segmentation...",
      "strengths": ["Clear spine-leaf topology", "Good redundancy planning"],
      "improvements": ["Add QoS policies", "Detail wireless integration"]
    }
  ],
  "overall_comment": "Comprehensive summary of performance..."
}
```

### Follow-up Processing (Post-LLM)

After receiving the LLM JSON response:
1. **JSON Parsing** — strips markdown fences, extracts JSON, validates structure
2. **Sanitization** — ensures grades are valid enums, marks don't exceed max, arrays are proper types
3. **Mark Totalling** — Mongoose pre-save hook sums `awarded_marks` across all criteria
4. **Percentage Calculation** — `(total_awarded / total_marks) * 100`
5. **Grade Derivation** — maps percentage to HD/D/C/P/F scale
6. **DOCX Report Generation** — creates formatted Word document with grades table, strengths, improvements

---

## Quick Start

### Prerequisites

- **Node.js** ≥ 18
- **MongoDB** (local or Atlas)
- A **free LLM API key** (see below)

### Setup (3 minutes)

```bash
# 1. Unzip and enter project
unzip feedback-generator.zip
cd feedback-generator

# 2. Install dependencies
npm run install:all

# 3. Configure environment
cp server/.env.example server/.env
# Edit server/.env — add your API key (see "LLM Provider Setup" below)

# 4. Start development servers
npm run dev
```

Open **http://localhost:3000**

### LLM Provider Setup

#### Option 1: Google Gemini (FREE — Recommended)

1. Go to [aistudio.google.com/apikey](https://aistudio.google.com/apikey)
2. Sign in with any Google account
3. Click "Create API Key" — no credit card required
4. Paste in `server/.env`:
   ```
   LLM_PROVIDER=gemini
   GEMINI_API_KEY=AIzaSy...your-key
   ```

#### Option 2: Groq (FREE)

1. Go to [console.groq.com](https://console.groq.com)
2. Sign up, get API key
3. Paste in `server/.env`:
   ```
   LLM_PROVIDER=groq
   GROQ_API_KEY=gsk_...your-key
   ```

#### Option 3: OpenRouter (FREE models)

1. Go to [openrouter.ai/keys](https://openrouter.ai/keys)
2. Sign up, create key
3. Paste in `server/.env`:
   ```
   LLM_PROVIDER=openrouter
   OPENROUTER_API_KEY=sk-or-...your-key
   ```

#### Option 4: Anthropic Claude (Paid — best quality)

1. Go to [console.anthropic.com](https://console.anthropic.com)
2. Create account, add billing, generate key
3. Paste in `server/.env`:
   ```
   LLM_PROVIDER=anthropic
   ANTHROPIC_API_KEY=sk-ant-...your-key
   ```

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/assess` | Submit rubric + answer (multipart) → 202 + assessmentId |
| GET | `/api/assess` | List all assessments |
| GET | `/api/assess/:id` | Get assessment by ID (polling for status) |
| GET | `/api/assess/:id/report` | Download DOCX feedback report |
| DELETE | `/api/assess/:id` | Delete an assessment |
| GET | `/api/health` | Health check |

---

## Project Structure

```
feedback-generator/
├── package.json                    # Root scripts (dev, install:all)
├── .gitignore
├── README.md
├── data/
│   ├── sample_rubric.txt           # Test rubric (5 criteria, 20 marks)
│   └── sample_student_answer.txt   # Test student submission
├── server/
│   ├── package.json
│   ├── server.js                   # Express entry point
│   ├── .env.example                # Environment template
│   ├── config/
│   │   └── db.js                   # MongoDB connection
│   ├── models/
│   │   └── Assessment.js           # Mongoose schema + pre-save hooks
│   ├── routes/
│   │   └── api.js                  # API route definitions
│   ├── controllers/
│   │   └── assessmentController.js # Business logic
│   ├── middleware/
│   │   └── upload.js               # Multer file upload config
│   └── utils/
│       ├── llmService.js           # Multi-provider LLM integration
│       ├── fileExtractor.js        # PDF/DOCX text extraction
│       └── reportGenerator.js      # DOCX feedback report builder
└── client/
    ├── package.json
    ├── public/
    │   └── index.html
    └── src/
        ├── index.js
        ├── index.css               # Global styles
        ├── App.js                  # React Router
        ├── utils/
        │   └── api.js              # Axios + polling helper
        └── pages/
            ├── UploadPage.js       # File upload + metadata form
            ├── ResultsPage.js      # Scores, charts, download
            └── HistoryPage.js      # Past assessments list
```

---

## Testing with Sample Data

Sample files are included in the `data/` folder:

1. Start the app: `npm run dev`
2. Open http://localhost:3000
3. Fill in: Student Name = "Alex Johnson", Unit = "ICT301", Assessment = "Network Design", Total Marks = 20
4. Upload `data/sample_rubric.txt` as rubric
5. Upload `data/sample_student_answer.txt` as student answer
6. Click "Generate Feedback"
7. View results with per-criterion grades, bar chart, strengths/improvements
8. Download the DOCX feedback report

---

## Key Technical Points

### Rubric Flexibility
The rubric criteria names and count are **not hardcoded**. The LLM reads whatever rubric you provide and extracts criteria dynamically. Whether your rubric has 3 criteria or 10, and whatever the criterion names are, the system adapts.

### Grade Scale (HD/D/C/P/F)
The grade scale is embedded in the LLM prompt:
- **HD** (High Distinction): 85-100% of criterion marks
- **D** (Distinction): 75-84%
- **C** (Credit): 65-74%
- **P** (Pass): 50-64%
- **F** (Fail): 0-49%

### Pre-Save Hooks
The Mongoose schema uses a pre-save hook to automatically compute:
- `total_awarded` — sum of all criterion marks
- `percentage` — (total / total_marks) × 100
- `overall_grade` — derived from percentage using the grade scale

### Async Processing Pattern
- POST returns `202 Accepted` with an `assessmentId` immediately
- Frontend polls `GET /api/assess/:id` every 2 seconds
- Backend runs LLM analysis asynchronously, updates status on completion/failure

### DOCX Report
The downloadable feedback report includes:
- Assessment summary table with criterion grades, marks, and feedback
- Color-coded grade cells (green for HD/D, blue for C, orange for P, red for F)
- Overall totals row with percentage
- Detailed strengths and improvement sections per criterion
- Overall comment section

---

## GitHub Copilot / AI Tool Usage (for interview)

This project demonstrates practical use of AI at two levels:

1. **Product Level** — LLM API integration for automated assessment feedback
   - Structured prompt engineering for consistent JSON output
   - Multi-provider support with unified interface
   - JSON parsing with fallback strategies
   - Response validation and sanitization

2. **Development Level** — AI-assisted coding workflow
   - Architecture planning and code generation
   - Prompt iteration for reliable structured output
   - Debugging API integration issues

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| `GEMINI_API_KEY not set` | Add key to `server/.env` |
| `MongoDB connection error` | Start MongoDB: `brew services start mongodb-community` or `sudo systemctl start mongod` |
| `CORS error in browser` | Ensure server runs on port 5000 and client on 3000 |
| `PDF extraction failed` | Ensure PDF contains text (not scanned images) |
| `LLM returned invalid JSON` | Try a different model or re-run — parsing has fallback regex |

---

## License

MIT — Built for educational demonstration purposes.
