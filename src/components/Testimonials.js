import Image from 'next/image';
import { ArrowUpRight, Quote, Star } from 'lucide-react';

import { Reveal } from '@/components/anim/Reveal';
import { COMPANY_INFO } from '@/lib/constants';
import { featuredReviews, getGoogleReviews } from '@/lib/google-reviews';

// Shown when Google is not connected or does not answer.
const ITEMS = [
  {
    quote:
      'The Cloudwise AI training completely changed how our team approaches daily tasks. Within a week, our staff were using AI to cut report-writing time in half. Incredibly practical and well-delivered.',
    name: 'TechCamp',
    role: 'Technology Training Organisation',
  },
  {
    quote:
      'We brought Cloudwise in to train our HR and operations team. Our team now uses AI every day for sourcing, communication and analysis.',
    name: 'Stratostaff',
    role: 'HR & Staffing Solutions',
  },
];

function Stars({ rating, size = 15 }) {
  return (
    <div className="flex gap-1 text-ember" aria-label={`${rating} out of 5 stars`} role="img">
      {Array.from({ length: 5 }).map((_, k) => (
        <Star key={k} size={size} fill={k < Math.round(rating) ? 'currentColor' : 'none'} className={k < Math.round(rating) ? '' : 'text-white/25'} />
      ))}
    </div>
  );
}

function monthYear(iso) {
  return new Date(iso).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'Africa/Nairobi' });
}

function Avatar({ name, photo }) {
  if (photo) {
    return <Image src={photo} alt="" width={40} height={40} className="h-10 w-10 rounded-full object-cover" />;
  }
  return (
    <span aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-full bg-ember/15 font-display font-semibold text-ember">
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

function GoogleReviewCard({ review }) {
  return (
    <figure className="card-dark relative flex h-full flex-col p-8">
      <Quote className="absolute right-7 top-7 text-ember/20" size={42} />
      <div className="mb-5">
        <Stars rating={review.rating} />
      </div>
      <blockquote className="mb-6 line-clamp-[9] text-lg leading-relaxed text-white/80">“{review.comment}”</blockquote>
      {review.reply && (
        <div className="mb-6 rounded-xl border border-white/10 bg-white/[0.03] p-4">
          <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-white/45">Our reply</p>
          <p className="line-clamp-3 text-sm leading-relaxed text-white/65">{review.reply}</p>
        </div>
      )}
      <figcaption className="mt-auto flex items-center gap-3 border-t border-white/10 pt-5">
        <Avatar name={review.name} photo={review.photo} />
        <span>
          <span className="block font-display font-semibold text-white">{review.name}</span>
          <span className="block text-sm text-white/45">Google review · {monthYear(review.date)}</span>
        </span>
      </figcaption>
    </figure>
  );
}

function QuoteCard({ item }) {
  return (
    <figure className="card-dark relative h-full p-8">
      <Quote className="absolute right-7 top-7 text-ember/20" size={42} />
      <div className="mb-5">
        <Stars rating={5} />
      </div>
      <blockquote className="text-lg leading-relaxed text-white/80">“{item.quote}”</blockquote>
      <figcaption className="mt-6 border-t border-white/10 pt-5">
        <span className="font-display font-semibold text-white">{item.name}</span>
        <span className="ml-2 text-sm text-white/45">· {item.role}</span>
      </figcaption>
    </figure>
  );
}

/**
 * Social proof band. With Google connected it shows the live rating, the
 * review count and the newest written reviews, with our replies. Without it,
 * or when Google fails, it shows the fixed quotes and the page renders as
 * before.
 */
export async function Testimonials({ eyebrow = 'Social proof', title = 'Organisations we’ve worked with' }) {
  const google = await getGoogleReviews();
  const reviews = featuredReviews(google);
  const live = google && reviews.length > 0;

  return (
    <section className="border-t border-white/10 bg-ink-800/30 py-24 md:py-32">
      <div className="container-px">
        <div className="mb-14 text-center">
          <Reveal as="p" className="eyebrow mb-4">{live ? 'Google reviews' : eyebrow}</Reveal>
          <Reveal as="h2" delay={0.05} className="mx-auto max-w-2xl text-balance font-display text-4xl font-bold text-white md:text-5xl">
            {live ? `Rated ${google.average.toFixed(1)} on Google by our clients.` : title}
          </Reveal>
          {live && (
            <Reveal delay={0.1} className="mt-6 flex flex-col items-center gap-4">
              <div className="flex items-center gap-3">
                <Stars rating={google.average} size={20} />
                <span className="text-white/70">
                  <span className="font-semibold text-white">{google.average.toFixed(1)}</span> from {google.total}{' '}
                  {google.total === 1 ? 'review' : 'reviews'}
                </span>
              </div>
              <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm">
                <a href={COMPANY_INFO.googleReviewsUrl} target="_blank" rel="noopener noreferrer" className="group inline-flex items-center gap-1.5 py-2 text-ember">
                  See all reviews on Google
                  <ArrowUpRight size={16} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </a>
                <a href={COMPANY_INFO.googleWriteReviewUrl} target="_blank" rel="noopener noreferrer" className="group inline-flex items-center gap-1.5 py-2 text-white/70 hover:text-white">
                  Leave us a review
                  <ArrowUpRight size={16} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </a>
              </div>
            </Reveal>
          )}
        </div>
        {live ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {reviews.map((r, i) => (
              <Reveal key={r.id} delay={(i % 3) * 0.08}>
                <GoogleReviewCard review={r} />
              </Reveal>
            ))}
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {ITEMS.map((t, i) => (
              <Reveal key={t.name} delay={i * 0.08}>
                <QuoteCard item={t} />
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
