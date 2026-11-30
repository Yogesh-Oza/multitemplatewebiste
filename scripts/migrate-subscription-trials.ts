/**
 * One-time migration: set trialEndsAt for existing subdomains that lack it,
 * and ensure PlatformSettings singleton exists.
 *
 * Usage: npx tsx scripts/migrate-subscription-trials.ts
 */
import { PrismaClient } from '@prisma/client';
import {
  DEFAULT_SUBSCRIPTION_DAYS,
  DEFAULT_TRIAL_DAYS,
  DEFAULT_WHATSAPP_TEMPLATE,
} from '../src/lib/subscription';

const prisma = new PrismaClient();

async function main() {
  const settings = await prisma.platformSettings.upsert({
    where: { key: 'default' },
    update: {},
    create: {
      key: 'default',
      trialDays: DEFAULT_TRIAL_DAYS,
      defaultSubscriptionDays: DEFAULT_SUBSCRIPTION_DAYS,
      whatsappNumber: '',
      whatsappMessageTemplate: DEFAULT_WHATSAPP_TEMPLATE,
    },
  });

  console.log('PlatformSettings ready:', {
    trialDays: settings.trialDays,
    defaultSubscriptionDays: settings.defaultSubscriptionDays,
  });

  const trialDays = settings.trialDays || DEFAULT_TRIAL_DAYS;
  // Mongo may omit the field entirely (not store null) — load all and filter in JS
  const all = await prisma.subdomain.findMany({
    select: { id: true, subdomain: true, createdAt: true, trialEndsAt: true },
  });
  const withoutTrial = all.filter((row) => !row.trialEndsAt);

  console.log(`Found ${withoutTrial.length} of ${all.length} subdomain(s) without trialEndsAt`);

  let updated = 0;
  for (const row of withoutTrial) {
    const trialEndsAt = new Date(row.createdAt);
    trialEndsAt.setDate(trialEndsAt.getDate() + trialDays);

    await prisma.subdomain.update({
      where: { id: row.id },
      data: { trialEndsAt },
    });
    updated += 1;
    console.log(`  ${row.subdomain}: trialEndsAt = ${trialEndsAt.toISOString()}`);
  }

  console.log(`Updated ${updated} subdomain(s). Done.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
