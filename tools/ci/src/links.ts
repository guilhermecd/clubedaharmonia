/**
 * Documentation check: relative links of Markdown files must point to files that exist.
 * Only the Markdown files a change touches are checked (`node tools/ci/src/links.ts <files…>`),
 * so an old broken link elsewhere does not block an unrelated change.
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';

/** A relative link that points nowhere. */
export interface BrokenLink {
  file: string;
  line: number;
  target: string;
}

const LINK = /!?\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g;

/** Relative link targets of a Markdown text, with their line, outside code blocks and inline code. */
export function relativeLinks(markdown: string): { line: number; target: string }[] {
  const found: { line: number; target: string }[] = [];
  let fenced = false;
  markdown.split(/\r?\n/).forEach((text, index) => {
    if (/^\s*(```|~~~)/.test(text)) {
      fenced = !fenced;
      return;
    }
    if (fenced) return;
    const outsideCode = text.replace(/`[^`]*`/g, '');
    for (const match of outsideCode.matchAll(LINK)) {
      const target = match[1]!;
      if (/^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith('#') || target.startsWith('/')) continue;
      // a path has a folder or an extension; "Fá4[♯](1)" in a musical notation is not a link
      if (!/[./]/.test(target)) continue;
      found.push({ line: index + 1, target });
    }
  });
  return found;
}

/** Broken relative links of one Markdown file (path relative to the repository root). */
export function brokenLinks(file: string, markdown: string, exists: (path: string) => boolean): BrokenLink[] {
  return relativeLinks(markdown)
    .filter(({ target }) => {
      const path = target.split('#')[0]!.split('?')[0]!;
      let decoded = path;
      try {
        decoded = decodeURIComponent(path);
      } catch {
        // keep it as written
      }
      return !exists(normalize(join(dirname(file), decoded)));
    })
    .map(({ line, target }) => ({ file, line, target }));
}

function main(): void {
  const files = process.argv.slice(2).filter((file) => /\.md$/i.test(file) && existsSync(file));
  const broken = files.flatMap((file) => brokenLinks(file, readFileSync(file, 'utf8'), existsSync));
  for (const { file, line, target } of broken) console.error(`${file}:${line}: link to a missing file: ${target}`);
  console.warn(`${files.length} Markdown file(s) checked, ${broken.length} broken link(s).`);
  if (broken.length > 0) process.exit(1);
}

if (import.meta.main) main();
