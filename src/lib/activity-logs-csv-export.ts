import type { ActivityLog } from '@/lib/activity-logs-excel-export';

const CSV_HEADERS = [
  'Date/Time',
  'Action',
  'Model',
  'Description',
  'User Name',
  'User Email',
  'Village Name',
  'District',
  'Sub-District',
  'Subdomain',
];

// Escape a value for CSV: wrap in quotes if it contains a comma, quote, or newline,
// and double any embedded quotes.
function escapeCsvValue(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function generateActivityLogsCsv(logs: ActivityLog[]): string {
  const rows: string[] = [CSV_HEADERS.join(',')];

  logs.forEach((log) => {
    const dateTime =
      log.createdAt instanceof Date ? log.createdAt : new Date(log.createdAt);

    const values = [
      dateTime.toLocaleString('en-IN', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
      log.action,
      log.model,
      log.description,
      log.userName,
      log.userEmail,
      log.villageName || '-',
      log.districtName || '-',
      log.subDistrictName || '-',
      log.subdomainName || '-',
    ];

    rows.push(values.map((value) => escapeCsvValue(String(value ?? ''))).join(','));
  });

  // Prepend UTF-8 BOM so Excel renders Marathi/Unicode text correctly
  return '\uFEFF' + rows.join('\r\n');
}
