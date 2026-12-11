import type { CampaignProgress, SendResult } from '@shared/types';

type Props = {
  progress: CampaignProgress | null;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onCancel: () => void;
  canStart: boolean;
  recentResults: SendResult[];
};

export function SendPanel({
  progress, onStart, onPause, onResume, onCancel, canStart, recentResults,
}: Props) {
  const status = progress?.status ?? 'idle';
  const total = progress?.total ?? 0;
  const done = (progress?.sent ?? 0) + (progress?.failed ?? 0);
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;

  return (
    <div className="card">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h2>3. Send campaign</h2>
        <span className={`badge badge-${status}`}>{status}</span>
      </div>

      <div className="row" style={{ marginTop: 12, marginBottom: 16 }}>
        <button
          className="btn btn-primary"
          disabled={!canStart || status === 'running' || status === 'paused'}
          onClick={onStart}
        >
          Send mail
        </button>
        <button
          className="btn btn-warning"
          disabled={status !== 'running'}
          onClick={onPause}
        >
          Pause
        </button>
        <button
          className="btn btn-secondary"
          disabled={status !== 'paused'}
          onClick={onResume}
        >
          Resume
        </button>
        <button
          className="btn btn-danger"
          disabled={status !== 'running' && status !== 'paused'}
          onClick={onCancel}
        >
          Cancel
        </button>
      </div>

      {progress && (
        <>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${pct}%` }} />
          </div>
          <div className="row" style={{ marginTop: 8, justifyContent: 'space-between', fontSize: 13 }}>
            <span>{done} / {total} ({pct}%)</span>
            <span>
              <span style={{ color: 'var(--success)' }}>✓ {progress.sent} sent</span>
              &nbsp;·&nbsp;
              <span style={{ color: 'var(--danger)' }}>✕ {progress.failed} failed</span>
            </span>
          </div>

          {recentResults.length > 0 && (
            <>
              <h3 style={{ marginTop: 20 }}>Live log</h3>
              <div style={{ maxHeight: 200, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 8, padding: 8 }}>
                {recentResults.slice().reverse().slice(0, 50).map((r, idx) => (
                  <div key={`${r.index}-${idx}`} style={{ fontSize: 12, padding: '3px 0', borderBottom: '1px solid var(--border)' }}>
                    <span className={`badge badge-${r.status}`}>{r.status}</span>&nbsp;
                    <span style={{ fontFamily: 'monospace' }}>{r.email}</span>
                    {r.error && <span style={{ color: 'var(--danger)', marginLeft: 8 }}>— {r.error}</span>}
                  </div>
                ))}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
