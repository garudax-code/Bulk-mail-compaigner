import Papa from 'papaparse';
import type { ParsedCsv, Recipient } from "../../../shared/src/types";
import { isValidEmail, normaliseEmail } from '../utils/emailValidator';

/** Try to auto-detect the email column: exact "email", then any header containing "email". */
function detectEmailColumn(columns: string[]): string | null {
  const lower = columns.map((c) => c.toLowerCase());
  const exact = lower.indexOf('email');
  if (exact >= 0) return columns[exact];
  const partial = lower.findIndex((c) => c.includes('email') || c.includes('mail'));
  return partial >= 0 ? columns[partial] : null;
}

export class CsvService {
  /**
   * Parse raw CSV buffer into recipients.
   * - Any columns allowed.
   * - Filters invalid emails.
   * - De-duplicates by lowercased email (first occurrence wins).
   */
  parse(buffer: Buffer, explicitEmailCol?: string): ParsedCsv {
    const text = buffer.toString('utf8');
    const result = Papa.parse<Record<string, string>>(text, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => h.trim(),
    });

    if (result.errors.length) {
      // Non-fatal: papaparse recovers; just log at caller side if needed.
    }

    const rows = result.data;
    const columns = result.meta.fields ?? [];
    const emailCol = explicitEmailCol ?? detectEmailColumn(columns);

    if (!emailCol) {
      return {
        columns,
        recipients: [],
        invalid: [],
        duplicates: [],
        totalRows: rows.length,
      };
    }

    const recipients: Recipient[] = [];
    const invalid: ParsedCsv['invalid'] = [];
    const duplicates: ParsedCsv['duplicates'] = [];
    const seen = new Set<string>();

    rows.forEach((row, i) => {
      const raw = (row[emailCol] ?? '').trim();
      if (!isValidEmail(raw)) {
        invalid.push({ row: i, reason: 'Invalid email format', data: row });
        return;
      }
      const key = normaliseEmail(raw);
      if (seen.has(key)) {
        duplicates.push({ row: i, email: key, data: row });
        return;
      }
      seen.add(key);
      recipients.push({ index: i, data: row, email: key });
    });

    return { columns, recipients, invalid, duplicates, totalRows: rows.length };
  }
}

export const csvService = new CsvService();
