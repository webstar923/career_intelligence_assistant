export default function RoleDetails({ fit }) {
  if (!fit) {
    return (
      <aside className="panel selected-role-panel">
        <p className="eyebrow">SELECTED ROLE</p>
        <h3>Choose a role</h3>
      </aside>
    );
  }

  const strengths = fit.matched_skills.join(", ") || "No matching taxonomy skills detected.";
  const gaps = fit.missing_skills.join(", ") || "No obvious taxonomy gaps detected.";

  return (
    <aside className="panel selected-role-panel">
      <p className="eyebrow">SELECTED ROLE</p>
      <h3>{fit.title}</h3>
      <div className="detail-block">
        <strong>Recognised strengths</strong>
        <p>{strengths}</p>
      </div>
      <div className="detail-block">
        <strong>Potential gaps</strong>
        <p>{gaps}</p>
      </div>
    </aside>
  );
}
