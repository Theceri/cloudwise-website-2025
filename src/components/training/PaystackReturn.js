'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, ArrowUpRight, CheckCircle2, Loader2 } from 'lucide-react';

import { trackPurchase } from '@/lib/analytics/funnel';
import { TRACKS } from '@/lib/training';

/**
 * Shows the outcome of a card payment when the customer returns from Paystack.
 *
 * The server checks once while rendering the page and passes its answer in as
 * `initialStatus`. If that answer is still "pending", this keeps asking:
 * Paystack occasionally redirects before the charge is final, and telling
 * someone their payment failed when it is merely slow is the worst possible
 * outcome here.
 *
 * Every check has its own timeout. A check that never answers must not hold
 * the spinner on screen, because the booking is usually already confirmed by
 * the time the confirmation emails finish sending.
 */

// About two minutes of checking before the "still confirming" message.
const MAX_ATTEMPTS = 30;
const CHECK_TIMEOUT_MS = 12000;

/**
 * Report the sale from the browser. The verify call does not carry the track,
 * so read it from the booking. A failure here costs one browser event only: the
 * server already reported the same Purchase with the same id.
 */
async function reportPurchase(reference) {
  try {
    const res = await fetch(`/api/registrations/${reference}/status`, { cache: 'no-store' });
    const data = await res.json();
    if (data.status !== 'paid') return;
    const track = TRACKS[data.track];
    trackPurchase({
      reference,
      track: data.track,
      name: track?.name,
      value: track?.priceKes ?? data.amount,
    });
  } catch {
    // See above.
  }
}
const RETRY_MS = 4000;

function stateFor(attemptReference, initialStatus) {
  if (!attemptReference) return 'missing';
  if (initialStatus === 'paid' || initialStatus === 'failed') return initialStatus;
  return 'checking';
}

export function PaystackReturn({ bookingReference, attemptReference, initialStatus, initialMessage }) {
  const [state, setState] = useState(() => stateFor(attemptReference, initialStatus));
  const [message, setMessage] = useState(initialMessage || '');
  const attempts = useRef(0);

  // The server saw the payment succeed, so this page did not watch it happen in
  // the browser. Report the sale once, the same as the polling path does.
  const reported = useRef(false);
  useEffect(() => {
    if (initialStatus !== 'paid' || reported.current) return;
    reported.current = true;
    reportPurchase(bookingReference);
  }, [initialStatus, bookingReference]);

  useEffect(() => {
    if (!attemptReference || initialStatus === 'paid' || initialStatus === 'failed') return undefined;

    let cancelled = false;
    let timer;

    async function check() {
      attempts.current += 1;
      try {
        const res = await fetch('/api/payments/paystack/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reference: attemptReference }),
          signal: AbortSignal.timeout(CHECK_TIMEOUT_MS),
        });
        const data = await res.json();
        if (cancelled) return;

        // A payment reference from another booking proves nothing here.
        const ours = !data.bookingReference || data.bookingReference === bookingReference;

        if (ours && data.status === 'paid') {
          setState('paid');
          reportPurchase(bookingReference);
          return;
        }
        if (ours && data.status === 'failed') {
          setState('failed');
          setMessage(data.message || 'Your card was declined.');
          return;
        }
      } catch {
        // A timeout or a dropped connection. Fall through to the retry below.
      }

      if (cancelled) return;
      if (attempts.current >= MAX_ATTEMPTS) {
        setState('unresolved');
        return;
      }
      timer = setTimeout(check, RETRY_MS);
    }

    check();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [attemptReference, bookingReference, initialStatus]);

  if (state === 'paid') {
    return (
      <Panel
        icon={<CheckCircle2 size={28} />}
        title="Payment received 🎉"
        body="Your seat is confirmed. Your receipt and preparation pack are on their way to your inbox — check spam if you do not see them in a few minutes."
      >
        <Link href="/resources" className="btn-ember text-base">
          Open your resources <ArrowUpRight size={18} />
        </Link>
      </Panel>
    );
  }

  if (state === 'failed' || state === 'missing') {
    return (
      <Panel
        tone="warn"
        icon={<AlertCircle size={28} />}
        title={state === 'missing' ? 'We could not find that payment' : 'That card did not go through'}
        body={
          state === 'missing'
            ? 'No payment reference came back from the checkout. Nothing was charged.'
            : `${message} Nothing was charged, and your place is still held.`
        }
      >
        <Link href={`/checkout/${bookingReference}`} className="btn-ember text-base">
          Try again
        </Link>
      </Panel>
    );
  }

  if (state === 'unresolved') {
    return (
      <Panel
        tone="warn"
        icon={<AlertCircle size={28} />}
        title="Still confirming"
        body="Your bank is taking longer than usual. If money left your account, your seat will be confirmed automatically and you will get an email — there is no need to pay again."
      >
        <Link href={`/checkout/${bookingReference}`} className="btn-ghost text-base">
          Back to checkout
        </Link>
      </Panel>
    );
  }

  return <ConfirmingPanel />;
}

/** The spinner. Also the server's placeholder while it checks with Paystack. */
export function ConfirmingPanel() {
  return (
    <Panel
      icon={<Loader2 size={28} className="animate-spin" />}
      title="Confirming your payment"
      body="One moment. We are checking with your bank. Please do not close this page."
    />
  );
}

function Panel({ icon, title, body, tone, children }) {
  return (
    <div className="card-dark p-8 text-center">
      <div
        className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full ${
          tone === 'warn' ? 'bg-white/[0.06] text-white/70' : 'bg-ember/15 text-ember'
        }`}
      >
        {icon}
      </div>
      <h1 className="mt-5 font-display text-2xl font-bold text-white">{title}</h1>
      <p className="mx-auto mt-3 max-w-sm text-white/60">{body}</p>
      {children && <div className="mt-7 flex justify-center">{children}</div>}
    </div>
  );
}
