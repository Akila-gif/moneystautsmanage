import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { prisma } from '../src/lib/prisma.js';
import { encryptField, sha256 } from '../src/lib/crypto.js';
import { seedUserWorkspace } from '../src/lib/defaultUserData.js';

/**
 * Seeds 4 realistic Sri Lankan Aura Wealth users mapped 1-to-1 with
 * company-subscription-service (Control Center :5175) across EVERY package & status:
 *  1. alex.silva@aurawealth.lk   (usr-alex-001)  -> Aura Pro Annual (ACTIVE)
 *  2. nadia.perera@gmail.com     (usr-nadia-002) -> Aura Pro Monthly (TRIALING - 14d Trial)
 *  3. kasun.fernando@outlook.com (usr-kasun-003) -> Aura Pro Monthly (GRACE_PERIOD - 5d Grace)
 *  4. free.user@aurawealth.lk    (usr-free-004)  -> Aura Free (FREE)
 */
const DEMO_PASSWORD = 'AuraDemo2026!';

const DEMO_USERS = [
  {
    externalUserId: 'usr-alex-001',
    email: 'alex.silva@aurawealth.lk',
    fullName: 'Alex Silva',
    legalFullName: 'Alexander Ravindu Silva',
    roleTitle: 'Managing Partner',
    planBadge: 'AURA PRO ANNUAL',
    nicNumber: '198819402910',
    cdsBrokerAccount: 'CT-CLMB-00921-X',
    webhookSecret: 'aura_wh_alex_demo_2026_9f8e7d6c5b4a',
    spendScale: 1.0,
  },
  {
    externalUserId: 'usr-nadia-002',
    email: 'nadia.perera@gmail.com',
    fullName: 'Nadia Perera',
    legalFullName: 'Nadia Dilhani Perera',
    roleTitle: 'Product Designer',
    planBadge: 'PRO TRIAL (14D)',
    nicNumber: '199461203841',
    cdsBrokerAccount: 'CT-CLMB-01482-N',
    webhookSecret: 'aura_wh_nadia_demo_2026_3a2b1c4d5e',
    spendScale: 0.72,
  },
  {
    externalUserId: 'usr-kasun-003',
    email: 'kasun.fernando@outlook.com',
    fullName: 'Kasun Fernando',
    legalFullName: 'Kasun Tharindu Fernando',
    roleTitle: 'Software Architect',
    planBadge: 'GRACE PERIOD',
    nicNumber: '199123408721',
    cdsBrokerAccount: 'CT-CLMB-02219-K',
    webhookSecret: 'aura_wh_kasun_demo_2026_7c6d5e4f3a',
    spendScale: 0.88,
  },
  {
    externalUserId: 'usr-free-004',
    email: 'free.user@aurawealth.lk',
    fullName: 'Dinithi Jayawardena',
    legalFullName: 'Dinithi Sachini Jayawardena',
    roleTitle: 'Aura Free Member',
    planBadge: 'AURA FREE',
    nicNumber: '199782104519',
    cdsBrokerAccount: 'CT-CLMB-03810-D',
    webhookSecret: 'aura_wh_free_demo_2026_5e4d3c2b1a',
    spendScale: 0.55,
  },
];

async function seed() {
  console.log('Seeding Aura Wealth Core Backend (4 subscription-matched demo accounts)...');
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  for (const u of DEMO_USERS) {
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: {
        externalUserId: u.externalUserId,
        fullName: u.fullName,
        legalFullName: u.legalFullName,
        roleTitle: u.roleTitle,
      },
      create: {
        externalUserId: u.externalUserId,
        email: u.email,
        passwordHash,
        fullName: u.fullName,
        legalFullName: u.legalFullName,
        roleTitle: u.roleTitle,
        webhookSecretHash: sha256(u.webhookSecret),
        nicNumberEnc: encryptField(u.nicNumber),
        cdsBrokerEnc: encryptField(u.cdsBrokerAccount),
        kycVerified: true,
      },
    });

    await seedUserWorkspace(user.id, {
      fullName: u.fullName,
      legalFullName: u.legalFullName,
      email: u.email,
      roleTitle: u.roleTitle,
      planBadge: u.planBadge,
      nicNumber: u.nicNumber,
      cdsBrokerAccount: u.cdsBrokerAccount,
      webhookSecretDisplay: u.webhookSecret,
      spendScale: u.spendScale,
    });
  }

  console.log('Aura Core API seed complete! Password for all 4 demo accounts:', DEMO_PASSWORD);
}

seed()
  .catch((err) => {
    console.error('Aura Core API seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
