import { v4 as uuidv4 } from 'uuid';
import type {
  CampaignProgress,
  CampaignReport,
  CampaignStatus,
  MailContent,
  Recipient,
  SendResult,
  SmtpConfig,
} from '../../../shared/src/types';
import { env, hasDefaultSmtp } from '../config/env';
import { logger } from '../utils/logger';
import { EmailService } from './email.service';
import { progressHub } from './progress.service';

type Campaign = {
  id: string;
  status: CampaignStatus;
  recipients: Recipient[];
  mail: MailContent;
  smtp: SmtpConfig;
  results: SendResult[];
  sent: number;
  failed: number;
  skipped: number;
  currentIndex: number;
  startedAt?: string;
  finishedAt?: string;
  // Control primitives (in-memory finite-state machine)
  pauseResolvers: (() => void)[];
  cancelRequested: boolean;
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export class CampaignService {
  private campaigns = new Map<string, Campaign>();

  private buildSmtp(override?: SmtpConfig): SmtpConfig {
    if (override) return override;
    if (!hasDefaultSmtp()) {
      throw new Error(
        "No SMTP configured. Provide smtp in payload or set SMTP_* env vars.",
      );
    }
    return env.smtp;
  }

  create(
    recipients: Recipient[],
    mail: MailContent,
    smtp?: SmtpConfig,
  ): Campaign {
    const resolved = this.buildSmtp(smtp);
    const campaign: Campaign = {
      id: uuidv4(),
      status: "idle",
      recipients,
      mail,
      smtp: resolved,
      results: [],
      sent: 0,
      failed: 0,
      skipped: 0,
      currentIndex: 0,
      pauseResolvers: [],
      cancelRequested: false,
    };
    this.campaigns.set(campaign.id, campaign);
    return campaign;
  }

  get(id: string): Campaign | undefined {
    return this.campaigns.get(id);
  }

  progressOf(c: Campaign): CampaignProgress {
    return {
      campaignId: c.id,
      status: c.status,
      total: c.recipients.length,
      sent: c.sent,
      failed: c.failed,
      skipped: c.skipped,
      currentIndex: c.currentIndex,
      startedAt: c.startedAt,
      finishedAt: c.finishedAt,
    };
  }

  report(id: string): CampaignReport | undefined {
    const c = this.campaigns.get(id);
    if (!c) return undefined;
    return { ...this.progressOf(c), results: c.results };
  }

  pause(id: string): boolean {
    const c = this.campaigns.get(id);
    if (!c || c.status !== "running") return false;
    c.status = "paused";
    progressHub.progress(c.id, this.progressOf(c));
    return true;
  }

  resume(id: string): boolean {
    const c = this.campaigns.get(id);
    if (!c || c.status !== "paused") return false;
    c.status = "running";
    const resolvers = c.pauseResolvers.splice(0);
    resolvers.forEach((r) => r());
    progressHub.progress(c.id, this.progressOf(c));
    return true;
  }

  cancel(id: string): boolean {
    const c = this.campaigns.get(id);
    if (!c) return false;
    if (
      c.status === "completed" ||
      c.status === "cancelled" ||
      c.status === "failed"
    )
      return false;
    c.cancelRequested = true;
    // If paused, release the awaiters so the loop can observe cancel.
    if (c.status === "paused") {
      c.status = "running";
      c.pauseResolvers.splice(0).forEach((r) => r());
    }
    return true;
  }

  private waitIfPaused(c: Campaign): Promise<void> {
    if (c.status !== "paused") return Promise.resolve();
    return new Promise((resolve) => c.pauseResolvers.push(resolve));
  }

  /** Kick off async send loop; returns immediately with campaign id. */
  async start(id: string): Promise<void> {
    const c = this.campaigns.get(id);
    if (!c) throw new Error("Campaign not found");
    if (c.status === "running") throw new Error("Campaign already running");

    c.status = "running";
    c.startedAt = new Date().toISOString();
    progressHub.progress(c.id, this.progressOf(c));

    // Fire-and-forget; errors are captured per-recipient.
    void this.runLoop(c).catch((err) => {
      logger.error("Campaign loop crashed", err);
      c.status = "failed";
      c.finishedAt = new Date().toISOString();
      progressHub.done(c.id, this.progressOf(c));
    });
  }

  private async runLoop(c: Campaign): Promise<void> {
    const emailer = new EmailService(c.smtp);
    try {
      try {
        await emailer.verify();
      } catch (err) {
        c.status = "failed";
        c.finishedAt = new Date().toISOString();
        logger.error("SMTP verify failed", err);
        progressHub.done(c.id, this.progressOf(c));
        return;
      }

      for (let i = c.currentIndex; i < c.recipients.length; i++) {
        if (c.cancelRequested) {
          c.status = "cancelled";
          break;
        }
        await this.waitIfPaused(c);
        if (c.cancelRequested) {
          c.status = "cancelled";
          break;
        }

        c.currentIndex = i;
        const recipient = c.recipients[i];
        let result: SendResult;
        try {
          await emailer.send(recipient, c.mail);
          c.sent++;
          result = {
            index: recipient.index,
            email: recipient.email,
            status: "sent",
            timestamp: new Date().toISOString(),
          };
        } catch (err) {
          c.failed++;
          result = {
            index: recipient.index,
            email: recipient.email,
            status: "failed",
            error: err instanceof Error ? err.message : String(err),
            timestamp: new Date().toISOString(),
          };
        }
        c.results.push(result);
        progressHub.result(c.id, result);
        progressHub.progress(c.id, this.progressOf(c));

        if (env.sendDelayMs > 0 && i < c.recipients.length - 1) {
          await sleep(env.sendDelayMs);
        }
      }

      if (c.status !== "cancelled") c.status = "completed";
      c.finishedAt = new Date().toISOString();
      progressHub.done(c.id, this.progressOf(c));
    } finally {
      emailer.close();
    }
  }
  // Inside CampaignService class
  getAllCampaigns(): CampaignReport[] {
    return Array.from(this.campaigns.values())
      .map((c) => this.report(c.id))
      .filter((report): report is CampaignReport => report !== undefined);
  }
}


export const campaignService = new CampaignService();
