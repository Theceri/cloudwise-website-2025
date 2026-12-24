#!/usr/bin/env node
/**
 * Connects the website to the Cloudwise Google Business Profile, once.
 *
 *   node scripts/google-reviews-connect.mjs          prints the four settings
 *   node scripts/google-reviews-connect.mjs --save   also writes them to .env.local
 *
 * Before you run it, put the OAuth client ID and secret (a "Desktop app" client
 * in project 1024817536675) in .env.local as GOOGLE_BUSINESS_CLIENT_ID and
 * GOOGLE_BUSINESS_CLIENT_SECRET, or set them in the shell.
 *
 * The script opens Google's sign-in page. Sign in as cloudwisehq@gmail.com and
 * allow access. Google sends the browser back to a one-off server on this
 * computer, the script swaps the code for a refresh token, finds the profile's
 * account and location, and reads the reviews once to prove that it works.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import { spawn } from 'node:child_process';

const SCOPE = 'https://www.googleapis.com/auth/business.manage';
const OWNER = 'cloudwisehq@gmail.com';
const SAVE = process.argv.includes('--save');

try {
  process.loadEnvFile('.env.local');
} catch {
  // No .env.local: the values must come from the shell.
}

const clientId = process.env.GOOGLE_BUSINESS_CLIENT_ID;
const clientSecret = process.env.GOOGLE_BUSINESS_CLIENT_SECRET;
if (!clientId || !clientSecret) {
  console.error('Set GOOGLE_BUSINESS_CLIENT_ID and GOOGLE_BUSINESS_CLIENT_SECRET in .env.local first.');
  process.exit(1);
}

function openBrowser(url) {
  const [cmd, args] =
    process.platform === 'win32'
      ? ['rundll32', ['url.dll,FileProtocolHandler', url]]
      : process.platform === 'darwin'
        ? ['open', [url]]
        : ['xdg-open', [url]];
  spawn(cmd, args, { stdio: 'ignore', detached: true }).on('error', () => {}).unref();
}

async function getJson(url, token) {
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = body.error?.message || JSON.stringify(body);
    const hint =
      res.status === 429 || /quota/i.test(msg)
        ? '\nThe quota is 0: Google has not approved this project yet, or approved a different one.'
        : /has not been used|is disabled|SERVICE_DISABLED/i.test(msg)
          ? '\nSwitch on the API named in the message: Google Cloud > APIs & Services > Library.'
          : '';
    throw new Error(`${res.status} from ${new URL(url).host}: ${msg}${hint}`);
  }
  return body;
}

/** Waits for Google to send the browser back with ?code=..., then returns it. */
function signIn() {
  const verifier = crypto.randomBytes(32).toString('base64url');
  const challenge = crypto.createHash('sha256').update(verifier).digest('base64url');
  const state = crypto.randomBytes(16).toString('hex');

  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const url = new URL(req.url, 'http://127.0.0.1');
      if (url.pathname !== '/') {
        res.writeHead(404).end();
        return;
      }
      const done = (text) => {
        res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' }).end(text);
        server.close();
      };
      if (url.searchParams.get('state') !== state) {
        done('This sign-in did not start here. Close this tab and run the script again.');
        reject(new Error('state mismatch'));
      } else if (url.searchParams.get('error')) {
        done(`Google said: ${url.searchParams.get('error')}. Close this tab.`);
        reject(new Error(`Google refused: ${url.searchParams.get('error')}`));
      } else {
        done('Connected. You can close this tab and go back to the terminal.');
        resolve({ code: url.searchParams.get('code'), verifier, redirectUri: server.redirectUri });
      }
    });

    server.listen(0, '127.0.0.1', () => {
      server.redirectUri = `http://127.0.0.1:${server.address().port}`;
      const auth = new URL('https://accounts.google.com/o/oauth2/v2/auth');
      auth.search = new URLSearchParams({
        client_id: clientId,
        redirect_uri: server.redirectUri,
        response_type: 'code',
        scope: SCOPE,
        access_type: 'offline',
        prompt: 'consent',
        login_hint: OWNER,
        state,
        code_challenge: challenge,
        code_challenge_method: 'S256',
      }).toString();
      console.log(`\nOpening Google sign-in. Sign in as ${OWNER}.`);
      console.log('If no browser opens, paste this address into one:\n');
      console.log(`${auth}\n`);
      openBrowser(auth.toString());
    });
  });
}

async function exchange({ code, verifier, redirectUri }) {
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      code,
      code_verifier: verifier,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code',
    }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`token exchange failed: ${data.error} ${data.error_description || ''}`);
  if (!data.refresh_token) throw new Error('Google sent no refresh token. Remove the app at myaccount.google.com/permissions and run again.');
  return data;
}

async function findLocation(token) {
  const { accounts = [] } = await getJson('https://mybusinessaccountmanagement.googleapis.com/v1/accounts', token);
  const found = [];
  for (const account of accounts) {
    const url = new URL(`https://mybusinessbusinessinformation.googleapis.com/v1/${account.name}/locations`);
    url.searchParams.set('readMask', 'name,title,websiteUri');
    url.searchParams.set('pageSize', '100');
    const { locations = [] } = await getJson(url, token);
    for (const loc of locations) {
      found.push({ path: `${account.name}/${loc.name}`, title: loc.title, website: loc.websiteUri || '' });
    }
  }
  if (!found.length) throw new Error(`${OWNER} manages no Business Profile locations. Did you sign in with another account?`);

  console.log('\nProfiles this account manages:');
  for (const f of found) console.log(`  ${f.path}  ${f.title}  ${f.website}`);
  return found.find((f) => /cloudwise/i.test(f.title) || /cloudwise\.co\.ke/.test(f.website)) || found[0];
}

function saveToEnvLocal(values) {
  const file = '.env.local';
  let text = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  for (const [key, value] of Object.entries(values)) {
    const line = `${key}=${value}`;
    const re = new RegExp(`^${key}=.*$`, 'm');
    text = re.test(text) ? text.replace(re, line) : `${text.replace(/\s*$/, '')}\n${line}\n`;
  }
  fs.writeFileSync(file, text);
  console.log(`\nSaved to ${file}.`);
}

try {
  const tokens = await exchange(await signIn());
  const location = await findLocation(tokens.access_token);
  console.log(`\nUsing: ${location.title} (${location.path})`);

  const test = await getJson(`https://mybusiness.googleapis.com/v4/${location.path}/reviews?pageSize=1`, tokens.access_token);
  console.log(`Reviews read: ${test.averageRating ?? '-'} stars from ${test.totalReviewCount ?? 0} reviews.`);

  const values = {
    GOOGLE_BUSINESS_CLIENT_ID: clientId,
    GOOGLE_BUSINESS_CLIENT_SECRET: clientSecret,
    GOOGLE_BUSINESS_REFRESH_TOKEN: tokens.refresh_token,
    GOOGLE_BUSINESS_LOCATION: location.path,
  };
  console.log('\nAdd these four to Vercel (Sensitive, Production and Preview):\n');
  for (const [k, v] of Object.entries(values)) console.log(`${k}=${v}`);
  if (SAVE) saveToEnvLocal(values);
  process.exit(0);
} catch (err) {
  console.error(`\nStopped: ${err.message}`);
  process.exit(1);
}
