import { PrismaClient } from '@prisma/client';
import { getSubscriptionStatus, hasPremiumAccess } from '../src/lib/subscription-access';

const prisma = new PrismaClient();

async function main() {
  const s = await prisma.subdomain.findUnique({
    where: { subdomain: 'demotest' },
    select: {
      subdomain: true,
      villageName: true,
      createdAt: true,
      trialEndsAt: true,
      subscriptionEndsAt: true,
      isActive: true,
    },
  });

  console.log(JSON.stringify(s, null, 2));
  if (!s) {
    console.log('demotest not found');
    return;
  }

  const now = new Date();
  console.log('now:', now.toISOString());
  console.log('status:', getSubscriptionStatus(s, now));
  console.log('hasPremiumAccess:', hasPremiumAccess(s, now));
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
