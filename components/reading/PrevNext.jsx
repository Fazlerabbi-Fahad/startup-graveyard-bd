import Link from 'next/link';
import { yearsSpan } from '@/lib/format';
import { cardText, getUi, localePath } from '@/lib/i18n';
import { Icon } from '../Icons';

function Card({ cs, direction, lang }) {
  const ui = getUi(lang);
  const text = cardText(cs, lang);
  const isPrev = direction === 'prev';
  const span = yearsSpan(cs.atAGlance, lang === 'bn' ? ui : undefined);
  return (
    <Link
      href={localePath(lang, `/case-studies/${cs.slug}`)}
      className={`group flex h-full flex-col rounded-3xl bg-surface p-6 transition-[transform,background-color] duration-300 hover:-translate-y-1 sm:p-8 motion-reduce:hover:translate-y-0 ${
        isPrev ? '' : 'sm:items-end sm:text-right'
      }`}
    >
      <span className="label inline-flex items-center gap-2">
        {isPrev && <Icon name="arrowLeft" className="size-4" />}
        {isPrev ? ui.cs.prev : ui.cs.next}
        {!isPrev && <Icon name="arrowRight" className="size-4" />}
      </span>
      <span className="mt-4 font-display text-2xl leading-tight font-extrabold tracking-tight group-hover:text-accent">{text.name}</span>
      {text.tagline && <span className="mt-2 font-serif text-[1.05rem] leading-relaxed text-muted">{text.tagline}</span>}
      {span && <span className="label mt-4">{span}</span>}
    </Link>
  );
}

export function PrevNext({ prev, next, lang = 'en' }) {
  if (!prev && !next) return null;
  return (
    <nav aria-label={getUi(lang).cs.moreNav} className="mx-auto mt-24 max-w-7xl px-5 sm:px-8">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>{prev && <Card cs={prev} direction="prev" lang={lang} />}</div>
        <div>{next && <Card cs={next} direction="next" lang={lang} />}</div>
      </div>
    </nav>
  );
}
