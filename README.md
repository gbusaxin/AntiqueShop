# VintagEmpire

TODO: Migrate to zod@4.x in a separate PR; it introduces breaking changes. The current Zod 3.x version remains affected by GHSA-mrhx-c7xc-m3w5.

## New products: cut the piece out of its photo

On the shop's shelves a piece stands without its photo's background. The cut-outs are files in `public/cutouts`, one per main photo. After adding products or changing a main photo, run `npm run cutouts` on a Mac with Xcode, look at the new files, commit and push. Until then the shop shows the photo itself. If a cut-out came out badly, set it to `null` in `src/lib/cutouts.json` and delete its file.

Or skip the script: cut the piece out on an iPhone or Mac, upload the picture without its background in the product form and make it the main photo. Making another photo the main one undoes it.

## Deploy (Railway + Supabase)

The app builds from the root `Dockerfile` (Next.js `standalone` output, non-root user, listens on Railway's `PORT`).

1. **Supabase.** Free projects pause after a week without traffic; if the site shows database errors, open the Supabase dashboard and click **Restore project**. In the SQL editor, run all of `supabase/init.sql`. It is safe to re-run after every update: it creates what's missing and keeps products, orders and profiles. Then go to Authentication -> URL Configuration: set **Site URL** to your domain and add `https://<your-domain>/**` to Redirect URLs.
2. **Railway variables.** Add every variable from `.env.example` that you use under Service -> Variables. Required: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_BASE_URL`, plus the keys of each payment provider you use. `NEXT_PUBLIC_*` values are baked in at build time, so **redeploy** after changing one. Never put the service role key or payment secrets in a `NEXT_PUBLIC_` variable.
3. **Health check.** Under Service -> Settings -> Deploy, set the Healthcheck Path to `/api/health`. It returns `{"status":"ok"}` once the server is up; Railway then switches traffic to the new deploy only when it is healthy.
4. **Domain.** Add the custom domain in Railway (Settings -> Networking), create the DNS record it shows, then set `NEXT_PUBLIC_SITE_URL=https://<your-domain>` and redeploy. The Railway domain and `www.` then redirect to it (API routes are not redirected).
5. **Payment webhooks** (use the final domain):
   - Stripe -> Developers -> Webhooks -> add endpoint `https://<your-domain>/api/webhooks/stripe` with events `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`, `charge.refunded`, `charge.dispute.created`, `charge.dispute.closed`. Copy its signing secret to `STRIPE_WEBHOOK_SECRET`.
   - YooKassa -> Integration -> HTTP notifications: `https://<your-domain>/api/webhooks/yookassa` with `payment.succeeded`, `payment.canceled` and `refund.succeeded`. No secret: each notification is checked by re-reading the payment from the YooKassa API.
6. **First admin.** Register on the site (`/ru/auth/register`) and confirm the email. Then run this in the Supabase SQL editor:
   ```sql
   update public.profiles set role = 'admin' where email = 'you@example.com';
   ```
   Sign out and back in, then open `/admin`.

**Local production run:** `cp .env.example .env`, fill it in, then run `docker compose up --build` and open http://localhost:3000.

**CI** (`.github/workflows`): lint, typecheck, build, npm audit, gitleaks and Semgrep run on every PR (`security.yml`), plus visual and Lighthouse checks (`ui-quality.yml`). Add the repository secrets `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` for the build. Add the same two as **Dependabot** secrets too, or Dependabot PRs can't build. `SNYK_TOKEN` and `SEMGREP_APP_TOKEN` are optional; without `SNYK_TOKEN` the Snyk scan is skipped, and without the two Supabase secrets the visual and Lighthouse checks are.
