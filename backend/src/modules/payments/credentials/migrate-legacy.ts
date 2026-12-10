import { prisma } from "../../../infrastructure/database/client.js";
import { credentialScope, sealCredential } from "@/modules/payments/credentials/credential.crypto";

// Run once with API and workers stopped. No secrets are written to stdout.
async function main() {
    const rows = await prisma.outlet_payment_gateways.findMany({ select: { slug: true, outlet_slug: true, provider: true, mode: true, merchant_id: true, secret_key: true } });
    let migrated = 0;
    for (const row of rows) {
        if (row.secret_key.startsWith("v1.")) continue;
        const encrypted = sealCredential(row.secret_key, credentialScope(row.outlet_slug, row.provider, row.mode, row.merchant_id));
        const updated = await prisma.outlet_payment_gateways.updateMany({ where: { slug: row.slug, secret_key: row.secret_key }, data: { secret_key: encrypted } });
        migrated += updated.count;
    }
    console.log(`Encrypted ${migrated} legacy merchant configuration(s)`);
}
main().catch(() => { console.error("Merchant credential migration failed; check database and encryption key configuration"); process.exitCode = 1; }).finally(() => prisma.$disconnect());
