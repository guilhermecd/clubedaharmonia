import { describe, expect, it } from 'vitest';
import i18n from '../i18n';
import { teacherWithTitle } from './teacher-text';

describe('teacherWithTitle', () => {
  it.each([
    ['Ana', 'Prof. Ana'],
    ['Profeta Silva', 'Prof. Profeta Silva'],
    ['Prof. Ana', 'Prof. Ana'],
    ['profa. Ana', 'profa. Ana'],
    ['Professora Ana', 'Professora Ana'],
    ['Professor Demo', 'Professor Demo'],
  ])('%s → %s', (name, shown) => expect(teacherWithTitle(i18n.t, name)).toBe(shown));
});
