// import { useState, useEffect } from 'react';
// import axios from 'axios';
// import DOMPurify from 'dompurify';

// // ─── Types ──────────────────────────────────────────────────
// type CampaignHistoryItem = {
//     id: string;
//     subject: string;
//     status: 'idle' | 'running' | 'paused' | 'cancelled' | 'completed' | 'failed';
//     sentCount: number;
//     totalRecipients: number;
//     createdAt: string;
//     mailContent: {
//         header: string;
//         body: string;
//         footer: string;
//         isHtml: boolean;
//     };
// };

// type HistoryModalProps = {
//     isOpen: boolean;
//     onClose: () => void;
// };

// // ─── Main Component ────────────────────────────────────────
// export function HistoryModal({ isOpen, onClose }: HistoryModalProps) {
//     const [history, setHistory] = useState<CampaignHistoryItem[]>([]);
//     const [loading, setLoading] = useState(false);
//     const [expandedId, setExpandedId] = useState<string | null>(null);
//     const [error, setError] = useState<string | null>(null);

//     useEffect(() => {
//         if (isOpen) fetchHistory();
//     }, [isOpen]);

//     const fetchHistory = async () => {
//         setLoading(true);
//         setError(null);
//         try {
//             const { data } = await axios.get('/api/campaigns');
//             setHistory(data);
//         } catch (err) {
//             setError('Failed to load history. Please try again.');
//             console.error(err);
//         } finally {
//             setLoading(false);
//         }
//     };

//     const toggleExpand = (id: string) => {
//         setExpandedId(expandedId === id ? null : id);
//     };

//     const formatDate = (iso: string) => new Date(iso).toLocaleString();

//     const statusBadgeClass = (status: string) => {
//         const map: Record<string, string> = {
//             completed: 'badge-sent',
//             sent: 'badge-sent',
//             failed: 'badge-failed',
//             running: 'badge-running',
//             paused: 'badge-paused',
//             cancelled: 'badge-cancelled',
//             idle: 'badge-idle',
//         };
//         return map[status] || 'badge-idle';
//     };

//     if (!isOpen) return null;

//     return (
//         <div className="modal-overlay" onClick={onClose}>
//             <div className="modal-content" onClick={(e) => e.stopPropagation()}>
//                 <div className="modal-header">
//                     <h2>📜 Campaign History</h2>
//                     <button className="btn btn-secondary" onClick={onClose}>✕</button>
//                 </div>
//                 <div className="modal-body">
//                     {loading && <p>Loading...</p>}
//                     {error && <p className="text-danger">{error}</p>}
//                     {!loading && !error && history.length === 0 && (
//                         <p className="text-muted">No campaigns sent yet.</p>
//                     )}
//                     {!loading && !error && history.length > 0 && (
//                         <div className="history-list">
//                             {history.map((item) => (
//                                 <div
//                                     key={item.id}
//                                     className="history-item card"
//                                     style={{ cursor: 'pointer', marginBottom: '12px' }}
//                                     onClick={() => toggleExpand(item.id)}
//                                 >
//                                     <div className="history-summary row" style={{ justifyContent: 'space-between' }}>
//                                         <div style={{ flex: 1 }}>
//                                             <strong>{item.subject || '(no subject)'}</strong>
//                                             <span style={{ marginLeft: '12px', fontSize: '12px', color: 'var(--muted-color)' }}>
//                                                 {formatDate(item.createdAt)}
//                                             </span>
//                                         </div>
//                                         <div className="row" style={{ gap: '12px' }}>
//                                             <span className={`badge ${statusBadgeClass(item.status)}`}>
//                                                 {item.status}
//                                             </span>
//                                             <span style={{ fontSize: '13px', color: 'var(--muted-color)' }}>
//                                                 {item.sentCount} / {item.totalRecipients} sent
//                                             </span>
//                                             <span style={{ fontSize: '18px' }}>
//                                                 {expandedId === item.id ? '▾' : '▸'}
//                                             </span>
//                                         </div>
//                                     </div>

//                                     {expandedId === item.id && (
//                                         <div className="history-detail" style={{ marginTop: '16px', borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
//                                             <div
//                                                 className="email-preview"
//                                                 style={{
//                                                     background: '#f6f8fb',
//                                                     padding: '16px',
//                                                     borderRadius: '8px',
//                                                     maxHeight: '400px',
//                                                     overflow: 'auto',
//                                                 }}
//                                                 dangerouslySetInnerHTML={{
//                                                     __html: DOMPurify.sanitize(
//                                                         item.mailContent.isHtml
//                                                             ? item.mailContent.body
//                                                             : `<pre>${item.mailContent.body}</pre>`
//                                                     ),
//                                                 }}
//                                             />
//                                             <div style={{ marginTop: '12px', fontSize: '12px', color: 'var(--muted-color)' }}>
//                                                 <strong>Header:</strong> {item.mailContent.header || '(empty)'}
//                                                 <br />
//                                                 <strong>Footer:</strong> {item.mailContent.footer || '(empty)'}
//                                             </div>
//                                         </div>
//                                     )}
//                                 </div>
//                             ))}
//                         </div>
//                     )}
//                 </div>
//             </div>
//             <style>{`
//         .modal-overlay {
//           position: fixed;
//           top: 0; left: 0; right: 0; bottom: 0;
//           background: rgba(0,0,0,0.5);
//           display: flex;
//           align-items: center;
//           justify-content: center;
//           z-index: 9999;
//           backdrop-filter: blur(4px);
//         }
//         .modal-content {
//           background: var(--surface-color);
//           border-radius: var(--radius-size);
//           max-width: 800px;
//           width: 90%;
//           max-height: 90vh;
//           display: flex;
//           flex-direction: column;
//           box-shadow: var(--shadow-style);
//           border: 1px solid var(--border-color);
//         }
//         .modal-header {
//           display: flex;
//           justify-content: space-between;
//           align-items: center;
//           padding: 16px 24px;
//           border-bottom: 1px solid var(--border-color);
//         }
//         .modal-body {
//           padding: 20px 24px;
//           overflow-y: auto;
//           flex: 1;
//         }
//         .history-item {
//           transition: all 0.15s ease;
//         }
//         .history-item:hover {
//           border-color: var(--accent-color);
//         }
//         .text-danger { color: var(--danger-color); }
//         .text-muted { color: var(--muted-color); }
//       `}</style>
//         </div>
//     );
// }