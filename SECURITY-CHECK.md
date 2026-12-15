# Security check log

The Smartz Graphics ten-check review (smartzgraphics.com/secure). Run it again after a new form, a new sign-in,
a new add-on or a big rebuild, and about once a year regardless.

## 2026-12-15 report card

Grade when we started: C. Grade now: B. Needs the owner: The code folder on GitHub (AaronWedra/coffee-time-website) is public. Nothing secret is in it, but making it private is a one-click owner step.

## 2026-12-15

How it was checked: the code read end to end where it matters (sign-in, HQ routes, forms, queries, headers), the
site run locally and every one of the 50 HQ addresses tried signed out and, signed in, without the form token;
a hostile order (script tags in every field) sent and read back in HQ; the live site's headers read in Chrome;
the whole Git history searched for keys.

1. Private pages locked: yes. All 50 HQ addresses refuse when signed out; every change-making form refuses
   without its token (the one exception only switches edit mode off).
2. Sign-ins: PBKDF2 100k, 14-day sessions, HttpOnly + Secure + SameSite, per-session CSRF, 10 tries per 15 minutes,
   sign-out deletes the session, setup closes once the first admin exists.
3. Forms: honeypot, timing check, per-address limit, length caps; everything typed is escaped; every query uses parameters.
4. Secrets: none in the code or the history (246 commits searched).
5. Headers: all present except Strict-Transport-Security. FIXED this day (src/worker.ts, six months, no subdomains).
6. Add-ons: zero runtime packages.
7. Errors: a short friendly message on the page, details only in the log.
8. Way back: Git + Cloudflare deploys from it; HQ "If Aaron can't be reached" page with Download everything (admin only).
   NOTE: this repository is PUBLIC on GitHub. Nothing secret is in it, but the owner should decide whether to keep it so.
9. Accounts: owner's to confirm (Cloudflare, GitHub, Porkbun, email: strong unique password, two-step sign-in).
10. This file.
