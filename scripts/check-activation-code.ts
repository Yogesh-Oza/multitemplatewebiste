import { PrismaClient } from '@prisma/client';
import { createHash } from 'crypto';

const prisma = new PrismaClient();

function hash(code: string) {
  return createHash('sha256').update(code.trim().toUpperCase()).digest('hex');
}

async function main() {
  const plaintext = 'GP-10A7-308F-2C50';
  const codeHash = hash(plaintext);

  const subdomain = await prisma.subdomain.findUnique({
    where: { subdomain: 'demotest' },
    select: {
      id: true,
      trialEndsAt: true,
      subscriptionEndsAt: true,
    },
  });
  console.log('subdomain:', JSON.stringify(subdomain, null, 2));

  const byHash = await prisma.subscriptionActivationCode.findMany({
    where: { codeHash },
  });
  console.log('codes by hash:', JSON.stringify(byHash, null, 2));

  if (subdomain) {
    const all = await prisma.subscriptionActivationCode.findMany({
      where: { subdomainId: subdomain.id },
      orderBy: { createdAt: 'desc' },
    });
    console.log('all codes for demotest:', JSON.stringify(all, null, 2));

    const fresh = await prisma.subscriptionActivationCode.findFirst({
      where: {
        id: '6b0d38605403351a66ac3454',
        isRevoked: false,
        OR: [{ usedAt: null }, { usedAt: { isSet: false } }],
      },
    });
    console.log('fresh match:', Boolean(fresh));
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
