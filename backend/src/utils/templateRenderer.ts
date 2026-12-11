/**
 * Renders `{{columnName}}` placeholders against a recipient's row data.
 * Missing keys resolve to empty string (never leaks `{{foo}}` to the recipient).
 */
export function renderTemplate(
  template: string,
  data: Record<string, string>,
): string {
  if (!template) return '';
  return template.replace(/\{\{\s*([\w.-]+)\s*\}\}/g, (_m, key: string) => {
    const v = data[key];
    return v === undefined || v === null ? '' : String(v);
  });
}
