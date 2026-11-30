'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  Users, 
  Settings,
  FileText,
  Calendar,
  Camera,
  DollarSign,
  Building,
  Wrench,
  Phone,
  BookOpen,
  FolderOpen,
  MessageSquare,
  BarChart3,
  Search,
  Map,
  Shield,
  Gauge,
  Briefcase,
  GraduationCap,
  Leaf,
  Info,
  History,
  ClipboardList,
  Lock,
  CreditCard
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { isFreeAdminNavHref } from '@/lib/subscription-access';
import { useSubscription } from '@/components/providers/subscription-context';

const adminNavItems = [
  {
    href: '/admin/gr-sections',
    label: 'माहिती भरा (शासन निर्णयानुसार)',
    icon: ClipboardList,
    description: 'विभाग → उप-विभाग → फॉर्म. अद्ययावत कालावधी आणि क्रियाकलाप नोंदी'
  },
  {
    href: '/admin/village-info',
    label: 'Homepage',
    icon: Users,
    description: 'गावाची मुख्य माहिती, आकडेवारी, होमपेज आणि नेते व्यवस्थापन'
  },
  {
    href: '/admin/about',
    label: 'ग्रामपंचायतीबद्दल',
    icon: Info,
    description: 'ग्रामपंचायत माहिती व्यवस्थापन'
  },
  {
    href: '/admin/history',
    label: 'आमचे गाव – ओळख आणि संस्कृती',
    icon: History,
    description: 'गावाचा इतिहास, टाइमलाइन आणि इतिहास कार्ड व्यवस्थापन'
  },
  {
    href: '/admin/impact-dashboard',
    label: 'प्रमुख प्रकल्प आणि उपक्रम',
    icon: FolderOpen,
    description: 'प्रभाव डॅशबोर्ड, पूर्वी/नंतर गॅलरी, प्रकल्प आणि संकल्प ट्रॅकर व्यवस्थापन'
  },
  {
    href: '/admin/programs',
    label: 'कार्यक्रम',
    icon: Calendar,
    description: 'कार्यक्रम आणि उत्सव व्यवस्थापन'
  },
  {
    href: '/admin/gallery',
    label: 'गॅलरी',
    icon: Camera,
    description: 'प्रतिमा गॅलरी व्यवस्थापन'
  },
  {
    href: '/admin/announcements-circulars',
    label: 'घोषणा आणि परिपत्रके',
    icon: FileText,
    description: 'बैठकीच्या सूचना, परिपत्रके, महत्त्वाच्या मुदती आणि डाउनलोड विभाग'
  },
  {
    href: '/admin/communications',
    label: 'संप्रेषण (नोटिस/प्रकार)',
    icon: FileText,
    description: 'CommunicationPost — नोटिस, प्रकाशन तारखा'
  },
  {
    href: '/admin/rti',
    label: 'RTI',
    icon: Shield,
    description: 'अनिवार्य प्रकटीकरण व पूर्णता'
  },
  {
    href: '/admin/gram-sabha',
    label: 'ग्राम सभा',
    icon: Calendar,
    description: 'सभा नोंदी व ठराव'
  },
  {
    href: '/admin/village-statistics',
    label: 'ग्राम सांख्यिकी',
    icon: Map,
    description: 'वर्षनिहाय आकडेवारी'
  },
  {
    href: '/admin/citizen-services',
    label: 'नागरिक सेवा',
    icon: Users,
    description: 'प्रमाणपत्र व सेवा यादी'
  },
  {
    href: '/admin/income-expense',
    label: 'जमा-खर्च',
    icon: DollarSign,
    description: 'आर्थिक माहिती व्यवस्थापन'
  },
  {
    href: '/admin/employment-skill',
    label: 'रोजगार आणि कौशल्य विकास',
    icon: Briefcase,
    description: 'नोकऱ्या, निविदा, प्रशिक्षण आणि टॅलेंट व्यवस्थापन'
  },
  {
    href: '/admin/education-youth',
    label: 'शिक्षण आणि युवक कोपरा',
    icon: GraduationCap,
    description: 'शाळा, शिष्यवृत्ती, करिअर मार्गदर्शन आणि युवक उपक्रम व्यवस्थापन'
  },
  {
    href: '/admin/environment-sustainability',
    label: 'पर्यावरण आणि शाश्वत विकास',
    icon: Leaf,
    description: 'पर्यावरणीय निर्देशक, हरित उपक्रम, कचरा व्यवस्थापन आणि पाणी संवर्धन'
  },
  {
    href: '/admin/government-schemes',
    label: 'शासकीय योजना',
    icon: Building,
    description: 'सरकारी योजना व्यवस्थापन'
  },
  {
    href: '/admin/departments',
    label: 'विभाग',
    icon: BookOpen,
    description: 'विभागीय माहिती व्यवस्थापन'
  },
  {
    href: '/admin/facilities',
    label: 'सोई-सुविधा',
    icon: Wrench,
    description: 'सुविधा व्यवस्थापन'
  },
  {
    href: '/admin/infrastructure-smart-village',
    label: 'ग्राम पायाभूत सुविधा आणि सुविधा',
    icon: Gauge,
    description: 'पायाभूत सुविधा आणि स्मार्ट डॅशबोर्ड व्यवस्थापन'
  },
  {
    href: '/admin/contact',
    label: 'संपर्क',
    icon: Phone,
    description: 'संपर्क माहिती व्यवस्थापन'
  },
  {
    href: '/admin/government-resolutions',
    label: 'शासकीय ठराव',
    icon: FileText,
    description: 'शासकीय ठराव आणि परिपत्रके'
  },
  {
    href: '/admin/feedback',
    label: 'फीडबॅक',
    icon: MessageSquare,
    description: 'नागरिक फीडबॅक व्यवस्थापन'
  },
  {
    href: '/admin/dashboard-metrics',
    label: 'डॅशबोर्ड – माझे गाव, माझी प्रगती',
    icon: BarChart3,
    description: 'डॅशबोर्ड मेट्रिक्स व्यवस्थापन'
  },
  {
    href: '/admin/search-sitemap',
    label: 'शोध आणि साइटमॅप',
    icon: Search,
    description: 'शोध आणि साइटमॅप व्यवस्थापन'
  },
  {
    href: '/admin/campaign-form',
    label: 'अभियान फॉर्म',
    icon: BarChart3,
    description: 'अभियान फॉर्म व्यवस्थापन',
    subItems: [
      { href: '/admin/campaign-form', label: 'डॅशबोर्ड', description: 'अभियान फॉर्म डॅशबोर्ड' },
      { href: '/admin/campaign-form/basic-info', label: 'मूलभूत माहिती', description: 'गावाची मूलभूत माहिती' },
      { href: '/admin/campaign-form/form', label: 'अभियान फॉर्म', description: 'अभियान फॉर्म भरणे' },
      { href: '/admin/campaign-form/results', label: 'निकाल', description: 'प्रदर्शन निकाल आणि रिपोर्ट' },
      { href: '/admin/campaign-form/history', label: 'इतिहास', description: 'मागील सबमिशन' }
    ]
  },
  {
    href: '/admin/subscription',
    label: 'सब्स्क्रिप्शन',
    icon: CreditCard,
    description: 'ट्रायल / सब्स्क्रिप्शन स्थिती आणि अ‍ॅक्टिव्हेशन कोड'
  },
  {
    href: '/admin/settings',
    label: 'सेटिंग्स',
    icon: Settings,
    description: 'थीम, फॉन्ट आणि सामान्य सेटिंग्स'
  },
];

interface AdminSidebarProps {
  subdomain?: string;
}

export function AdminSidebar({ subdomain }: AdminSidebarProps) {
  const pathname = usePathname();
  const { subscription, openLockedModal } = useSubscription();
  const locked = Boolean(subscription && !subscription.hasPremiumAccess);

  return (
    <aside className="fixed left-0 top-16 h-[calc(100vh-4rem)] w-80 bg-white border-r border-gray-200 overflow-y-auto">
      <div className="p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">वेबसाइट व्यवस्थापन</h2>
        {locked ? (
          <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
            ट्रायल/बिना-पेड — फक्त मुख्यपृष्ठ मोकळे. पूर्ण अॅक्सेससाठी सब्स्क्रिप्शन सक्रिय करा.
          </div>
        ) : null}
        <nav className="space-y-3">
          {adminNavItems.map((item) => {
            const href = subdomain ? `/subdomain/${subdomain}/admin${item.href.replace('/admin', '')}` : item.href;
            const isActive =
              pathname === href ||
              (item.href !== '/admin' && pathname.startsWith(href + '/'));
            const isLocked = locked && !isFreeAdminNavHref(item.href);

            if (isLocked) {
              return (
                <button
                  key={item.href}
                  type="button"
                  onClick={openLockedModal}
                  className={cn(
                    'w-full text-left block p-4 rounded-xl transition-all duration-200',
                    'text-gray-500 hover:bg-gray-50 border border-transparent hover:border-amber-100'
                  )}
                >
                  <div className="flex items-start space-x-3">
                    <div className="p-2 rounded-lg bg-gray-100 relative">
                      <item.icon className="h-5 w-5 opacity-60" />
                      <Lock className="h-3 w-3 absolute -right-1 -top-1 text-amber-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-sm flex items-center gap-2">
                        {item.label}
                        <Lock className="h-3.5 w-3.5 text-amber-600" />
                      </h3>
                      <p className="text-xs text-gray-500 mt-1">{item.description}</p>
                    </div>
                  </div>
                </button>
              );
            }

            return (
              <Link
                key={item.href}
                href={href}
                className={cn(
                  'block p-4 rounded-xl transition-all duration-200 hover:shadow-md',
                  isActive
                    ? 'bg-gradient-to-r from-purple-50 to-purple-100 text-purple-700 border border-purple-200 shadow-sm'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                )}
              >
                <div className="flex items-start space-x-3">
                  <div className={cn(
                    'p-2 rounded-lg',
                    isActive ? 'bg-purple-100' : 'bg-gray-100'
                  )}>
                    <item.icon className="h-5 w-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-sm">{item.label}</h3>
                    <p className="text-xs text-gray-500 mt-1">{item.description}</p>
                  </div>
                </div>
              </Link>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}
