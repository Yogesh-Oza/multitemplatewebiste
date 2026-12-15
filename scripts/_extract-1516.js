const fs = require('fs');
const path = require('path');

function ensureDir(p) {
  fs.mkdirSync(path.dirname(p), { recursive: true });
}

// --- ContactCollaborationAdmin ---
{
  const src = 'src/app/admin/contact/page.tsx';
  const dest = 'src/components/admin/contact/contact-collaboration-admin.tsx';
  ensureDir(dest);
  let s = fs.readFileSync(src, 'utf8');
  s = s.replace(
    'export default function ContactPage() {',
    `export type ContactFocusTab = 'office' | 'map' | 'team' | 'all';

export function ContactCollaborationAdmin({
  hidePageHeader = false,
  focusTab = 'all',
}: {
  hidePageHeader?: boolean;
  focusTab?: ContactFocusTab;
} = {}) {`
  );

  // Wrap header
  s = s.replace(
    `  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">संपर्क व्यवस्थापन</h1>
          <p className="text-gray-600 mt-1">कार्यालय माहिती, ग्राम पंचायत कार्यकारणी आणि नकाशा व्यवस्थापन</p>
        </div>
        <div className="flex items-center space-x-4">
          <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
            {teamMembers.length} सदस्य
          </Badge>
          <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
            {teamMembers.filter(m => m.isActive).length} सक्रिय
          </Badge>
        </div>
      </div>

      {/* Office Details Section */}
      <Card>`,
    `  const showOffice = focusTab === 'all' || focusTab === 'office';
  const showTeam = focusTab === 'all' || focusTab === 'team';
  const showMap = focusTab === 'all' || focusTab === 'map';

  return (
    <div className="space-y-8">
      {!hidePageHeader && (
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">संपर्क व्यवस्थापन</h1>
          <p className="text-gray-600 mt-1">कार्यालय माहिती, ग्राम पंचायत कार्यकारणी आणि नकाशा व्यवस्थापन</p>
        </div>
        <div className="flex items-center space-x-4">
          <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
            {teamMembers.length} सदस्य
          </Badge>
          <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
            {teamMembers.filter(m => m.isActive).length} सक्रिय
          </Badge>
        </div>
      </div>
      )}

      {/* Office Details Section */}
      {showOffice && (
      <Card>`
  );

  // Close office Card before Team section
  s = s.replace(
    `      {/* Team Members Section */}
      <Card>`,
    `      )}

      {/* Team Members Section */}
      {showTeam && (
      <Card>`
  );

  // Close team Card before Map section
  s = s.replace(
    `      {/* Map Settings Section */}
      <Card>`,
    `      )}

      {/* Map Settings Section */}
      {showMap && (
      <Card>`
  );

  // Close map before Team Member Edit Modal
  s = s.replace(
    `      {/* Team Member Edit Modal */}`,
    `      )}

      {/* Team Member Edit Modal */}`
  );

  fs.writeFileSync(dest, s);
  console.log('contact', {
    export: s.includes('export function ContactCollaborationAdmin'),
    showOffice: s.includes('showOffice'),
  });
}

// --- DepartmentsAdmin ---
{
  const src = 'src/app/admin/departments/page.tsx';
  const dest = 'src/components/admin/contact/departments-admin.tsx';
  ensureDir(dest);
  let s = fs.readFileSync(src, 'utf8');
  // Remove Link/ArrowLeft usage if only for back nav - keep imports
  s = s.replace(
    'export default function DepartmentsPage() {',
    `export function DepartmentsAdmin({
  hidePageHeader = false,
}: {
  hidePageHeader?: boolean;
} = {}) {`
  );
  s = s.replace(
    `  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">विभाग</h1>
          <p className="text-gray-600 mt-1">विभागीय माहिती व्यवस्थापन</p>
        </div>
        <div className="flex items-center space-x-4">
          <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
            {departments.length} विभाग
          </Badge>
          <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
            {departments.filter(d => d.isActive).length} सक्रिय
          </Badge>
          <Button onClick={handleAdd} className="bg-blue-600 hover:bg-blue-700">
            <Plus className="h-4 w-4 mr-2" />
            नवीन विभाग
          </Button>
        </div>
      </div>`,
    `  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          {!hidePageHeader && (
            <>
              <h1 className="text-3xl font-bold text-gray-900">विभाग / भागीदार</h1>
              <p className="text-gray-600 mt-1">NGO, CSR आणि शासकीय विभाग व्यवस्थापन</p>
            </>
          )}
        </div>
        <div className="flex items-center space-x-4">
          <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
            {departments.length} विभाग
          </Badge>
          <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
            {departments.filter(d => d.isActive).length} सक्रिय
          </Badge>
          <Button onClick={handleAdd} className="bg-blue-600 hover:bg-blue-700">
            <Plus className="h-4 w-4 mr-2" />
            नवीन विभाग
          </Button>
        </div>
      </div>`
  );
  fs.writeFileSync(dest, s);
  console.log('departments', s.includes('export function DepartmentsAdmin'));
}

// --- DashboardMetricsAdmin ---
{
  const src = 'src/app/admin/dashboard-metrics/page.tsx';
  const dest = 'src/components/admin/dashboard/dashboard-metrics-admin.tsx';
  ensureDir(dest);
  let s = fs.readFileSync(src, 'utf8');
  s = s.replace(
    "export default function DashboardMetricsAdminPage() {\n  const [activeTab, setActiveTab] = useState('overview');",
    `export type DashboardFocusTab =
  | 'overview'
  | 'kpi'
  | 'progress'
  | 'wards'
  | 'achievements'
  | 'stats'
  | 'activities'
  | 'all';

export function DashboardMetricsAdmin({
  hidePageHeader = false,
  focusTab = 'all',
}: {
  hidePageHeader?: boolean;
  focusTab?: DashboardFocusTab;
} = {}) {
  const [activeTab, setActiveTab] = useState(focusTab === 'all' ? 'overview' : focusTab);`
  );

  if (!s.includes("if (focusTab !== 'all') setActiveTab(focusTab)")) {
    // Insert after first useState block - find isLoading useState then next lines
    s = s.replace(
      "const [isLoading, setIsLoading] = useState(true);",
      `const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (focusTab !== 'all') setActiveTab(focusTab);
  }, [focusTab]);`
    );
  }

  // Ensure useEffect is imported
  if (!s.includes("import { useEffect") && s.includes("import { useState")) {
    s = s.replace('import { useState', 'import { useEffect, useState');
  } else if (s.includes("import { useState }") && !s.includes('useEffect')) {
    s = s.replace('import { useState }', 'import { useEffect, useState }');
  }

  s = s.replace(
    `  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">डॅशबोर्ड – माझे गाव, माझी प्रगती</h1>
        <p className="text-gray-600">
          सार्वजनिक डॅशबोर्डवर दाखवली जाणारी सर्व माहिती येथे व्यवस्थापित करा.
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4 lg:grid-cols-7">
          <TabsTrigger value="overview">ओव्हरव्ह्यू</TabsTrigger>
          <TabsTrigger value="kpi">KPI</TabsTrigger>
          <TabsTrigger value="progress">प्रगती निर्देशक</TabsTrigger>
          <TabsTrigger value="stats">सांख्यिकी</TabsTrigger>
          <TabsTrigger value="wards">वॉर्ड तुलना</TabsTrigger>
          <TabsTrigger value="achievements">उपलब्धी</TabsTrigger>
          <TabsTrigger value="activities">क्रियाकलाप</TabsTrigger>
        </TabsList>`,
    `  const allTriggers = [
    { value: 'overview', label: 'ओव्हरव्ह्यू' },
    { value: 'kpi', label: 'KPI' },
    { value: 'progress', label: 'प्रगती निर्देशक' },
    { value: 'stats', label: 'सांख्यिकी' },
    { value: 'wards', label: 'वॉर्ड तुलना' },
    { value: 'achievements', label: 'उपलब्धी' },
    { value: 'activities', label: 'क्रियाकलाप' },
  ] as const;
  const visibleTriggers =
    focusTab === 'all' ? allTriggers : allTriggers.filter((t) => t.value === focusTab);

  return (
    <div className="space-y-8">
      {!hidePageHeader && (
      <div>
        <h1 className="text-3xl font-bold text-gray-900">डॅशबोर्ड – माझे गाव, माझी प्रगती</h1>
        <p className="text-gray-600">
          सार्वजनिक डॅशबोर्डवर दाखवली जाणारी सर्व माहिती येथे व्यवस्थापित करा.
        </p>
      </div>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className={\`grid w-full \${focusTab === 'all' ? 'grid-cols-4 lg:grid-cols-7' : 'grid-cols-1'}\`}>
          {visibleTriggers.map((t) => (
            <TabsTrigger key={t.value} value={t.value}>
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>`
  );

  fs.writeFileSync(dest, s);
  console.log('dashboard', {
    export: s.includes('export function DashboardMetricsAdmin'),
    focus: s.includes('focusTab'),
    useEffect: s.includes('useEffect'),
  });
}

console.log('done');
