import { formatUsd } from '@/lib/format';
import { getUi, label, localizeCaseStudy } from '@/lib/i18n';

/** "Ekhanei (এখানেই; ekhanei.com), formerly CellBazaar" -> "Ekhanei". Used where a short, searchable name reads better. */
export const shortName = (name = '') => name.replace(/\s*[(（].*$/, '').replace(/,\s*(formerly|previously).*$/i, '').trim() || name;

// "Other" is a catch-all, not a real cause: leave it out of sentences, FAQ answers and related-study matching.
const uniqueCategories = (cs) => [...new Set((cs.failureReasons ?? []).map((r) => r.category).filter((c) => c && c !== 'Other'))];

const yearRange = (g = {}) => (g.foundedYear && g.shutDownYear ? `${g.foundedYear}–${g.shutDownYear}` : null);

/** The short name in the page language (Bangla name when there is one, otherwise the English one). */
const nameFor = (cs, lang) => shortName(localizeCaseStudy(cs, lang).name.text);

/** Page title: targets "why X failed" / "X shutdown reasons" and carries the years. */
export function caseStudyTitle(cs, lang = 'en') {
  return getUi(lang).seo.title(nameFor(cs, lang), yearRange(cs.atAGlance));
}

/** One factual answer sentence block, assembled only from fields the editor filled in. */
export function quickAnswer(cs, lang = 'en') {
  const ui = getUi(lang);
  const g = cs.atAGlance ?? {};
  const sector = g.sector && g.sector !== 'Other' ? label(ui, 'sectors', g.sector) : null;
  const city = g.city ? label(ui, 'cities', g.city) : null;
  const parts = [ui.seo.quickIntro({ name: nameFor(cs, lang), range: yearRange(g), sector, city })];
  if (g.outcome) parts.push(ui.seo.outcome(label(ui, 'outcomes', g.outcome)));
  const cats = uniqueCategories(cs)
    .slice(0, 3)
    .map((c) => label(ui, 'categories', c));
  if (cats.length) parts.push(ui.seo.mainReasons(ui.join(cats)));
  return cats.length || g.outcome ? parts.join(' ') : '';
}

/** Q&A pairs shown on the page and in FAQPage JSON-LD. Only questions the data can answer are included. */
export function buildFaq(cs, lang = 'en') {
  const ui = getUi(lang);
  const g = cs.atAGlance ?? {};
  const name = nameFor(cs, lang);
  const faq = [];

  const cats = uniqueCategories(cs).map((c) => label(ui, 'categories', c));
  if (cats.length) faq.push({ q: ui.seo.faqWhy(name), a: ui.seo.faqWhyA(name, ui.join(cats.slice(0, 4))) });

  if (yearRange(g)) {
    faq.push({
      q: ui.seo.faqActive(name),
      a: ui.seo.faqActiveA(name, g.foundedYear, g.shutDownYear, g.outcome ? label(ui, 'outcomes', g.outcome) : null),
    });
  }

  if (g.fundingAmountUSD) faq.push({ q: ui.seo.faqFunding(name), a: ui.seo.faqFundingA(name, formatUsd(g.fundingAmountUSD)) });

  // On the Bangla page only lessons that really are in Bangla go into the answer (no mixed-language sentences).
  const lessons = localizeCaseStudy(cs, lang)
    .lessons.filter((l) => l.text && !l.englishOnly)
    .map((l) => l.text)
    .slice(0, 3);
  if (lessons.length) faq.push({ q: ui.seo.faqLearn(name), a: lessons.join(' ') });

  return faq.length >= 2 ? faq : [];
}

/** Related case studies: same sector first, then shared failure categories, then closest shutdown year. */
export function pickRelated(current, candidates, count = 3) {
  const g = current.atAGlance ?? {};
  const mine = new Set(uniqueCategories(current));
  return candidates
    .filter((c) => c.slug !== current.slug)
    .map((c) => {
      const cg = c.atAGlance ?? {};
      let score = 0;
      if (g.sector && cg.sector === g.sector) score += 3;
      score += uniqueCategories(c).filter((k) => mine.has(k)).length;
      if (g.shutDownYear && cg.shutDownYear) score += Math.max(0, 3 - Math.abs(g.shutDownYear - cg.shutDownYear)) / 3;
      return { c, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, count)
    .map((x) => x.c);
}
