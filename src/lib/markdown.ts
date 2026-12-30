import MarkdownIt from 'markdown-it';
import { SECTIONS, type Body } from './note.ts';

/*
 * `html: false` means HTML typed in Markdown is shown as text and never runs.
 * markdown-it also refuses javascript: and data: links on its own.
 */
const md = new MarkdownIt({ html: false, linkify: true });
md.disable('image');
const escape = md.utils.escapeHtml;

// Section titles are h2, so headings inside a section start at h3.
md.renderer.rules.heading_open = (tokens, i) => `<h${level(tokens[i].tag)}>`;
md.renderer.rules.heading_close = (tokens, i) => `</h${level(tokens[i].tag)}>\n`;
const level = (tag: string) => Math.min(6, Math.max(3, Number(tag[1])));

md.renderer.rules.fence = (tokens, i, _options, env: { id: string; count: number }) => {
  const { info, content } = tokens[i];
  const [kind, ...rest] = info.trim().split(/\s+/);
  if (kind === 'pin') return pins(rest.join(' '), content, `${env.id}-${++env.count}`);
  return `<div class="cmd"><pre><code>${escape(content.replace(/\n$/, ''))}</code></pre><button type="button" class="copy only-js">Salin</button></div>\n`;
};
md.renderer.rules.code_block = md.renderer.rules.fence;

/**
 * Interactive block. Every line is one gold pin: "2 | Penjelasan".
 * All panels are in the HTML; without JavaScript they show as a list.
 */
function pins(question: string, content: string, id: string) {
  const items = content
    .split('\n')
    .map((line) => line.split('|'))
    .filter((parts) => parts.length > 1)
    .map(([pin, ...text]) => ({ pin: escape(pin.trim()), text: md.renderInline(text.join('|').trim()) }));
  if (!items.length) return '';
  const label = escape(question || 'Pilih pin');
  const tabs = items.map(
    ({ pin }, i) =>
      `<button type="button" role="tab" id="${id}-tab-${i}" aria-controls="${id}-panel-${i}" aria-selected="${i === 0}" tabindex="${i ? -1 : 0}" aria-label="${pin}, posisi ${i + 1}">${pin}</button>`,
  );
  const panels = items.map(
    ({ pin, text }, i) =>
      `<p class="panel${i ? '' : ' on'}" role="tabpanel" id="${id}-panel-${i}" aria-labelledby="${id}-tab-${i}"><strong>${pin}</strong> ${text}</p>`,
  );
  return `${question ? `<h4>${label}</h4>` : ''}<div class="pinset" data-pins><div class="pins" role="tablist" aria-label="${label}">${tabs.join('')}</div><div class="panels">${panels.join('')}</div></div>\n`;
}

export function renderBody(body: Body): Body {
  const html: Body = {};
  for (const { key, id } of SECTIONS) {
    const section = body[key];
    if (section?.text) html[key] = { gist: section.gist, text: md.render(section.text, { id, count: 0 }) };
  }
  return html;
}
