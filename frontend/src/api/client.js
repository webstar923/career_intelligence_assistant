const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";

async function parseResponse(response) {
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(body.detail || "The server could not complete the request.");
  }
  return body;
}

export async function analyzeDocuments({ resumeFile, jobFiles }) {
  const formData = new FormData();
  formData.append("resume", resumeFile);
  jobFiles.forEach((file) => formData.append("jobs", file));

  const response = await fetch(`${API_BASE_URL}/api/analyze`, {
    method: "POST",
    body: formData,
  });
  return parseResponse(response);
}

export async function askQuestion({ sessionId, selectedJobId, question }) {
  const response = await fetch(`${API_BASE_URL}/api/question`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      session_id: sessionId,
      selected_job_id: selectedJobId,
      question,
    }),
  });
  return parseResponse(response);
}
