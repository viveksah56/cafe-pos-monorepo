# React verification

Run `npm ci`, `npm run check`, `npm run build`, and `npm test` in `frontend/`. For browser verification, sign in, select an authorized outlet, open billing, issue a receipt and open the fiscal preview. Use a sandbox payment profile to test the amount shown in the eSewa QR and the Khalti checkout redirect. Check the preview tabs at phone and desktop widths.

The frontend unit suite covers v2 parsing, cursor metadata, error mapping, cancellation, and pending-payment semantics. The manual browser checks above complement the automated suites.
