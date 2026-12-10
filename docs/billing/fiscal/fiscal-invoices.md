# Fiscal invoice copies

An authorized fiscal preview reads the historical document with its linked receipt at the same outlet. The saved taxable, VAT and exempt amounts are summed in paisa and must match the receipt total before export. The application uses the stored bill and receipt values. Existing document number, Nepali date, fiscal year and buyer data remain as recorded.

The PDF prints a copy, and the preview exposes its original references. A historical match does not establish policy provenance. Existing documents do not contain versioned tax policy, full fiscal line snapshots or legal identity snapshots. In particular, the legacy issuer presentation can reflect current business and outlet branding.

The current database already restricts fiscal numbering by seller PAN, fiscal year, document type and number, and permits a single fiscal invoice for a source receipt. Approval must establish the actual numbering and concurrency rules for future issuance. Cafe POS exposes no ordinary fiscal edit or delete route. [FIN-002](../../audit/implementation/fin-002.md)
