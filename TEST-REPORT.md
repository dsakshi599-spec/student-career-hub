# Test report (27 Nov 2026)

## How testing was done
Chromium (Playwright) loaded the real site files. For live mode, Supabase's network calls were intercepted and answered by a small mock server I wrote. The sandbox has no internet, no Postgres and no Vercel, so nothing could be run against your real Supabase project.

## Tests actually run, all passed
Demo mode, 21 checks: registration, weak password, duplicate email, bad login, apply, duplicate apply, save, role blocking, employer posting, past-deadline rejection, approval, search, invalid ID, 404, empty state, XSS payload not executed, 360px layout, no console errors.

Live mode against the mock, 35 checks: public listing load, no fake bearer token on anonymous calls, email-confirmation signup, existing-email detection, student register/profile/match score, resume upload (wrong type rejected, fake PDF rejected, valid PDF stored in own folder), apply, save, report, bad login, student blocked from admin, employer post (stored as pending), applicant count, student name HTML-escaped, signed resume URL requested, edit and resubmit, company profile, shortlist, admin approve, admin remove reported listing, admin suspend student, suspended student cannot log in, employer delete own listing, no broken internal links among 4 links reachable from the admin session, 360px width with no sideways scroll on 3 pages, session survives reload, server-down screen with Retry, missing-table screen with setup instructions, missing-config screen, zero JavaScript errors.

## NOT tested (needs your real accounts)
1. supabase-setup.sql has never been executed. A typo would show as an error when you run it.
2. Row Level Security. The mock does not enforce policies, so whether Supabase really blocks cheating (apply to unapproved listing, self-promotion to admin, reading other students' resumes) is unverified. supabase-verify.sql only proves the policies exist, not that they behave correctly.
3. Real Supabase Auth: email confirmation emails, password rules set in your dashboard, token refresh.
4. Real storage bucket behaviour and signed URLs.
5. Vercel deployment. Not deployed by me.
6. Browsers other than Chromium, tablet widths, and a formal accessibility audit.
7. npm install and build: not applicable, the project has no dependencies and no build step.

## Known limits
- Employer listings can be edited after approval; edits go back to pending review.
- Match score is a simple skill-overlap percentage, not AI.
- Demo mode has no resume upload, edit or delete (live mode only).
- Admin cannot be created from the website by design.
