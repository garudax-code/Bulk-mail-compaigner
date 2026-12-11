import type {
  CampaignProgress,
  CampaignReport,
  MailContent,
  ParsedCsv,
  Recipient,
  SmtpConfig,
} from '@shared/types';

const BASE = '/api';

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try { const j = await res.json(); msg = j.error ?? msg; } catch { /* noop */ }
    throw new Error(msg);
  }
  return res.json() as Promise<T>;
}

export const api = {
  uploadCsv(file: File, emailColumn?: string): Promise<ParsedCsv> {
    const fd = new FormData();
    fd.append('file', file);
    if (emailColumn) fd.append('emailColumn', emailColumn);
    return fetch(`${BASE}/csv/upload`, 
      { method: 'POST', 
        body: fd
       }).then((res) => json<ParsedCsv>(res));
  },
    uploadImage(file: File): Promise<{ url: string; publicId: string }> {
    const fd = new FormData();
    fd.append("imageFile", file);

    return fetch(`${BASE}/upload`, {
      method: "POST",
      body: fd,
    }).then((res) => json<{ url: string; publicId: string }>(res));
  },

  startCampaign(payload: {
    recipients: Recipient[];
    mail: MailContent;
    smtp?: SmtpConfig;
  }): Promise<{ campaignId: string; progress: CampaignProgress }> {
    return fetch(`${BASE}/campaigns`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).then((res) => json<{ campaignId: string; progress: CampaignProgress }>(res));
  },
  pause: (id: string) => fetch(`${BASE}/campaigns/${id}/pause`, { method: 'POST' }).then((res) => json<{ ok: true }>(res)),
  resume: (id: string) => fetch(`${BASE}/campaigns/${id}/resume`, { method: 'POST' }).then((res) => json<{ ok: true }>(res)),
  cancel: (id: string) => fetch(`${BASE}/campaigns/${id}/cancel`, { method: 'POST' }).then((res) => json<{ ok: true }>(res)),
  report: (id: string) => fetch(`${BASE}/campaigns/${id}/report`).then((res) => json<CampaignReport>(res)),
  streamUrl: (id: string) => `${BASE}/campaigns/${id}/stream`,
};
