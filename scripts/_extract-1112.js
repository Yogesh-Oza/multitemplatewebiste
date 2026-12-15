const fs = require('fs');

// EducationYouthAdmin
{
  let s = fs.readFileSync('src/components/admin/education/education-youth-admin.tsx', 'utf8');
  s = s.replace(
    'export default function EducationYouthAdminPage() {\n  const [activeTab, setActiveTab] = useState<TabType>(\'schools\');',
    `export type EducationFocusTab = TabType | 'all';

export function EducationYouthAdmin({
  hidePageHeader = false,
  focusTab = 'all',
}: {
  hidePageHeader?: boolean;
  focusTab?: EducationFocusTab;
} = {}) {
  const [activeTab, setActiveTab] = useState<TabType>(focusTab === 'all' ? 'schools' : focusTab);`
  );

  // Find first useEffect after state and insert focusTab sync before it if needed
  // Insert after service-like state block - look for useEffect fetch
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

  // Wrap header
  s = s.replace(
    /(\s+)(<div>\s*<h1 className="text-3xl font-bold[^>]*>[\s\S]*?<\/p>\s*<\/div>)/,
    (match, indent, headerInner) => {
      // More careful - find the return header section
      return match;
    }
  );

  // Simpler: find the tabs array usage and filter
  if (!s.includes('visibleTabs')) {
    s = s.replace(
      '  return (\n    <div className="space-y-6">\n      <div>\n        <h1 className="text-3xl font-bold',
      `  const visibleTabs = focusTab === 'all' ? tabs : tabs.filter((t) => t.id === focusTab);

  return (
    <div className="space-y-6">
      {!hidePageHeader && (
      <div>
        <h1 className="text-3xl font-bold`
    );
    // Close hidePageHeader after demo banner / header div - find first tabs comment
    s = s.replace(
      /(\n\s*{\/\* Tabs \*\/}\n\s*<div className="border-b)/,
      '\n      )}\n$1'
    );
    s = s.replace(
      /\{tabs\.map\(tab =>/g,
      '{visibleTabs.map(tab =>'
    );
  }

  fs.writeFileSync('src/components/admin/education/education-youth-admin.tsx', s);
  console.log('education-youth-admin transformed');
}
