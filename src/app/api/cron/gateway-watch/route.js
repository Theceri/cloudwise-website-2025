import { NextResponse } from 'next/server';

import { sendEmail, emailConfig } from '@/lib/email/send';
import { isAuthorisedJob } from '@/lib/security';
import { writeClient } from '@/sanity/lib/writeClient';
import { openwaSessionStatus, whatsappSessionStatus } from '@/lib/whatsapp/send';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

/**
 * The outside watch on the WhatsApp gateways.
 *
 * WAHA and OpenWA run on the One Voice server and watch each other there. That
 * covers one gateway failing, but not the whole server going down, because
 * then nothing on the server can send. This check runs from outside: a GitHub
 * Actions schedule calls it every 5 minutes (.github/workflows/gateway-watch.yml),
 * because the Vercel Hobby plan only allows daily crons.
 *
 * When neither gateway can send for 10 minutes, it emails the admins, then
 * again every 3 hours while the outage lasts, and once when WhatsApp is back.
 * The outage record lives in one Sanity document.
 */

const STATE_ID = 'systemStatus.gatewayWatch';
const ALERT_AFTER_MS = 10 * 60 * 1000;
const REMIND_EVERY_MS = 3 * 60 * 60 * 1000;

const eat = (iso) =>
  new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Africa/Nairobi',
  }).format(new Date(iso));

/** True when 14:00 UTC (17:00 EAT, the evening report) fell inside the outage. */
function coveredDigest(sinceIso, now) {
  const since = new Date(sinceIso);
  const digest = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 14));
  if (digest > now) digest.setUTCDate(digest.getUTCDate() - 1);
  return digest >= since;
}

function describe(waha, openwa) {
  const unreachable = waha.status === 'UNREACHABLE' && openwa.status === 'UNREACHABLE';
  return {
    unreachable,
    cause: unreachable
      ? 'The One Voice server (38.242.149.187) does not answer. It may be down, or its network or nginx may have failed.'
      : 'The server answers, but neither WhatsApp session can send. The phone may need to link the devices again.',
    lines: [`WAHA: ${waha.status}`, `OpenWA: ${openwa.status}`],
  };
}

async function alertAdmins(subject, paragraphs) {
  const { admins } = emailConfig();
  if (!admins.length) return { ok: false, skipped: true, reason: 'no admin addresses' };
  const html = paragraphs.map((p) => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('');
  return sendEmail({ to: admins, subject, html, text: paragraphs.join('\n\n') });
}

export async function GET(request) {
  if (!isAuthorisedJob(request)) {
    return NextResponse.json({ error: 'Unauthorised' }, { status: 401 });
  }

  const [waha, openwa] = await Promise.all([whatsappSessionStatus(), openwaSessionStatus()]);
  const working = waha.ok || openwa.ok;
  const now = new Date();
  const state = (await writeClient.getDocument(STATE_ID).catch(() => null)) || null;
  const outage = state?.down ? state : null;
  let action = 'none';

  if (working) {
    if (outage) {
      if (outage.alertedAt) {
        const sent = await alertAdmins('WhatsApp alerts are working again', [
          `WhatsApp alerts are working again. They stopped at ${eat(outage.since)} EAT and came back by ${eat(now.toISOString())} EAT.`,
          `WAHA: ${waha.status}<br>OpenWA: ${openwa.status}`,
          ...(coveredDigest(outage.since, now)
            ? ['The evening AI training signup report went out during the outage, so it did not reach WhatsApp. It is in your email.']
            : []),
        ]);
        action = sent.ok ? 'recovery email sent' : 'recovery email failed';
      } else {
        action = 'short outage cleared before any alert';
      }
      await writeClient.createOrReplace({ _id: STATE_ID, _type: 'systemStatus', down: false, lastOkAt: now.toISOString() });
    }
  } else {
    const since = outage?.since || now.toISOString();
    const downFor = now - new Date(since);
    const lastAlert = outage?.alertedAt ? now - new Date(outage.alertedAt) : null;
    const due = lastAlert === null ? downFor >= ALERT_AFTER_MS : lastAlert >= REMIND_EVERY_MS;
    let alertedAt = outage?.alertedAt || null;

    if (due) {
      const { cause, lines, unreachable } = describe(waha, openwa);
      const sent = await alertAdmins(
        lastAlert === null ? 'WhatsApp alerts are down' : 'Reminder: WhatsApp alerts are still down',
        [
          `No WhatsApp gateway has been able to send since ${eat(since)} EAT. Website alerts and the evening signup report will reach email only.`,
          cause,
          lines.join('<br>'),
          unreachable
            ? 'Check the server in the Contabo panel, or ask Claude to look at it over SSH.'
            : 'Ask Claude to check /usr/local/bin/wa-crosswatch.py on the One Voice server. If a session asks for a QR code or pairing code, the phone must link it again.',
        ]
      );
      if (sent.ok) alertedAt = now.toISOString();
      action = sent.ok ? 'alert email sent' : 'alert email failed';
    } else {
      action = alertedAt ? 'down, already alerted' : 'down, waiting before alerting';
    }

    await writeClient.createOrReplace({
      _id: STATE_ID,
      _type: 'systemStatus',
      down: true,
      since,
      alertedAt,
      lastStatus: `WAHA ${waha.status}, OpenWA ${openwa.status}`,
    });
  }

  return NextResponse.json({
    ok: working,
    waha: waha.status,
    openwa: openwa.status,
    action,
  });
}
