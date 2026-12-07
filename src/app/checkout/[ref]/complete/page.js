import { Suspense } from 'react';
import { after } from 'next/server';
import { notFound } from 'next/navigation';

import { ConfirmingPanel, PaystackReturn } from '@/components/training/PaystackReturn';
import { reconcilePaystack } from '@/lib/payments/paystack-reconcile';
import { normaliseReference } from '@/lib/training';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Confirming your payment',
  robots: { index: false, follow: false },
};

// Long enough for Paystack's answer and the seat to be saved. The emails and
// alerts that follow can take longer, and the customer must not wait on them.
const SERVER_CHECK_MS = 8000;

/**
 * Where Paystack sends the customer back to.
 *
 * The redirect itself proves nothing, so the server asks Paystack's API what
 * happened before showing anything reassuring. The answer streams into the
 * page: it reaches the customer even if the page's JavaScript fails to load.
 * The client component only takes over when the answer is still "pending".
 */
export default async function CheckoutCompletePage({ params, searchParams }) {
  const { ref: rawRef } = await params;
  const ref = normaliseReference(rawRef);
  const query = await searchParams;

  if (!ref) notFound();

  // Paystack appends its own transaction reference on return.
  const attemptReference = query?.reference || query?.trxref || null;

  return (
    <section className="relative overflow-hidden pt-36 pb-28 md:pt-44">
      <div className="pointer-events-none absolute inset-0 bg-ember-radial" />
      <div className="container-px relative">
        <div className="mx-auto max-w-lg">
          <Suspense fallback={<ConfirmingPanel />}>
            <ServerCheck bookingReference={ref} attemptReference={attemptReference} />
          </Suspense>
        </div>
      </div>
    </section>
  );
}

async function ServerCheck({ bookingReference, attemptReference }) {
  const initial = attemptReference ? await checkOnce(bookingReference, attemptReference) : null;
  return (
    <PaystackReturn
      bookingReference={bookingReference}
      attemptReference={attemptReference}
      initialStatus={initial?.status}
      initialMessage={initial?.message}
    />
  );
}

/**
 * One verify against Paystack, capped at SERVER_CHECK_MS. A slow check is not
 * abandoned: `after` keeps it running once the page is sent, so the seat is
 * still confirmed and the emails still go out.
 */
async function checkOnce(bookingReference, attemptReference) {
  const work = reconcilePaystack(attemptReference).catch((err) => {
    console.error('[checkout/complete] verify failed:', err?.message);
    return { status: 'pending' };
  });
  after(() => work);

  const timeout = new Promise((resolve) => setTimeout(() => resolve({ status: 'pending' }), SERVER_CHECK_MS));
  const result = await Promise.race([work, timeout]);

  // A payment reference that belongs to another booking proves nothing here.
  if (result.registration && result.registration.reference !== bookingReference) {
    return { status: 'pending' };
  }
  if (result.status === 'paid' || result.status === 'failed') {
    return { status: result.status, message: result.message || null };
  }
  return { status: 'pending' };
}
