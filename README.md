# Student Career Hub
Static site, no build step. Upload all files to the root of a GitHub repo, import it in Vercel (framework preset: Other), deploy.

## One-time Supabase setup (required, the site shows errors until this is done)
1. Supabase dashboard > SQL Editor > paste all of `schema.sql` > Run.
2. Open the deployed site, register your own account (this becomes your admin).
3. SQL Editor: `update hub_profiles set role='admin', verified='verified' where email='YOUR_EMAIL';`
4. Authentication > Providers > Email: if "Confirm email" is on, users must click the emailed link before logging in. Turn it off for classroom demos.
5. Authentication > URL Configuration: set Site URL to your Vercel URL.

Roles: students and employers register themselves. Admin can only be granted with the SQL above. New employer listings stay hidden until an admin approves them.
`config.js` holds the project URL and publishable key (safe to expose). Never put a service_role key anywhere in this repo. Set `mode: "demo"` in config.js to run offline with browser-only data.
