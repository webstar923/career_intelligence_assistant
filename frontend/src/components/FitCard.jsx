function SkillTags({ skills, variant }) {
  if (!skills?.length) return null;
  const visibleSkills = skills.slice(0, 4);
  const remaining = skills.length - visibleSkills.length;

  return (
    <div className="tag-row" aria-label={variant === "gap" ? "Potential gaps" : "Matching skills"}>
      {visibleSkills.map((skill) => (
        <span className={`tag ${variant === "gap" ? "gap" : ""}`} key={skill}>{skill}</span>
      ))}
      {remaining > 0 && <span className="tag more-tag">+{remaining} more</span>}
    </div>
  );
}

export default function FitCard({ fit, isSelected, onSelect }) {
  return (
    <button
      className={`fit-card ${isSelected ? "selected" : ""}`}
      type="button"
      onClick={onSelect}
      aria-pressed={isSelected}
    >
      <div className="fit-card-top">
        <h3>{fit.title}</h3>
        <span className="score-ring">{fit.score}%</span>
      </div>
      <p>{fit.summary}</p>
      <SkillTags skills={fit.matched_skills} variant="match" />
      <SkillTags skills={fit.missing_skills} variant="gap" />
    </button>
  );
}
