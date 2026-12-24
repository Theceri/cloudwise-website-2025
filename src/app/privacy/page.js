import { LegalPage } from '@/components/LegalPage';
import { COMPANY_INFO, formatAddress } from '@/lib/constants';
import { JsonLd, breadcrumbJsonLd, webPageJsonLd } from '@/lib/seo/jsonld';

export const metadata = {
  title: 'Privacy Policy',
  description: 'How Cloudwise collects, uses and protects personal data on cloudwise.co.ke and in our services.',
  alternates: { canonical: '/privacy' },
};

export default function PrivacyPage() {
  const { legalName, email } = COMPANY_INFO;
  return (
    <LegalPage eyebrow="Legal" title="Privacy Policy" updated="24 December 2026">
      <JsonLd
        data={[
          webPageJsonLd({ type: 'WebPage', path: '/privacy', name: 'Privacy Policy' }),
          breadcrumbJsonLd([['Privacy Policy', '/privacy']]),
        ]}
      />

      <p>
        This policy explains how {legalName} (&ldquo;Cloudwise&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;) collects,
        uses and protects personal data when you use www.cloudwise.co.ke, register for our training, or work with us.
        We follow the Kenya Data Protection Act, 2019.
      </p>

      <h2>Who we are</h2>
      <p>
        {legalName} is an ICT company at {formatAddress({ withCountry: true })}. For any privacy question, email{' '}
        <a href={`mailto:${email}`}>{email}</a>.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>
          <strong>Details you give us.</strong> Your name, email address, phone number, organisation and message when
          you fill in a contact, quote or training registration form, or write to us on WhatsApp or by email.
        </li>
        <li>
          <strong>Payment details.</strong> When you pay for training, M-Pesa or our card payment provider processes
          the payment. We receive the amount, the phone number or a masked card reference, and the transaction code. We
          never see or store your full card number or M-Pesa PIN.
        </li>
        <li>
          <strong>Usage data.</strong> Pages visited, device and browser type, approximate location and how you
          arrived at the site. We collect this with cookies and similar tools from Google Analytics, Microsoft Clarity
          and Meta Pixel.
        </li>
      </ul>

      <h2>How we use it</h2>
      <ul>
        <li>To reply to enquiries and deliver the services and training you ask for.</li>
        <li>To confirm payments, send receipts, joining details and certificates.</li>
        <li>To send updates about your course or project. You can opt out of marketing messages at any time.</li>
        <li>To understand how the site is used and make it better.</li>
        <li>To meet our legal, tax and accounting duties.</li>
      </ul>
      <p>We do not sell your personal data.</p>

      <h2>Google user data</h2>
      <p>
        Our website uses Google APIs, including the Google Business Profile API, only to read the public reviews of
        our own Cloudwise business listing and show them on this site. We do not ask visitors to sign in with Google,
        and we do not access, store or share any visitor&apos;s Google account data.
      </p>
      <p>
        Cloudwise&apos;s use and transfer of information received from Google APIs adheres to the{' '}
        <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noopener noreferrer">
          Google API Services User Data Policy
        </a>
        , including the Limited Use requirements.
      </p>

      <h2>Who we share it with</h2>
      <p>
        We share personal data only with service providers that help us run our business, and only as much as each
        one needs. These include our website host (Vercel), our content and records store (Sanity), email delivery
        (Resend and Zoho), our customer records system (HubSpot), payment providers (Safaricom M-Pesa and our card
        processor), and the analytics tools named above. Some of these providers store data outside Kenya. Where they
        do, we rely on their contractual and security safeguards. We also disclose data when the law requires it.
      </p>

      <h2>How long we keep it</h2>
      <p>
        We keep enquiry and training records for as long as we need them to serve you, and payment records for as
        long as Kenyan tax law requires. After that we delete or anonymise them.
      </p>

      <h2>Your rights</h2>
      <p>
        You can ask to see the personal data we hold about you, correct it, delete it, or object to how we use it.
        Email <a href={`mailto:${email}`}>{email}</a> and we will reply within 14 days. If you are not happy with our
        reply, you can complain to the{' '}
        <a href="https://www.odpc.go.ke" target="_blank" rel="noopener noreferrer">
          Office of the Data Protection Commissioner
        </a>
        .
      </p>

      <h2>Cookies</h2>
      <p>
        The site uses cookies for analytics and to remember settings such as your colour theme. You can block or delete
        cookies in your browser settings. The site still works without them.
      </p>

      <h2>Security</h2>
      <p>
        We use encrypted connections (HTTPS), access controls and trusted providers to protect your data. No system is
        perfectly secure, so please tell us at once if you think your data with us is at risk.
      </p>

      <h2>Changes to this policy</h2>
      <p>
        We may update this policy. The date at the top of the page shows the latest version.
      </p>
    </LegalPage>
  );
}
