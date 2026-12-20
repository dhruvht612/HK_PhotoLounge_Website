# The portal's backend

Supabase holds the accounts, bookings, galleries, messages and private photos. The site at `/portal` is for
clients and `/#/admin` is for the photographer. Both stay off until the two `VITE_SUPABASE_` variables are set.

| Path | What it is |
| --- | --- |
| `migrations/` | Tables, functions, then permissions (row level security, storage buckets, realtime) |
| `functions/download-zip` | Streams a ZIP of approved photos for a single-use ticket |
| `functions/send-email` | Emails a notification through Resend |
| `tests/portal.mjs` | Two clients and a photographer use the real API and try to get at each other's things |

## Work on it locally

Needs Docker.

```bash
npx supabase@3.7.0 start          # applies the migrations
npm run test:portal               # local only, removes what it creates
npx supabase@3.7.0 status         # the local URL and publishable key for .env.local
npx supabase@3.7.0 stop
```

Emails sent locally, such as account confirmations, are caught at http://127.0.0.1:55324.

After changing a migration, run `npx supabase@3.7.0 db reset` (it empties the local database), then
`npx supabase@3.7.0 gen types --local > src/lib/database.types.ts`.

## Put it online

1. **Create a project** at supabase.com, then send it the tables and functions:

   ```bash
   npx supabase@3.7.0 login
   npx supabase@3.7.0 link --project-ref <project ref>
   npx supabase@3.7.0 db push
   npx supabase@3.7.0 functions deploy
   ```

   Do not run `config push`: `config.jsonc` holds local settings.

2. **Authentication settings** in the Supabase dashboard:
   - URL Configuration: the Site URL is the live address. Add `https://<live address>/**` as a redirect URL,
     and the same for any preview address that should be able to sign people in.
   - Email provider: keep "Confirm email" on, and set the shortest password to 8 characters.
   - SMTP: add your own sender. The built-in one is for testing and sends only a few emails an hour.

3. **Vercel environment variables**, then redeploy:

   | Name | Value |
   | --- | --- |
   | `VITE_SUPABASE_URL` | Project URL |
   | `VITE_SUPABASE_PUBLISHABLE_KEY` | Publishable key |

   Both are meant to be public. Never put the secret or service role key in Vercel or in a `VITE_` variable.

4. **Make the photographer's account.** Register at `/portal/register` and confirm the email. Then, in the
   dashboard's SQL editor:

   ```sql
   update public.user_roles set role = 'admin'
   where user_id = (select id from auth.users where email = '<their email>');
   ```

   Nobody can do this from the website. Sign in at `/#/admin`.

5. **Check the Schedule page** before telling clients. Session lengths, group sizes, the 9:00 to 18:00 hours on
   every day and the booking rules are starting values, not the studio's real ones.

### Notification emails

Without this step everything still appears under the bell in the portal. Emails need a [Resend](https://resend.com)
account with a verified domain.

1. Set the function's secrets. `WEBHOOK_SECRET` is any long random text.

   ```bash
   npx supabase@3.7.0 secrets set WEBHOOK_SECRET=... RESEND_API_KEY=... EMAIL_FROM="HK Photo Lounge <hello@your-domain>" SITE_URL=https://<live address>
   ```

2. In the dashboard, under Database Webhooks, add one for **Insert** on `public.notifications` that calls the
   `send-email` function with the HTTP header `x-webhook-secret` set to the same text.

Clients choose which emails they get on their profile page.

### Sign in with Google

The button appears once Google is turned on.

1. In Google Cloud, set up the OAuth consent screen, then create an OAuth client ID of type "Web application".
2. Its authorised redirect URI is `https://<project ref>.supabase.co/auth/v1/callback`.
3. In Supabase, under Authentication, Providers, Google, paste the client ID and secret and turn it on.

## How photos stay private

- All photo buckets are private. Pages get links that stop working after an hour.
- Clients can read previews of their own published, open galleries. They can only download a photo after it is
  approved, and can never read another client's files, whatever address they type.
- Bookings, selections, messages and downloads go through database functions that check who is asking. Two people
  cannot take the same time: the database itself refuses overlapping sessions.
