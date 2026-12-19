# Optional browser checks

These tests are additional to npm test. Use a fresh local demo with no credentials or personal data. They manipulate demo consent and reminder records, simulate transactions and write screenshots and OCR fixtures to the current working directory. Do not run them against live accounts.

Install Python Playwright in a virtual environment and run python -m playwright install chromium. Alternatively set CHROMIUM_PATH to a compatible local executable. From the project root run npm start in another terminal. Use a fresh server for each scenario because the local demo shares consent between tabs. Run the following from the same temporary working directory using the actual path to each script.

1. Run qa/finalcheck.py to check scanner fallback, QR round trip, both PIN lengths, receipts, evidence, analytics, reminders and OCR. This creates qr.png.
2. Restart the demo server and run qa/devices.py in the same working directory. It uses qr.png in a synthetic camera stream, stubs speech APIs and checks teardown.
3. Restart the demo server and run qa/regression.py for homepage, travel and payment form coverage.
4. Restart the demo server and run qa/more.py for search, weekly counts, reminders, PNR and deals.
5. Restart the demo server and run qa/recovery.py for invalid codes, API failure and retry, high-risk lockout and consent revocation.

The browser suite uses the default localhost ports and an English browser session. It deliberately exercises no live SMS, payment or dispute submission.
