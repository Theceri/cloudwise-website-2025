# Setting up training registrations and payments

This guide takes you from a fresh checkout to a real person registering on the
website, paying by M-Pesa, the money landing in the Cloudwise Equity account,
and everyone getting the right email.

**Written for a beginner.** Every step says where to go, what to click, and what
to paste. If a step confuses you, do not skip it — the later steps depend on it.

**Time needed:** about 90 minutes of your own work, plus waiting time for
Safaricom and Paystack to approve things (a few hours to a few days).

---

## Contents

1. [How the whole thing works](#1-how-the-whole-thing-works)
2. [Before you start](#2-before-you-start)
3. [Sanity — where registrations are stored](#3-sanity--where-registrations-are-stored)
4. [Resend — sending email](#4-resend--sending-email)
5. [A tunnel, so payment providers can reach your laptop](#5-a-tunnel-so-payment-providers-can-reach-your-laptop)
6. [M-Pesa (Daraja) — taking payments](#6-m-pesa-daraja--taking-payments)
7. [Paystack — taking card payments](#7-paystack--taking-card-payments)
8. [Getting the money into the Equity account](#8-getting-the-money-into-the-equity-account)
9. [Scheduled emails (reminders and the 5pm round-up)](#9-scheduled-emails-reminders-and-the-5pm-round-up)
10. [Going live on Vercel](#10-going-live-on-vercel)
11. [The full end-to-end test](#11-the-full-end-to-end-test)
12. [When something goes wrong](#12-when-something-goes-wrong)

---

## 1. How the whole thing works

Someone signs up and pays. Here is every step, and who does it:

```
  Person fills the form on the website
              │
              ▼
  We save a registration and give it a reference like A7F3K2
              │
              ├──► Email to them:  "you're nearly in, here's how to pay"
              └──► Email to you:   "new signup" + the full roster so far
              │
              ▼
  They pay — one of two ways:
     • M-Pesa: a PIN prompt on their phone (or they pay the paybill by hand)
     • Card:   Paystack's secure checkout
              │
              ▼
  The provider tells our website the payment succeeded
              │
              ├──► Email to them:  receipt + confirmed seat
              ├──► Email to them:  the preparation pack
              ├──► Email to you:   "payment received" + the full roster
              └──► The money is swept into the Cloudwise bank account
              │
              ▼
  3 days before, and the day before:  reminder emails
  The day after it ends:              the follow-up toolkit email
  Every day at 5pm:                   the round-up email to you
```

**There is no separate backend.** All of it runs inside this Next.js website, in
`src/app/api/*`. You deploy the site and everything above comes with it.

### The one thing to understand about the money

M-Pesa payments go to the **Cloudwise paybill**. Card payments go to **Paystack**.
These are two different pots:

- **Card money** sits in your Paystack balance, and Paystack pays it into your
  bank on its own schedule. Nothing for us to do.
- **M-Pesa money** sits in the Cloudwise paybill. To get it into Equity
  automatically, the website sends it there itself — that is section 8.

---

## 2. Before you start

Open a text file on your computer called `my-keys.txt`. As you go through this
guide you will collect about fifteen secret values. Paste each one into that
file as you get it, with a label. At the end you will copy them all into one
place at once.

> **Keep that file private.** These keys can move real money. Never paste them
> into WhatsApp, never commit them to git, never email them.

You also need:

- The project open on your computer: `D:\projects\cloudwise-website-2025`
- Node.js installed (you already have it — the website runs)
- A terminal. On Windows, use **PowerShell**.

### Where the keys eventually go

There are two places:

| Where | What for | How |
|---|---|---|
| `.env.local` in the project folder | Testing on your own computer | Open the file in a text editor |
| Vercel → Project → Settings → Environment Variables | The live website | Paste them in the browser |

`.env.local` already exists and already has the new lines in it, waiting to be
filled. `.env.example` is the master list with comments — look there if you
forget what a setting does.

---

## 3. Sanity — where registrations are stored

Registrations, payments and the roster all live in Sanity, which the blog
already uses. You do not need a new account. You only need to be sure the write
token is present.

1. Open `.env.local` in the project folder.
2. Find the line `SANITY_API_WRITE_TOKEN=`. If there is a long value after the
   `=`, you are done — skip to section 4.
3. If it is empty: go to <https://www.sanity.io/manage>, click your project,
   then **API** in the left menu, then the **Tokens** tab.
4. Click **Add API token**. Name it `website-writes`. Set permissions to
   **Editor**. Click **Save**.
5. Copy the token that appears — **it is shown only once**. Paste it after
   `SANITY_API_WRITE_TOKEN=` in `.env.local`.

**How to check it worked:** run `npm run dev`, open
<http://localhost:3000/studio>, and look at the left menu. You should now see a
**Training** section with "Women Biz360 masterclass", "Individual cohorts",
"Paid", "Awaiting payment" and "Payments" inside it. That is your admin screen —
every registration will appear there.

### Getting the roster out as a spreadsheet

Every admin email — each new signup, each payment, and the 5pm round-up —
arrives with the full roster attached as a `.csv` file. Double-click it and it
opens in Excel. It carries more than the table in the email body does: the
profiling answers, the cohort, the receipt, the settlement state, and both
timestamps in Nairobi time.

When you want the list *now* rather than the version attached to whichever alert
you happen to have open, use the download link:

```
https://www.cloudwise.co.ke/api/registrations/export?secret=YOUR_CRON_SECRET
```

It takes optional filters, which is the quickest way to hand the partner their
attendees or print a register for one cohort:

| Add to the address | You get |
|---|---|
| `&status=paid` | Only people who have actually paid |
| `&track=wbh-masterclass` | Only the Women Biz360 masterclass |
| `&track=individual` | Only the AI Productivity Training |
| `&cohortId=2026-10` | Only that month's cohort |

Filters combine: `&track=individual&cohortId=2026-10&status=paid`.

> The link contains your `CRON_SECRET`, so treat it like a password — do not
> post it in a group chat. Send the downloaded file, not the link.

---

## 4. Resend — sending email

Resend delivers every email in the flow. The free tier is enough to start.

### 4.1 Create the account

1. Go to <https://resend.com> and click **Sign up**. Use your Cloudwise email.
2. Verify your email address when the confirmation arrives.

### 4.2 Add your domain

This is what makes emails arrive in the inbox rather than spam.

1. In Resend, click **Domains** in the left menu, then **Add Domain**.
2. Type `cloudwise.co.ke` and click **Add**.
3. Resend now shows a table of DNS records — usually three: one `MX` and two
   `TXT` records (DKIM and SPF).
4. Open a second browser tab and log in to wherever `cloudwise.co.ke` is managed
   (your domain registrar or hosting control panel). Find **DNS** or **DNS Zone
   Editor**.
5. For each row Resend shows you, add a matching record:
   - **Type** — copy from Resend (`MX`, `TXT`)
   - **Name / Host** — copy from Resend. If your panel already appends the
     domain, enter only the part before `.cloudwise.co.ke`.
   - **Value / Points to** — copy from Resend exactly, including any quotes
   - **Priority** — only for the MX record; copy the number from Resend
6. Save each record.
7. Go back to Resend and click **Verify DNS Records**. It usually takes 5–30
   minutes. Click it again after a coffee. When all rows go green, you are done.

> If verification is still failing after an hour, the most common cause is the
> **Name** field: you entered `send.cloudwise.co.ke` where the panel wanted just
> `send`. Check what your existing records look like and match that style.

### 4.3 Get the API key

1. Click **API Keys** in the left menu, then **Create API Key**.
2. Name it `cloudwise-website`. Permission: **Sending access**. Click **Add**.
3. Copy the key (starts with `re_`) into `my-keys.txt` as `RESEND_API_KEY`.

### 4.4 Fill in the settings

In `.env.local`:

```env
RESEND_API_KEY=re_xxxxxxxxxxxxxxxxxxxx
EMAIL_FROM=Cloudwise Training <training@cloudwise.co.ke>
EMAIL_REPLY_TO=hello@cloudwise.co.ke
ADMIN_EMAILS=paul@cloudwise.co.ke,meg@elevatesmes.co.ke
```

`ADMIN_EMAILS` is who gets the "new signup" alerts and the 5pm round-up.
Separate addresses with commas, no spaces needed. **Put your partner's address
here** — that is how Women Biz360 Hub sees their own signups.

You also need a `CRON_SECRET` before the next step. Generate one — do not make it
up, and do not reuse an example:

```powershell
-join ((1..32) | ForEach-Object { '0123456789abcdef'[(Get-Random -Max 16)] })
```

Put the result in `.env.local`:

```env
CRON_SECRET=paste-the-generated-value-here
```

> **Never write the real value into this file, a README, a commit message or a
> chat.** This one string is the key to every protected route: it can mark a
> booking paid, download the full customer list, send email from your domain and
> trigger the cron jobs. This repository is public. If it ever does get
> committed, generating a fresh one and updating `.env.local` and Vercel takes a
> minute and makes the leaked value worthless.

### 4.5 Test it — send yourself every email

Start the site:

```powershell
npm run dev
```

Then in your browser, open (replacing the secret with yours):

```
http://localhost:3000/api/test/emails?secret=YOUR_CRON_SECRET
```

You will see a list of every email the system sends. To **look at one** without
sending it, add `&template=` and a name:

```
http://localhost:3000/api/test/emails?secret=YOUR_SECRET&template=welcome-pack
```

That renders the email in your browser exactly as it will arrive.

To **actually send all of them to yourself**, open a second PowerShell window
and run:

```powershell
Invoke-RestMethod -Method Post `
  -Uri "http://localhost:3000/api/test/emails?secret=YOUR_SECRET" `
  -ContentType "application/json" `
  -Body '{"to":"you@example.com"}'
```

Check your inbox. You should get thirteen emails, each with `[TEST]` at the
front of the subject. Read them on your phone as well as your laptop — that is
where most people will read them.

**If nothing arrives:** look at the PowerShell window running `npm run dev`. A
line starting `[email]` will tell you what went wrong. The usual causes are a
mistyped API key, or the domain not yet verified in Resend.

---

## 5. A tunnel, so payment providers can reach your laptop

Safaricom and Paystack need to send messages *to* your website when a payment
finishes. They cannot reach `localhost` — that address only exists on your own
machine. A tunnel gives your laptop a temporary public web address.

**You only need this while testing on your computer.** On the live site, the
real domain is used automatically.

### Install and run it

The easiest option is Cloudflare's, which needs no account:

```powershell
winget install --id Cloudflare.cloudflared
```

Then, with `npm run dev` already running in another window:

```powershell
cloudflared tunnel --url http://localhost:3000
```

It prints something like:

```
Your quick Tunnel has been created! Visit it at:
https://tasty-blue-panda-1234.trycloudflare.com
```

Copy that `https://...` address into `.env.local`:

```env
PUBLIC_BASE_URL=https://tasty-blue-panda-1234.trycloudflare.com
```

**Then stop and restart `npm run dev`** — environment variables are only read at
startup.

> **The address changes every time you restart the tunnel.** Whenever you
> restart it, paste the new address into `.env.local`, restart `npm run dev`,
> and update the callback URLs in Paystack. This is annoying but temporary.
>
> `ngrok` (<https://ngrok.com>) works the same way and gives a stable address on
> a paid plan, if you find yourself doing this a lot.

---

## 6. M-Pesa (Daraja) — taking payments

### 6.1 Create a Daraja account and app

1. Go to <https://developer.safaricom.co.ke> and click **Sign Up**. Use your
   Cloudwise email. Verify the email when it arrives.
2. Log in, click your name in the top right, then **My Apps**.
3. Click **Add a new app**.
4. Name it `Cloudwise Website`.
5. Tick these products:
   - **Lipa Na M-Pesa Sandbox** (this is the STK push — the PIN prompt)
   - **M-Pesa Sandbox** (this covers the rest)
6. Click **Create App**.
7. Click the app you just made. You will see **Consumer Key** and **Consumer
   Secret**, each with a "show" eye icon. Copy both into `my-keys.txt`.

### 6.2 Get the sandbox test credentials

1. In the left menu, click **APIs**, then **Simulator**, then look for the
   **Lipa Na M-Pesa Online** section. There is also a **Test Credentials** page
   under your account menu.
2. Note down:
   - **Shortcode 1**: usually `174379` — the sandbox paybill
   - **Lipa Na Mpesa Online Passkey**: a long string starting `bfb279f9...`
   - **Test MSISDN**: `254708374149` — the fake phone number that always works

### 6.3 Fill in the settings

In `.env.local`:

```env
MPESA_ENVIRONMENT=sandbox
MPESA_CONSUMER_KEY=paste_your_consumer_key
MPESA_CONSUMER_SECRET=paste_your_consumer_secret
MPESA_SHORTCODE=174379
MPESA_PASSKEY=paste_the_long_passkey
MPESA_DISPLAY_PAYBILL=4131947
```

`MPESA_DISPLAY_PAYBILL` is the number shown to customers on the "pay by paybill"
instructions. Keep it as the real Cloudwise paybill `4131947` even in sandbox,
so you can check the instructions read correctly.

Restart `npm run dev`.

### 6.3b Test mode — charge Ksh 2 instead of the real price

Testing against a **production** paybill means every prompt moves real money.
Rather than paying Ksh 13,500 to test a checkout, set this in `.env.local`:

```
TEST_PAYMENT_AMOUNT_KES=2
```

With it set, a new registration is charged Ksh 2 instead of the track price.
That single number flows everywhere it needs to:

| What | Uses the test amount? |
|---|---|
| Course prices on `/ai-training`, `/women-biz360`, register pages | **No** — always the real price |
| Amount sent in the STK push | Yes |
| Amount shown on the checkout page and paybill panel | Yes |
| Threshold for "paid in full" vs "part payment" | Yes |
| Amount swept to the bank by settlement | Yes |

Two, not one, on purpose: it leaves Ksh 1 available as a genuine **part
payment** so you can test that path against the paybill.

Three things to know:

- It applies **when a registration is created**. Bookings made before you set it
  keep the amount they were created with, so make a fresh one to test.
- It affects both tracks identically — `ai-training` and `women-biz360`.
- **Never set it in production.** It is deliberately absent from
  `.env.example`'s active lines and must stay unset on Vercel. If it were ever
  set live, every seat would sell for two shillings.

Unset it (or comment it out) and restart to go back to real prices.

### 6.4 Test the STK push

1. Make sure your tunnel is running and `PUBLIC_BASE_URL` is set (section 5).
2. Open <http://localhost:3000/ai-training/register>.
3. Fill in the form. For the phone number, enter `0708374149` — the sandbox test
   number.
4. Submit. You land on the payment page.
5. Click **Send M-Pesa prompt**.

In sandbox, no real phone rings. Safaricom auto-completes the payment after a
few seconds and calls your tunnel. **The page should switch by itself to "You're
in"** within about ten seconds.

**What to check:**

- The page changed on its own, without you refreshing
- Open `/studio` → **Training** → **Paid** — your registration is there
- Open **Payments** — you see the transaction with the full request and response
- You got two emails (confirmation and preparation pack)
- The `ADMIN_EMAILS` addresses got a "payment received" email with the roster

**If the page sits on "Waiting for your PIN"** for over a minute, see
[section 12](#12-when-something-goes-wrong).

### 6.5 Turn on the paybill fallback

The payment page always shows the paybill and account number, for when a prompt
does not arrive. For those payments to confirm a booking automatically,
Safaricom needs to know where to send the notification.

**Register the URLs once**, by opening this address in your browser (with your
own secret and, while testing, your tunnel address):

```
https://your-tunnel.trycloudflare.com/api/payments/mpesa/register-urls?secret=YOUR_CRON_SECRET
```

You should get back `{"ok":true, ...}` showing the two URLs it registered.

> **The word `mpesa` in that address is correct — leave it.** Safaricom's ban on
> the word applies *only* to the URLs we hand to Safaricom, i.e. the
> confirmation and validation endpoints it calls back on. `register-urls` is a
> URL **you** open in your own browser; Safaricom never sees it. The same goes
> for `/api/payments/mpesa/stk`, which only your own checkout page calls.
>
> What the registration endpoint *submits* to Safaricom is a different pair of
> addresses, and those deliberately avoid the word:
>
> | Sent to Safaricom | Path |
> |---|---|
> | ConfirmationURL | `/api/payments/paybill/c2b` |
> | ValidationURL | `/api/payments/paybill/c2b/validation` |
> | STK CallBackURL | `/api/payments/paybill/stk-callback` |
>
> Rule of thumb: **anything under `/api/payments/paybill/…` is called by
> Safaricom and must never contain the word `mpesa`. Anything under
> `/api/payments/mpesa/…` is called by us and is free to.**

### Moving off the tunnel and onto the live domain

While testing, the registered URLs point at a `trycloudflare.com` address. That
address dies the moment `cloudflared` restarts, and comes back with a different
random name. Until you re-register, a real paybill payment is still *accepted*
(`ResponseType` is `Completed`, see below) but its confirmation goes nowhere —
it arrives as unattributed money you match by hand.

So when you finish testing, move it to the live domain:

1. Set `PUBLIC_BASE_URL=https://www.cloudwise.co.ke` in the production environment
   (Vercel → Settings → Environment Variables), or remove it entirely — with it
   unset the code falls back to the site URL anyway.
2. Make sure `TEST_PAYMENT_AMOUNT_KES` is **not** set in production.
3. Deploy, then open once:

   ```
   https://www.cloudwise.co.ke/api/payments/mpesa/register-urls?secret=YOUR_CRON_SECRET
   ```

4. Confirm the JSON that comes back names `www.cloudwise.co.ke`, not a tunnel:

   ```json
   {"ok":true,
    "confirmationUrl":"https://www.cloudwise.co.ke/api/payments/paybill/c2b",
    "validationUrl":"https://www.cloudwise.co.ke/api/payments/paybill/c2b/validation",
    "response":{"ResponseCode":"00000000","ResponseDescription":"Success"}}
   ```

`ResponseCode` `00000000` is success. Safaricom simply replaces whatever was
stored before, so this is safe to repeat as often as you like.

> There is **no way to ask Safaricom what is currently registered** — Daraja has
> no read-back endpoint for C2B URLs. The `{"ok":true, ...}` response above is
> the only confirmation you get, so keep an eye on it when you re-register.

#### On a live paybill you get **one** attempt

Everything above is true on sandbox, where you can re-register as often as you
like. On a **production** shortcode, C2B registration is one-shot. The second
call comes back:

```json
{"requestId":"…","errorCode":"500.003.1001","errorMessage":"URLs are already registered"}
```

Whatever was registered first is what Safaricom keeps posting to, permanently,
and no API call will change it. If that first registration pointed at a tunnel —
and during development it almost certainly did — then **every direct-paybill
payment on the live shortcode is being delivered to an address that no longer
exists**, and will be until you get it changed.

No API call changes it, but the Daraja portal does. This is how the live paybill
was fixed on 10 December 2026:

1. Log in to <https://developer.safaricom.co.ke> as the account that owns the
   production app (`Prod-cloudwise-limited-1709563156`).
2. Click **URL Management** under **Self Service**, then **View URLs**. Enter
   shortcode `4131947`, an M-Pesa Org portal username (`webuser`), and the OTP
   sent to the operator's phone. The registered URLs appear.
3. Click **Delete URLs**. The deletion needs two different operators: an
   initiator (`webuser`) and an approver (`theceri`, the Business Administrator),
   each with their own OTP. `apiuser` is the API operator and cannot approve.
4. Click **Register New URLs**. Choose Response Type **Completed** and enter:

| | |
|---|---|
| ConfirmationURL | `https://www.cloudwise.co.ke/api/payments/paybill/c2b` |
| ValidationURL | `https://www.cloudwise.co.ke/api/payments/paybill/c2b/validation` |

5. Pay Ksh 10 to the paybill against a real booking reference. It must appear in
   the Studio as a **Part payment** within two minutes.

If the portal says "Urls already exist" straight after a deletion, reload and
click **View URLs** again before retrying: the first **Register** click has
usually worked and the list had not refreshed.

If the portal route fails, email **apisupport@safaricom.co.ke** from the account
that owns the shortcode, quote the shortcode, and ask them to delete the
registered C2B URLs. Give them the **production domain**, never a tunnel address.

Keep the `www`. The bare `cloudwise.co.ke` answers every request with a 307
redirect to `www.cloudwise.co.ke`, and Safaricom does not follow redirects, so a
URL without `www` loses every notification without an error. The same applies to
the Paystack webhook URL.

**So how do you test the paybill before launch?** You do not, on the live
shortcode. Test C2B end to end on **sandbox** (`MPESA_ENVIRONMENT=sandbox`),
where re-registration is free and the tunnel address does not matter. Then, on
production:

- **STK push works normally**, on a tunnel or anywhere else — it sends its
  callback URL with every individual request, so it always follows
  `PUBLIC_BASE_URL`. This is the path to use for live end-to-end tests.
- **Real paybill payments are recovered by hand** with the reconcile endpoint
  below, until Safaricom has pointed the URLs at the live domain.

#### Hide the paybill while it cannot confirm

Do not leave a paybill number on screen that nobody is listening to. Set:

```env
PAYBILL_FALLBACK_ENABLED=false
```

Checkout then offers the STK prompt alone, and the paybill disappears from the
registration and payment-failed emails too. Delete the line and redeploy once
Safaricom confirms the URLs are pointed at `www.cloudwise.co.ke`.

The code cannot work this out for itself — there is no read-back endpoint, and a
stale registration fails silently — so it is a switch you throw deliberately.

> On production paybills Safaricom sometimes has to activate C2B for you first;
> if the call returns an error mentioning the shortcode, ask them to enable
> "C2B URL registration" on 4131947.

### When a paybill payment goes missing

Safaricom tells us about a C2B payment **once**, over a webhook. Unlike the STK
push there is no "what happened to this payment?" query to fall back on, so if
that one delivery fails — the tunnel changed address, a deploy landed
mid-flight, the URLs were registered against the wrong environment — the money
is really in the paybill but the seat never confirms and the customer never gets
their receipt.

Symptoms, all at once: the checkout page keeps waiting, no confirmation email
arrives, and nothing appears in the Studio under *Training payments*.

Fix it from the M-Pesa code on the confirmation SMS:

```powershell
$secret = "YOUR_CRON_SECRET"
$body = '{"reference":"A2KWGM","receipt":"TH41ABCD2X"}'
Invoke-RestMethod -Method Post -Uri "https://www.cloudwise.co.ke/api/payments/paybill/reconcile" `
  -Headers @{ Authorization = "Bearer $secret" } `
  -ContentType "application/json" -Body $body
```

Everything then happens exactly as it would have: the payment is recorded, the
seat is confirmed, the receipt and preparation pack go out, the admin alert
fires and the settlement sweep picks it up.

It is safe to run twice — the record is keyed on the M-Pesa code, so a repeat
(or Safaricom's confirmation finally turning up) is recognised and ignored
rather than confirming or settling the booking a second time.

A part payment is refused with the shortfall spelled out, so you cannot confirm
a seat for less than the price by accident. To accept one anyway, pass the
amount you are treating as settled in full: `{"reference":…,"receipt":…,"amount":7500}`.

### Three Daraja traps, already handled here

They cost hours if you meet them fresh on another project:

- **Callback URLs must not contain the word "mpesa"** (see the box above).
  Safaricom rejects them with `400.003.02 Bad Request - Invalid ValidationURL -
  URL has the word MPESA`.
- **Use `/mpesa/c2b/v2/registerurl`, never v1.** v1 answers every valid
  production token with `401.003.01 Error Occurred - Invalid Access Token`.
  Nothing is wrong with the token — v2 accepts the very same one. Chasing the
  "invalid token" message is a dead end.
- **A token is only valid against the environment that minted it.** Switching
  `MPESA_ENVIRONMENT` between sandbox and production while the server is running
  used to reuse the cached token and produce that same misleading
  `Invalid Access Token`. The cache is now keyed by environment, but if you ever
  see it, restart the server before believing your credentials are wrong.

Also note that when a callback fails, the route answers HTTP 502 with a JSON
body naming the cause — but **Cloudflare replaces 502 bodies with its own error
page**, so through a tunnel you see a generic "Bad gateway" and lose the
message. Call the endpoint on `http://localhost:3000` to read the real error.

**Then check the payment page shows:**

- The paybill `4131947`
- An account number matching the reference at the top of the page
- Both boxes copying when tapped

**What happens when someone pays by hand:**

| Situation | What the system does |
|---|---|
| Correct account number, correct amount | Confirms the booking, sends both emails, sweeps to the bank — exactly as if they had used the prompt |
| Mistyped account number | Safaricom shows them "invalid account number" before the money leaves. If validation is not active on your shortcode, the payment goes through, is recorded in the Studio as **Unmatched ❓** with whatever they actually typed, and your admin addresses get an "unmatched payment" email |
| Paid less than the price | The booking is **not** confirmed. The payment is recorded in the Studio as **Part payment ⚠️**, and your admin addresses get a "part payment" email with how much is still owing |
| Paid twice | The second payment is rejected as already paid |

**The account number is the booking reference**, e.g. `A7F3K2` — one letter for
the track (`A` = AI Productivity Training, `W` = Women Biz360) plus five
characters. It never contains `0`, `O`, `1` or `I`, so nothing is ambiguous read
aloud over the phone.

Customers do not type it cleanly, so the system does not insist: `a7f3k2`,
`A7F 3K2` and `A7F-3K2` all resolve to the same booking. Older references in the
long `CWI-7F3K2M` form still work and always will.

**Nothing that arrives at the paybill is ever silently dropped.** Every payment
becomes a record in `/studio` → **Training payments**, including money that
matches no booking, so the Studio is a complete ledger rather than a list of
successes. Only payments with the status **Completed ✅** are swept to the bank —
part payments and unmatched money are held back until a human decides.

### 6.5b Payments with a name as the account number

Since October 2026 the WhatsApp team asks people to pay paybill 4131947 themselves, with their name as the account number. The site catches these payments in three ways.

1. **The webhook matches them.** When the account number is not a booking reference, `src/lib/payments/paybill-match.js` looks for an unpaid booking from the last 21 days, for the same amount or less. It matches on the M-Pesa code the buyer gave at checkout, the paying phone (plain, masked or SHA-256 hashed, as Safaricom sends it), or the name. A clear match confirms the seat and emails the admins "Paybill payment matched". An unclear one stays **Unmatched** and emails the admins the likely bookings, each with a confirm link.
2. **The buyer tells us.** Checkout has an "Already paid to our paybill?" box. The buyer types the M-Pesa code. If Safaricom already reported that code, the seat confirms at once. If not, the admins get an email with a confirm link.
3. **An admin confirms.** A confirm link opens `/payments/approve`. Opening it changes nothing. You check the code on the M-Pesa Business app or the Org portal statement, then press the button. The buyer then gets the receipt and joining emails. Links are signed with `CRON_SECRET` and expire after 14 days.

The 5 pm round-up lists every unmatched payment from the last 14 days.

**Payer with no website booking.** If someone paid through WhatsApp and never booked, book for them at `/ai-training/register?tier=kickstart` with their details. Then type their M-Pesa code in the "Already paid" box on the checkout page.

**Until Safaricom repoints the C2B URLs (step 6.5),** no webhook arrives, so routes 1 and the automatic part of route 2 cannot happen. The "Already paid" box and the confirm link still work, because they rely on a person checking the statement.

### 6.6 Going to production

Do this only once sandbox works end to end.

1. In Daraja, click **My Apps** → your app → **Go Live** (or the **Go Live** item
   in the left menu).
2. Fill in the form. You will need:
   - Your **paybill number**: `4131947`
   - The organisation's registration details
   - The **M-Pesa Org portal** username of an administrator
3. Safaricom emails you the **production passkey** once approved. This takes a
   few days.
4. When approved, update the live settings (in Vercel, not `.env.local`):

```env
MPESA_ENVIRONMENT=production
MPESA_CONSUMER_KEY=the_production_consumer_key
MPESA_CONSUMER_SECRET=the_production_consumer_secret
MPESA_SHORTCODE=4131947
MPESA_PASSKEY=the_passkey_from_the_email
MPESA_DISPLAY_PAYBILL=4131947
```

5. **Test with a real Ksh 10 payment to yourself.** Do not trust it until real
   money has moved. You can refund yourself from the M-Pesa Org portal.

---

## 7. Paystack — taking card payments

We use Paystack for **cards only**. M-Pesa stays on Daraja, because M-Pesa money
needs to land in the Cloudwise paybill where we can sweep it to the bank
ourselves.

### 7.0 Launching on M-Pesa alone

You do not have to wait for Paystack. Set this in the production environment:

```env
CARD_PAYMENTS_ENABLED=false
```

Checkout then shows M-Pesa on its own — no card tab at all, rather than a card
tab that apologises when someone clicks it — and `/api/payments/paystack/init`
refuses requests, so a page left open from before the switch cannot start a
payment that will not complete. M-Pesa is unaffected: STK push, the paybill
fallback, confirmation emails and bank settlement all work exactly as they do
with cards on.

When Paystack approves you, remove the line (or set it to `true`) and redeploy.
The card tab comes back on the next page load. Nothing else changes, and
bookings taken in the meantime need no attention.

Left unset, cards are offered whenever `PAYSTACK_SECRET_KEY` is present — so
this is an explicit switch, not something you can trip over by accident.

### 7.1 Create the account

1. Go to <https://dashboard.paystack.com> and sign up.
2. **When it asks for your country, choose Kenya.** This is what makes KES
   available. If your account is already on another country you will need a new
   integration.
3. You can use test mode immediately; a real business verification is only
   needed before you take live payments.

### 7.2 Get the test keys

1. In the dashboard, click **Settings** (bottom left), then **API Keys &
   Webhooks**.
2. Make sure the toggle at the top of the page says **Test Mode**.
3. Copy the **Test Secret Key** (starts `sk_test_`) and the **Test Public Key**
   (starts `pk_test_`) into `my-keys.txt`.

### 7.3 Set the webhook

Still on the **API Keys & Webhooks** page:

1. Find **Webhook URL**.
2. Paste your tunnel address followed by the webhook path:

   ```
   https://tasty-blue-panda-1234.trycloudflare.com/api/payments/paystack/webhook
   ```

3. Click **Save Changes**.

> Remember to update this every time your tunnel address changes, and to set it
> to `https://www.cloudwise.co.ke/api/payments/paystack/webhook` for the live site.

### 7.4 Fill in the settings

In `.env.local`:

```env
PAYSTACK_SECRET_KEY=sk_test_xxxxxxxxxxxx
NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY=pk_test_xxxxxxxxxxxx
```

Restart `npm run dev`.

### 7.5 Test a card payment

1. Register again at <http://localhost:3000/ai-training/register>.
2. On the payment page, click the **Card** tab, then **Pay by card**.
3. Paystack's checkout opens. Use their test card:
   - **Number:** `4084 0840 8408 4081`
   - **Expiry:** any future date, e.g. `12/30`
   - **CVV:** `408`
   - **PIN** (if asked): `0000`
   - **OTP** (if asked): `123456`
4. You come back to the website and it says **Payment received**.

**What to check:** the same list as section 6.4 — Studio, emails, admin alert.
The payment record's provider should read `paystack`, and its settlement state
should read **Not applicable** (card money settles through Paystack, not us).

### 7.6 Going live

1. Complete Paystack's business verification (**Settings → Compliance**). They
   ask for company registration documents and a bank account.
2. Once approved, switch the dashboard to **Live Mode** and copy the live keys
   (`sk_live_`, `pk_live_`) into Vercel.
3. Set the live Webhook URL to
   `https://www.cloudwise.co.ke/api/payments/paystack/webhook`.

---

## 8. Getting the money into the Equity account

Now the part you specifically wanted: **money paid by M-Pesa should end up in the
Cloudwise Equity account without anyone doing anything.**

### The options

| Option | How it works | When to choose it |
|---|---|---|
| **Direct. The prompt pays Equity** | The M-Pesa prompt is sent by our paybill, but the money goes to Equity's paybill `247247`. The customer pays the bank in one transaction. Nothing sits in our paybill. | **Recommended for prompt payments.** Tested live on 17 December 2026. |
| **A. Daraja B2B** | Collect on our paybill. The website then sends the money to `247247` with a second transaction. | Only for money that is already in our paybill. It needs a manual Utility-to-Working move first, so it is not automatic today. |
| **B. SasaPay** | Collect *and* pay out on SasaPay. | If we move M-Pesa collection off Daraja. |

Payers who use the **paybill box** (they type 4131947 themselves) still pay into
our paybill. The direct option cannot help them. For that money, switch on
Safaricom's daily auto-settlement to Equity in the M-PESA org portal.

**Do not mix A and B.** SasaPay cannot move money out of a Safaricom paybill.

### Direct: the prompt pays Equity (recommended)

#### How it works

Every prompt names two shortcodes:

| Field | Meaning | Value |
|---|---|---|
| `BusinessShortCode` | The paybill whose passkey allows the prompt | `4131947` (ours) |
| `PartyB` | The paybill that receives the money | `247247` (Equity) |
| `AccountReference` | The account at that paybill | Our Equity collection code, or the 13-digit account number |

Safaricom still sends the result to our callback URL. The website confirms the
seat as usual and matches the payment by its `CheckoutRequestID`.

#### What the customer sees

1. The prompt: *"Do you want to pay Kshs. 11 to cloudwise-limited Account no. 359588? Enter M-PESA PIN:"*
2. The M-Pesa SMS: *"... sent to Equity Paybill Account for account 359588 ..."*
3. Equity sends the owner two SMS for each payment: "received via M-Pesa" and
   "deposited to Equity Account in favor of CLOUDWISE LIMITED".

The checkout page tells customers about the SMS wording before they pay, so it
does not look like a scam.

#### Settings (Vercel, Production)

| Setting | Value | Meaning |
|---|---|---|
| `MPESA_STK_DIRECT_TO_BANK` | `true` | Switches the direct route on. Set it to `false` to go back to our paybill at once. |
| `MPESA_STK_BANK_ACCOUNT` | `359588` | Equity's short collection code for Cloudwise. If it is not set, the website uses `SETTLEMENT_ACCOUNT_NUMBER`. |
| `SETTLEMENT_BANK_PAYBILL` | `247247` | Equity's paybill. This is the default. |
| `MPESA_STK_SMS_PAYEE` | `Equity Paybill Account` | Optional. The name the M-Pesa SMS shows. This is the default. |

Redeploy after you change a setting.

**Never shorten the account.** A shortened account number is a different
account. Daraja accepted all 13 digits in the live test, so the code sends the
value exactly as set.

#### What the records show

- The payment has **Paid straight into the bank** ticked, and **Paid into**
  says `Equity Bank (paybill 247247)`.
- Its settlement state is **Paid straight into the bank** (`direct`). The B2B
  sweep and the daily job skip it, so it is never paid out a second time.
- The admin alert on email and WhatsApp says **Bank settlement: Paid straight
  into Equity**.

#### Live tests, 17 December 2026

| Receipt | Account reference | Result |
|---|---|---|
| ULH8Z6BLFE | `0470282931870` | Credited to CLOUDWISE LIMITED |
| ULH8Z6BVQ9 | `0470282931870` | Credited |
| ULH8Z6BQ87 | `359588` | Credited to CLOUDWISE LIMITED |

M-Pesa refuses the same amount to the same paybill twice within a few minutes,
with result code 17, "Rule limited". If you test twice, change the amount.

### Option A — Daraja B2B

#### 8.A.1 Ask Safaricom to enable B2B

This is the slow part, so start it early. Email your Safaricom relationship
manager, or raise a ticket at <https://developer.safaricom.co.ke> support:

> We would like the **B2B Payment Request** API (`BusinessPayBill`) enabled on
> our paybill 4131947, so that we can settle collections to our Equity Bank
> account programmatically. Please also provide the API initiator username and
> confirm the initiator password reset process.

They will give you an **Initiator Name** (an API username, e.g. `apiuser`) and
have you set an **Initiator Password** in the M-Pesa Org portal.

#### 8.A.2 The security credential (mostly already done)

Safaricom will not accept your initiator password in plain text. It has to be
encrypted with their public certificate first. The encrypted result is called
the **security credential**.

**There is no setting for this.** The website builds it fresh on every
settlement request from two things:

| Ingredient | Where it lives | Secret? |
|---|---|---|
| Safaricom's certificate | `ProductionCertificate.cer` in the project root | **No** — it is a public key every integrator downloads |
| Your initiator password | `MPESA_INITIATOR_PASSWORD` in the environment | **Yes** — this is the real secret |

`ProductionCertificate.cer` is already committed, so for production there is
nothing to download. Set `MPESA_INITIATOR_PASSWORD` in 8.A.3 and you are done.

> **Going deeper:** [`MPESA_SECURITY_CREDENTIAL_AND_CERTIFICATE_HANDLING.md`](MPESA_SECURITY_CREDENTIAL_AND_CERTIFICATE_HANDLING.md)
> explains what the credential actually is, why it lives in a file rather than
> an environment variable, how it differs from the ThriveCap implementation, and
> the certificate-expiry trap behind most `Invalid Initiator Information`
> errors. Read it if settlement misbehaves.

**This is settlement-only.** STK push, the paybill fallback and card payments
never touch it — taking money only needs the passkey. Only *sending* money out
of the paybill needs proof that an authorised operator approved it.

##### If you are testing against sandbox

Safaricom publishes a different certificate per environment and they are **not**
interchangeable — encrypting with the wrong one fails with an error that never
mentions certificates. When `MPESA_ENVIRONMENT=sandbox`, the website looks for
`SandboxCertificate.cer` instead:

1. Go to <https://developer.safaricom.co.ke/APIs/Credentials>.
2. Download **SandboxCertificate.cer**.
3. Drop it in the project root, next to `ProductionCertificate.cer`.

If it is missing you get a clear error naming the file and this URL, so you
cannot get this wrong silently.

##### Keeping the certificate current

Check the expiry of the one in the repo at any time:

```powershell
node -e "const c=require('crypto'),f=require('fs');const x=new c.X509Certificate(f.readFileSync('ProductionCertificate.cer'));console.log('valid to:', x.validTo)"
```

Encryption keeps working after the printed date — the code only uses the public
key, and nothing checks expiry. What matters is whether Safaricom still holds
the matching private key. If they ever rotate it, every settlement starts
failing with **"Invalid Initiator Information"**, which says nothing about
certificates and will cost you an afternoon.

**If in doubt, re-download `ProductionCertificate.cer` from the link above and
overwrite the one in the project root.** It costs thirty seconds and rules out
the whole class of problem.

#### 8.A.3 Turn on settlement

In `.env.local`:

```env
MPESA_INITIATOR_NAME=apiuser
MPESA_INITIATOR_PASSWORD=the_password_you_set_in_the_org_portal

SETTLEMENT_ENABLED=true
SETTLEMENT_ADAPTER=daraja-b2b
SETTLEMENT_BANK_NAME=Equity Bank
SETTLEMENT_BANK_PAYBILL=247247
SETTLEMENT_ACCOUNT_NUMBER=your_equity_account_number
SETTLEMENT_MODE=full
SETTLEMENT_MIN_AMOUNT=0
SETTLEMENT_FLOAT_BUFFER=0
```

**Double-check `SETTLEMENT_ACCOUNT_NUMBER`.** This is where the money goes. A
typo sends it to a stranger's account.

> `247247` is Equity's paybill for deposits. If you bank elsewhere, ask that bank
> for their paybill number and use it here.

Restart `npm run dev`.

#### 8.A.4 What the settings mean

| Setting | What it does |
|---|---|
| `SETTLEMENT_MODE=full` | Sends the whole payment to the bank |
| `SETTLEMENT_MODE=percentage` + `SETTLEMENT_VALUE=90` | Sends 90%, leaves 10% in the paybill |
| `SETTLEMENT_MODE=fixed` + `SETTLEMENT_VALUE=5000` | Sends Ksh 5,000, leaves the rest |
| `SETTLEMENT_MIN_AMOUNT=500` | Ignores payments under Ksh 500, so transfer fees do not eat small amounts |
| `SETTLEMENT_FLOAT_BUFFER=2000` | Always leaves Ksh 2,000 behind as working float |
| `SETTLEMENT_SCHEDULE=immediate` | The default. Sweeps each M-Pesa payment as soon as it is confirmed |
| `SETTLEMENT_SCHEDULE=daily` | Sweeps nothing at payment time. At 9:00am EAT the daily job sends every unsettled M-Pesa payment to the bank in **one** transfer |

Start with `full`, zeros and `immediate`. Adjust once you see the transfer fees
on real transactions.

**On the daily schedule:**

- **What the settings apply to:** `SETTLEMENT_MODE`, `SETTLEMENT_FLOAT_BUFFER` and `SETTLEMENT_MIN_AMOUNT` apply to the day's total, not to each payment.
- **A small day:** if the total is below the minimum, the payments stay `pending` and go out with tomorrow's sweep.
- **The record:** each daily sweep is a record under **Training → Daily bank sweeps** in `/studio`. It lists its payments, the total collected and the amount sent.
- **The result:** Safaricom's result marks every payment in the sweep `settled` or `failed` together. A failed sweep is retried the next morning, and the admins are emailed as for a single sweep.
- **When to choose it:** if Safaricom charges a fixed fee for each B2B transfer, one transfer a day costs less than one for each payment.

#### 8.A.5 Test it

Take a real payment (section 6.6). Then:

1. Open `/studio` → **Training** → **Payments** and click the newest one.
2. **Settlement state** should move from `queued` → `settling` → `settled` within
   a minute or two.
3. Check the Equity account. The money should be there.

If it says **failed**, read **Settlement message** on that same record — it
carries Safaricom's own reason. The website retries automatically each morning,
and emails your admin addresses so nobody finds out from a bank statement.

### Option B — SasaPay

Choose this only if you want SasaPay handling M-Pesa collection too.

1. Sign up at <https://www.sasapay.co.ke>, then log in to the developer portal at
   <https://developer.sasapay.app>.
2. Create a **Sandbox Application**. Subscribe it to **C2B / Collections** and
   **B2C**.
3. Copy the **Client ID** and **Client Secret**.
4. Get your **Merchant Code** (your SasaPay paybill/till number).
5. Ask SasaPay support to **enable bank payout channels** on your merchant —
   they are often off by default.
6. Fill in `.env.local`:

```env
SASAPAY_BASE_URL=https://sandbox.sasapay.app/api/v1
SASAPAY_CLIENT_ID=your_client_id
SASAPAY_CLIENT_SECRET=your_client_secret
SASAPAY_MERCHANT_CODE=your_merchant_code
SASAPAY_SETTLEMENT_CHANNEL=68

SETTLEMENT_ENABLED=true
SETTLEMENT_ADAPTER=sasapay
SETTLEMENT_BANK_NAME=Equity Bank
SETTLEMENT_ACCOUNT_NUMBER=your_equity_account_number
SETTLEMENT_MODE=full
```

`68` is Equity's channel code in SasaPay. For production, change
`SASAPAY_BASE_URL` to the live address SasaPay gives you.

> **A simpler alternative worth knowing about:** SasaPay can also settle to your
> bank on a schedule, configured entirely in their dashboard with no code. It is
> not instant, but it is far less to go wrong. Ask them about "automatic
> settlement" before committing to the API route.

---

## 9. Scheduled emails (reminders and the 5pm round-up)

Two jobs run automatically once the site is on Vercel:

| Job | When | What it does |
|---|---|---|
| `/api/cron/daily` | 9:00am East Africa Time | Reminders 3 days and 1 day before training; the follow-up toolkit the day after; retries any failed bank settlement |
| `/api/cron/digest` | 5:00pm East Africa Time | Emails you the day's signups plus the full roster, broken down by cohort and by track |

The schedule is already committed in `vercel.json`. The times there are written
in UTC (`0 6` and `0 14`), which is 9am and 5pm in Nairobi. **You do not need to
change anything** — this section is just so you know where it lives.

The only requirement is that `CRON_SECRET` is set in Vercel, which section 10
covers.

**To test a job by hand**, visit it in your browser with the secret:

```
http://localhost:3000/api/cron/digest?secret=YOUR_CRON_SECRET
```

You get a small summary back, and the round-up email arrives at your
`ADMIN_EMAILS` addresses.

---

## 10. Going live on Vercel

1. Go to <https://vercel.com>, open the Cloudwise project.
2. Click **Settings**, then **Environment Variables** in the left menu.
3. For **every** line in your `.env.local` that has a value, add it here:
   - **Key** — the name, e.g. `RESEND_API_KEY`
   - **Value** — the value
   - **Environment** — tick **Production** (and **Preview** if you want the
     preview deployments to work too)
   - Click **Save**
4. **Do not** add `PUBLIC_BASE_URL`. Leave it out entirely — the live domain is
   detected automatically. Setting it wrong will break every callback.
5. Use the **production** keys, not the test ones:
   - `MPESA_ENVIRONMENT=production` with the production Daraja credentials
   - `PAYSTACK_SECRET_KEY` starting `sk_live_`
   - `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY` starting `pk_live_`
6. Redeploy: **Deployments** → the newest one → the `…` menu → **Redeploy**.

### Then update the provider callback URLs

| Provider | Where | Set it to |
|---|---|---|
| Paystack | Settings → API Keys & Webhooks → Webhook URL | `https://www.cloudwise.co.ke/api/payments/paystack/webhook` |
| Daraja — STK push | Nothing to do | The website sends its callback URL with each request |
| Daraja — C2B / paybill | **Email apisupport@safaricom.co.ke** | See §6.5 — one-shot on a live shortcode, so it cannot be changed from here |
| SasaPay | Nothing to do | Same as STK |

### Deploying with M-Pesa only

For a first release — a partner test, or launching while Paystack approval and
the Safaricom C2B change are still outstanding — add these two on top of the
variables above:

```env
CARD_PAYMENTS_ENABLED=false
PAYBILL_FALLBACK_ENABLED=false
```

That leaves exactly one way to pay: the STK prompt. It is the path most
customers take anyway, it works without anything pending from a third party, and
it confirms the seat and sends the emails by itself.

**Set both in Vercel, not just locally.** `.env.local` never leaves your laptop.
Forgetting `PAYBILL_FALLBACK_ENABLED=false` on the live site is the expensive
one: the paybill would appear on the checkout page, and any payment made to it
would go unconfirmed until someone reconciled it by hand.

Switch each back on — by deleting the line and redeploying — when its blocker
clears. They are independent: Paystack approval turns cards on, Safaricom
repointing the C2B URLs turns the paybill on.

### If the test is running at a token price

`TEST_PAYMENT_AMOUNT_KES=2` works in production exactly as it does locally, so a
partner can walk the whole flow for two shillings. Two things to know:

- Only what is *charged* changes. Every marketing and registration page still
  advertises the real price, so a tester sees Ksh 13,500 on the training page
  and Ksh 2 at checkout.
- **It is the first thing to remove before real bookings open.** Delete the
  variable in Vercel and redeploy; prices return to `priceKes` in
  `src/lib/training.js` — Ksh 13,500 for the AI Productivity Training and
  Ksh 7,500 for the Women Biz360 masterclass. Bookings already taken keep the
  amount stored on them, so historical records stay honest.

### Check the cron jobs registered

In Vercel, click **Settings** → **Cron Jobs**. You should see both jobs listed
with their schedules. If the list is empty, `vercel.json` did not deploy —
check it is committed and redeploy.

---

## 11. The full end-to-end test

Do this on the **live site** with **real money** before you tell anyone about it.
Use a small amount and refund yourself afterwards.

- [ ] Open <https://cloudwise.co.ke/ai-training> — the next cohort dates show
- [ ] The navbar **AI Training** menu shows both tracks and the resources
- [ ] Click **Register & pay online**, fill the form, submit
- [ ] You receive the "you're nearly in" email within a minute
- [ ] Your admin addresses receive the "new signup" email, with the roster
- [ ] The payment page shows the right amount, dates and reference
- [ ] The paybill shows `4131947` and the account number matches the reference
- [ ] Enter your own number, click **Send M-Pesa prompt** — your phone rings
- [ ] Enter your PIN. **The page changes by itself** to "You're in"
- [ ] You receive the confirmation email and the preparation pack email
- [ ] Your admin addresses receive the "payment received" email
- [ ] `/studio` → Training → Paid shows the registration
- [ ] `/studio` → Training → Payments shows settlement state `settled`
- [ ] **The money is in the Equity account**
- [ ] Repeat once with a card, on the **Card** tab
- [ ] Repeat once paying the paybill **by hand** rather than using the prompt
- [ ] At 5pm, the round-up email arrives at your admin addresses

Only when every box is ticked should you send the registration link to anyone.

> **The paybill-by-hand test matters most.** It is the path a customer falls
> back to when their prompt does not arrive, and it only works if you ran the
> URL registration in section 6.5 **against the live site**. Test it with a real
> Ksh 10 payment to paybill 4131947 using a booking reference as the account
> number, and confirm the booking flips to Paid on its own.

---

## 12. When something goes wrong

### Where to look first

Vercel → your project → **Logs**. Filter by the failing path, e.g.
`/api/payments/paybill/stk-callback`. Every problem in this system logs a line
starting with the area in brackets: `[mpesa/stk]`, `[email]`, `[settlement]`.

Locally, the same messages appear in the PowerShell window running `npm run dev`.

### The payment page spins forever

The payment probably worked; the confirmation did not reach us.

1. Is your tunnel still running? They stop when the terminal closes.
2. Does `PUBLIC_BASE_URL` match the tunnel's *current* address?
3. Did you restart `npm run dev` after changing it?

The page also asks Safaricom directly every four seconds, so a lost callback
usually resolves itself within a minute. If it does not, open the registration in
`/studio` — if it says **Paid**, the person is fine and only the page is stale.

### "M-Pesa is not connected yet"

One of `MPESA_CONSUMER_KEY`, `MPESA_CONSUMER_SECRET`, `MPESA_SHORTCODE` or
`MPESA_PASSKEY` is missing or empty. Check for a stray space after the `=`.

### Emails do not arrive

1. Check the log for `[email]` lines — they name the cause.
2. Is the domain fully verified in Resend (all rows green)?
3. Does `EMAIL_FROM` use the domain you verified? Sending from a domain you have
   not verified is rejected.
4. Check spam. If it landed there, the DNS records are incomplete.

### Someone paid but has no booking

Open `/studio` → **Training** → **Payments** and search for their M-Pesa code.

- **If the payment is there but the registration is not paid:** the callback
  arrived after something went wrong. Open the registration and note it, then
  contact them — nothing is lost.
- **If the payment is not there at all:** they paid the paybill by hand and the
  C2B URLs are not registered. Re-run section 6.5 against the live site, then
  confirm this person's payment in the M-Pesa Org portal and mark their booking
  by hand.
- **If you got an "unmatched payment" email:** they mistyped the account number.
  The email has their name, phone and M-Pesa code — call them, find their
  registration in `/studio`, and confirm it by hand.

### The bank settlement failed

Money is **safe** — it stays in the paybill. Only the transfer failed.

1. Open the payment in `/studio` and read **Settlement message**.
2. Common causes: the initiator password was reset, the account number is wrong,
   or the B2B API is not enabled on the paybill.
3. The website retries every morning at 9am. Once you fix the cause, the next run
   picks it up — you do not have to do anything by hand.

### I need to change the price or the dates

- **Price:** `src/lib/training.js`, the `priceKes` value for each track.
- **Cohort dates:** they generate themselves — the first two Saturdays of each
  month. To change the rule, edit `nthSaturday` and `buildCohort` in the same
  file.
- **The masterclass date and venue:** `src/lib/training.js`, the
  `wbh-masterclass` entry.

Everything else — the website, the emails, the admin round-up — reads from
those, so changing them in one place changes them everywhere.
