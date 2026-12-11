import type { Request, Response } from "express";
import { z } from "zod";
import { csvService } from "../services/csv.service";
import { campaignService } from "../services/campaign.service";
import { progressHub } from "../services/progress.service";

// ---------- CSV upload ----------

export async function uploadCsv(req: Request, res: Response): Promise<void> {
  if (!req.file) {
    res.status(400).json({ error: "No file uploaded (field name: file)" });
    return;
  }
  const emailCol =
    typeof req.body?.emailColumn === "string"
      ? req.body.emailColumn
      : undefined;
  const parsed = csvService.parse(req.file.buffer, emailCol);
  res.json(parsed);
}


// ---------- Campaign schemas ----------
const smtpSchema = z.object({
  host: z.string().min(1),
  port: z.number().int().positive(),
  secure: z.boolean(),
  user: z.string().min(1),
  pass: z.string().min(1),
  fromName: z.string(),
  fromEmail: z.string().email(),
});

// ── Updated schemas ──────────────────────────────────────────

// ── Updated schemas ──────────────────────────────────────────

const linkSchema = z.object({
  text: z.string().optional().default(""),
  url: z.string().optional().default(""),
});

const buttonSchema = z.object({
  text: z.string().min(1, "Button text required"),
  url: z.string().min(1, "Button URL required"),
  alignment: z.enum(["left", "center", "right"]).optional(),
  grouped: z.boolean().optional().default(false), // 👈 add this line
});

const mailSchema = z.object({
  subject: z.string().min(1, "Subject required"),
  header: z.string(),
  body: z.string(),
  footer: z.string(),
  isHtml: z.boolean(),
  links: z.array(linkSchema).optional(),
  buttons: z.array(buttonSchema).optional(),
  buttonPlacement: z.enum(["top", "bottom", "custom"]).optional(),
  buttonAlignment: z.enum(["left", "center", "right", "row"]).optional(),
  buttonsPerRow: z.number().int().positive().optional(),
});

//----------------------------------------------------
const recipientSchema = z.object({
  index: z.number(),
  data: z.record(z.string()),
  email: z.string().email(),
});

const startSchema = z.object({
  recipients: z
    .array(recipientSchema)
    .min(1, "At least one recipient required"),
  mail: mailSchema,
  smtp: smtpSchema.optional(),
});

export async function startCampaign(
  req: Request,
  res: Response,
): Promise<void> {
  const parsed = startSchema.safeParse(req.body);
  if (!parsed.success) {
    res
      .status(400)
      .json({ error: "Invalid payload", details: parsed.error.flatten() });
    return;
  }

  const { recipients, mail, smtp } = parsed.data;

  // Create and initialize the execution instance inside the engine runner
  const c = campaignService.create(recipients, mail, smtp);
  await campaignService.start(c.id);

  res.json({ campaignId: c.id, progress: campaignService.progressOf(c) });
}

export function pauseCampaign(req: Request, res: Response): void {
  const ok = campaignService.pause(req.params.id);
  if (!ok) {
    res.status(409).json({ error: "Cannot pause (not running or not found)" });
    return;
  }
  res.json({ ok: true });
}

export function resumeCampaign(req: Request, res: Response): void {
  const ok = campaignService.resume(req.params.id);
  if (!ok) {
    res.status(409).json({ error: "Cannot resume (not paused or not found)" });
    return;
  }
  res.json({ ok: true });
}

export function cancelCampaign(req: Request, res: Response): void {
  const ok = campaignService.cancel(req.params.id);
  if (!ok) {
    res.status(409).json({ error: "Cannot cancel (finished or not found)" });
    return;
  }
  res.json({ ok: true });
}

export function getReport(req: Request, res: Response): void {
  const r = campaignService.report(req.params.id);
  if (!r) {
    res.status(404).json({ error: "Campaign not found" });
    return;
  }
  res.json(r);
}

export function streamProgress(req: Request, res: Response): void {
  const c = campaignService.get(req.params.id);
  if (!c) {
    res.status(404).json({ error: "Campaign not found" });
    return;
  }
  const unsubscribe = progressHub.subscribe(c.id, res);
  // Push current snapshot immediately.
  res.write(
    `event: progress\ndata: ${JSON.stringify(campaignService.progressOf(c))}\n\n`,
  );
  req.on("close", unsubscribe);
}
