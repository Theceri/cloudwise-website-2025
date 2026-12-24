import Link from 'next/link';
import { LegalPage } from '@/components/LegalPage';
import { COMPANY_INFO } from '@/lib/constants';
import { JsonLd, breadcrumbJsonLd, webPageJsonLd } from '@/lib/seo/jsonld';

export const metadata = {
  title: 'Terms of Service',
  description: 'The terms that apply when you use cloudwise.co.ke or buy Cloudwise training and services.',
  alternates: { canonical: '/terms' },
};

export default function TermsPage() {
  const { legalName, email } = COMPANY_INFO;
  return (
    <LegalPage eyebrow="Legal" title="Terms of Service" updated="24 December 2026">
      <JsonLd
        data={[
          webPageJsonLd({ type: 'WebPage', path: '/terms', name: 'Terms of Service' }),
          breadcrumbJsonLd([['Terms of Service', '/terms']]),
        ]}
      />

      <p>
        These terms apply when you use www.cloudwise.co.ke or buy training or services from {legalName}
        (&ldquo;Cloudwise&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;). By using the site or paying for a service, you
        agree to them.
      </p>

      <h2>Using the website</h2>
      <p>
        You may use the site for lawful purposes. Do not try to break, overload or get unauthorised access to the site
        or its systems. The text, designs, logos and course materials on the site belong to Cloudwise unless we say
        otherwise. You may not copy them for commercial use without our written permission.
      </p>

      <h2>Training</h2>
      <ul>
        <li>Your seat is confirmed when we receive full payment and send you a confirmation.</li>
        <li>
          Prices are in Kenya shillings and include any taxes we must charge, unless the page says otherwise.
        </li>
        <li>
          We do not give refunds. If you cannot attend, you can move your seat once to a later date: Kickstart any time
          before the session, Essentials with 3 days&apos; notice, and the Programme with 5 days&apos; notice.
        </li>
        <li>If we cancel or move a session, you keep your seat on the new date or choose another date.</li>
        <li>
          A Cloudwise certificate confirms that you completed the course. It is not a job offer or a promise of
          employment.
        </li>
      </ul>

      <h2>Projects and services</h2>
      <p>
        Software, website and consulting projects run under a separate written quotation or agreement. If that
        agreement conflicts with these terms, the agreement applies.
      </p>

      <h2>Payments</h2>
      <p>
        We take payment through M-Pesa and card payment providers. Their own terms also apply to the payment.
      </p>

      <h2>Third-party content</h2>
      <p>
        The site shows content from other services, such as Google reviews of our business, and links to other
        websites. We are not responsible for content on sites we do not control.
      </p>

      <h2>Limits of liability</h2>
      <p>
        We provide the site and its free resources &ldquo;as is&rdquo;. As far as the law allows, we are not liable for
        indirect or consequential loss from using the site. Our total liability for any paid service is limited to the
        amount you paid for that service.
      </p>

      <h2>Privacy</h2>
      <p>
        Our <Link href="/privacy">Privacy Policy</Link> explains how we handle personal data.
      </p>

      <h2>Governing law</h2>
      <p>These terms are governed by the laws of Kenya. The courts of Kenya settle any dispute.</p>

      <h2>Changes and contact</h2>
      <p>
        We may update these terms. The date at the top of the page shows the latest version. For any question, email{' '}
        <a href={`mailto:${email}`}>{email}</a>.
      </p>
    </LegalPage>
  );
}
