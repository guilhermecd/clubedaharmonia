import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { brokenLinks, relativeLinks } from './links.ts';

describe('relativeLinks', () => {
  it('takes relative files and folders; skips web links, anchors, code and musical notation', () => {
    const md = [
      '[a](a.md) ![foto](../telas/x.png) [pasta](trilha/) [web](https://x.y) [âncora](#topo)',
      '`[code](nope.md)` [mail](mailto:a@b.c) Fá4[♯](1)',
      '```',
      '[in fence](nope.md)',
      '```',
      '[com título](b.md "título") [com âncora](c.md#parte)',
    ].join('\n');
    assert.deepEqual(
      relativeLinks(md).map((l) => l.target),
      ['a.md', '../telas/x.png', 'trilha/', 'b.md', 'c.md#parte'],
    );
  });
});

describe('brokenLinks', () => {
  it('resolves from the folder of the file and decodes %20', () => {
    const exists = (p: string) => ['docs/telas/x.png', 'docs/implementacao-v2/a b.md'].includes(p.replace(/\\/g, '/'));
    const md = '[ok](../telas/x.png) [ok2](a%20b.md) [ruim](falta.md)';
    assert.deepEqual(brokenLinks('docs/implementacao-v2/r.md', md, exists), [
      { file: 'docs/implementacao-v2/r.md', line: 1, target: 'falta.md' },
    ]);
  });
});
