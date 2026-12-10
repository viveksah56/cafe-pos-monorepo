# Nepal IRD CBMS integration

Cafe POS serves historical fiscal previews and PDF copies. New fiscal preparation and submission remain disabled while approved FIN-002 financial snapshots, taxpayer authorization and deployment qualification are outstanding.

IRD publishes the live sales invoice and credit-note endpoints as `POST https://cbapi.ird.gov.np/api/bill` and `POST https://cbapi.ird.gov.np/api/billreturn`. The posted request carries the taxpayer login and seller PAN. The technical document describes aggregate sales and tax fields, not a line-item export. The taxpayer procedure identifies the **Sales Register Sync** report as a place to review submitted sales. [CBMS API specification](https://ird.gov.np/public/pdf/976029276.pdf#page=1) · [Taxpayer CBMS procedure](https://www.ird.gov.np/content/8978/sopofcbmsfortaxpayers/)

The electronic billing procedure and IRD's listed software records are separate from CBMS transport. Confirm applicable software listing and taxpayer authorization with IRD before any external qualification request. No approved test endpoint or taxpayer credentials were supplied for this workspace. [Electronic billing procedure](https://ird.gov.np/content/5490/tax-laws-16910453028/) · [Listed software notice](https://ird.gov.np/content/9368/notice-17599213073/)

See [taxpayer configuration](taxpayer-configuration.md), [submission lifecycle](submission-lifecycle.md) and [receipt qualification](receipt-qualification.md).
