// Frontend: fills the CV from /api/cv and runs the chat widget.

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

async function loadCV() {
  const cv = await (await fetch("/api/cv")).json();
  document.title = `${cv.name} – CV`;
  $("avatar").textContent = cv.name.charAt(0);
  $("name").textContent = cv.name;
  $("title").textContent = cv.title;

  const links = [cv.location];
  if (cv.contact.email) links.push(`<a href="mailto:${esc(cv.contact.email)}">${esc(cv.contact.email)}</a>`);
  if (cv.contact.github) links.push(`<a href="${esc(cv.contact.github)}" target="_blank">GitHub</a>`);
  if (cv.contact.linkedin) links.push(`<a href="${esc(cv.contact.linkedin)}" target="_blank">LinkedIn</a>`);
  $("meta").innerHTML = links.join(" · ");

  $("summary").textContent = cv.summary;
  $("education").innerHTML = cv.education.map((e) => `
    <div class="item">
      <h3>${esc(e.school)}</h3>
      <div class="sub">${esc(e.degree)} · ${esc(e.years)}</div>
      <p>${esc(e.details)}</p>
    </div>`).join("");
  $("skills").innerHTML = cv.skills.map((s) => `<li>${esc(s)}</li>`).join("");
  $("projects").innerHTML = cv.projects.map((p) => `
    <div class="item"><h3>${esc(p.name)}</h3><p>${esc(p.description)}</p></div>`).join("");
  $("languages").innerHTML = cv.languages.map((l) => `<li>${esc(l)}</li>`).join("");
  $("interests").innerHTML = cv.interests.map((i) => `<li>${esc(i)}</li>`).join("");
}

// ----- Chat -----
const chat = $("chat");
const body = $("chatBody");

function addMsg(text, who) {
  const div = document.createElement("div");
  div.className = `msg ${who}`;
  div.textContent = text;
  body.appendChild(div);
  body.scrollTop = body.scrollHeight;
  return div;
}

$("chatToggle").onclick = () => {
  chat.hidden = !chat.hidden;
  if (!chat.hidden && !body.children.length) addMsg("Hi! Ask me anything about this CV 👋", "bot");
  if (!chat.hidden) $("chatInput").focus();
};
$("chatClose").onclick = () => (chat.hidden = true);

$("chatForm").onsubmit = async (e) => {
  e.preventDefault();
  const input = $("chatInput");
  const message = input.value.trim();
  if (!message) return;
  input.value = "";
  addMsg(message, "user");
  const thinking = addMsg("…", "bot");
  try {
    const r = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message }),
    });
    const data = await r.json();
    thinking.textContent = data.reply || data.error || "Something went wrong.";
  } catch {
    thinking.textContent = "Connection error, please try again.";
  }
};

loadCV();
