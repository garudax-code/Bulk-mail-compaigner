import type { ParsedCsv } from '@shared/types';

export function RecipientsTable({ csv }: { csv: ParsedCsv }) {
  const recipients = csv.recipients; // show all recipients

  return (
    <div className="card">
      <h2>Recipients</h2>
      <div className="stat-grid">
        <Stat label="Total rows" value={csv.totalRows} />
        <Stat label="Valid" value={csv.recipients.length} />
        <Stat label="Invalid" value={csv.invalid.length} />
        <Stat label="Duplicates" value={csv.duplicates.length} />
      </div>
      {recipients.length > 0 && (
        <>
          <h3 style={{ marginTop: 20 }}>
            All Recipients ({recipients.length} rows)
          </h3>
          <div
            style={{
              maxHeight: '500px', // adjust as needed
              overflowY: 'auto',
              overflowX: 'auto',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-size)',
            }}
          >
            <table className="table" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead style={{ position: 'sticky', top: 0, zIndex: 2 }}>
                <tr>
                  {csv.columns.map((c) => (
                    <th
                      key={c}
                      style={{
                        padding: '10px 14px',
                        background: 'var(--surface-secondary-color)',
                        borderBottom: '2px solid var(--border-color)',
                        fontWeight: 600,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recipients.map((r) => (
                  <tr key={r.index}>
                    {csv.columns.map((c) => (
                      <td
                        key={c}
                        style={{
                          padding: '8px 14px',
                          borderBottom: '1px solid var(--border-color)',
                          whiteSpace: 'nowrap',
                          maxWidth: '250px',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                        title={r.data[c] ?? ''}
                      >
                        {r.data[c] ?? ''}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      {recipients.length === 0 && (
        <p style={{ color: 'var(--danger)', marginTop: 12 }}>
          No valid recipients found. Ensure the CSV has an "email" column.
        </p>
      )}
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