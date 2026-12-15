const fs = require('fs');
const path = require('path');

const src = 'src/app/admin/environment-sustainability/page.tsx';
const dest = 'src/components/admin/environment/environment-sustainability-admin.tsx';

fs.mkdirSync(path.dirname(dest), { recursive: true });
let s = fs.readFileSync(src, 'utf8');

s = s.replace(
  "export default function EnvironmentSustainabilityAdminPage() {\n  const [activeTab, setActiveTab] = useState<TabType>('metrics');",
  `export type EnvironmentFocusTab = TabType | 'all';

export function EnvironmentSustainabilityAdmin({
  hidePageHeader = false,
  focusTab = 'all',
}: {
  hidePageHeader?: boolean;
  focusTab?: EnvironmentFocusTab;
} = {}) {
  const [activeTab, setActiveTab] = useState<TabType>(focusTab === 'all' ? 'metrics' : focusTab);`
);

if (!s.includes("if (focusTab !== 'all') setActiveTab(focusTab)")) {
  s = s.replace(
    /useEffect\(\(\) => \{\s*fetchAllData\(\);/m,
    `useEffect(() => {
    if (focusTab !== 'all') setActiveTab(focusTab);
  }, [focusTab]);

  useEffect(() => {
    fetchAllData();`
  );
}

if (!s.includes('visibleTabs')) {
  s = s.replace(
    '  return (\n    <div className="space-y-6">\n      <div>\n        <h1 className="text-3xl font-bold text-gray-900">पर्यावरण आणि शाश्वत विकास</h1>',
    `  const visibleTabs = focusTab === 'all' ? tabs : tabs.filter((t) => t.id === focusTab);

  return (
    <div className="space-y-6">
      {!hidePageHeader && (
      <div>
        <h1 className="text-3xl font-bold text-gray-900">पर्यावरण आणि शाश्वत विकास</h1>`
  );
  s = s.replace(/(\n\s*\{\/\* Tabs \*\/\}\n\s*<div className="border-b)/, '\n      )}\n$1');
  s = s.replace(/\{tabs\.map\(tab =>/g, '{visibleTabs.map(tab =>');
}

fs.writeFileSync(dest, s);
console.log('wrote', dest, {
  exportOk: s.includes('export function EnvironmentSustainabilityAdmin'),
  visibleTabs: s.includes('visibleTabs'),
  hidePageHeader: s.includes('hidePageHeader'),
});
