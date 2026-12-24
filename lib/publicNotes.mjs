/**
 * Research notes are shown to readers ("How was this researched? What is uncertain?"), but editors also leave
 * themselves to-dos there, such as "Consider asking the founder for comment before publishing". This removes the
 * to-dos and keeps the rest. It is a safety net: the notes themselves stay as written in the admin.
 */
const TODO_LINE = /^\W*(recommendation|suggested before publishing|to-?do)\b/i;
const TODO = /\bbefore publi(shing|cation)\b|\bconsider (asking|publishing)\b|\bthe site (must|should)\b/i;

const upperFirst = (s) => s.replace(/^[a-z]/, (c) => c.toUpperCase());

function cleanSentence(sentence) {
  if (!TODO.test(sentence)) return sentence;
  // "A fact; recheck it before publishing." keeps the fact.
  const kept = sentence.split(/;\s+/).filter((part) => !TODO.test(part));
  if (!kept.length) return '';
  const text = upperFirst(kept.join('; '));
  return /[.!?]$/.test(text) ? text : `${text}.`;
}

/** @param {string} [markdown] */
export function publicNotes(markdown = '') {
  return markdown
    .split('\n')
    .map((line) => {
      if (TODO_LINE.test(line)) return '';
      if (!TODO.test(line)) return line;
      const [, lead, body] = /^(\s*(?:[-*]\s+)?(?:\*\*[^*]+\*\*\s*)?)(.*)$/.exec(line);
      const text = body.split(/(?<=[.!?])\s+/).map(cleanSentence).filter(Boolean).join(' ');
      return text ? lead + text : '';
    })
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
