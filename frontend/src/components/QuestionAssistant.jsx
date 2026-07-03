import { useState } from "react";

const PROMPTS = [
  { label: "What skills am I missing?", prompt: "What skills am I missing for this role?" },
  { label: "How does my experience align?", prompt: "How does my experience align with this role?" },
  { label: "How should I prepare?", prompt: "How should I prepare for the interview?" },
];

function BoldText({ text }) {
  const parts = text.split(/(\*\*.*?\*\*)/g);
  return parts.map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }
    return part;
  });
}

function Answer({ answer }) {
  if (!answer) return null;
  return (
    <div className="answer-card">
      <p><BoldText text={answer.answer} /></p>
      {answer.citations?.length > 0 && (
        <>
          <div className="citations-title">SOURCE EVIDENCE</div>
          {answer.citations.map((citation) => (
            <article className="citation" key={`${citation.source_id}-${citation.chunk_index}`}>
              <strong>{citation.source_label} · excerpt {citation.chunk_index}</strong>
              <span>{citation.excerpt}</span>
            </article>
          ))}
        </>
      )}
    </div>
  );
}

export default function QuestionAssistant({ disabled, onAsk, answer, isLoading }) {
  const [question, setQuestion] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    const trimmedQuestion = question.trim();
    if (!trimmedQuestion) {
      setError("Enter a focused question for the selected role.");
      return;
    }
    setError("");
    await onAsk(trimmedQuestion);
  }

  return (
    <section className="panel chat-panel" aria-labelledby="ask-title">
      <div className="panel-heading compact">
        <div>
          <p className="eyebrow">STEP 03</p>
          <h2 id="ask-title">Ask about your fit</h2>
        </div>
        <span className="confidence-label">Citations included</span>
      </div>
      <div className="prompt-list" aria-label="Suggested questions">
        {PROMPTS.map(({ label, prompt }) => (
          <button type="button" key={prompt} onClick={() => setQuestion(prompt)} disabled={disabled}>
            {label}
          </button>
        ))}
      </div>
      <form className="question-form" onSubmit={handleSubmit}>
        <label className="visually-hidden" htmlFor="question-input">Question</label>
        <textarea
          id="question-input"
          rows="3"
          value={question}
          disabled={disabled || isLoading}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="Ask a focused question about the selected role…"
        />
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="button-primary ask-button" type="submit" disabled={disabled || isLoading}>
          {isLoading ? "Thinking…" : "Ask assistant →"}
        </button>
      </form>
      <Answer answer={answer} />
    </section>
  );
}
