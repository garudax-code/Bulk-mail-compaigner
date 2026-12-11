/**
 * Types shared between frontend and backend.
 * Backend copies this at build time; frontend imports via relative path.
 */

export type Recipient = {
  // Row index in the uploaded CSV (0-based, after header)
  index: number;
  // Arbitrary columns from the CSV 
  data: Record<string, string>;
  //Extracted email (best-effort: first column matching /email/i or 'email') 
  email: string;
};

export type ParsedCsv = {
  /** All column headers, in order */
  columns: string[];
  /** Every row that had a syntactically valid, non-duplicate email */
  recipients: Recipient[];
  /** Rows dropped: invalid email format */
  invalid: { row: number; reason: string; data: Record<string, string> }[];
  /** Rows dropped: duplicate email (keeps the first occurrence) */
  duplicates: { row: number; email: string; data: Record<string, string> }[];
  totalRows: number;
};

export type CustomMailButton = {
  text: string;
  url: string;
  alignment?: "left" | "center" | "right";
  /** If true, this button is part of the group and cannot be placed individually */
  grouped?: boolean;
};

export interface MailContent {
  subject?: string;
  header?: string;
  body?: string;
  footer?: string;
  isHtml?: boolean;
  links?: { text: string; url: string }[];
  buttons?: CustomMailButton[];
  buttonPlacement?: "top" | "bottom" | "custom";
  buttonAlignment?: "left" | "center" | "right" | "row";
  buttonsPerRow?: number;
}
// export type CustomMailButton = {
//   text: string;
//   url: string;
// };

// // @shared/types
// export interface MailContent {
//   subject?: string;
//   header?: string;
//   body?: string;
//   footer?: string;
//   isHtml?: boolean;
//   // 👇 add these
//   links?: { text: string; url: string }[];
//   buttons?: { text: string; url: string; alignment?: 'left' | 'center' | 'right' }[];
//   buttonPlacement?: 'top' | 'bottom' | 'custom';
//   buttonAlignment?: 'left' | 'center' | 'right' | 'row';
//   buttonsPerRow?: number;
// }
export type SmtpConfig = {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  fromName: string;
  fromEmail: string;
};
export type CampaignStatus =
  | 'idle'
  | 'running'
  | 'paused'
  | 'cancelled'
  | 'completed'
  | 'failed';

export type SendResult = {
  index: number;
  email: string;
  status: 'sent' | 'failed' | 'skipped';
  error?: string;
  timestamp: string;
};

export type CampaignProgress = {
  campaignId: string;
  status: CampaignStatus;
  total: number;
  sent: number;
  failed: number;
  skipped: number;
  currentIndex: number;
  startedAt?: string;
  finishedAt?: string;
};

export type CampaignReport = CampaignProgress & {
  results: SendResult[];
};

export type StartCampaignPayload = {
  recipients: Recipient[];
  mail: MailContent;
  smtp?: SmtpConfig; // optional: overrides server .env
};

export type ApiError = { error: string; details?: unknown };
