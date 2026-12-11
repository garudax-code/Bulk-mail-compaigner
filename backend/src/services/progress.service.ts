import type { Response } from 'express';
import type { CampaignProgress, SendResult } from '../../../shared/src/types';

type Client = { res: Response };

/*
 * Server-Sent-Events hub keyed by campaignId.
 * Multiple browser tabs can subscribe to the same campaign.
 */
class ProgressHub {
  private clients = new Map<string, Set<Client>>();

  subscribe(campaignId: string, res: Response): () => void {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();
    res.write(`: connected\n\n`);

    const client: Client = { res };
    if (!this.clients.has(campaignId)) this.clients.set(campaignId, new Set());
    this.clients.get(campaignId)!.add(client);

    const keepAlive = setInterval(() => {
      try { res.write(`: ping\n\n`); } catch { /* client gone */ }
    }, 25_000);

    return () => {
      clearInterval(keepAlive);
      this.clients.get(campaignId)?.delete(client);
    };
  }

  private emit(campaignId: string, event: string, data: unknown): void {
    const set = this.clients.get(campaignId);
    if (!set || set.size === 0) return;
    const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    for (const c of set) {
      try { c.res.write(payload); } catch { /* ignore */ }
    }
  }

  progress(campaignId: string, progress: CampaignProgress): void {
    this.emit(campaignId, 'progress', progress);
  }
  result(campaignId: string, result: SendResult): void {
    this.emit(campaignId, 'result', result);
  }
  done(campaignId: string, progress: CampaignProgress): void {
    this.emit(campaignId, 'done', progress);
  }
}

export const progressHub = new ProgressHub();
