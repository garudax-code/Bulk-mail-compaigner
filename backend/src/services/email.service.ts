  import nodemailer, { type Transporter } from "nodemailer";
  import type {
    MailContent,
    Recipient,
    SmtpConfig,
    CustomMailButton,
  } from "../../../shared/src/types";
  import { renderTemplate } from "../utils/templateRenderer";
  import {
    processHeader,
    getLogoDimensions,
    cleanText,
  } from "../utils/headerUtils";

  // ─── Constants ──────────────────────────────────────────────────────
  const LOGO_URL =
    "https://spectent-marketing.s3.ap-south-1.amazonaws.com/spectent-logo/Spectent_color.png";

  // ─── Types ─────────────────────────────────────────────────────────
  interface Link {
    text: string;
    url: string;
  }

  interface ExtendedMailContent extends MailContent {
    links?: Link[];
    buttons?: (CustomMailButton & { grouped?: boolean })[];
    buttonPlacement?: "top" | "bottom" | "custom";
    buttonAlignment?: "left" | "center" | "right" | "row";
    buttonsPerRow?: number;
  }

  // ─── Utilities ──────────────────────────────────────────────────────
  function sanitizeUrl(url: string = ""): string {
    if (!url) return "#";
    const trimmed = url.trim();
    if (
      trimmed.startsWith("http://") ||
      trimmed.startsWith("https://") ||
      trimmed.startsWith("mailto:") ||
      trimmed.startsWith("{{")
    ) {
      return trimmed;
    }
    return `https://${trimmed}`;
  }

  // ─── Convert Quill classes to inline styles ──────────────────────
  function convertQuillStyles(html: string): string {
    if (!html) return html;

    let result = html;

    result = result.replace(
      /<([^>]+?)\s+class="([^"]*?)ql-align-([^"]*?)"/g,
      (match, tag, before, align) => {
        const alignMap: Record<string, string> = {
          left: "left",
          center: "center",
          right: "right",
          justify: "justify",
        };
        const textAlign = alignMap[align] || "left";
        if (tag.includes("style=")) {
          return match.replace(
            /style="([^"]*)"/,
            `style="$1 text-align:${textAlign};"`,
          );
        }
        return `<${tag} class="${before}" style="text-align:${textAlign};"`;
      },
    );

    result = result.replace(
      /<([^>]+?)\s+class="([^"]*?)ql-size-([^"]*?)"/g,
      (match, tag, before, size) => {
        const sizeMap: Record<string, string> = {
          small: "10px",
          normal: "14px",
          large: "18px",
          huge: "24px",
        };
        const fontSize = sizeMap[size] || "14px";
        if (tag.includes("style=")) {
          return match.replace(
            /style="([^"]*)"/,
            `style="$1 font-size:${fontSize};"`,
          );
        }
        return `<${tag} class="${before}" style="font-size:${fontSize};"`;
      },
    );

    result = result
      .replace(
        /<ul/g,
        '<ul style="margin:6px 0; padding-left:24px; list-style-type:disc;"',
      )
      .replace(
        /<ol/g,
        '<ol style="margin:6px 0; padding-left:24px; list-style-type:decimal;"',
      )
      .replace(/<li/g, '<li style="margin:2px 0;"');

    result = result.replace(/class="([^"]*?)"/g, (match, classes) => {
      const cleaned = classes.trim();
      return cleaned ? `class="${cleaned}"` : "";
    });

    return result;
  }

  // ─── Renderers ──────────────────────────────────────────────────────
  function renderInlineLink(link: Link): string {
    const safeUrl = sanitizeUrl(link.url);
    const text = link.text || link.url || "Link";
    return `<a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="color:#0056b3; text-decoration:underline; font-weight:600;">${text}</a>`;
  }

  function renderButtonHtml(
    btn: CustomMailButton & { alignment?: "left" | "center" | "right" },
  ): string {
    const safeUrl = sanitizeUrl(btn.url);
    const text = btn.text || "Click Here";
    return `<!--[if mso]>
  <v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${safeUrl}" style="height:44px;v-text-anchor:middle;width:180px;" arcsize="14%" stroke="f" fillcolor="#0056b3">
  <w:anchorlock/>
  <center style="color:#ffffff;font-family:Arial,sans-serif;font-size:14px;font-weight:bold;">${text}</center>
  </v:roundrect>
  <![endif]-->
  <!--[if !mso]><!-->
  <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block; padding:12px 24px; background-color:#0056b3; color:#ffffff !important; font-family:Arial,sans-serif; font-size:14px; font-weight:bold; text-decoration:none !important; border-radius:6px; border:1px solid #0056b3; -webkit-text-size-adjust:none; white-space:nowrap;">${text}</a>
  <!--<![endif]-->`;
  }

  function renderSingleButton(
    btn: CustomMailButton & { alignment?: "left" | "center" | "right" },
  ): string {
    const alignment = btn.alignment || "center";
    return `
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:12px 0;">
        <tr>
          <td align="${alignment}">${renderButtonHtml(btn)}</td>
        </tr>
      </table>
    `;
  }

  function renderButtonsGroup(
    buttons: (CustomMailButton & { alignment?: "left" | "center" | "right" })[],
    globalAlignment: string = "center",
    perRow: number = 2,
  ): string {
    if (!buttons || !buttons.length) return "";

    if (globalAlignment !== "row") {
      return buttons
        .map((btn) =>
          renderSingleButton({
            ...btn,
            alignment: (btn.alignment || globalAlignment) as
              | "left"
              | "center"
              | "right",
          }),
        )
        .join("");
    }

    const safePerRow = Math.max(1, perRow || 2);
    const rows: (CustomMailButton & {
      alignment?: "left" | "center" | "right";
    })[][] = [];
    for (let i = 0; i < buttons.length; i += safePerRow) {
      rows.push(buttons.slice(i, i + safePerRow));
    }

    return `
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:16px 0;">
        ${rows
          .map((row) => {
            const cells = row
              .map(
                (btn) =>
                  `<td align="center" style="padding:6px;">${renderButtonHtml(btn)}</td>`,
              )
              .join("");
            const padding =
              row.length < safePerRow
                ? `<td style="padding:6px;"></td>`.repeat(safePerRow - row.length)
                : "";
            return `<tr>${cells}${padding}</tr>`;
          })
          .join("")}
      </table>
    `;
  }

  // ─── Email Service ──────────────────────────────────────────────────
  export class EmailService {
    private transporter: Transporter;
    private from: string;

    constructor(smtp: SmtpConfig) {
      this.transporter = nodemailer.createTransport({
        host: smtp.host,
        port: smtp.port,
        secure: smtp.secure,
        auth: { user: smtp.user, pass: smtp.pass },
      });
      this.from = smtp.fromName
        ? `"${smtp.fromName}" <${smtp.fromEmail || smtp.user}>`
        : smtp.fromEmail || smtp.user;
    }

    async verify(): Promise<void> {
      await this.transporter.verify();
    }

    private buildHtml(mailData: {
      subject: string;
      header: string;
      body: string;
      footer: string;
      links: Link[];
      buttons: (CustomMailButton & { grouped?: boolean })[];
      placement: string;
      alignment: string;
      perRow: number;
    }): string {
      const {
        subject,
        header,
        body,
        footer,
        links = [],
        buttons = [],
        placement,
        alignment,
        perRow,
      } = mailData;

      const processedHeader = processHeader(header);
      const {
        width: logoWidth,
        height: logoHeight,
        cellWidth: logoCellWidth,
      } = getLogoDimensions(header);

      // ── Split buttons ──
      const groupedButtons = buttons.filter((b) => b.grouped === true);
      const individualButtons = buttons.filter((b) => !b.grouped);

      // Decode HTML entities
      let rawBody = (body || "")
        .replace(/&#123;/g, "{")
        .replace(/&#125;/g, "}")
        .replace(/&lbrace;/g, "{")
        .replace(/&rbrace;/g, "}")
        .replace(/&amp;#123;/g, "{")
        .replace(/&amp;#125;/g, "}");

      // Strip internal tags inside braces
      let cleanedBody = rawBody.replace(/\{\{([\s\S]*?)\}\}/g, (_, inner) => {
        const plainInner = inner.replace(/<[^>]*>/g, "").trim();
        return `{{${plainInner}}}`;
      });

      // Process inline links
      const linkRegex = /\{\{\s*link:(\d+)\s*\}\}/gi;
      let processedBody = cleanedBody.replace(linkRegex, (fullMatch, idxStr) => {
        const idx = parseInt(idxStr, 10);
        const link = links[idx];
        if (link) {
          return renderInlineLink({
            text: link.text || "Link",
            url: link.url || "#",
          });
        }
        return renderInlineLink({ text: `Link ${idxStr}`, url: "#" });
      });

      // Process individual buttons (only non‑grouped)
  // ── Replace individual buttons (only non‑grouped) ──

  // ── Replace individual buttons (only non‑grouped) ──
  const buttonRegex = /\{\{\s*button:(\d+)\s*\}\}/gi;
  let hasIndividualButton = false;
  processedBody = processedBody.replace(buttonRegex, (fullMatch, idxStr) => {
    const idx = parseInt(idxStr, 10);
    const btn = buttons?.[idx];

    // Debug: build a friendly message
    const total = buttons?.length ?? 0;
    let errorReason = '';
    if (idx >= total) {
      errorReason = `index ${idx} out of range (only ${total} buttons)`;
    } else if (!btn) {
      errorReason = `button at index ${idx} is undefined`;
    } else if (btn.grouped === true) {
      errorReason = `button is grouped (${btn.text || 'unnamed'})`;
    } else if (!btn.url && !btn.text) {
      errorReason = `button has no text or URL`;
    }

    if (!errorReason) {
      // Button is valid and non‑grouped – render it
      hasIndividualButton = true;
      return renderSingleButton(btn);
    }

    // Show a detailed error
    return `<span style="color: #dc2626; font-weight: bold; background-color: #fee2e2; padding: 2px 6px; border-radius: 4px;">[Button ${idxStr} not available: ${errorReason}]</span>`;
  });

      // Group placement
      let finalBody = processedBody;
      if (groupedButtons.length > 0) {
        const groupHtml = renderButtonsGroup(groupedButtons, alignment, perRow);
        if (
          placement === "custom" &&
          processedBody.includes("{{button_group}}")
        ) {
          finalBody = processedBody.replace(
            /\{\{\s*button_group\s*\}\}/gi,
            groupHtml,
          );
        } else if (placement === "top") {
          finalBody = groupHtml + processedBody;
        } else {
          finalBody = processedBody + groupHtml;
        }
      } else {
        finalBody = finalBody.replace(/\{\{\s*button_group\s*\}\}/gi, "");
      }

      // Convert Quill styles
      finalBody = convertQuillStyles(finalBody);

      // Footer with links
      let footerWithLinks = footer.replace(
        /\{\{\s*link:(\d+)\s*\}\}/gi,
        (fullMatch, idxStr) => {
          const idx = parseInt(idxStr, 10);
          const link = links[idx];
          if (link) {
            return renderInlineLink({
              text: link.text || "Link",
              url: link.url || "#",
            });
          }
          return renderInlineLink({ text: `Link ${idxStr}`, url: "#" });
        },
      );
      footerWithLinks = convertQuillStyles(footerWithLinks);

      // ─── CSS style block ──
      const extraStyles = `
        .ql-align-center { text-align: center; }
        .ql-align-right { text-align: right; }
        .ql-align-justify { text-align: justify; }
        .ql-size-small { font-size: 10px; }
        .ql-size-normal { font-size: 14px; }
        .ql-size-large { font-size: 18px; }
        .ql-size-huge { font-size: 24px; }
        ul { margin: 6px 0; padding-left: 24px; list-style-type: disc; }
        ol { margin: 6px 0; padding-left: 24px; list-style-type: decimal; }
        li { margin: 2px 0; }
        .wrap-text p { margin: 0 0 12px 0; }
      `;

      return `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
  <html xmlns="http://www.w3.org/1999/xhtml" lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>${subject}</title>
    <style type="text/css">
      body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
      table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; border-collapse: collapse !important; }
      body { height: 100% !important; margin: 0 !important; padding: 0 !important; width: 100% !important; background-color: #f6f8fb; }
      img { border: 0; height: auto; line-height: 100%; outline: none; text-decoration: none; }
      .wrap-text { overflow-wrap: break-word; word-wrap: break-word; word-break: normal; white-space: normal; }
      .wrap-text p { margin: 0 0 12px 0; }
      ${extraStyles}
    </style>
  </head>
  <body style="margin:0; padding:0; background-color:#f6f8fb;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#f6f8fb" style="width:100%; table-layout:fixed;">
  <tr>
    <td align="center" style="padding:16px 8px;">
      <table class="fluid-container" role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="width:100%; max-width:600px; margin:0 auto; background:#ffffff; border-radius:12px; overflow:hidden; box-shadow:0 4px 12px rgba(0,0,0,0.05); border:1px solid #e2e8f0;">
        <tr>
          <td bgcolor="#03315a" style="padding:18px 20px; background:linear-gradient(135deg,#03315a 0%,#0b4d82 100%);">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
              <tr>
                <td width="${logoCellWidth}" align="left" style="vertical-align:middle; width:${logoCellWidth}px;">
                  <img src="${LOGO_URL}" alt="Logo" width="${logoWidth}" height="${logoHeight}" style="display:block; width:${logoWidth}px; height:${logoHeight}px; border-radius:6px; border:0; background:#ffffff; object-fit:contain;" />
                </td>
                <td class="wrap-text" align="right" style="vertical-align:middle; padding-left:12px; font-family:Arial,sans-serif; line-height:1.4; overflow-wrap:break-word; word-wrap:break-word;">
                  ${processedHeader}
                </td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td class="responsive-padding" style="padding:32px 28px; background:#ffffff;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
              <tr>
                <td class="wrap-text" align="left" style="font-size:15px; line-height:1.6; color:#334155; font-family:Arial,sans-serif;">
                  <div class="wrap-text" style="overflow-wrap:break-word; word-wrap:break-word; word-break:normal;">
                    ${finalBody}
                  </div>
                </td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td bgcolor="#d2e8fa" class="responsive-padding" style="padding:20px; border-top:1px solid #c2def7;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
              <tr>
                <td class="wrap-text" style="font-family:Arial,sans-serif;">
                  ${footerWithLinks}
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </td>
  </tr>
  </table>
  </body>
  </html>`;
    }

    async send(recipient: Recipient, mail: ExtendedMailContent): Promise<void> {
      const payload = {
        ...(recipient.data || {}),
        email: recipient.email,
      };

      const links = (mail.links ?? []).map((l) => ({
        text: renderTemplate(l.text || "", payload),
        url: renderTemplate(l.url || "", payload),
      }));

      const buttons = (mail.buttons ?? []).map((b) => ({
        ...b,
        text: renderTemplate(b.text || "", payload),
        url: renderTemplate(b.url || "", payload),
      }));

      const placement = mail.buttonPlacement || "bottom";
      const alignment = mail.buttonAlignment || "center";
      const perRow = mail.buttonsPerRow || 2;

      if (mail.isHtml) {
        let compiledHtml = this.buildHtml({
          subject: mail.subject || "",
          header: mail.header || "",
          body: mail.body || "",
          footer: mail.footer || "",
          links,
          buttons,
          placement,
          alignment,
          perRow,
        });

        const subject = renderTemplate(mail.subject || "", payload);
        const html = renderTemplate(compiledHtml, payload);

        const plainHeader = renderTemplate(cleanText(mail.header || ""), payload);
        const plainBody = renderTemplate(cleanText(mail.body || ""), payload);
        const plainFooter = renderTemplate(cleanText(mail.footer || ""), payload);

        const parts = [plainHeader, plainBody];
        links.forEach((l) => parts.push(`${l.text || "Link"}: ${l.url || "#"}`));
        buttons.forEach((b) =>
          parts.push(`${b.text || "Click Here"}: ${b.url || "#"}`),
        );
        parts.push(plainFooter);
        const text = parts.filter(Boolean).join("\n\n");

        await this.transporter.sendMail({
          from: this.from,
          to: recipient.email,
          subject,
          html,
          text,
        });
      } else {
        const subject = renderTemplate(mail.subject || "", payload);
        const plainHeader = renderTemplate(cleanText(mail.header || ""), payload);
        const plainBody = renderTemplate(cleanText(mail.body || ""), payload);
        const plainFooter = renderTemplate(cleanText(mail.footer || ""), payload);

        const parts = [plainHeader, plainBody];
        links.forEach((l) => parts.push(`${l.text || "Link"}: ${l.url || "#"}`));
        buttons.forEach((b) =>
          parts.push(`${b.text || "Click Here"}: ${b.url || "#"}`),
        );
        parts.push(plainFooter);
        const text = parts.filter(Boolean).join("\n\n");

        await this.transporter.sendMail({
          from: this.from,
          to: recipient.email,
          subject,
          text,
        });
      }

      console.log(`✅ [EmailService] Sent successfully to ${recipient.email}`);
    }

    close(): void {
      this.transporter.close();
    }
  }
