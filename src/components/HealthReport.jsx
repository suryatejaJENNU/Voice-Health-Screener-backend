export default function HealthReport({ report, onRestart }) {
  if (!report) return null;

  const isPartial = report.status !== 'COMPLETE';
  const summary = report.clinicalSummary || report.summary || 'No summary was generated.';
  const followUps = Array.isArray(report.followUpConsiderations)
    ? report.followUpConsiderations
    : report.flaggedFollowUp ? [report.flaggedFollowUp] : [];
  const duration = report.duration || report.onset || 'Not provided';
  const severity = typeof report.severity === 'object'
    ? `${report.severity.value ?? 'Not provided'}${report.severity.scale ? ` (${report.severity.scale})` : ''}`
    : report.severity;

  return (
    <section className="report-card" aria-label="Health screening report">
      <div className="report-header">
        <div>
          <h2>Health Screening Report</h2>
          <p>Structured summary generated from the completed conversation.</p>
        </div>
        <span className={`report-status ${isPartial ? 'partial' : 'complete'}`}>
          {report.status === 'COMPLETE' ? 'Complete' : report.status === 'INCOMPLETE' ? 'Incomplete' : 'Partial'}
        </span>
      </div>

      <div className="report-grid">
        <ReportField label="Patient Name" value={report.patientName} />
        <ReportField label="Chief Complaint" value={report.chiefComplaint} />
        <ReportField label="Onset / Duration" value={duration} />
        <ReportField label="Severity" value={severity} />
      </div>

      <ReportSection label="Associated Symptoms">
        <ListOrEmpty items={report.associatedSymptoms} />
      </ReportSection>
      <ReportSection label="Summary"><p>{summary}</p></ReportSection>
      <ReportSection label="Symptoms Explicitly Denied"><ListOrEmpty items={report.deniedSymptoms} /></ReportSection>
      <ReportSection label="Missing Information"><ListOrEmpty items={report.missingInformation} /></ReportSection>
      <ReportSection label="Flagged for Follow-up">
        {followUps.length ? <ul className="flag">{followUps.map((s, i) => <li key={i}>{s}</li>)}</ul> : <p className="muted">None noted</p>}
      </ReportSection>
      <ReportSection label="Red Flags Reported">
        <ListOrEmpty items={report.redFlags} empty="None reported" />
      </ReportSection>
      <ReportSection label="Completeness">
        <p>{report.completenessNote || (isPartial ? 'Some intake information is missing.' : 'Core intake information was collected.')}</p>
      </ReportSection>

      <p className="muted report-disclaimer">{report.disclaimer || 'This is a preliminary health intake summary, not a medical diagnosis.'}</p>
      <div className="report-actions">
        <button className="btn btn-start" onClick={onRestart}>Start Another Call</button>
      </div>
    </section>
  );
}

function ListOrEmpty({ items, empty = 'None reported' }) {
  return Array.isArray(items) && items.length > 0
    ? <ul>{items.map((s, i) => <li key={i}>{s}</li>)}</ul>
    : <p className="muted">{empty}</p>;
}

function ReportField({ label, value }) {
  return <div className="report-field"><span className="field-label">{label}</span><span className="field-value">{value || 'Not provided'}</span></div>;
}

function ReportSection({ label, children }) {
  return <div className="report-section"><h3>{label}</h3>{children}</div>;
}
