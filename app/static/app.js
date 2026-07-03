const state = {
  sessionId: null,
  result: null,
  selectedJobId: null,
  sampleFiles: null,
};

const $ = (selector) => document.querySelector(selector);
const resumeInput = $("#resume-input");
const jobsInput = $("#jobs-input");
const resumeName = $("#resume-name");
const jobsName = $("#jobs-name");
const form = $("#analysis-form");
const formError = $("#form-error");
const analyzeButton = $("#analyze-button");
const fitGrid = $("#fit-grid");
const results = $("#results");
const selectedTitle = $("#selected-role-title");
const selectedDetails = $("#selected-role-details");
const questionInput = $("#question-input");
const answerCard = $("#answer-card");

function fileListLabel(files, empty) {
  if (!files || files.length === 0) return empty;
  if (files.length === 1) return files[0].name;
  return `${files.length} files selected`;
}

resumeInput.addEventListener("change", () => {
  resumeName.textContent = fileListLabel(resumeInput.files, "No file selected");
});
jobsInput.addEventListener("change", () => {
  jobsName.textContent = fileListLabel(jobsInput.files, "No files selected");
});

for (const [zone, input] of [["#resume-drop-zone", resumeInput], ["#jobs-drop-zone", jobsInput]]) {
  const element = $(zone);
  ["dragenter", "dragover"].forEach((eventName) => element.addEventListener(eventName, (event) => {
    event.preventDefault();
    element.classList.add("dragging");
  }));
  ["dragleave", "drop"].forEach((eventName) => element.addEventListener(eventName, (event) => {
    event.preventDefault();
    element.classList.remove("dragging");
  }));
  element.addEventListener("drop", (event) => {
    if (!event.dataTransfer.files.length) return;
    input.files = event.dataTransfer.files;
    input.dispatchEvent(new Event("change"));
  });
}

$("#sample-button").addEventListener("click", () => {
  const resume = new File([`Senior Full Stack AI Engineer\n\nBuilt production React and TypeScript user interfaces backed by Python and FastAPI APIs. Delivered RAG workflows using OpenAI APIs, embeddings, PostgreSQL, Docker, AWS and CI/CD. Partnered with product and engineering stakeholders, wrote tests, and improved observability for customer-facing services.`], "sample_resume.txt", { type: "text/plain" });
  const jobOne = new File([`Senior AI Engineer\n\nBuild reliable RAG products with Python, FastAPI, LLMs, embeddings, vector databases, AWS, Docker, testing, observability and strong communication. You will collaborate with product managers and own production services.`], "sample_ai_engineer.txt", { type: "text/plain" });
  const jobTwo = new File([`Backend Platform Engineer\n\nDesign distributed backend systems using Java, Spring Boot, Kafka, Kubernetes, Terraform, PostgreSQL, CI/CD and observability. Experience with system design and stakeholder management is important.`], "sample_backend_engineer.txt", { type: "text/plain" });

  const resumeTransfer = new DataTransfer();
  resumeTransfer.items.add(resume);
  resumeInput.files = resumeTransfer.files;
  const jobsTransfer = new DataTransfer();
  jobsTransfer.items.add(jobOne);
  jobsTransfer.items.add(jobTwo);
  jobsInput.files = jobsTransfer.files;
  resumeInput.dispatchEvent(new Event("change"));
  jobsInput.dispatchEvent(new Event("change"));
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearError();
  if (!resumeInput.files.length || !jobsInput.files.length) {
    showError("Please choose one resume and at least one job posting.");
    return;
  }
  if (jobsInput.files.length > 8) {
    showError("Choose up to eight job postings.");
    return;
  }

  setLoading(analyzeButton, true, "Analysing…");
  const payload = new FormData();
  payload.append("resume", resumeInput.files[0]);
  [...jobsInput.files].forEach((file) => payload.append("jobs", file));

  try {
    const response = await fetch("/api/analyze", { method: "POST", body: payload });
    const body = await response.json();
    if (!response.ok) throw new Error(body.detail || "Unable to analyse the documents.");
    state.sessionId = body.session_id;
    state.result = body;
    state.selectedJobId = body.jobs[0].id;
    renderResults();
    results.hidden = false;
    results.scrollIntoView({ behavior: "smooth", block: "start" });
  } catch (error) {
    showError(error.message || "Something went wrong while analysing the documents.");
  } finally {
    setLoading(analyzeButton, false, "Analyse roles");
  }
});

function renderResults() {
  const fits = state.result.fits;
  $("#role-count").textContent = `${fits.length} role${fits.length === 1 ? "" : "s"} compared`;
  fitGrid.innerHTML = fits.map((fit) => `
    <button class="fit-card ${fit.job_id === state.selectedJobId ? "selected" : ""}" data-job-id="${escapeHtml(fit.job_id)}">
      <div class="fit-card-top">
        <h3>${escapeHtml(fit.title)}</h3>
        <span class="score-ring">${fit.score}%</span>
      </div>
      <p>${escapeHtml(fit.summary)}</p>
      <div class="tag-row">${renderTags(fit.matched_skills, "match")}</div>
      <div class="tag-row">${renderTags(fit.missing_skills, "gap")}</div>
    </button>`).join("");

  document.querySelectorAll(".fit-card").forEach((card) => card.addEventListener("click", () => {
    state.selectedJobId = card.dataset.jobId;
    answerCard.hidden = true;
    renderResults();
  }));
  renderSelectedRole();
}

function renderTags(skills, type) {
  if (!skills.length) return "";
  const first = skills.slice(0, 4);
  const extra = skills.length - first.length;
  return first.map((skill) => `<span class="tag ${type === "gap" ? "gap" : ""}">${escapeHtml(skill)}</span>`).join("") +
    (extra > 0 ? `<span class="tag more-tag">+${extra} more</span>` : "");
}

function renderSelectedRole() {
  const fit = state.result.fits.find((item) => item.job_id === state.selectedJobId);
  selectedTitle.textContent = fit.title;
  selectedDetails.innerHTML = `
    <div class="detail-block"><strong>Recognised strengths</strong><p>${escapeHtml(fit.matched_skills.join(", ") || "No matching taxonomy skills detected.")}</p></div>
    <div class="detail-block"><strong>Potential gaps</strong><p>${escapeHtml(fit.missing_skills.join(", ") || "No obvious taxonomy gaps detected.")}</p></div>`;
}

document.querySelectorAll(".prompt-list button").forEach((button) => {
  button.addEventListener("click", () => {
    questionInput.value = button.dataset.prompt;
    questionInput.focus();
  });
});

$("#question-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const question = questionInput.value.trim();
  if (!question || !state.sessionId) return;
  const askButton = $("#ask-button");
  setLoading(askButton, true, "Thinking…");
  try {
    const response = await fetch("/api/question", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ session_id: state.sessionId, question, selected_job_id: state.selectedJobId }),
    });
    const body = await response.json();
    if (!response.ok) throw new Error(body.detail || "Unable to answer that question.");
    renderAnswer(body);
  } catch (error) {
    answerCard.hidden = false;
    answerCard.innerHTML = `<p class="form-error">${escapeHtml(error.message || "Unable to answer the question.")}</p>`;
  } finally {
    setLoading(askButton, false, "Ask assistant →");
  }
});

function renderAnswer(response) {
  const answer = escapeHtml(response.answer).replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
  const citations = response.citations.map((citation) => `
    <div class="citation">
      <strong>${escapeHtml(citation.source_label)} · excerpt ${citation.chunk_index}</strong>
      <span>${escapeHtml(citation.excerpt)}</span>
    </div>`).join("");
  answerCard.hidden = false;
  answerCard.innerHTML = `<p>${answer}</p>${citations ? `<div class="citations-title">SOURCE EVIDENCE</div>${citations}` : ""}`;
}

function setLoading(button, loading, text) {
  button.disabled = loading;
  button.innerHTML = loading ? `<span>${text}</span>` : `<span>${text}</span>`;
}
function showError(message) { formError.textContent = message; formError.hidden = false; }
function clearError() { formError.hidden = true; formError.textContent = ""; }
function escapeHtml(value) {
  return String(value).replace(/[&<>'"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#039;", '"': "&quot;" }[char]));
}
