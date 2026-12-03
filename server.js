// CV website + chatbot server (Node.js / Express)
// Render runs this with "npm start". Locally: "npm run dev" (reads .env).

const express = require("express");
const path = require("path");
const cv = require("./cv.json");

const app = express();
const PORT = process.env.PORT || 3000; // Render gives us PORT automatically

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// The frontend reads the CV from here, so cv.json is the only file you edit.
app.get("/api/cv", (req, res) => res.json(cv));

// Health check (handy for Render)
app.get("/health", (req, res) => res.send("ok"));

// ---------- Chatbot ----------

const SYSTEM_PROMPT = `You are a friendly assistant on ${cv.name}'s CV website.
Answer visitors' questions about ${cv.name} using ONLY the CV data below.
If the answer is not in the CV, say you don't know and suggest contacting ${cv.name}.
Keep answers short (1-3 sentences). Reply in the same language the visitor uses.

CV DATA (JSON):
${JSON.stringify(cv, null, 2)}`;

async function askGemini(message) {
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  const r = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": process.env.GEMINI_API_KEY,
    },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents: [{ role: "user", parts: [{ text: message }] }],
    }),
  });
  if (!r.ok) throw new Error(`Gemini ${r.status}: ${await r.text()}`);
  const data = await r.json();
  return data.candidates?.[0]?.content?.parts?.map((p) => p.text).join("") || "";
}

async function askOpenAI(message) {
  const r = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: message },
      ],
    }),
  });
  if (!r.ok) throw new Error(`OpenAI ${r.status}: ${await r.text()}`);
  const data = await r.json();
  return data.choices?.[0]?.message?.content || "";
}

// Simple keyword answers: used when there is no API key or the AI call fails,
// so the chatbot never breaks.
function ruleBasedAnswer(message) {
  const q = message.toLowerCase();
  const has = (...words) => words.some((w) => q.includes(w));

  if (has("skill", "beceri", "yetenek", "know", "biliyor", "technolog", "teknoloji"))
    return `${cv.name}'s skills: ${cv.skills.join(", ")}.`;
  if (has("project", "proje"))
    return cv.projects.map((p) => `${p.name}: ${p.description}`).join(" ");
  if (has("educat", "school", "universit", "eğitim", "okul", "üniversite", "study", "okuyor"))
    return cv.education.map((e) => `${e.degree} at ${e.school} (${e.years}).`).join(" ");
  if (has("language", "dil", "english", "ingilizce"))
    return `Languages: ${cv.languages.join(", ")}.`;
  if (has("hobby", "hobi", "interest", "ilgi", "free time", "dalış", "diving"))
    return `Interests: ${cv.interests.join(", ")}.`;
  if (has("contact", "iletişim", "email", "e-posta", "mail", "github", "linkedin", "reach", "ulaş"))
    return `You can reach ${cv.name} via GitHub: ${cv.contact.github}` +
      (cv.contact.email ? ` or email: ${cv.contact.email}` : "") + ".";
  if (has("who", "kim", "about", "hakkında", "yourself", "kendin"))
    return cv.summary;
  if (/\b(hello|hi|hey|merhaba|selam)\b/.test(q))
    return `Hi! Ask me anything about ${cv.name}: skills, projects, education, languages or interests.`;
  return `I'm not sure about that. Try asking about ${cv.name}'s skills, projects, education, languages or interests.`;
}

app.post("/api/chat", async (req, res) => {
  const message = String(req.body?.message || "").trim().slice(0, 1000);
  if (!message) return res.status(400).json({ error: "Message is required" });

  try {
    let reply = "";
    if (process.env.GEMINI_API_KEY) reply = await askGemini(message);
    else if (process.env.OPENAI_API_KEY) reply = await askOpenAI(message);
    res.json({ reply: reply || ruleBasedAnswer(message) });
  } catch (err) {
    console.error("AI error, using fallback:", err.message);
    res.json({ reply: ruleBasedAnswer(message) });
  }
});

app.listen(PORT, () => {
  const mode = process.env.GEMINI_API_KEY ? "Gemini" : process.env.OPENAI_API_KEY ? "OpenAI" : "rule-based (no API key)";
  console.log(`Server running on http://localhost:${PORT} | chatbot: ${mode}`);
});
