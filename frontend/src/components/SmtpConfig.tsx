// import type { SmtpConfig } from '@shared/types';

// type Props = {
//   value: SmtpConfig | null;
//   onChange: (s: SmtpConfig | null) => void;
// };

// const empty: SmtpConfig = {
//   host: '', port: 587, secure: false, user: '', pass: '',
//   fromName: '', fromEmail: '',
// };

// /** Optional per-campaign SMTP override. Leave off to use server .env defaults. */
// export function SmtpConfigPanel({ value, onChange }: Props) {
//   const enabled = value !== null;
//   const v = value ?? empty;
//   const set = (patch: Partial<SmtpConfig>) => onChange({ ...v, ...patch });

//   return (
//     <div className="card">
//       <div className="row" style={{ justifyContent: 'space-between' }}>
//         <h2>SMTP</h2>
//         <label className="row" style={{ gap: 6, fontSize: 13 }}>
//           <input
//             type="checkbox"
//             checked={enabled}
//             onChange={(e) => onChange(e.target.checked ? empty : null)}
//           />
//           Override server default
//         </label>
//       </div>
//       {!enabled ? (
//         <p style={{ marginTop: 8 }}>
//           Using SMTP configured on the backend (<code>backend/.env</code>).
//         </p>
//       ) : (
//         <div className="grid-2" style={{ marginTop: 12 }}>
//           <div className="field">
//             <label className="label">Host</label>
//             <input className="input" value={v.host} onChange={(e) => set({ host: e.target.value })} placeholder="smtp.gmail.com" />
//           </div>
//           <div className="field">
//             <label className="label">Port</label>
//             <input className="input" type="number" value={v.port} onChange={(e) => set({ port: Number(e.target.value) })} />
//           </div>
//           <div className="field">
//             <label className="label">User</label>
//             <input className="input" value={v.user} onChange={(e) => set({ user: e.target.value })} />
//           </div>
//           <div className="field">
//             <label className="label">Password / App password</label>
//             <input className="input" type="password" value={v.pass} onChange={(e) => set({ pass: e.target.value })} />
//           </div>
//           <div className="field">
//             <label className="label">From name</label>
//             <input className="input" value={v.fromName} onChange={(e) => set({ fromName: e.target.value })} placeholder="Spectent" />
//           </div>
//           <div className="field">
//             <label className="label">From email</label>
//             <input className="input" value={v.fromEmail} onChange={(e) => set({ fromEmail: e.target.value })} />
//           </div>
//           <div className="field">
//             <label className="row" style={{ gap: 6, fontSize: 13 }}>
//               <input type="checkbox" checked={v.secure} onChange={(e) => set({ secure: e.target.checked })} />
//               Use TLS (port 465)
//             </label>
//           </div>
//         </div>
//       )}
//     </div>
//   );
// }
