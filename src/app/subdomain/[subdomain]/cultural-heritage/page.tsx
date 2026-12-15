import { prisma } from '@/lib/prisma';
import { redirect } from 'next/navigation';

const SECTIONS: Array<{ id: string; category: string; titleMr: string; titleEn: string }> = [
  { id: 'heritage', category: 'heritage', titleMr: 'मंदिरे आणि वारसा स्थळे', titleEn: 'Temples & Heritage' },
  { id: 'folk-arts', category: 'folk-arts', titleMr: 'लोककला, संगीत आणि परंपरा', titleEn: 'Folk Arts & Traditions' },
  { id: 'homestay', category: 'homestay', titleMr: 'होम स्टे पर्याय', titleEn: 'Homestay Options' },
  { id: 'notable-people', category: 'notable-people', titleMr: 'गौरवशाली व्यक्ती', titleEn: 'Notable Personalities' },
  { id: 'local-products', category: 'local-products', titleMr: 'पाककृती, हस्तकला, उत्पादने', titleEn: 'Cuisine & Handicrafts' },
];

export default async function CulturalHeritagePage({
  params,
}: {
  params: Promise<{ subdomain: string }>;
}) {
  const { subdomain } = await params;
  const subdomainData = await prisma.subdomain.findUnique({ where: { subdomain } });
  if (!subdomainData || !subdomainData.isActive) {
    redirect(process.env.NEXTAUTH_URL || 'http://localhost:3000');
  }

  const items = await prisma.culturalHeritage.findMany({
    where: { subdomainId: subdomainData.id, isActive: true },
    orderBy: { order: 'asc' },
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 to-orange-50">
      <section className="bg-gradient-to-r from-amber-700 to-orange-700 text-white py-16">
        <div className="container mx-auto px-4 text-center">
          <h1 className="text-4xl font-bold mb-3">सांस्कृतिक वारसा</h1>
          <p className="text-amber-100 max-w-2xl mx-auto">
            मंदिरे, लोककला, होम स्टे, गौरवशाली व्यक्ती आणि स्थानिक उत्पादने
          </p>
        </div>
      </section>

      <div className="container mx-auto px-4 py-12 space-y-16">
        {SECTIONS.map((sec) => {
          const rows = items.filter((i) => i.category === sec.category);
          return (
            <section key={sec.id} id={sec.id} className="scroll-mt-24">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">{sec.titleMr}</h2>
              <p className="text-sm text-gray-500 mb-6">{sec.titleEn}</p>
              {rows.length === 0 ? (
                <p className="text-sm text-gray-500">सध्या माहिती उपलब्ध नाही.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {rows.map((item) => (
                    <article
                      key={item.id}
                      className="bg-white rounded-xl overflow-hidden shadow-sm border border-amber-100"
                    >
                      {item.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.image}
                          alt={item.title}
                          className="w-full h-48 object-cover"
                        />
                      ) : (
                        <div className="w-full h-48 bg-amber-100" />
                      )}
                      <div className="p-4">
                        <h3 className="font-semibold text-gray-900">{item.title}</h3>
                        <p className="text-xs text-gray-500 mb-2">{item.titleEn}</p>
                        <p className="text-sm text-gray-600 line-clamp-4">{item.description}</p>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
