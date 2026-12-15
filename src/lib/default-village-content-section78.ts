import type { Prisma, PrismaClient } from '@prisma/client';
import type { SubdomainSeedShape } from '@/lib/governance-default-seed';
import { DEFAULT_RTI_CLAUSES } from '@/lib/rti-default-clauses';

export const SECTION7_KEY = 'section7';
export const SECTION8_KEY = 'section8';

function asJson(value: unknown): Prisma.InputJsonValue {
  return value as Prisma.InputJsonValue;
}

function asArray(v: unknown): Array<Record<string, unknown>> {
  return Array.isArray(v) ? (v as Array<Record<string, unknown>>) : [];
}

export type Section7Payload = {
  incomeExpense: Array<Record<string, unknown>>;
  rtiItems: Array<Record<string, unknown>>;
  rtiForms: Array<Record<string, unknown>>;
  villageStatistics: Array<Record<string, unknown>>;
};

export type Section8Payload = {
  citizenServices: Array<Record<string, unknown>>;
  complaints: Array<Record<string, unknown>>;
  feedbackConfig: Record<string, unknown>;
  qrSettings: Record<string, unknown>;
};

const today = () => new Date().toISOString().slice(0, 10);
const year = () => new Date().getFullYear();

export const BUILTIN_SECTION7: Section7Payload = {
  incomeExpense: [
    {
      type: 'income',
      title: 'मालमत्ता कर',
      titleEn: 'Property tax',
      description: 'वार्षिक मालमत्ता कर संकलन',
      descriptionEn: 'Annual property tax collection',
      amount: 250000,
      category: 'कर',
      date: today(),
      receiptUrl: null,
      isActive: true,
    },
    {
      type: 'expense',
      title: 'रस्ते दुरुस्ती',
      titleEn: 'Road repair',
      description: 'गाव रस्ते दुरुस्ती खर्च',
      descriptionEn: 'Village road repair expense',
      amount: 120000,
      category: 'विकास',
      date: today(),
      receiptUrl: null,
      isActive: true,
    },
  ],
  rtiItems: DEFAULT_RTI_CLAUSES.map((c, i) => ({
    clauseKey: c.clauseKey,
    titleMr: c.titleMr,
    titleEn: c.titleEn,
    contentMr: '',
    contentEn: '',
    documentUrl: null,
    isMandatory: c.isMandatory,
    complianceStatus: 'pending',
    lastVerifiedAt: null,
    order: i,
    isActive: true,
  })),
  rtiForms: [],
  villageStatistics: [
    {
      year: year(),
      population: 2500,
      voters: 1800,
      wards: 7,
      schools: 2,
      anganwadis: 3,
      sourceMr: 'जनगणना / स्थानिक नोंद',
      sourceEn: 'Census / local record',
    },
  ],
};

export const BUILTIN_SECTION8: Section8Payload = {
  citizenServices: [
    {
      titleMr: 'जन्म प्रमाणपत्र',
      titleEn: 'Birth Certificate',
      descriptionMr: 'जन्म प्रमाणपत्रासाठी अर्ज.',
      descriptionEn: 'Apply for birth certificate.',
      category: 'birth',
      status: 'available',
      processingTimeMr: '७ दिवस',
      processingTimeEn: '7 days',
      fees: 50,
      requiredDocuments: ['जन्म नोंदणी पत्र', 'पहचान पत्र'],
      formUrl: null,
      applicationUrl: null,
      iconName: 'User',
      colorClass: 'bg-blue-500',
      onlineAvailable: true,
      order: 0,
      isActive: true,
    },
    {
      titleMr: 'मृत्यू प्रमाणपत्र',
      titleEn: 'Death Certificate',
      descriptionMr: 'मृत्यू प्रमाणपत्रासाठी अर्ज.',
      descriptionEn: 'Apply for death certificate.',
      category: 'death',
      status: 'available',
      processingTimeMr: '७ दिवस',
      processingTimeEn: '7 days',
      fees: 50,
      requiredDocuments: ['मृत्यू नोंद', 'पहचान पत्र'],
      formUrl: null,
      applicationUrl: null,
      iconName: 'FileText',
      colorClass: 'bg-slate-500',
      onlineAvailable: true,
      order: 1,
      isActive: true,
    },
  ],
  complaints: [],
  feedbackConfig: {
    portalEnabled: true,
    portalLabelMr: 'तक्रार निवारण पोर्टल',
    portalLabelEn: 'Grievance portal',
  },
  qrSettings: {
    propertyTaxQrData:
      'upi://pay?pa=gp-pay@upi&pn=GramPanchayat&am=0&cu=INR&tn=Property Tax',
    waterTaxQrData: 'upi://pay?pa=gp-pay@upi&pn=GramPanchayat&am=0&cu=INR&tn=Water Tax',
    propertyTaxInstruction:
      '(घरपट्टि QR code वरुन रक्कम भरलेनंतर त्याचा screen shot व UTR number, दिनांक ग्रामपंचायतीकडे पाठवावा.)',
    waterTaxInstruction:
      '(पाणीपट्टि QR code वरुन रक्कम भरलेनंतर त्याचा screen shot, UTR number, दिनांक ग्रामपंचायतीकडे पाठवावा.)',
    isActive: true,
  },
};

export function normalizeSection7Payload(raw: unknown): Section7Payload {
  const p = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  if (!Object.keys(p).length) return structuredClone(BUILTIN_SECTION7);
  return {
    incomeExpense: asArray(p.incomeExpense),
    rtiItems: asArray(p.rtiItems),
    rtiForms: asArray(p.rtiForms),
    villageStatistics: asArray(p.villageStatistics),
  };
}

export function normalizeSection8Payload(raw: unknown): Section8Payload {
  const p = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  if (!Object.keys(p).length) return structuredClone(BUILTIN_SECTION8);
  return {
    citizenServices: asArray(p.citizenServices),
    complaints: asArray(p.complaints),
    feedbackConfig:
      p.feedbackConfig && typeof p.feedbackConfig === 'object'
        ? (p.feedbackConfig as Record<string, unknown>)
        : { ...BUILTIN_SECTION8.feedbackConfig },
    qrSettings:
      p.qrSettings && typeof p.qrSettings === 'object'
        ? (p.qrSettings as Record<string, unknown>)
        : { ...BUILTIN_SECTION8.qrSettings },
  };
}

export async function getOrCreateSection7(prisma: PrismaClient) {
  const existing = await prisma.defaultVillageContent.findUnique({ where: { key: SECTION7_KEY } });
  if (existing) {
    return { ...existing, payload: normalizeSection7Payload(existing.payload) };
  }
  const created = await prisma.defaultVillageContent.create({
    data: { key: SECTION7_KEY, payload: asJson(BUILTIN_SECTION7) },
  });
  return { ...created, payload: structuredClone(BUILTIN_SECTION7) };
}

export async function getOrCreateSection8(prisma: PrismaClient) {
  const existing = await prisma.defaultVillageContent.findUnique({ where: { key: SECTION8_KEY } });
  if (existing) {
    return { ...existing, payload: normalizeSection8Payload(existing.payload) };
  }
  const created = await prisma.defaultVillageContent.create({
    data: { key: SECTION8_KEY, payload: asJson(BUILTIN_SECTION8) },
  });
  return { ...created, payload: structuredClone(BUILTIN_SECTION8) };
}

export async function saveSection7Payload(
  prisma: PrismaClient,
  payload: Section7Payload,
  adminId: string | null
) {
  const normalized = normalizeSection7Payload(payload);
  return prisma.defaultVillageContent.upsert({
    where: { key: SECTION7_KEY },
    create: { key: SECTION7_KEY, payload: asJson(normalized), updatedByAdminId: adminId },
    update: { payload: asJson(normalized), updatedByAdminId: adminId },
  });
}

export async function saveSection8Payload(
  prisma: PrismaClient,
  payload: Section8Payload,
  adminId: string | null
) {
  const normalized = normalizeSection8Payload(payload);
  return prisma.defaultVillageContent.upsert({
    where: { key: SECTION8_KEY },
    create: { key: SECTION8_KEY, payload: asJson(normalized), updatedByAdminId: adminId },
    update: { payload: asJson(normalized), updatedByAdminId: adminId },
  });
}

export function withTplIds<T extends Record<string, unknown>>(
  rows: T[],
  prefix: string
): Array<T & { id: string }> {
  return rows.map((row, i) => ({
    ...row,
    id: typeof row.id === 'string' && row.id.startsWith(prefix) ? row.id : `${prefix}${i}`,
  }));
}

export async function seedSection7DefaultsForSubdomain(
  prisma: PrismaClient,
  s: SubdomainSeedShape
): Promise<void> {
  const { payload } = await getOrCreateSection7(prisma);
  const sid = s.id;

  if (
    (await prisma.incomeExpense.count({ where: { subdomainId: sid } })) === 0 &&
    payload.incomeExpense.length
  ) {
    for (const row of payload.incomeExpense) {
      await prisma.incomeExpense.create({
        data: {
          subdomainId: sid,
          type: String(row.type || 'income'),
          title: String(row.title || ''),
          titleEn: String(row.titleEn || ''),
          description: String(row.description || ''),
          descriptionEn: String(row.descriptionEn || ''),
          amount: Number(row.amount) || 0,
          category: String(row.category || 'अन्य'),
          date: new Date(String(row.date || today())),
          receiptUrl: row.receiptUrl ? String(row.receiptUrl) : null,
          isActive: row.isActive !== false,
        },
      });
    }
  }

  // RTI rows may already exist from governance seed — only fill empty content from template
  if (payload.rtiItems.length) {
    for (let i = 0; i < payload.rtiItems.length; i++) {
      const item = payload.rtiItems[i];
      const clauseKey = String(item.clauseKey || '');
      if (!clauseKey) continue;
      const existing = await prisma.rtiMandatoryDisclosureItem.findUnique({
        where: { subdomainId_clauseKey: { subdomainId: sid, clauseKey } },
      });
      if (!existing) {
        await prisma.rtiMandatoryDisclosureItem.create({
          data: {
            subdomainId: sid,
            clauseKey,
            titleMr: String(item.titleMr || ''),
            titleEn: String(item.titleEn || ''),
            contentMr: String(item.contentMr || ''),
            contentEn: String(item.contentEn || ''),
            documentUrl: item.documentUrl ? String(item.documentUrl) : null,
            isMandatory: item.isMandatory !== false,
            complianceStatus:
              item.complianceStatus === 'completed' ? 'completed' : 'pending',
            lastVerifiedAt: item.lastVerifiedAt
              ? new Date(String(item.lastVerifiedAt))
              : null,
            order: typeof item.order === 'number' ? item.order : i,
            isActive: item.isActive !== false,
          },
        });
      } else if (!existing.contentMr && item.contentMr) {
        await prisma.rtiMandatoryDisclosureItem.update({
          where: { id: existing.id },
          data: {
            contentMr: String(item.contentMr),
            contentEn: String(item.contentEn || ''),
            documentUrl: item.documentUrl ? String(item.documentUrl) : existing.documentUrl,
            complianceStatus:
              item.complianceStatus === 'completed'
                ? 'completed'
                : existing.complianceStatus,
          },
        });
      }
    }
  }

  if (
    (await prisma.rtiFormLink.count({ where: { subdomainId: sid } })) === 0 &&
    payload.rtiForms.length
  ) {
    for (let i = 0; i < payload.rtiForms.length; i++) {
      const f = payload.rtiForms[i];
      await prisma.rtiFormLink.create({
        data: {
          subdomainId: sid,
          kind: String(f.kind || 'application'),
          labelMr: String(f.labelMr || ''),
          labelEn: String(f.labelEn || ''),
          url: String(f.url || ''),
          order: typeof f.order === 'number' ? f.order : i,
          isActive: f.isActive !== false,
        },
      });
    }
  }

  if (
    (await prisma.villageStatistics.count({ where: { subdomainId: sid } })) === 0 &&
    payload.villageStatistics.length
  ) {
    for (const row of payload.villageStatistics) {
      const y = Number(row.year) || year();
      await prisma.villageStatistics.create({
        data: {
          subdomainId: sid,
          year: y,
          population: Number(row.population) || 0,
          voters: Number(row.voters) || 0,
          wards: Number(row.wards) || 0,
          schools: row.schools != null ? Number(row.schools) : null,
          anganwadis: row.anganwadis != null ? Number(row.anganwadis) : null,
          sourceMr: row.sourceMr ? String(row.sourceMr) : null,
          sourceEn: row.sourceEn ? String(row.sourceEn) : null,
        },
      });
    }
  }
}

export async function seedSection8DefaultsForSubdomain(
  prisma: PrismaClient,
  s: SubdomainSeedShape
): Promise<void> {
  const { payload } = await getOrCreateSection8(prisma);
  const sid = s.id;

  if (
    (await prisma.citizenService.count({ where: { subdomainId: sid } })) === 0 &&
    payload.citizenServices.length
  ) {
    for (let i = 0; i < payload.citizenServices.length; i++) {
      const row = payload.citizenServices[i];
      await prisma.citizenService.create({
        data: {
          subdomainId: sid,
          titleMr: String(row.titleMr || ''),
          titleEn: String(row.titleEn || ''),
          descriptionMr: String(row.descriptionMr || ''),
          descriptionEn: String(row.descriptionEn || ''),
          category: String(row.category || 'other'),
          status: String(row.status || 'available'),
          processingTimeMr: String(row.processingTimeMr || ''),
          processingTimeEn: String(row.processingTimeEn || ''),
          fees: Number(row.fees) || 0,
          requiredDocuments: (row.requiredDocuments as object) || [],
          formUrl: row.formUrl ? String(row.formUrl) : null,
          applicationUrl: row.applicationUrl ? String(row.applicationUrl) : null,
          iconName: String(row.iconName || 'FileText'),
          colorClass: String(row.colorClass || 'bg-blue-500'),
          onlineAvailable: row.onlineAvailable !== false,
          order: typeof row.order === 'number' ? row.order : i,
          isActive: row.isActive !== false,
        },
      });
    }
  }

  // Do not seed live citizen complaints — only template inbox for SA editing

  if ((await prisma.qRCodeSettings.count({ where: { subdomainId: sid } })) === 0) {
    const q = payload.qrSettings || {};
    await prisma.qRCodeSettings.create({
      data: {
        subdomainId: sid,
        propertyTaxQrData: String(
          q.propertyTaxQrData || BUILTIN_SECTION8.qrSettings.propertyTaxQrData
        ),
        waterTaxQrData: String(
          q.waterTaxQrData || BUILTIN_SECTION8.qrSettings.waterTaxQrData
        ),
        propertyTaxInstruction: String(
          q.propertyTaxInstruction || BUILTIN_SECTION8.qrSettings.propertyTaxInstruction
        ),
        waterTaxInstruction: String(
          q.waterTaxInstruction || BUILTIN_SECTION8.qrSettings.waterTaxInstruction
        ),
        isActive: q.isActive !== false,
      },
    });
  }
}
