# Student Career Hub

Plain HTML/CSS/JS site (no build step, no dependencies, no package.json needed) with Supabase as the backend.
Vercel serves the files as they are. Framework preset on Vercel: **Other**. Build command: empty. Output directory: empty.

## Step 1: Set up the database (do this first, or the site shows "database is not set up")
1. Supabase dashboard > **SQL Editor** > New query.
2. Open `supabase-setup.sql`, copy ALL of it, paste, click **Run**. It is safe to run twice.
3. New query > paste `supabase-verify.sql` > Run. Every row should say OK. If anything says MISSING, send me the rows.
4. Authentication > Providers > Email: turn **Confirm email** off for classroom demos (otherwise every user must click an emailed link before logging in).
5. Authentication > URL Configuration: set **Site URL** to your Vercel URL after Step 3.

## Step 2: Put the files on GitHub
1. github.com > New repository (for example `student-career-hub`), public or private.
2. Click **uploading an existing file**, drag in ALL files from this zip (they are flat, no folders), commit.
   Make sure `.env.example` and `vercel.json` are included.

## Step 3: Deploy on Vercel
1. vercel.com > Add New > Project > import the GitHub repo.
2. Framework preset: Other. Leave build and output settings empty. Click Deploy.
3. Copy the live URL into Supabase Site URL (Step 1.5).

## Step 4: Create your admin account
1. Open the live site > Register (as a student), using your real email.
2. Supabase > SQL Editor > run (with your email):
   `update hub_profiles set role = 'admin', verified = 'verified' where email = 'YOUR_EMAIL';`
3. Log out and in. You now have the Admin dashboard.

## How the site works
- Students register themselves, add skills, upload a PDF resume (max 2 MB), browse, save, apply, track status.
- Employers register with a company name. Their listings stay hidden until an admin approves them. Admin verifies companies.
- Admin: approve or reject listings, verify employers, suspend users, handle reports, see stats.
- Nobody can make themselves admin: the role is set only by the SQL above.

## Configuration
`config.js` holds the Supabase project URL and publishable key (designed to be public).
Set `mode: "demo"` there to run offline with browser-only data (no Supabase, nothing shared).
