# Deployment and private visitor inquiries

This project is a business website, so use a commercial hosting plan (Vercel Pro or another provider that permits business sites). The static site works without external AI or storage. AI and inquiry storage are disabled by default to prevent unexpected costs and unauthorized collection.

## Enable inquiry storage
Create a **private** Vercel Blob store and connect it to the project. Configure BLOB_READ_WRITE_TOKEN through Vercel, never commit credentials. Create a Cloudflare Turnstile widget restricted to the production hostname. In Vercel environment variables set TURNSTILE_SITE_KEY, TURNSTILE_SECRET, SITE_HOSTNAME (hostname only), and ADMIN_TOKEN (generate a strong random token with openssl rand -hex 32; keep it private). Set ENABLE_LEADS=true and redeploy. The owner can open /admin.html and enter the token to fetch paginated inquiries. The public API never returns lead records without the admin token. Set a retention policy and delete old leads from the private storage dashboard. Do not store sensitive data.

## Enable AI
Use Vercel AI Gateway with OIDC or an AI_GATEWAY_API_KEY configured privately. Review current AI costs, enable account/project spend caps and review abuse protections before setting ENABLE_AI=true. Turnstile and a configured hostname are required; the assistant otherwise uses clearly marked local FAQ answers. AI requests send the user's question to the model provider. No AI chat transcript is stored by this application.

## Anonymous visitor analytics
Enable Web Analytics in the Vercel dashboard and follow the static HTML integration instructions. Analytics is not installed or enabled by default. Do not add fingerprinting or collect identifying data from visitors without appropriate disclosure and consent.

## Test before launch
Check mobile layout, Tamil toggle, keyboard navigation, inquiry success/error behavior, private blob access, admin authorization, AI fallback, CAPTCHA and billing limits. Run npm install for server functions and vercel dev for local development. A production deployment is not verified until those checks pass.
