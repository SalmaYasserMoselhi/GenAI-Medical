import { useState, useEffect } from "react";

const API = "http://localhost:8000";

export default function CaseHistory() {
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetch(`${API}/cases`)
      .then((r) => r.json())
      .then(setCases)
      .catch(() => setError("Could not load cases."))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="status">Loading cases...</p>;
  if (error) return <p className="status error">{error}</p>;
  if (cases.length === 0) return <p className="status">No cases saved yet.</p>;

  return (
    <div className="case-history">
      <h2>Saved Cases</h2>
      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Timestamp</th>
              <th>Thread</th>
              <th>Patient Info</th>
              <th>Summary</th>
              <th>Location</th>
            </tr>
          </thead>
          <tbody>
            {cases.map((c, i) => (
              <tr key={i}>
                <td>{c.timestamp}</td>
                <td>{c.thread_id}</td>
                <td>{c.patient_info}</td>
                <td>{c.diagnosis_summary}</td>
                <td>{c.location}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
