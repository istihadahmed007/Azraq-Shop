# Nexus Connect

Set VITE_NEXUS_API_KEY in the Node storefront's frontend build environment before npm run build. Deploy the rebuilt dist with the existing backend. The GitHub Pages workflow publishes a separate preview. Never use a private server credential. Verify the key is approved for browser exposure and enforce the https://azraq.azraqtrips.com origin in Nexus before rollout.

SDK v1.0.0 captures forms in the document capture phase. Only opt in a reviewed single-contact signup by using data-nexus-form="azraq-signup" and one unnamed text input with data-nexus-contact="true". Keep all other controls unnamed without IDs. Do not also call captureLead or submitEnquiry. The homepage renders EditorialCtaSection above the trust ribbon. The legacy signup remains inactive. Support links remain external.

Capture accepts email or Bangladesh mobile numbers on the exact production homepage with an empty or same-homepage referrer. Query strings, fragments and other paths are excluded because the SDK includes URL metadata. Duplicate suppression lasts for the current document. Capture is best effort, with no queue during SDK load, retries or cross-reload guarantee.

## Isolated browser check

From the repo root with Python Playwright and /usr/bin/chromium installed, run

    curl -fsS https://digi.vartualtutor.com/api/integrations/sdk/nexus.js -o ../sdk.js
    VITE_NEXUS_API_KEY=local-test-only npm run build -- --outDir ../test-dist
    python tests/nexus_browser.py ../sdk.js ../test-dist

The browser intercepts all requests, uses a local build and injects temporary form fixtures. Never deploy that test build. Confirm dashboard receipt separately using an approved staging resource and test origin.
