import Link from 'next/link';
import { getUi, localePath } from '@/lib/i18n';

/** The disclaimer. The light humour stays in the label; the text is plain. */
export function Undertakers({ compact = false, lang = 'en' }) {
  const ui = getUi(lang).undertakers;
  return (
    <aside aria-labelledby="undertakers-title" className={`rounded-3xl bg-surface ${compact ? 'p-6 sm:p-8' : 'p-8 sm:p-12'}`} data-reveal="">
      <p id="undertakers-title" className="label">
        {ui.eyebrow}
      </p>
      <div className={`mt-4 max-w-[62ch] font-serif leading-relaxed ${compact ? 'text-lg' : 'text-xl'}`}>
        <p>{ui.p1}</p>
        <p className="mt-4 text-muted">
          {ui.p2a}
          <Link href={`${localePath(lang, '/about')}#contribute`} className="link">
            {ui.p2link}
          </Link>
          {ui.p2b}
        </p>
      </div>
    </aside>
  );
}
