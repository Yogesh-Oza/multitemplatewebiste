import fs from 'fs';

const renames = [
  [
    'src/components/admin/communications/communications-admin.tsx',
    'export default function AdminCommunicationsPage()',
    'export function CommunicationsAdmin({ hidePageHeader = false }: { hidePageHeader?: boolean } = {})',
  ],
  [
    'src/components/admin/communications/gram-sabha-admin.tsx',
    'export default function AdminGramSabhaPage()',
    'export function GramSabhaAdmin({ hidePageHeader = false }: { hidePageHeader?: boolean } = {})',
  ],
  [
    'src/components/admin/infrastructure/water-sanitation-admin.tsx',
    'export default function WaterSanitationAdminPage()',
    'export function WaterSanitationAdmin({ hidePageHeader = false }: { hidePageHeader?: boolean } = {})',
  ],
  [
    'src/components/admin/infrastructure/roads-lighting-admin.tsx',
    'export default function RoadsLightingAdminPage()',
    'export function RoadsLightingAdmin({ hidePageHeader = false }: { hidePageHeader?: boolean } = {})',
  ],
  [
    'src/components/admin/infrastructure/education-health-admin.tsx',
    'export default function EducationHealthAdminPage()',
    'export function EducationHealthAdmin({ hidePageHeader = false }: { hidePageHeader?: boolean } = {})',
  ],
  [
    'src/components/admin/infrastructure/facilities-admin.tsx',
    'export default function FacilitiesPage()',
    'export function FacilitiesAdmin({ hidePageHeader = false, categoryFilter }: { hidePageHeader?: boolean; categoryFilter?: string } = {})',
  ],
  [
    'src/components/admin/infrastructure/smart-village-admin.tsx',
    'export default function InfrastructureSmartVillageAdminPage()',
    "export function SmartVillageAdmin({ hidePageHeader = false, mode = 'full' }: { hidePageHeader?: boolean; mode?: 'full' | 'map' | 'dashboard' } = {})",
  ],
  [
    'src/components/admin/announcements/meeting-notifications-admin.tsx',
    'export default function MeetingNotificationsAdmin()',
    'export function MeetingNotificationsAdmin({ hidePageHeader = false }: { hidePageHeader?: boolean } = {})',
  ],
  [
    'src/components/admin/announcements/circulars-admin.tsx',
    'export default function CircularsAdmin()',
    'export function CircularsAdmin({ hidePageHeader = false }: { hidePageHeader?: boolean } = {})',
  ],
  [
    'src/components/admin/announcements/important-deadlines-admin.tsx',
    'export default function ImportantDeadlinesAdmin()',
    'export function ImportantDeadlinesAdmin({ hidePageHeader = false }: { hidePageHeader?: boolean } = {})',
  ],
  [
    'src/components/admin/announcements/downloadable-files-admin.tsx',
    'export default function DownloadableFilesAdmin()',
    'export function DownloadableFilesAdmin({ hidePageHeader = false }: { hidePageHeader?: boolean } = {})',
  ],
  [
    'src/components/admin/announcements/calendar-events-admin.tsx',
    'export default function CalendarEventsAdmin()',
    'export function CalendarEventsAdmin({ hidePageHeader = false }: { hidePageHeader?: boolean } = {})',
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
