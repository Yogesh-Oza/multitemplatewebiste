import ExcelJS from 'exceljs';

export type LocationDistrict = {
  id: string;
  name: string;
  nameMarathi: string;
  createdAt: Date | string;
  subDistrictCount: number;
};

export type LocationSubDistrict = {
  id: string;
  name: string;
  nameMarathi: string;
  districtId: string;
  districtName: string;
  districtNameMarathi: string;
  createdAt: Date | string;
  villageCount: number;
};

export type LocationVillage = {
  id: string;
  name: string;
  nameMarathi: string;
  subDistrictId: string;
  subDistrictName: string;
  subDistrictNameMarathi: string;
  districtId: string;
  districtName: string;
  districtNameMarathi: string;
  createdAt: Date | string;
};

function styleHeader(row: ExcelJS.Row, color = 'FF047857') {
  row.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  row.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: color },
  };
  row.alignment = { vertical: 'middle', horizontal: 'center' };
  row.height = 24;
}

function formatDate(value: Date | string) {
  const date = value instanceof Date ? value : new Date(value);
  return date.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
}

export async function generateLocationsExcel(data: {
  districts: LocationDistrict[];
  subDistricts: LocationSubDistrict[];
  villages: LocationVillage[];
}): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'MahaGP Locations';
  workbook.lastModifiedBy = 'Super Admin';
  workbook.created = new Date();
  workbook.modified = new Date();

  // Sheet 1: All combined (one row per village + hierarchy)
  const allSheet = workbook.addWorksheet('All Locations');
  allSheet.columns = [
    { header: 'District (EN)', key: 'districtName', width: 22 },
    { header: 'District (MR)', key: 'districtNameMarathi', width: 22 },
    { header: 'Sub-district (EN)', key: 'subDistrictName', width: 22 },
    { header: 'Sub-district (MR)', key: 'subDistrictNameMarathi', width: 22 },
    { header: 'Village (EN)', key: 'villageName', width: 24 },
    { header: 'Village (MR)', key: 'villageNameMarathi', width: 24 },
  ];
  styleHeader(allSheet.getRow(1));
  data.villages.forEach((v) => {
    allSheet.addRow({
      districtName: v.districtName,
      districtNameMarathi: v.districtNameMarathi,
      subDistrictName: v.subDistrictName,
      subDistrictNameMarathi: v.subDistrictNameMarathi,
      villageName: v.name,
      villageNameMarathi: v.nameMarathi,
    });
  });
  allSheet.views = [{ state: 'frozen', ySplit: 1 }];
  allSheet.autoFilter = { from: 'A1', to: 'F1' };

  // Sheet 2: Districts
  const districtSheet = workbook.addWorksheet('Districts');
  districtSheet.columns = [
    { header: 'District (EN)', key: 'name', width: 24 },
    { header: 'District (MR)', key: 'nameMarathi', width: 24 },
    { header: 'Sub-districts', key: 'subDistrictCount', width: 14 },
    { header: 'Created', key: 'createdAt', width: 14 },
  ];
  styleHeader(districtSheet.getRow(1), 'FF1D4ED8');
  data.districts.forEach((d) => {
    districtSheet.addRow({
      name: d.name,
      nameMarathi: d.nameMarathi,
      subDistrictCount: d.subDistrictCount,
      createdAt: formatDate(d.createdAt),
    });
  });
  districtSheet.views = [{ state: 'frozen', ySplit: 1 }];
  districtSheet.autoFilter = { from: 'A1', to: 'D1' };

  // Sheet 3: Sub-districts
  const subSheet = workbook.addWorksheet('Sub-districts');
  subSheet.columns = [
    { header: 'District (EN)', key: 'districtName', width: 22 },
    { header: 'District (MR)', key: 'districtNameMarathi', width: 22 },
    { header: 'Sub-district (EN)', key: 'name', width: 22 },
    { header: 'Sub-district (MR)', key: 'nameMarathi', width: 22 },
    { header: 'Villages', key: 'villageCount', width: 12 },
    { header: 'Created', key: 'createdAt', width: 14 },
  ];
  styleHeader(subSheet.getRow(1), 'FF7C3AED');
  data.subDistricts.forEach((sd) => {
    subSheet.addRow({
      districtName: sd.districtName,
      districtNameMarathi: sd.districtNameMarathi,
      name: sd.name,
      nameMarathi: sd.nameMarathi,
      villageCount: sd.villageCount,
      createdAt: formatDate(sd.createdAt),
    });
  });
  subSheet.views = [{ state: 'frozen', ySplit: 1 }];
  subSheet.autoFilter = { from: 'A1', to: 'F1' };

  // Sheet 4: Villages
  const villageSheet = workbook.addWorksheet('Villages');
  villageSheet.columns = [
    { header: 'District (EN)', key: 'districtName', width: 22 },
    { header: 'District (MR)', key: 'districtNameMarathi', width: 22 },
    { header: 'Sub-district (EN)', key: 'subDistrictName', width: 22 },
    { header: 'Sub-district (MR)', key: 'subDistrictNameMarathi', width: 22 },
    { header: 'Village (EN)', key: 'name', width: 24 },
    { header: 'Village (MR)', key: 'nameMarathi', width: 24 },
    { header: 'Created', key: 'createdAt', width: 14 },
  ];
  styleHeader(villageSheet.getRow(1), 'FFEA580C');
  data.villages.forEach((v) => {
    villageSheet.addRow({
      districtName: v.districtName,
      districtNameMarathi: v.districtNameMarathi,
      subDistrictName: v.subDistrictName,
      subDistrictNameMarathi: v.subDistrictNameMarathi,
      name: v.name,
      nameMarathi: v.nameMarathi,
      createdAt: formatDate(v.createdAt),
    });
  });
  villageSheet.views = [{ state: 'frozen', ySplit: 1 }];
  villageSheet.autoFilter = { from: 'A1', to: 'G1' };

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
