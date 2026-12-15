import fs from 'fs';

const renames = [
  [
    'src/components/admin/budget/income-expense-admin.tsx',
    'export default function IncomeExpensePage()',
    "export function IncomeExpenseAdmin({ hidePageHeader = false, focus = 'all' }: { hidePageHeader?: boolean; focus?: 'all' | 'income' | 'expense' } = {})",
  ],
  [
    'src/components/admin/budget/rti-admin.tsx',
    'export default function AdminRtiPage()',
    'export function RtiAdmin({ hidePageHeader = false }: { hidePageHeader?: boolean } = {})',
  ],
  [
    'src/components/admin/budget/village-statistics-admin.tsx',
    'export default function AdminVillageStatisticsPage()',
    'export function VillageStatisticsAdmin({ hidePageHeader = false }: { hidePageHeader?: boolean } = {})',
  ],
  [
    'src/components/admin/citizen-services/citizen-services-admin.tsx',
    'export default function AdminCitizenServicesPage()',
    'export function CitizenServicesAdmin({ hidePageHeader = false }: { hidePageHeader?: boolean } = {})',
  ],
  [
    'src/components/admin/citizen-services/feedback-admin.tsx',
    'export default function FeedbackAdminPage()',
    'export function FeedbackAdmin({ hidePageHeader = false }: { hidePageHeader?: boolean } = {})',
  ],
];

for (const [file, from, to] of renames) {
  let s = fs.readFileSync(file, 'utf8');
  if (!s.includes(from)) {
    console.log('MISS', file);
    continue;
  }
  s = s.replace(from, to);
  fs.writeFileSync(file, s);
  console.log('OK', file);
}
