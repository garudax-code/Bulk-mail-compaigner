import type { CampaignReport } from '@shared/types';

type Props = { report: CampaignReport | null };

/** Final report with CSV download. */
export function ReportView({ report }: Props) {
  if (!report) return null;

  const downloadCsv = () => {
    const rows = [
      ['index', 'email', 'status', 'error', 'timestamp'],
      ...report.results.map((r) => [
        String(r.index), r.email, r.status, r.error ?? '', r.timestamp,
      ]),
    ];
    const csv = rows
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `campaign-${report.campaignId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="card">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h2>Report</h2>
        <button className="btn btn-secondary" onClick={downloadCsv}>Download CSV</button>
      </div>
      <div className="stat-grid" style={{ marginTop: 12 }}>
        <Stat label="Total" value={report.total} />
        <Stat label="Sent" value={report.sent} />
        <Stat label="Failed" value={report.failed} />
        <Stat label="Skipped" value={report.skipped} />
      </div>
      <small style={{ display: 'block', marginTop: 12 }}>
        Started: {report.startedAt ?? '—'} · Finished: {report.finishedAt ?? '—'}
      </small>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="stat">
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
}
