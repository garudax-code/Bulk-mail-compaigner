import { useCallback, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import ReactQuill from 'react-quill-new';
import type { MailContent, CustomMailButton } from '@shared/types';
import { VariablePicker } from './VariablePicker';
import { plainToHtml, htmlToPlain } from '../utils/textConverter';
import { processHeader, getLogoDimensions, HEADER_CONFIG, cleanText } from '../utils/headerUtils';

// ─── Constants ──────────────────────────────────────────────
const LOGO_URL = "https://spectent-marketing.s3.ap-south-1.amazonaws.com/spectent-logo/Spectent_color.png";

// ─── Types ──────────────────────────────────────────────────
interface Link {
  text: string;
  url: string;
}

interface ExtendedMailContent extends MailContent {
  links?: Link[];
  buttons?: (CustomMailButton & { grouped?: boolean })[];
  buttonPlacement?: 'top' | 'bottom' | 'custom';
  buttonAlignment?: 'left' | 'center' | 'right' | 'row';
  buttonsPerRow?: number;
}

type Props = {
  columns: string[];
  value: ExtendedMailContent;
  onChange: (m: ExtendedMailContent) => void;
};

type Section = 'header' | 'body' | 'footer';

// ─── Utilities ──────────────────────────────────────────────
function sanitizeUrl(url: string = ''): string {
  if (!url) return '#';
  const trimmed = url.trim();
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('mailto:') ||
    trimmed.startsWith('{{')
  ) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

// ─── Convert Quill classes to inline styles ────────────────
function convertQuillStyles(html: string): string {
  if (!html) return html;

  let result = html;

  // Alignment
  result = result.replace(
    /<([^>]+?)\s+class="([^"]*?)ql-align-([^"]*?)"/g,
    (match, tag, before, align) => {
      const alignMap: Record<string, string> = { left: 'left', center: 'center', right: 'right', justify: 'justify' };
      const textAlign = alignMap[align] || 'left';
      if (tag.includes('style=')) {
        return match.replace(/style="([^"]*)"/, `style="$1 text-align:${textAlign};"`);
      }
      return `<${tag} class="${before}" style="text-align:${textAlign};"`;
    }
  );

  // Font size
  result = result.replace(
    /<([^>]+?)\s+class="([^"]*?)ql-size-([^"]*?)"/g,
    (match, tag, before, size) => {
      const sizeMap: Record<string, string> = { small: '10px', normal: '14px', large: '18px', huge: '24px' };
      const fontSize = sizeMap[size] || '14px';
      if (tag.includes('style=')) {
        return match.replace(/style="([^"]*)"/, `style="$1 font-size:${fontSize};"`);
      }
      return `<${tag} class="${before}" style="font-size:${fontSize};"`;
    }
  );

  // List styling (inline fallback)
  result = result
    .replace(/<ul/g, '<ul style="margin:6px 0; padding-left:24px; list-style-type:disc;"')
    .replace(/<ol/g, '<ol style="margin:6px 0; padding-left:24px; list-style-type:decimal;"')
    .replace(/<li/g, '<li style="margin:2px 0;"');

  // Clean empty class attributes
  result = result.replace(/class="([^"]*?)"/g, (match, classes) => {
    const cleaned = classes.trim();
    return cleaned ? `class="${cleaned}"` : '';
  });

  return result;
}

// ─── Renderers ──────────────────────────────────────────────
function renderInlineLink(link: Link): string {
  const safeUrl = sanitizeUrl(link.url);
  const text = link.text || link.url || 'Link';
  return `<a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="color:#0056b3 !important; text-decoration:underline !important; font-weight:600; display:inline;">${text}</a>`;
}

function renderRawButton(btn: CustomMailButton & { alignment?: 'left' | 'center' | 'right' }): string {
  const safeUrl = sanitizeUrl(btn.url);
  const text = btn.text || 'Click Here';
  return `
    <!--[if mso]>
    <v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${safeUrl}" style="height:44px;v-text-anchor:middle;width:180px;" arcsize="14%" stroke="f" fillcolor="#0056b3">
      <w:anchorlock/>
      <center style="color:#ffffff;font-family:Arial,sans-serif;font-size:14px;font-weight:bold;">${text}</center>
    </v:roundrect>
    <![endif]-->
    <!--[if !mso]><!-->
    <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="display:inline-block; margin:0 auto;">
      <tr>
        <td align="center" bgcolor="#0056b3" style="border-radius:6px; background-color:#0056b3;">
          <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block; padding:12px 24px; background-color:#0056b3; color:#ffffff !important; font-family:Arial,sans-serif; font-size:14px; font-weight:bold; text-decoration:none !important; border-radius:6px; border:1px solid #0056b3; -webkit-text-size-adjust:none; white-space:nowrap;">
            ${text}
          </a>
        </td>
      </tr>
    </table>
    <!--<![endif]-->
  `;
}

function renderSingleButton(btn: CustomMailButton & { alignment?: 'left' | 'center' | 'right' }): string {
  const alignment = btn.alignment || 'center';
  const alignMap: Record<string, string> = { left: 'left', center: 'center', right: 'right' };
  const textAlign = alignMap[alignment] || 'center';
  return `
    <div style="text-align:${textAlign}; margin:16px 0; width:100%;">
      ${renderRawButton(btn)}
    </div>
  `;
}

function renderButtonsGroup(
  buttons: (CustomMailButton & { alignment?: 'left' | 'center' | 'right' })[],
  globalAlignment: string = 'center',
  perRow: number = 2
): string {
  if (!buttons || !buttons.length) return '';

  if (globalAlignment !== 'row') {
    return buttons.map(btn => renderSingleButton({ ...btn, alignment: btn.alignment || globalAlignment as any })).join('');
  }

  const rows: (CustomMailButton & { alignment?: 'left' | 'center' | 'right' })[][] = [];
  for (let i = 0; i < buttons.length; i += perRow) {
    rows.push(buttons.slice(i, i + perRow));
  }

  return `
    <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="width:100%; margin:20px auto; text-align:center;">
      ${rows.map(row => `
        <tr>
          <td align="center" style="padding:6px 0; text-align:center;">
            <!--[if mso]>
            <table role="presentation" border="0" cellspacing="0" cellpadding="0" align="center">
            <tr>
            ${(row || []).map(() => `<td align="center" style="padding:0 8px;">`).join('')}
            <![endif]-->
            ${(row || []).map(btn => btn ? `
              <div style="display:inline-block; vertical-align:middle; margin:6px 8px;">
                ${renderRawButton(btn)}
              </div>
            ` : '').join('')}
            <!--[if mso]>
            </td>
            ${(row ?? []).slice(1).map(() => `</td>`).join('')}
            </tr>
            </table>
            <![endif]-->
          </td>
        </tr>
      `).join('')}
    </table>
  `;
}

// ─── Template Compiler ──────────────────────────────────────
export function compileSpectentTemplate(mailData: ExtendedMailContent & { subject?: string }): string {
  const {
    header = '',
    body = '',
    footer = '',
    links = [],
    buttons = [],
    subject = '',
    buttonPlacement = 'bottom',
    buttonAlignment = 'center',
    buttonsPerRow = 2,
  } = mailData || {};

  const processedHeader = processHeader(header);
  const { width: logoWidth, height: logoHeight, cellWidth: logoCellWidth } = getLogoDimensions(header);

  // ── Split buttons into grouped and individual ──
  const groupedButtons = (buttons || []).filter(b => b.grouped === true);
  const individualButtons = (buttons || []).filter(b => !b.grouped);

  // Decode HTML entities
  let rawBody = (body || '')
    .replace(/&#123;/g, '{')
    .replace(/&#125;/g, '}');

  // Strip internal HTML tags inside braces
  let cleanedBody = rawBody.replace(/\{\{([\s\S]*?)\}\}/g, (_, inner) => {
    const plainInner = inner.replace(/<[^>]*>/g, '').trim();
    return `{{${plainInner}}}`;
  });

  // Inline links
  const linkRegex = /\{\{\s*link:(\d+)\s*\}\}/gi;
  let processedBody = cleanedBody.replace(linkRegex, (fullMatch, idxStr) => {
    const idx = parseInt(idxStr, 10);
    if (!isNaN(idx) && links && links[idx] && (links[idx].url || links[idx].text)) {
      return renderInlineLink(links[idx]);
    }
    return `<span style="color: #dc2626; font-weight: bold; background-color: #fee2e2; padding: 2px 6px; border-radius: 4px;">[Link ${idxStr} not configured]</span>`;
  });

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
  // ── Group placement (only for groupedButtons) ──
  let finalBody = processedBody;
  if (groupedButtons.length > 0) {
    const groupHtml = renderButtonsGroup(groupedButtons, buttonAlignment, buttonsPerRow);
    if (buttonPlacement === 'custom' && processedBody.includes('{{button_group}}')) {
      finalBody = processedBody.replace(/\{\{\s*button_group\s*\}\}/gi, groupHtml);
    } else if (buttonPlacement === 'top') {
      finalBody = groupHtml + processedBody;
    } else {
      finalBody = processedBody + groupHtml;
    }
  } else {
    finalBody = finalBody.replace(/\{\{\s*button_group\s*\}\}/gi, '');
  }

  // Convert Quill styles to inline
  finalBody = convertQuillStyles(finalBody);

  // Footer with links + inline conversion
  let footerWithLinks = footer.replace(/\{\{\s*link:(\d+)\s*\}\}/gi, (fullMatch, idxStr) => {
    const idx = parseInt(idxStr, 10);
    if (!isNaN(idx) && links && links[idx] && (links[idx].url || links[idx].text)) {
      return renderInlineLink(links[idx]);
    }
    return `<span style="color: #dc2626; font-weight: bold; background-color: #fee2e2; padding: 2px 6px; border-radius: 4px;">[Link ${idxStr} not configured]</span>`;
  });
  footerWithLinks = convertQuillStyles(footerWithLinks);

  // ── CSS style block ──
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

// ─── Main Component ────────────────────────────────────────
export function MailEditor({ columns, value, onChange }: Props) {
  const [active, setActive] = useState<Section>('body');
  const [showLivePreview, setShowLivePreview] = useState(false);
  const [focusedButtonIndex, setFocusedButtonIndex] = useState<number | null>(null);
  const [showButtonSettings, setShowButtonSettings] = useState(false);

  const subjectRef = useRef<HTMLInputElement>(null);
  const buttonRefs = useRef<(HTMLInputElement | null)[]>([]);
  const textAreaRefs = {
    header: useRef<HTMLTextAreaElement>(null),
    body: useRef<HTMLTextAreaElement>(null),
    footer: useRef<HTMLTextAreaElement>(null),
  };
  const quillRefs = {
    header: useRef<ReactQuill | null>(null),
    body: useRef<ReactQuill | null>(null),
    footer: useRef<ReactQuill | null>(null),
  };

  const safeLinks = useMemo(() => value.links || [], [value.links]);
  const safeButtons = useMemo(() => value.buttons || [], [value.buttons]);

  const set = useCallback((patch: Partial<ExtendedMailContent>) => {
    onChange({ ...value, links: safeLinks, buttons: safeButtons, ...patch });
  }, [value, safeLinks, safeButtons, onChange]);

  // ── Handlers ──────────────────────────────────────────────
  const addLink = () => set({ links: [...safeLinks, { text: '', url: '' }] });
  const removeLink = (index: number) => set({ links: safeLinks.filter((_, i) => i !== index) });
  const updateLink = (index: number, fields: Partial<Link>) => {
    const updated = [...safeLinks];
    updated[index] = { ...updated[index], ...fields };
    set({ links: updated });
  };

  const addButton = () => set({ buttons: [...safeButtons, { text: '', url: '', alignment: 'center', grouped: false }] });
  const removeButton = (index: number) => {
    set({ buttons: safeButtons.filter((_, i) => i !== index) });
    if (focusedButtonIndex === index) setFocusedButtonIndex(null);
  };
  const updateButton = (index: number, fields: Partial<CustomMailButton & { grouped?: boolean }>) => {
    const updated = [...safeButtons];
    updated[index] = { ...updated[index], ...fields };
    set({ buttons: updated });
  };

  const insertPlaceholder = useCallback((placeholder: string) => {
    if (!value.isHtml) {
      const ta = textAreaRefs[active].current;
      if (!ta) return;
      const start = ta.selectionStart ?? 0;
      const end = ta.selectionEnd ?? 0;
      const next = ta.value.slice(0, start) + placeholder + ta.value.slice(end);
      set({ [active]: next });
      requestAnimationFrame(() => {
        ta.focus();
        ta.setSelectionRange(start + placeholder.length, start + placeholder.length);
      });
    } else {
      const quill = quillRefs[active].current?.getEditor();
      if (!quill) return;
      const range = quill.getSelection(true) ?? { index: quill.getLength(), length: 0 };
      quill.insertText(range.index, placeholder, 'user');
      quill.setSelection(range.index + placeholder.length, 0);
      set({ [active]: quill.root.innerHTML });
    }
  }, [value.isHtml, active, set]);

  const imageHandler = useCallback((section: Section) => async () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      const fd = new FormData();
      fd.append('imageFile', file);
      try {
        const { data } = await axios.post('/api/upload', fd);
        const quill = quillRefs[section].current?.getEditor();
        if (!quill) return;
        const range = quill.getSelection(true) ?? { index: quill.getLength(), length: 0 };
        quill.insertEmbed(range.index, 'image', data.url);
        quill.setSelection(range.index + 1);
      } catch (e) {
        console.error('Image upload failed', e);
      }
    };
    input.click();
  }, []);

  const modules = useMemo(() => {
    const create = (section: Section) => ({
      toolbar: {
        container: [
          [{ header: [1, 2, 3, false] }],
          ['bold', 'italic', 'underline', 'strike'],
          [{ list: 'ordered' }, { list: 'bullet' }],
          [{ align: [] }],
          ['image'],
          [{ color: [] }],
          ['clean'],
        ],
        handlers: { image: imageHandler(section) },
      },
    });
    return { header: create('header'), body: create('body'), footer: create('footer') };
  }, [imageHandler]);

  const insertVariable = (v: string) => {
    if (focusedButtonIndex !== null && buttonRefs.current[focusedButtonIndex]) {
      const el = buttonRefs.current[focusedButtonIndex]!;
      const start = el.selectionStart ?? 0;
      const end = el.selectionEnd ?? 0;
      const next = el.value.slice(0, start) + v + el.value.slice(end);
      updateButton(focusedButtonIndex, { url: next });
      requestAnimationFrame(() => {
        el.focus();
        el.setSelectionRange(start + v.length, start + v.length);
      });
      return;
    }
    insertPlaceholder(v);
  };

  const insertVariableSubject = (v: string) => {
    const el = subjectRef.current;
    if (!el) return;
    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? 0;
    const next  = el.value.slice(0, start) + v + el.value.slice(end);
    set({ subject: next });
  };

  const renderSection = (section: Section, label: string, hint: string) => {
    const isHeader = section === 'header';
    const raw = value[section] || '';
    const length = cleanText(raw).length;

    return (
      <div className="field" key={section} onFocus={() => { setActive(section); setFocusedButtonIndex(null); }}>
        <div className="row" style={{ justifyContent: 'space-between', marginBottom: 4 }}>
          <label className="label">{label} <small style={{ fontWeight: 400 }}>· {hint}</small></label>
          {isHeader && (
            <span style={{ fontSize: 12, fontWeight: 600, color: length >= HEADER_CONFIG.MAX_CHARS ? '#ef4444' : '#64748b' }}>
              {length} / {HEADER_CONFIG.MAX_CHARS}
            </span>
          )}
        </div>
        {value.isHtml ? (
          <div className="quill-wrap">
            <ReactQuill
              ref={quillRefs[section]}
              theme="snow"
              value={raw}
              onChange={(html) => {
                if (!isHeader) { set({ [section]: html }); return; }
                const plain = cleanText(html);
                set({ [section]: plain.length > HEADER_CONFIG.MAX_CHARS ? plain.slice(0, HEADER_CONFIG.MAX_CHARS) : html });
              }}
              modules={modules[section]}
            />
          </div>
        ) : (
          <textarea
            ref={textAreaRefs[section]}
            className="textarea"
            style={{ height: section === 'body' ? '180px' : '75px', fontFamily: 'sans-serif' }}
            value={raw}
            maxLength={isHeader ? HEADER_CONFIG.MAX_CHARS : undefined}
            onChange={(e) => set({ [section]: isHeader ? e.target.value.slice(0, HEADER_CONFIG.MAX_CHARS) : e.target.value })}
            placeholder={`Enter text for ${section}...`}
          />
        )}
      </div>
    );
  };

  // ─── Render ─────────────────────────────────────────────────
  return (
    <div className="card">
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: 20 }}>
        <h2>2. Mail Content Configuration</h2>
        <div className="row" style={{ gap: 16 }}>
          <button className="btn btn-secondary" onClick={() => setShowLivePreview(!showLivePreview)}>
            {showLivePreview ? '⚙️ Inputs' : '👁️ Preview'}
          </button>
          <label className="row" style={{ fontSize: 13, cursor: 'pointer', alignItems: 'center' }}>
            <input
              type="checkbox"
              checked={!!value.isHtml}
              onChange={(e) => {
                const checked = e.target.checked;
                onChange({
                  ...value,
                  isHtml: checked,
                  links: safeLinks,
                  buttons: safeButtons,
                  header: checked ? plainToHtml(value.header || '') : htmlToPlain(value.header || ''),
                  body: checked ? plainToHtml(value.body || '') : htmlToPlain(value.body || ''),
                  footer: checked ? plainToHtml(value.footer || '') : htmlToPlain(value.footer || ''),
                });
              }}
            />
            Rich text (HTML)
          </label>
        </div>
      </div>

      {showLivePreview ? (
        <div
          style={{
            // 1. Root Theme Protection — Outer wrapper stays matched to your dark/light theme
            backgroundColor: 'var(--surface-secondary-color, #0f172a)',
            padding: 24,
            borderRadius: 'var(--radius-size, 12px)',
            border: '2px dashed var(--border-color, #334155)',
            overflow: 'hidden',
            display: 'flex',
            justifyContent: 'center',

            // 2. Smooth Transition Animation
            opacity: 1,
            transform: 'translateY(0)',
            transition: 'all 0.35s cubic-bezier(0.4, 0, 0.2, 1)',
          }}
        >
          {/* ── Exact Mail Document Canvas Container ── */}
          <div
            style={{
              width: '100%',
              maxWidth: 600, // Matches the sent email container width (600px)
              backgroundColor: '#f6f8fb', // Matches body background of sent email
              borderRadius: 12,
              boxShadow: '0 8px 24px rgba(0, 0, 0, 0.25)',
              border: '1px solid #e2e8f0',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {/* ── Dynamic Auto-Resizing Frame ── */}
            <iframe
              title="Live Email Preview"
              srcDoc={compileSpectentTemplate(value)}
              onLoad={(e) => {
                const iframe = e.currentTarget;
                if (iframe.contentWindow?.document.body) {
                  // Dynamically scales to exact template height
                  const contentHeight = iframe.contentWindow.document.body.scrollHeight;
                  iframe.style.height = `${contentHeight}px`;
                }
              }}
              style={{
                width: '100%',
                height: '450px', // Fallback initial height before load
                border: 'none',
                backgroundColor: 'transparent',
                display: 'block',
                transition: 'height 0.3s ease',
              }}
            />
          </div>
        </div>
      ) : (
        <>
          {/* ── Subject ───────────────────────────────────────────── */}
          <div className="field">
            <label className="label">Email Subject</label>
            <input ref={subjectRef} className="input" value={value.subject || ''} onChange={e => set({ subject: e.target.value })} placeholder="Hi {{name}}, update..." />
            {columns.length > 0 && <VariablePicker columns={columns} onInsert={insertVariableSubject} />}
          </div>

          {/* ── Variable Picker ───────────────────────────────────── */}
          {columns.length > 0 && (
            <div className="card" style={{ padding: '12px', backgroundColor: 'var(--surface-secondary-color)', marginBottom: 20 }}>
              <span style={{ fontSize: 13 }}>
                Active target: <strong>{focusedButtonIndex !== null ? `Button ${focusedButtonIndex + 1} URL` : active}</strong>
              </span>
              <VariablePicker columns={columns} onInsert={insertVariable} />
            </div>
          )}

          {/* ── Inline Links ──────────────────────────────────────── */}
          <div className="card" style={{ backgroundColor: 'var(--surface-secondary-color)', marginBottom: 20 }}>
            <div className="row" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
              <label style={{ fontWeight: 'bold', fontSize: 15 }}>🔗 Inline Links</label>
              <button className="btn btn-primary" onClick={addLink} style={{ padding: '4px 10px', fontSize: 13 }}>➕ Add Link</button>
            </div>

            {safeLinks.map((link, idx) => (
              <div key={idx} className="row" style={{ alignItems: 'flex-end', marginBottom: 12, backgroundColor: 'var(--surface-color)', padding: 12, borderRadius: 'var(--radius-size)', border: '1px solid var(--border-color)' }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: 12, fontWeight: 500 }}>Link Text #{idx + 1}</label>
                  <input className="input" style={{ padding: '8px', fontSize: 14 }} placeholder="e.g. Click here" value={link.text} onChange={e => updateLink(idx, { text: e.target.value })} />
                </div>
                <div style={{ flex: 2 }}>
                  <label style={{ fontSize: 12, fontWeight: 500 }}>URL</label>
                  <input className="input" style={{ padding: '8px', fontSize: 14 }} placeholder="https://..." value={link.url} onChange={e => updateLink(idx, { url: e.target.value })} />
                </div>
                <button className="btn btn-secondary" onClick={() => insertPlaceholder(`{{link:${idx}}}`)} style={{ padding: '6px 10px', fontSize: 12, whiteSpace: 'nowrap' }}>📌 Insert</button>
                <button className="btn btn-danger" onClick={() => removeLink(idx)} style={{ padding: '8px 12px' }}>🗑️</button>
              </div>
            ))}
            {safeLinks.length === 0 && (
              <span style={{ fontSize: 13, color: 'var(--muted-color)', display: 'block', textAlign: 'center', padding: '12px 0' }}>
                No inline links defined.
              </span>
            )}
          </div>

          {/* ── Action Buttons ────────────────────────────────────── */}
          <div className="card" style={{ backgroundColor: 'var(--surface-secondary-color)', marginBottom: 20 }}>
            <div className="row" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
              <label style={{ fontWeight: 'bold', fontSize: 15 }}>🟦 Action Buttons</label>
              <div className="row" style={{ gap: 8 }}>
                <button className="btn btn-secondary" onClick={() => setShowButtonSettings(!showButtonSettings)} style={{ padding: '4px 10px', fontSize: 13 }}>
                  ⚙️ Layout
                </button>
                <button className="btn btn-primary" onClick={addButton} style={{ padding: '4px 10px', fontSize: 13 }}>
                  ➕ Add
                </button>
              </div>
            </div>

            {showButtonSettings && (
              <div className="card" style={{ marginBottom: 16, padding: '16px', backgroundColor: 'var(--surface-color)', border: '2px solid var(--border-focus)' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>Placement</label>
                    <select className="select" style={{ width: '100%' }} value={value.buttonPlacement || 'bottom'} onChange={e => set({ buttonPlacement: e.target.value as any })}>
                      <option value="bottom">After Body</option>
                      <option value="top">Before Body</option>
                      <option value="custom">Custom ({'{{button_group}}'})</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>Alignment</label>
                    <select className="select" style={{ width: '100%' }} value={value.buttonAlignment || 'center'} onChange={e => set({ buttonAlignment: e.target.value as any })}>
                      <option value="left">Left</option>
                      <option value="center">Center</option>
                      <option value="right">Right</option>
                      <option value="row">Row (side-by-side)</option>
                    </select>
                  </div>
                  {value.buttonAlignment === 'row' && (
                    <div>
                      <label style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>Buttons per row</label>
                      <input type="number" min="1" max="4" value={value.buttonsPerRow || 2} onChange={e => set({ buttonsPerRow: parseInt(e.target.value, 10) || 2 })} className="input" style={{ width: '100%' }} />
                    </div>
                  )}
                  <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                    <button className="btn btn-secondary" onClick={() => insertPlaceholder('{{button_group}}')} style={{ width: '100%' }}>📌 Insert Group</button>
                  </div>
                </div>
                <div style={{ marginTop: 12, padding: '8px', background: '#f0f4ff', borderRadius: '4px', fontSize: 12, color: '#1e40af' }}>
                  💡 Use <code style={{ background: '#e2e8f0', padding: '2px 6px', borderRadius: '2px' }}>{`{{button:0}}`}</code> to place a non‑grouped button individually. Buttons marked as <strong>grouped</strong> will only appear via <code>{`{{button_group}}`}</code>.
                </div>
              </div>
            )}

            {safeButtons.map((btn, idx) => (
              <div key={idx} className="row" style={{ alignItems: 'flex-end', marginBottom: 12, backgroundColor: 'var(--surface-color)', padding: 12, borderRadius: 'var(--radius-size)', border: '1px solid var(--border-color)' }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: 12, fontWeight: 500 }}>Label #{idx + 1}</label>
                  <input className="input" style={{ padding: '8px', fontSize: 14 }} placeholder="e.g. Reset" value={btn.text} onChange={e => updateButton(idx, { text: e.target.value })} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: 12, fontWeight: 500 }}>URL</label>
                  <input ref={el => { buttonRefs.current[idx] = el; }} className="input" style={{ padding: '8px', fontSize: 14 }} placeholder="https://... or {{var}}" value={btn.url} onFocus={() => setFocusedButtonIndex(idx)} onChange={e => updateButton(idx, { url: e.target.value })} />
                </div>
                <div style={{ flex: 0.7 }}>
                  <label style={{ fontSize: 12, fontWeight: 500 }}>Align</label>
                  <select className="select" style={{ width: '100%', padding: '8px' }} value={btn.alignment || 'center'} onChange={e => updateButton(idx, { alignment: e.target.value as 'left' | 'center' | 'right' })}>
                    <option value="left">Left</option>
                    <option value="center">Center</option>
                    <option value="right">Right</option>
                  </select>
                </div>
                <div style={{ flex: 0.7 }}>
                  <label style={{ fontSize: 12, fontWeight: 500 }}>Grouped</label>
                  <input type="checkbox" checked={btn.grouped === true} onChange={e => updateButton(idx, { grouped: e.target.checked })} />
                </div>
                <button className="btn btn-secondary" onClick={() => insertPlaceholder(`{{button:${idx}}}`)} style={{ padding: '6px 10px', fontSize: 12, whiteSpace: 'nowrap' }}>📌 Insert</button>
                <button className="btn btn-danger" onClick={() => removeButton(idx)} style={{ padding: '8px 12px' }}>🗑️</button>
              </div>
            ))}
            {safeButtons.length === 0 && (
              <span style={{ fontSize: 13, color: 'var(--muted-color)', display: 'block', textAlign: 'center', padding: '12px 0' }}>
                No buttons yet.
              </span>
            )}
          </div>

          {/* ── Email Structure Sections ────────────────────────── */}
          {renderSection('header', 'Header Title', 'Displays inside top blue bar')}
          {renderSection('body', 'Main Body Text', 'Supports variables, links & buttons')}
          {renderSection('footer', 'Footer Text', 'Displays inside light blue bottom')}
        </>
      )}
    </div>
  );
}