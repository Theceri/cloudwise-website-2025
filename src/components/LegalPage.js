import { PageHero } from '@/components/PageHero';

/**
 * The shared frame for the privacy policy and the terms of service. Both pages
 * exist mainly so Google can check them before it publishes our OAuth app, so
 * they sit in the footer's small print and nowhere in the main navigation.
 */
export function LegalPage({ eyebrow, title, updated, children }) {
  return (
    <>
      <PageHero eyebrow={eyebrow} title={title} subtitle={`Last updated ${updated}.`} />
      <section className="border-t border-white/10 bg-ink py-16 md:py-20">
        <div className="container-px">
          <div className="prose prose-invert max-w-3xl prose-headings:font-display prose-a:text-ember prose-strong:text-white">
            {children}
          </div>
        </div>
      </section>
    </>
  );
}
