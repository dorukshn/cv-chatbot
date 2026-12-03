# CV Website with AI Chatbot

MIS 233 – Render Based DevOps Assignment.

A Node.js / Express app that shows my CV and has a chatbot that answers questions about it.
The chatbot uses Google Gemini when `GEMINI_API_KEY` is set (or OpenAI with `OPENAI_API_KEY`),
and falls back to simple keyword answers if no key is available.

## Run locally

```bash
npm install
cp .env.example .env   # then paste your API key into .env
npm run dev
```

Open http://localhost:3000

## Deploy on Render

- New → Web Service → connect this GitHub repo
- Build command: `npm install`
- Start command: `npm start`
- Environment variable: `GEMINI_API_KEY`

## Edit the CV

All CV content is in `cv.json`. The page and the chatbot both read from it.
