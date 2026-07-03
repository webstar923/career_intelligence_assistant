import { useMemo, useState } from "react";
import { analyzeDocuments, askQuestion } from "./api/client";
import DocumentPicker from "./components/DocumentPicker";
import FitCard from "./components/FitCard";
import QuestionAssistant from "./components/QuestionAssistant";
import RoleDetails from "./components/RoleDetails";

const SAMPLE_RESUME = `Senior Full Stack AI Engineer\n\nBuilt production React and TypeScript user interfaces backed by Python and FastAPI APIs. Delivered RAG workflows using OpenAI APIs, embeddings, PostgreSQL, Docker, AWS and CI/CD. Partnered with product and engineering stakeholders, wrote tests, and improved observability for customer-facing services.`;
const SAMPLE_AI_JOB = `Senior AI Engineer\n\nBuild reliable RAG products with Python, FastAPI, LLMs, embeddings, vector databases, AWS, Docker, testing, observability and strong communication. You will collaborate with product managers and own production services.`;
const SAMPLE_BACKEND_JOB = `Backend Platform Engineer\n\nDesign distributed backend systems using Java, Spring Boot, Kafka, Kubernetes, Terraform, PostgreSQL, CI/CD and observability. Experience with system design and stakeholder management is important.`;

function makeTextFile(contents, name) {
  return new File([contents], name, { type: "text/plain" });
}

export default function App() {
  const [resumeFiles, setResumeFiles] = useState([]);
  const [jobFiles, setJobFiles] = useState([]);
  const [analysis, setAnalysis] = useState(null);
  const [selectedJobId, setSelectedJobId] = useState(null);
  const [answer, setAnswer] = useState(null);
  const [formError, setFormError] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isAsking, setIsAsking] = useState(false);

  const selectedFit = useMemo(
    () => analysis?.fits.find((fit) => fit.job_id === selectedJobId) ?? null,
    [analysis, selectedJobId],
  );

  function useSampleDocuments() {
    setResumeFiles([makeTextFile(SAMPLE_RESUME, "sample_resume.txt")]);
    setJobFiles([
      makeTextFile(SAMPLE_AI_JOB, "sample_ai_engineer.txt"),
      makeTextFile(SAMPLE_BACKEND_JOB, "sample_backend_engineer.txt"),
    ]);
    setFormError("");
  }

  async function handleAnalyze(event) {
    event.preventDefault();
    setFormError("");
    setAnswer(null);

    if (!resumeFiles[0] || jobFiles.length === 0) {
      setFormError("Please choose one resume and at least one job posting.");
      return;
    }
    if (jobFiles.length > 8) {
      setFormError("Choose up to eight job postings.");
      return;
    }

    setIsAnalyzing(true);
    try {
      const nextAnalysis = await analyzeDocuments({
        resumeFile: resumeFiles[0],
        jobFiles,
      });
      setAnalysis(nextAnalysis);
      setSelectedJobId(nextAnalysis.jobs[0]?.id ?? null);
      requestAnimationFrame(() => {
        document.getElementById("results")?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    } catch (error) {
      setFormError(error.message || "Something went wrong while analysing the documents.");
    } finally {
      setIsAnalyzing(false);
    }
  }

  async function handleAsk(question) {
    if (!analysis?.session_id || !selectedJobId) return;
    setIsAsking(true);
    try {
      const nextAnswer = await askQuestion({
        sessionId: analysis.session_id,
        selectedJobId,
        question,
      });
      setAnswer(nextAnswer);
    } catch (error) {
      setAnswer({ answer: error.message || "Unable to answer the question.", citations: [] });
    } finally {
      setIsAsking(false);
    }
  }

  function selectJob(jobId) {
    setSelectedJobId(jobId);
    setAnswer(null);
  }

  return (
    <>
      <header className="site-header">
        <a className="brand" href="#top" aria-label="Career Intelligence Assistant home">
          <span className="brand-mark">CI</span>
          <span>Career Intelligence <small>Assistant</small></span>
        </a>
        <span className="header-pill">Grounded analysis · local-first</span>
      </header>

      <main className="page-shell" id="top">
        <section className="hero" aria-labelledby="page-title">
          <p className="eyebrow">RESUME INTELLIGENCE</p>
          <h1 id="page-title">Turn applications into a focused preparation plan.</h1>
          <p className="lede">
            Upload one resume and up to eight role descriptions. The assistant makes an explainable skill comparison,
            retrieves supporting evidence, and answers targeted preparation questions.
          </p>
        </section>

        <section className="workspace" aria-label="Career analysis workspace">
          <section className="panel upload-panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">STEP 01</p>
                <h2>Choose your documents</h2>
              </div>
              <span className="file-formats">TXT · MD · PDF · DOCX</span>
            </div>

            <form onSubmit={handleAnalyze} noValidate>
              <div className="document-grid">
                <DocumentPicker
                  id="resume-input"
                  title="Resume"
                  helper="Drop a file or browse"
                  icon="↗"
                  files={resumeFiles}
                  onFilesChange={setResumeFiles}
                />
                <DocumentPicker
                  id="jobs-input"
                  title="Job postings"
                  helper="One or more files, up to eight"
                  icon="＋"
                  multiple
                  files={jobFiles}
                  onFilesChange={setJobFiles}
                />
              </div>

              <div className="notice">
                <span aria-hidden="true">◌</span>
                <p>
                  Documents are used for this browser session only. Results are evidence-led and the fit score is a
                  skill-coverage signal, not a hiring prediction.
                </p>
              </div>

              <div className="actions-row">
                <button className="button-secondary" type="button" onClick={useSampleDocuments}>
                  Use sample documents
                </button>
                <button className="button-primary" type="submit" disabled={isAnalyzing}>
                  {isAnalyzing ? "Analysing…" : "Analyse roles →"}
                </button>
              </div>
            </form>
            {formError && <p className="form-error" role="alert">{formError}</p>}
          </section>

          {analysis && (
            <section className="results" id="results" aria-live="polite">
              <div className="section-heading">
                <div>
                  <p className="eyebrow">STEP 02</p>
                  <h2>Role fit at a glance</h2>
                </div>
                <p className="muted">{analysis.fits.length} role{analysis.fits.length === 1 ? "" : "s"} compared</p>
              </div>

              <div className="fit-grid">
                {analysis.fits.map((fit) => (
                  <FitCard
                    key={fit.job_id}
                    fit={fit}
                    isSelected={fit.job_id === selectedJobId}
                    onSelect={() => selectJob(fit.job_id)}
                  />
                ))}
              </div>

              <div className="chat-layout">
                <RoleDetails fit={selectedFit} />
                <QuestionAssistant
                  disabled={!selectedFit}
                  isLoading={isAsking}
                  answer={answer}
                  onAsk={handleAsk}
                />
              </div>
            </section>
          )}
        </section>
      </main>

      <footer>Career Intelligence Assistant · React frontend, FastAPI backend, evidence-led answers</footer>
    </>
  );
}
