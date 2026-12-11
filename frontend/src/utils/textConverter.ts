export function plainToHtml(text: string): string {
  if (!text) return "";

  return text
    .split("\n")
    .map(line => `<p>${line || "<br>"}</p>`)
    .join("");
}


export function htmlToPlain(html: string): string {
  if (!html) return "";

  const div = document.createElement("div");
  div.innerHTML = html;

  return div.innerText
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}