# Deployment and private visitor inquiries

This project is a business website, so use a commercial hosting plan (Vercel Pro or another provider that permits business sites). The static site works without external AI or storage. AI and inquiry storage are disabled by default to prevent unexpected costs and unauthorized collection.

## Enable Google Sheets inquiry storage
Keep the Leads spreadsheet restricted. Headers A1:H1: Date, Name, Company, Email, Phone, Requirement, Consent, Status. Deploy the Apps Script web app to execute as the spreadsheet owner, with access Anyone, and require its private API_SECRET in every write. Set SHEET_ID and API_SECRET in Apps Script Script Properties. The website server submits JSON; no secret is exposed in the browser. In Vercel production environment variables set GOOGLE_SCRIPT_URL to the /exec URL, GOOGLE_SCRIPT_SECRET to the same strong secret as API_SECRET, SITE_HOSTNAME to the production hostname, TURNSTILE_SITE_KEY and TURNSTILE_SECRET to your Cloudflare Turnstile widget keys, and ENABLE_LEADS=true. Redeploy after changing variables. Do not commit credentials. The form stays disabled until all required variables are configured. Use /admin.html to open the restricted spreadsheet and view customer inquiries through Google sign-in. No public API reads lead records. Establish a retention policy and remove old records as needed.

## Enable AI
Use Vercel AI Gateway with OIDC or an AI_GATEWAY_API_KEY configured privately. Review current AI costs, enable account/project spend caps and review abuse protections before setting ENABLE_AI=true. Turnstile and a configured hostname are required; the assistant otherwise uses clearly marked local FAQ answers. AI requests send the user's question to the model provider. No AI chat transcript is stored by this application.

## Anonymous visitor analytics
Enable Web Analytics in the Vercel dashboard and follow the static HTML integration instructions. Analytics is not installed or enabled by default. Do not add fingerprinting or collect identifying data from visitors without appropriate disclosure and consent.

## Test before launch
Check mobile layout, Tamil toggle, keyboard navigation, inquiry success/error behavior, private spreadsheet access, write authentication, AI fallback, CAPTCHA and billing limits. Run npm install for server functions and vercel dev for local development. A production deployment is not verified until those checks pass.
