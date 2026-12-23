import 'server-only';

import { unstable_cache } from 'next/cache';

/**
 * Live Google reviews for the Cloudwise Business Profile, read through the
 * Business Profile API (project 1024817536675, approved 19 December 2026).
 *
 * The owner account (cloudwisehq@gmail.com) granted the site read access once,
 * with scripts/google-reviews-connect.mjs. That gave a refresh token, which is
 * swapped for a short-lived access token on every refresh. All four settings
 * are server-only, so no credential ever reaches the browser.
 *
 * Google is asked at most once a day. Any failure returns null, and the caller
 * then shows the fixed quotes: a Google outage never breaks a page.
 */

const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const API_BASE = 'https://mybusiness.googleapis.com/v4';
const ONE_DAY = 60 * 60 * 24;

const STARS = { ONE: 1, TWO: 2, THREE: 3, FOUR: 4, FIVE: 5 };

function settings() {
  const clientId = process.env.GOOGLE_BUSINESS_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_BUSINESS_CLIENT_SECRET;
  const refreshToken = process.env.GOOGLE_BUSINESS_REFRESH_TOKEN;
  // "accounts/123/locations/456", as the connect script prints it.
  const location = process.env.GOOGLE_BUSINESS_LOCATION;
  if (!clientId || !clientSecret || !refreshToken || !location) return null;
  return { clientId, clientSecret, refreshToken, location };
}

async function accessToken({ clientId, clientSecret, refreshToken }) {
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) {
    // invalid_grant here means the owner revoked access or the consent screen
    // was left in Testing, where refresh tokens die after 7 days.
    throw new Error(`token refresh failed: ${res.status} ${data.error || ''} ${data.error_description || ''}`.trim());
  }
  return data.access_token;
}

/**
 * Google appends its own translation to a review that is not in English:
 * "(Translated by Google) ...\n\n(Original)\n...". Show the English part only.
 */
function cleanComment(text) {
  if (!text) return '';
  const translated = text.match(/^\(Translated by Google\)\s*([\s\S]*?)\s*\(Original\)/);
  return (translated ? translated[1] : text).trim();
}

function toReview(r) {
  return {
    id: r.reviewId,
    rating: STARS[r.starRating] || 0,
    comment: cleanComment(r.comment),
    name: r.reviewer?.isAnonymous ? 'A Google user' : r.reviewer?.displayName || 'A Google user',
    photo: r.reviewer?.isAnonymous ? null : r.reviewer?.profilePhotoUrl || null,
    date: r.createTime,
    reply: cleanComment(r.reviewReply?.comment) || null,
  };
}

async function fetchFromGoogle() {
  const cfg = settings();
  if (!cfg) return null;

  const token = await accessToken(cfg);
  const reviews = [];
  let pageToken = '';
  let summary = null;

  // 50 is the API's page size limit. Two pages cover the profile for years.
  for (let page = 0; page < 4; page++) {
    const url = new URL(`${API_BASE}/${cfg.location}/reviews`);
    url.searchParams.set('pageSize', '50');
    url.searchParams.set('orderBy', 'updateTime desc');
    if (pageToken) url.searchParams.set('pageToken', pageToken);

    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(`reviews request failed: ${res.status} ${body.slice(0, 300)}`);
    }
    const data = await res.json();
    summary ??= { average: data.averageRating || 0, total: data.totalReviewCount || 0 };
    reviews.push(...(data.reviews || []).map(toReview));
    pageToken = data.nextPageToken;
    if (!pageToken) break;
  }

  return { ...summary, reviews, fetchedAt: new Date().toISOString() };
}

// A thrown error is not cached, so a failed call is retried on the next
// render instead of pinning the fallback for a day.
const cachedReviews = unstable_cache(fetchFromGoogle, ['google-reviews-v1'], {
  revalidate: ONE_DAY,
  tags: ['google-reviews'],
});

/**
 * { average, total, reviews: [{ id, rating, comment, name, photo, date, reply }] }
 * or null when the settings are missing or Google fails.
 */
export async function getGoogleReviews() {
  if (!settings()) return null;
  try {
    const data = await cachedReviews();
    return data && data.total > 0 ? data : null;
  } catch (err) {
    console.error('[google-reviews]', err.message);
    return null;
  }
}

/**
 * The reviews worth a card: written, four or five stars, newest first. The
 * rating and the count shown beside them always cover every review.
 */
export function featuredReviews(data, limit = 6) {
  if (!data) return [];
  return data.reviews
    .filter((r) => r.rating >= 4 && r.comment.length >= 40)
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, limit);
}
