/**
 * Utility functions for processing the email header.
 * Shared between frontend preview and backend email sender.
 */

export const HEADER_CONFIG = {
  MAX_CHARS: 100,
  AVAILABLE_WIDTH: 540,
  AVG_CHAR_WIDTH_RATIO: 0.6,
  MIN_BREAK_CHARS: 10,
  MAX_BREAK_CHARS: 80,
  LOGO_SIZE_RATIO: 2.0,
  MIN_LOGO_SIZE: 40,
  MAX_LOGO_SIZE: 100,
} as const;

export type HeaderInfo = {
  tag: string;
  text: string;
  attributes: string;
  fontSize: number;
};

function getHeaderFontSize(html: string, tag: string): number {
  const sizeMatch = html.match(/ql-size-(\w+)/);
  if (sizeMatch) {
    const sizeMap: Record<string, number> = {
      small: 10,
      normal: 14,
      large: 18,
      huge: 24,
    };
    return sizeMap[sizeMatch[1]] || 14;
  }
  const styleMatch = html.match(/style="([^"]*)"/);
  if (styleMatch) {
    const fontSizeMatch = styleMatch[1].match(/font-size\s*:\s*([^;]*)/);
    if (fontSizeMatch) {
      const val = parseFloat(fontSizeMatch[1]);
      return isNaN(val) ? 14 : val;
    }
  }
  const headingSizes: Record<string, number> = {
    h1: 28,
    h2: 24,
    h3: 20,
    h4: 18,
    h5: 16,
    h6: 14,
  };
  return headingSizes[tag] || 15;
}

export function extractHeaderInfo(html: string): HeaderInfo {
  const tagMatch = html.match(/^<([a-zA-Z0-9]+)([^>]*)>(.*)<\/\1>$/s);
  let tag = "span";
  let text = html;
  let attributes = "";
  if (tagMatch) {
    tag = tagMatch[1].toLowerCase();
    attributes = tagMatch[2] || "";
    text = tagMatch[3];
  } else {
    text = html;
  }
  const fontSize = getHeaderFontSize(html, tag);
  return { tag, text, attributes, fontSize };
}

export function cleanText(html: string): string {
  return html
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function processHeader(html: string): string {
  if (!html) return "";

  const { tag, text, attributes, fontSize } = extractHeaderInfo(html);
  const plain = cleanText(text).slice(0, HEADER_CONFIG.MAX_CHARS);
  if (!plain) return "";

  const charWidth = fontSize * HEADER_CONFIG.AVG_CHAR_WIDTH_RATIO;
  let breakLimit = Math.floor(HEADER_CONFIG.AVAILABLE_WIDTH / charWidth);
  breakLimit = Math.max(
    HEADER_CONFIG.MIN_BREAK_CHARS,
    Math.min(HEADER_CONFIG.MAX_BREAK_CHARS, breakLimit),
  );

  if (plain.length <= breakLimit) {
    const style = `font-weight:600; color:#ffffff; font-family:Arial,sans-serif; margin:0; font-size:${fontSize}px;`;
    return tag.match(/^h[1-6]$/)
      ? `<${tag} ${attributes.replace(/style="[^"]*"/, "").trim()} style="${style}">${plain}</${tag}>`
      : `<span style="${style}">${plain}</span>`;
  }

  let bestIndex = -1;
  let bestDiff = Infinity;
  const mid = plain.length / 2;
  for (
    let offset = 0;
    offset <= Math.max(breakLimit, plain.length - breakLimit);
    offset++
  ) {
    const left = Math.floor(mid) - offset;
    const right = Math.floor(mid) + offset;
    for (const idx of [left, right]) {
      if (
        idx >= 0 &&
        idx < plain.length &&
        plain[idx] === " " &&
        idx <= breakLimit
      ) {
        const diff = Math.abs(idx - (plain.length - idx));
        if (diff < bestDiff) {
          bestDiff = diff;
          bestIndex = idx;
        }
      }
    }
    if (bestDiff < 2) break;
  }

  if (bestIndex === -1) {
    for (let i = breakLimit; i >= 0; i--) {
      if (plain[i] === " ") {
        bestIndex = i;
        break;
      }
    }
    if (bestIndex === -1) bestIndex = Math.min(breakLimit, plain.length - 1);
  }

  const firstPart = plain.substring(0, bestIndex).trim();
  const secondPart = plain.substring(bestIndex).trim();
  let wrappedText = plain;
  if (firstPart && secondPart) {
    wrappedText = `${firstPart}<br/>${secondPart}`;
  }

  const style = `font-weight:600; color:#ffffff; font-family:Arial,sans-serif; margin:0; font-size:${fontSize}px;`;
  if (tag.match(/^h[1-6]$/)) {
    const cleanAttrs = attributes.replace(/style="[^"]*"/, "").trim();
    return `<${tag} ${cleanAttrs} style="${style}">${wrappedText}</${tag}>`;
  } else {
    return `<span style="${style}">${wrappedText}</span>`;
  }
}

export function getLogoDimensions(html: string): {
  width: number;
  height: number;
  cellWidth: number;
} {
  const { fontSize } = extractHeaderInfo(html);
  const size = Math.min(
    HEADER_CONFIG.MAX_LOGO_SIZE,
    Math.max(
      HEADER_CONFIG.MIN_LOGO_SIZE,
      fontSize * HEADER_CONFIG.LOGO_SIZE_RATIO,
    ),
  );
  const width = Math.round(size);
  const height = Math.round(size);
  const cellWidth = Math.round(size + 8);
  return { width, height, cellWidth };
}
