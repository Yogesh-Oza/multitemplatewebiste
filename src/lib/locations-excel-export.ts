import ExcelJS from 'exceljs';
import { PassThrough } from 'node:stream';

export type LocationDistrict = {
  name: string;
  nameMarathi: string;
  subDistrictCount: number;
  createdAt?: string;
};

export type LocationSubDistrict = {
  districtName: string;
  districtNameMarathi: string;
  name: string;
  nameMarathi: string;
  villageCount: number;
  createdAt?: string;
};

export type LocationVillage = {
  districtName: string;
  districtNameMarathi: string;
  subDistrictName: string;
  subDistrictNameMarathi: string;
  name: string;
  nameMarathi: string;
};

function styleHeader(row: ExcelJS.Row, color = 'FF047857') {
  row.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  row.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: color },
  };
  row.alignment = { vertical: 'middle', horizontal: 'center' };
  row.height = 22;
}

function commitHeader(
  sheet: ExcelJS.Worksheet,
  headers: string[],
  widths: number[],
  color?: string
) {
  headers.forEach((header, i) => {
    sheet.getColumn(i + 1).width = widths[i];
  });
  const row = sheet.addRow(headers);
  styleHeader(row, color);
  row.commit();
}

/**
 * Fast streaming Excel export for large location datasets (~45k villages).
 * One sheet per entity (no duplicate "All Locations" sheet).
 */
export async function generateLocationsExcel(data: {
  districts: LocationDistrict[];
  subDistricts: LocationSubDistrict[];
  villages: LocationVillage[];
}): Promise<Buffer> {
  const stream = new PassThrough();
  const chunks: Buffer[] = [];

  const done = new Promise<Buffer>((resolve, reject) => {
    stream.on('data', (chunk: Buffer | string) => {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    });
    stream.on('end', () => resolve(Buffer.concat(chunks)));
    stream.on('error', reject);
  });

  const workbook = new ExcelJS.stream.xlsx.WorkbookWriter({
    stream,
    useStyles: true,
    useSharedStrings: true,
  });

  // Districts (small)
  {
    const sheet = workbook.addWorksheet('Districts');
    commitHeader(
      sheet,
      ['District (EN)', 'District (MR)', 'Sub-districts', 'Created'],
      [24, 24, 14, 14],
      'FF1D4ED8'
    );
    for (const d of data.districts) {
      sheet
        .addRow([d.name, d.nameMarathi, d.subDistrictCount, d.createdAt || ''])
        .commit();
    }
    await sheet.commit();
  }

  // Sub-districts (medium)
  {
    const sheet = workbook.addWorksheet('Sub-districts');
    commitHeader(
      sheet,
      [
        'District (EN)',
        'District (MR)',
        'Sub-district (EN)',
        'Sub-district (MR)',
        'Villages',
        'Created',
      ],
      [22, 22, 22, 22, 12, 14],
      'FF7C3AED'
    );
    for (const sd of data.subDistricts) {
      sheet
        .addRow([
          sd.districtName,
          sd.districtNameMarathi,
          sd.name,
          sd.nameMarathi,
          sd.villageCount,
          sd.createdAt || '',
        ])
        .commit();
    }
    await sheet.commit();
  }

  // Villages (large) — single sheet with parent columns (covers "all 3")
  {
    const sheet = workbook.addWorksheet('Villages');
    commitHeader(
      sheet,
      [
        'District (EN)',
        'District (MR)',
        'Sub-district (EN)',
        'Sub-district (MR)',
        'Village (EN)',
        'Village (MR)',
      ],
      [22, 22, 22, 22, 24, 24],
      'FFEA580C'
    );

    for (const v of data.villages) {
      sheet
        .addRow([
          v.districtName,
          v.districtNameMarathi,
          v.subDistrictName,
          v.subDistrictNameMarathi,
          v.name,
          v.nameMarathi,
        ])
        .commit();
    }
    await sheet.commit();
  }

  await workbook.commit();
  return done;
}
