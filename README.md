# Paytm Rakshak AI • Complete hackathon project

Independent simulation with all six parts in a single folder. No money moves. No live bank authentication, investment, booking or complaint submission is provided. Use fictional information and the practice codes only.

## Start on macOS

1. Keep your previous folder and any custom .env files as a backup. Stop old servers with Control+C.
2. Unzip and open the new rakshak folder in VS Code. The correct folder contains start.mjs, package.json, backend and frontend.
3. Use Node.js 24 with npm. In one Terminal run the following command.

```sh
npm start
```

The first launch installs both lockfiles using npm ci and needs internet for npm. Subsequent launches reuse installed dependencies. Wait for both servers. Open http://localhost:5173 in Chrome. Control+C stops the local launcher. For a clean reinstall use npm run setup. If either port is occupied, stop the old process before restarting. If the terminal is inside frontend or backend, use cd .. to return to the project root.

Choose Use demo number, Get demo code and enter 246810. The example mobile number is 9000000000. Neither SMS nor a provider account is needed. Enable only the features you plan to demonstrate, under the shield icon. Refreshing signs you out and clears session receipts. Demo consent, saved reminders and server drafts are held by the single local API until it restarts. The local API is shared between all its tabs and must not be exposed publicly.

## Five-minute demo

1. Select ₹10 to Ramu, allow Voice Assistant, press Go and review both sample recipients. Choose one, check risk, allow Fraud Shield, verify the amount and confirm. The practice keypad supports 1234 and 123456. Never use an actual PIN. Finish with the checkmark, then return home.
2. Open Scan. Allow Document Scan. If camera access is unavailable choose Gallery and Try sample QR. You can also use a clear PNG, JPG, WebP or TXT file, or paste payment text. Test with `UPI ID: shop@ptsbi Amount: 500`. English OCR uses local Tesseract assets generated from npm packages by Vite. Decoded text goes to your API for extraction. The maximum file size is 8 MB and decoded text is limited to 16,000 characters. PDF input is outside this demo. Checking for conflicts cannot prove authenticity. Zoom enlarges the preview. Torch requires hardware support.
3. Open Business, review the five weekly metrics and ask the analyst for Profit/Loss Forecast. Inspect chart tooltips. Save a proposed restock reminder, edit its time, mark it done, then delete it. Optional browser notifications require permission and the analyst page to remain open.
4. Open Disputes. Use the sample reference 612345678901 and ₹850, or pick a completed session receipt. Confirm data use and generate the draft. Review before choosing share or JSON export. Session receipt drafts are local and ephemeral. API transaction drafts are stored by the backend. User-entered refund references are explicitly unverified.
5. Revoke permissions under Privacy. Check the weekly summary, reminder counts and service forms.

## Local verification

Run npm test and npm run build from the project root after installation. To run each app separately, use the following commands in two terminals, each starting in the project root.

```sh
cd backend
npm install
npm test
npm run build
npm start
```

```sh
cd frontend
npm install
npm test
npm run build
npm run web
```

The frontend supports both npm run web and npm run dev. The root npm run web launches only the frontend. See qa/README.md for optional end-to-end checks.

## Deployment configuration

Use a separate empty Supabase project and apply backend/supabase/schema.sql once. Configure Phone Auth and SMS in Supabase. For example, if your actual production hostnames match the ones below, use these exact settings. Substitute your own assigned hostnames without trailing slashes.

| Render backend variable | Example value |
| --- | --- |
| NODE_ENV | production |
| CORS_ORIGIN | https://rakshak-example.vercel.app |
| SUPABASE_URL | https://example-project.supabase.co |
| SUPABASE_SERVICE_ROLE_KEY | Backend-only secret from this project |

| Vercel frontend variable | Example value |
| --- | --- |
| VITE_API_BASE_URL | https://rakshak-example.onrender.com |
| VITE_SUPABASE_URL | https://example-project.supabase.co |
| VITE_SUPABASE_ANON_KEY | Public anonymous key for this project |

Use npm ci --include=dev followed by npm run build for the Render build so TypeScript is installed even under production settings. Start with npm start inside backend. Check /api/health before connecting Vercel. Configure all origins and redeploy both apps after the domains are known. No deployment is performed by the local launcher.

## Try the service flows

- If your terminal prompt ends in frontend, both npm run web and npm run dev launch Vite. From rakshak use npm run web. Run the API in a separate terminal.
- Select Electricity Bill. Try the fictional consumer ID TEST12345 and ₹345.80. Choose Check risk. The first time, opt in to Fraud Shield if desired. Review the displayed recipient, amount and risk before confirming. The /secure-pin route runs the practice keypad. High-risk requests stop for review. The sample baseline is ₹1,500. This is a UI demonstration, not a payment authorization system.
- Select Round Trip, enter Bengaluru and Mumbai, and search for flights. All travel inventory and fare discounts are synthetic. Hotel pricing assumes two guests per room. Search results lead to the same review flow.
- Gold Round-Up uses the difference to the next multiple of ₹10. Exact multiples contribute zero. Daily plans illustrate 30 days at fixed fictional rates without creating mandates. Credit score, PNR, deals, histories and investment numbers are examples. UPI Lite shows a budget calculation only.
- Enable Weekly Money Check under the shield icon. The strip combines sample history and a sample upcoming bill with the active user's reminder counts. Create a future reminder from See All Services. Saved deal selections last until the homepage unmounts.

## Frontend setup

In frontend you can also run npm install, npm test, npm run build and npm run dev individually. Run backend separately. The API defaults to http://localhost:4000. For customization copy frontend/.env.example to frontend/.env and restart Vite. Include only the public API origin, Supabase URL and anonymous or publishable key. Never include service role or provider secrets in VITE variables.

For real SMS, apply backend/supabase/schema.sql, enable phone authentication and configure an SMS provider in Supabase. Use the same Supabase project in both applications. The server uses the service role key, while the frontend uses VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY. Sign In requests an existing account. Register allows account creation. The browser reads consent records with the signed-in user's RLS policy. If SMS is unavailable, use local demo mode by clearing both Supabase settings in both apps and restarting them. There is no silent fallback after failed live login.

For hosted use configure both apps for Supabase. Set the Render root to backend, build with npm ci --include=dev && npm run build, start with npm start and set NODE_ENV=production. Set CORS_ORIGIN to your exact Vercel HTTPS origin, without a final slash. Set the Vercel root to frontend, use the Vite preset, build with npm run build and serve dist. Set VITE_API_BASE_URL to the exact Render HTTPS origin without /api. Redeploy after environment changes.

Microphone capture is opt-in. Speech recognition starts in the browser's preferred supported language and follows the most recent reply locale. The backend detects language from typed or transcribed text. Recognition, audio output and installed voices vary by browser. Use text if microphone permission or speech services are unavailable. Speech recognition may use the browser vendor's servers. Never say or type private codes into the assistant. AI requests have no access to the sign-in form. Sign-out, navigation, hiding the page or revoking the assistant cancels capture, pending AI requests and speech playback.


## Optional backend-only demo

Use Node.js 24 and npm. From the extracted rakshak directory run

```sh
cd backend
npm ci
npm test
npm run build
npm run demo
```

You can use `npm install` instead of `npm ci` for development. After installation the demo needs no network connection, database or keys. With default settings it prints a ₹0 fee, a risk score of 70 and a synthetic 30-day baseline profit projection of ₹9,000. The root test and build scripts now run both applications.

## Configuration

Optionally run `cp .env.example .env` inside backend. Process variables override the file. Use exact comma-separated origins without trailing slashes. Local default is http://localhost:5173. Port defaults to 4000. Keep secrets out of version control and browser builds. Leave both Supabase settings empty for local tests. Production configuration requires an HTTPS project URL and a service role key. AI provider lists accept comma-separated keys. Empty lists require no credentials for this part.

## Rules and assumptions

- Fees are simulations of the supplied parameters. The flag defaults to false. To experiment, set MDR_FRAMEWORK_LIVE=true and MDR_EFFECTIVE_FROM=2026-01-01 in backend/.env. This example date is fictional. Supply each payment's Indian calendar date and INR amount separately. Eligible amounts strictly over ₹2,000 use 0.4% rounded to the nearest paise, capped at ₹300. The demo assumes P2PM above ₹100,000 monthly volume becomes eligible. Missing P2PM volume is rejected. There is no fee on consumer, P2P or AutoPay flows. Fees do not represent Paytm revenue.
- Risk uses explicit weights in riskScoring.ts. A spike means at least three times a positive baseline. Medium begins at 25 and high at 60. VPA syntax and message patterns are heuristics. They cannot establish identity or fraud. Supply verification and mismatch signals from trusted checks. A Soundbox alert or screenshot does not prove bank credit.
- Forecast inputs are 7–365 consecutive daily totals, including zero days, plus a catalog aggregated for that period and prior equal period. Use one row per product. Baseline uses the recent half's daily mean profit plus half the change from the older half, multiplied by 30. Odd histories omit the middle day. Scenario spread uses the larger of 10% of recent absolute profit or half the absolute change, scaled to 30 days. These are illustrations. Revenue shares use catalog revenue. Growth from zero to positive is null. Low stock means at most seven days of supply. High demand starts at two units per day. Remaining products use ±10% growth thresholds, with new sales marked rising and no sales marked slow.

## HTTP integration

Install installSecurity before routes and handleErrors last. Use authenticated identity in res.locals.userId. Never trust an owner supplied in the request body. Validation writes parsed values to res.locals.body or res.locals.query. Mount idempotency after authentication and validation. Reuse the same UUID for every retry of one intent. Each middleware instance holds up to 1,000 owner-scoped keys and successful JSON bodies of at most 32 KiB for 60 seconds after close. Different input, in-flight calls and nonreplayable results return 409 during that window. Use only sanitized responses. This local cache and IP limiter reset on restart. Multi-instance deployment requires shared state and durable transaction uniqueness. Configure proxy trust for the actual hosting topology before deployment.

## Supabase

In an empty Supabase project run backend/supabase/schema.sql once in the SQL Editor. Authenticated users may read their own records, change consent and manage reminders. Trusted backend code owns transaction and dispute writes. Bind every privileged query to a verified owner and allowlist evidence fields before insertion. Never collect PINs, OTPs or passwords in evidence, free text or logs. Sharing requires explicit consent. The schema test runs in ephemeral PGlite with simulated Auth roles and two users. It does not contact a hosted project.

Consumer demo handles include @ptsbi, @pthdfc, @ptyes and @ptaxis. Merchant routing uses PPSL. This prototype has no wallet or PPBL dependency. It offers no guarantees about liability, refunds, freezing or reporting outcomes.

## Run the API separately

After the quick start, run `npm start` inside backend. For development use `npm run dev`. Leave Supabase credentials blank for the loopback-only single-user sandbox. Its consent, reminders and drafts are shared across local clients and reset on restart. Use synthetic inputs only. Never expose the demo over a tunnel. For a second terminal on macOS try

```bash
base=http://127.0.0.1:4000/api
curl -s "$base/health"
curl -s -X PATCH "$base/consent" -H 'Content-Type: application/json' -d '{"purpose":"voice_assistant","is_granted":true}'
key=$(uuidgen)
curl -s "$base/voice/parse-intent" -H 'Content-Type: application/json' -H "Idempotency-Key: $key" -d '{"text":"Send ₹10 to Ramu"}'
curl -s "$base/merchant/analytics-deep?days=7"
curl -s -X PATCH "$base/consent" -H 'Content-Type: application/json' -d '{"purpose":"voice_assistant","is_granted":false}'
```

With Supabase configured, send an Authorization bearer access token from Supabase Auth on every route except health. Keep the service role key server-side. Use NODE_ENV=production for Render. The API binds to all interfaces only in production. Set CORS_ORIGIN to the exact browser origin without a trailing slash. The browser app uses this API.

### JSON contract

All routes below have prefix /api. The integration tests in backend/src/tests/api.test.ts show full requests.

| Method and path | Body or result |
| --- | --- |
| GET /health | Mode and merchant data source |
| GET /consent | Four purpose states, initially false |
| PATCH /consent | {"purpose":"doc_scan","is_granted":true} with voice_assistant, doc_scan, fraud_shield or weekly_check |
| POST /voice/parse-intent | {"text":"₹500 to Priya"} with voice_assistant consent and a fresh UUID Idempotency-Key per utterance. Check refused and needsClarification before displaying a draft. Match the contact separately. |
| POST /document/extract-and-verify | {"text":"upi://pay?pa=demo%40ptsbi&am=50&cu=INR"} with doc_scan. Accepts decoded QR or OCR text. Image decoding and OCR belong to the scanner. Warnings are heuristic. Verify the payee separately. |
| POST /risk/evaluate | {"amountInr":50,"baselineInr":100,"newPayee":true,"verified":false,"collect":false,"vpa":"demo@ptsbi","locale":"en-IN"} with fraud_shield. Optional message, qrMismatch, domainMismatch. |
| GET /merchant/net-acceptance | Weekly synthetic INR totals. GMV includes captured sales before refund leakage. Failed and pending attempts are separate. Net deducts operating costs, leakage and applicable per-sale fees. |
| GET /merchant/analytics-deep?days=30 | 7–365 days of synthetic aggregate daily values, three projection scenarios, product metrics and unsaved suggestions |
| POST /merchant/analyst-chat | {"message":"Slow-Moving Stock","days":30} returns a localized answer plus chart data. Without voice_assistant consent it stays local. |
| POST /dispute/evidence-pack | {"consent":true,"utr_rrn":"612345678901","amount_inr":850,"issue":"MERCHANT"} uses the local fixture. Other issues are TRANSFER, UNAUTHORIZED and ESCALATION. Escalation requires priorComplaintConfirmed true. Optional refund_reference is labeled unverified. Drafts remain unshared. |
| GET /reminders | Sorted reminders |
| POST /reminders | {"title":"Restock tea","category":"RESTOCK","due_at":"2027-01-02T10:00:00Z","source":"USER"} after user confirmation |
| PATCH /reminders/:id | {"status":"DONE"} or title, category, due_at |
| DELETE /reminders/:id | 204 on deletion |

### Provider setup and limits

Leave AI keys empty for deterministic mode. For live testing use a comma-separated list of your own authorized keys in each provider's API_KEYS setting. Set GEMINI_MODEL, OPENROUTER_MODEL, NVIDIA_NIM_MODEL or CLOUDFLARE_MODEL to an accessible model ID for the selected provider. Cloudflare also requires CLOUDFLARE_ACCOUNT_ID (32 hexadecimal characters). GPT_OSS_API_KEYS uses Groq with GPT_OSS_MODEL defaulting to openai/gpt-oss-20b. Incomplete provider configurations are skipped. Follow provider quotas and terms. All outbound attempts, including retries, count toward the rolling per-process hourly cap. HTTP 429 and server failures suspend the affected key for 60 seconds. Other HTTP failures suspend it for five minutes. No automatic payments or external dispute submissions exist.

The classifier can suggest only an intent or analyst view. Amounts and financial outputs come from local code. Local templates cover English, Hindi, Hinglish, Bengali and Kannada with heuristic detection. Prefer numeric amounts, ISO dates and full ISO timestamps with offset for reminders. Ask for missing or ambiguous fields. Pattern matching cannot verify real recipients, detect every injection or interpret every phrasing. With configured providers and opt-in, masked command or chat text can still contain names or other personal information. Use fictional inputs. QR and document text goes only to the local extractor. Never submit PINs, passwords or OTPs.

Merchant data remains synthetic even when Supabase is configured, because the supplied schema contains no inventory or cost feed. Dispute routes are suggestions only. Check eligibility independently before sharing. Tests use simulated provider HTTP responses and local PostgreSQL roles. Live service credentials and hosted deployments are outside this verification.


## Final audit checklist

- [x] TypeScript builds for the two independent deployable applications.
- [x] Backend validation, deterministic calculations, mocked provider failover, consent checks, idempotency and PostgreSQL policy tests.
- [x] Local sign-in, search, service forms, mock checkout and two practice code lengths.
- [x] Camera denial fallback, synthetic camera QR stream, QR file, clear English OCR image and conflicting amount rejection.
- [x] Assistant and scanner cleanup before the practice page. The route unmounts the workspace. It receives only the display name and amount, holds a practice sequence counter and generates a mock reference locally. This is application-level isolation inside one web application, not a hardware security boundary.
- [x] Sample analytics, interactive charts, reminders, dispute draft and user-confirmed file export.
- [x] Browser layout checks at 360, 390, 768, 1024, 1280 and 1440 pixels.
- [ ] Before any live demo with real services, verify configured SMS, hosted Supabase policies, provider responses, proxy settings, hosting origins, notification delivery, camera and speech behavior on target devices. These integrations were not exercised using live credentials.
- [ ] Before real financial use, replace synthetic services with authorized integrations and complete independent security, privacy and regulatory review. This prototype is not production payment software.
