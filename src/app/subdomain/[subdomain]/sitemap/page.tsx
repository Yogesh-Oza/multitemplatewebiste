import { prisma } from '@/lib/prisma';
import { SubdomainValidator } from '@/components/subdomain-validator';
import { GR_SECTIONS, type GrSubsection } from '@/lib/gr-sections';

interface SitemapPageProps {
  params: Promise<{ subdomain: string }>;
}

function MarathiNumber(n: number) {
  const map = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
  return String(n)
    .split('')
    .map((d) => map[Number(d)] ?? d)
    .join('');
}

function renderSubsectionGroups(subsections: GrSubsection[]) {
  const blocks: Array<{ groupMr?: string; items: GrSubsection[] }> = [];
  for (const sub of subsections) {
    const last = blocks[blocks.length - 1];
    if (sub.groupMr && last?.groupMr === sub.groupMr) {
      last.items.push(sub);
    } else if (sub.groupMr) {
      blocks.push({ groupMr: sub.groupMr, items: [sub] });
    } else {
      blocks.push({ items: [sub] });
    }
  }
  return blocks;
}

export default async function SitemapPage({ params }: SitemapPageProps) {
  const { subdomain } = await params;

  const subdomainData = await prisma.subdomain.findUnique({
    where: { subdomain },
  });

  if (!subdomainData) {
    return <div>Subdomain not found</div>;
  }

  return (
    <SubdomainValidator subdomain={subdomain}>
      <div className="min-h-screen bg-[#eef1f4]">
        <div className="bg-[#1e3a5f] text-white py-10">
          <div className="container text-center">
            <h1 className="text-3xl md:text-4xl font-bold mb-2">साइटमॅप / सामग्री निर्देशांक</h1>
            <p className="text-blue-100">
              {subdomainData.villageName} ग्रामपंचायत — शासन निर्णयानुसार विभाग
            </p>
          </div>
        </div>

        <div className="container py-8 md:py-12">
          <article className="mx-auto max-w-3xl bg-white shadow-[0_2px_24px_rgba(0,0,0,0.08)] border border-gray-200 px-6 py-8 md:px-12 md:py-12">
            <header className="border-b border-gray-300 pb-4 mb-8">
              <h2 className="text-xl md:text-2xl font-bold text-gray-900 text-center leading-snug">
                शासन निर्णयानुसार विभाग (GR Sections)
              </h2>
              <p className="text-center text-sm text-gray-500 mt-2">
                खालील यादीतील प्रत्येक मुद्दा क्लिक केल्यास संबंधित पानावर जाल
              </p>
            </header>

            <div className="space-y-8 text-[15px] md:text-base leading-relaxed text-gray-900">
              {GR_SECTIONS.map((section) => {
                const blocks = renderSubsectionGroups(section.subsections);
                const isActive = !section.comingSoon && section.subsections.length > 0;

                return (
                  <section key={section.id} className="space-y-2">
                    <h3 className="font-bold text-gray-900 text-lg md:text-[1.15rem]">
                      {MarathiNumber(section.number)}. {section.titleMr}
                      {!section.titleMr.includes('(') && section.titleEn ? (
                        <span className="font-semibold text-gray-700">
                          {' '}
                          ({section.titleEn})
                        </span>
                      ) : null}
                      {!isActive && (
                        <span className="ml-2 text-xs font-normal text-gray-400">
                          (लवकरच)
                        </span>
                      )}
                    </h3>

                    {isActive ? (
                      <ul className="space-y-2 pl-1 md:pl-2">
                        {blocks.map((block, blockIndex) => {
                          if (block.groupMr) {
                            return (
                              <li
                                key={`group-${block.groupMr}-${blockIndex}`}
                                className="space-y-1.5"
                              >
                                <div className="flex gap-2">
                                  <span
                                    className="text-gray-800 select-none shrink-0"
                                    aria-hidden
                                  >
                                    ▶
                                  </span>
                                  <span className="font-medium">{block.groupMr}:</span>
                                </div>
                                <ul className="space-y-1.5 pl-6 md:pl-8">
                                  {block.items.map((sub) => (
                                    <li key={sub.id}>
                                      <a
                                        href={`${sub.publicPath}#${sub.anchor}`}
                                        className="flex gap-2 group hover:text-blue-800"
                                      >
                                        <span
                                          className="text-gray-500 select-none shrink-0"
                                          aria-hidden
                                        >
                                          ○
                                        </span>
                                        <span className="underline-offset-2 group-hover:underline">
                                          {sub.sitemapLine || sub.titleMr}
                                        </span>
                                      </a>
                                    </li>
                                  ))}
                                </ul>
                              </li>
                            );
                          }

                          const sub = block.items[0];
                          return (
                            <li key={sub.id} className="space-y-1">
                              <a
                                href={`${sub.publicPath}#${sub.anchor}`}
                                className="flex gap-2 group hover:text-blue-800"
                              >
                                <span
                                  className="text-gray-800 select-none shrink-0"
                                  aria-hidden
                                >
                                  ▶
                                </span>
                                <span className="underline-offset-2 group-hover:underline">
                                  {sub.sitemapLine || sub.titleMr}
                                </span>
                              </a>
                              {sub.sitemapNested && sub.sitemapNested.length > 0 && (
                                <ul className="space-y-1 pl-6 md:pl-8 text-[14px] md:text-[15px] text-gray-700">
                                  {sub.sitemapNested.map((line) => (
                                    <li key={line} className="flex gap-2">
                                      <span className="select-none shrink-0" aria-hidden>
                                        ○
                                      </span>
                                      <span>{line}</span>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    ) : (
                      <p className="pl-6 text-sm text-gray-400">
                        हा विभाग लवकरच जोडला जाईल.
                      </p>
                    )}
                  </section>
                );
              })}
            </div>
          </article>
        </div>
      </div>
    </SubdomainValidator>
  );
}
