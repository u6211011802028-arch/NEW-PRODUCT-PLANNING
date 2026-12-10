import { NpdItem, SheetTabInfo } from '../types/npd';
import {
  buildStructuredSheetRows,
  parseCsvToNpdItems,
  parseRowsToNpdItems,
} from '../data/initialNpdData';

export class SheetsApiError extends Error {
  status: number;
  isAuthError: boolean;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'SheetsApiError';
    this.status = status;
    this.isAuthError = status === 401 || status === 403;
  }
}

export function extractSpreadsheetId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const urlMatch = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (urlMatch && urlMatch[1]) {
    return urlMatch[1];
  }

  if (/^[a-zA-Z0-9-_]{20,}$/.test(trimmed)) {
    return trimmed;
  }

  return null;
}

async function sheetsFetch<T>(
  url: string,
  accessToken: string,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  if (!res.ok) {
    let errMsg = `Google Sheets API error (${res.status})`;
    try {
      const errBody = await res.json();
      if (errBody?.error?.message) {
        errMsg = errBody.error.message;
      }
    } catch {
      // ignore JSON parse failure
    }
    throw new SheetsApiError(errMsg, res.status);
  }

  return res.json() as Promise<T>;
}

export interface SpreadsheetMetadata {
  spreadsheetId: string;
  title: string;
  spreadsheetUrl: string;
  sheets: SheetTabInfo[];
}

export async function getSpreadsheetMetadata(
  accessToken: string,
  spreadsheetId: string
): Promise<SpreadsheetMetadata> {
  const fields =
    'spreadsheetId,properties.title,spreadsheetUrl,sheets.properties(sheetId,title)';
  const data = await sheetsFetch<{
    spreadsheetId: string;
    properties?: { title?: string };
    spreadsheetUrl?: string;
    sheets?: Array<{ properties?: { sheetId?: number; title?: string } }>;
  }>(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}?fields=${encodeURIComponent(fields)}`,
    accessToken
  );

  const sheets: SheetTabInfo[] = (data.sheets || []).map((s, idx) => ({
    sheetId: s.properties?.sheetId ?? idx,
    title: s.properties?.title || `Sheet${idx + 1}`,
  }));

  return {
    spreadsheetId: data.spreadsheetId,
    title: data.properties?.title || 'Untitled Spreadsheet',
    spreadsheetUrl:
      data.spreadsheetUrl ||
      `https://docs.google.com/spreadsheets/d/${data.spreadsheetId}/edit`,
    sheets,
  };
}

export async function readNpdFromSheet(
  accessToken: string,
  spreadsheetId: string,
  sheetTitle: string
): Promise<NpdItem[]> {
  const escapedTitle = sheetTitle.replace(/'/g, "''");
  const range = `'${escapedTitle}'!A1:Z1000`;
  const data = await sheetsFetch<{ values?: string[][] }>(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${encodeURIComponent(range)}`,
    accessToken
  );

  return parseRowsToNpdItems(data.values || []);
}

export async function createNpdSpreadsheet(
  accessToken: string,
  title: string,
  items: NpdItem[]
): Promise<{
  spreadsheetId: string;
  spreadsheetTitle: string;
  sheetTitle: string;
  spreadsheetUrl: string;
}> {
  const sheetTitle = 'NPD_2027';
  const created = await sheetsFetch<{
    spreadsheetId: string;
    properties?: { title?: string };
    spreadsheetUrl?: string;
    sheets?: Array<{ properties?: { sheetId?: number; title?: string } }>;
  }>('https://sheets.googleapis.com/v4/spreadsheets', accessToken, {
    method: 'POST',
    body: JSON.stringify({
      properties: {
        title: title.trim() || 'NEW PRODUCT PLANNING 2027 • NPD TRACKER',
        locale: 'th_TH',
      },
      sheets: [
        {
          properties: {
            title: sheetTitle,
            gridProperties: {
              frozenRowCount: 7,
            },
          },
        },
      ],
    }),
  });

  const spreadsheetId = created.spreadsheetId;
  const firstSheetId = created.sheets?.[0]?.properties?.sheetId ?? 0;

  await writeNpdToSheet(accessToken, spreadsheetId, sheetTitle, items);

  // Format header row (row 7, index 6) and title row cleanly
  await sheetsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}:batchUpdate`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        requests: [
          {
            repeatCell: {
              range: {
                sheetId: firstSheetId,
                startRowIndex: 0,
                endRowIndex: 1,
                startColumnIndex: 0,
                endColumnIndex: 20,
              },
              cell: {
                userEnteredFormat: {
                  textFormat: { bold: true, fontSize: 14 },
                },
              },
              fields: 'userEnteredFormat.textFormat',
            },
          },
          {
            repeatCell: {
              range: {
                sheetId: firstSheetId,
                startRowIndex: 6,
                endRowIndex: 7,
                startColumnIndex: 0,
                endColumnIndex: 20,
              },
              cell: {
                userEnteredFormat: {
                  backgroundColor: { red: 0.06, green: 0.09, blue: 0.16 },
                  textFormat: {
                    bold: true,
                    foregroundColor: { red: 1, green: 1, blue: 1 },
                  },
                },
              },
              fields: 'userEnteredFormat(backgroundColor,textFormat)',
            },
          },
        ],
      }),
    }
  );

  return {
    spreadsheetId,
    spreadsheetTitle: created.properties?.title || title,
    sheetTitle,
    spreadsheetUrl:
      created.spreadsheetUrl ||
      `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`,
  };
}

export async function writeNpdToSheet(
  accessToken: string,
  spreadsheetId: string,
  sheetTitle: string,
  items: NpdItem[]
): Promise<void> {
  const escapedTitle = sheetTitle.replace(/'/g, "''");
  const clearRange = `'${escapedTitle}'!A1:T1000`;

  // Clear existing range first so removed items don't leave trailing rows
  await sheetsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${encodeURIComponent(clearRange)}:clear`,
    accessToken,
    { method: 'POST', body: JSON.stringify({}) }
  );

  const values = buildStructuredSheetRows(items);
  const updateRange = `'${escapedTitle}'!A1:T${values.length}`;

  await sheetsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${encodeURIComponent(updateRange)}?valueInputOption=USER_ENTERED`,
    accessToken,
    {
      method: 'PUT',
      body: JSON.stringify({
        range: updateRange,
        majorDimension: 'ROWS',
        values,
      }),
    }
  );
}

export const APPS_SCRIPT_CODE = `function doGet(e) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var reqSheet = e && e.parameter && e.parameter.sheet ? e.parameter.sheet : '';
  var sheet = reqSheet ? ss.getSheetByName(reqSheet) : ss.getSheets()[0];
  if (!sheet) sheet = ss.getSheets()[0];

  var lastRow = Math.max(sheet.getLastRow(), 1);
  var lastCol = Math.max(sheet.getLastColumn(), 20);
  var values = sheet.getRange(1, 1, lastRow, lastCol).getDisplayValues();
  var sheets = ss.getSheets().map(function (s) {
    return { sheetId: s.getSheetId(), title: s.getName() };
  });

  return ContentService.createTextOutput(JSON.stringify({
    ok: true,
    spreadsheetId: ss.getId(),
    spreadsheetTitle: ss.getName(),
    spreadsheetUrl: ss.getUrl(),
    sheetTitle: sheet.getName(),
    sheets: sheets,
    values: values
  })).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var payload = JSON.parse((e && e.postData && e.postData.contents) ? e.postData.contents : '{}');
  var reqTitle = payload.sheetTitle ? String(payload.sheetTitle).trim() : '';
  var sheet = reqTitle ? ss.getSheetByName(reqTitle) : ss.getSheets()[0];
  if (!sheet) sheet = ss.getSheets()[0];

  var rows = Array.isArray(payload.values) ? payload.values : [];
  var maxRowCols = rows.reduce(function (m, r) {
    return Array.isArray(r) ? Math.max(m, r.length) : m;
  }, 20);
  var colCount = Math.max(sheet.getLastColumn(), maxRowCols, 20);
  var clearRows = Math.max(sheet.getLastRow(), rows.length, 500);
  sheet.getRange(1, 1, clearRows, colCount).clearContent();

  if (rows.length > 0) {
    var normalized = rows.map(function (r) {
      var arr = Array.isArray(r) ? r.slice(0, colCount) : [];
      while (arr.length < colCount) arr.push('');
      return arr;
    });
    sheet.getRange(1, 1, normalized.length, colCount).setValues(normalized);
  }

  SpreadsheetApp.flush();

  return ContentService.createTextOutput(JSON.stringify({
    ok: true,
    spreadsheetId: ss.getId(),
    spreadsheetTitle: ss.getName(),
    spreadsheetUrl: ss.getUrl(),
    sheetTitle: sheet.getName(),
    updatedRows: rows.length
  })).setMimeType(ContentService.MimeType.JSON);
}`;

export function isValidAppsScriptUrl(url: string): boolean {
  const trimmed = url.trim();
  return /^https:\/\/script\.google\.com\/macros\/(?:u\/\d+\/)?s\/[a-zA-Z0-9_-]+\/exec(?:\?.*)?$/i.test(
    trimmed
  );
}

interface AppsScriptGetResponse {
  ok?: boolean;
  error?: string;
  spreadsheetId?: string;
  spreadsheetTitle?: string;
  spreadsheetUrl?: string;
  sheetTitle?: string;
  sheets?: SheetTabInfo[];
  values?: string[][];
}

export interface AppsScriptInspection {
  spreadsheetId: string;
  spreadsheetTitle: string;
  spreadsheetUrl: string;
  sheetTitle: string;
  sheets: SheetTabInfo[];
  items: NpdItem[];
}

export async function inspectAppsScriptConnection(
  scriptUrl: string,
  preferredSheet?: string
): Promise<AppsScriptInspection> {
  const cleanUrl = scriptUrl.trim();
  if (!isValidAppsScriptUrl(cleanUrl)) {
    throw new Error(
      'รูปแบบ Web App URL ไม่ถูกต้อง กรุณาวางลิงก์ที่ลงท้ายด้วย /exec จากหน้า Deploy ของ Apps Script'
    );
  }

  const sep = cleanUrl.includes('?') ? '&' : '?';
  const targetUrl = preferredSheet
    ? `${cleanUrl}${sep}sheet=${encodeURIComponent(preferredSheet)}&_t=${Date.now()}`
    : `${cleanUrl}${sep}_t=${Date.now()}`;

  let res: Response;
  try {
    res = await fetch(targetUrl, { method: 'GET', cache: 'no-store' });
  } catch {
    throw new Error(
      'ไม่สามารถเชื่อมต่อ Web App URL ได้ กรุณาตรวจสอบว่า Deploy เป็น "Web app" และตั้ง Who has access เป็น "Anyone"'
    );
  }

  const text = await res.text();
  if (!res.ok || text.trim().startsWith('<')) {
    throw new Error(
      'ลิงก์ Apps Script ยังไม่เปิดสาธารณะ กรุณาตั้งค่า Who has access เป็น "Anyone" (ทุกคน) แล้วคัดลอก URL ใหม่'
    );
  }

  let data: AppsScriptGetResponse;
  try {
    data = JSON.parse(text) as AppsScriptGetResponse;
  } catch {
    throw new Error('ข้อมูลตอบกลับจาก Apps Script ไม่ใช่รูปแบบ JSON ที่ถูกต้อง');
  }

  if (!data.ok) {
    throw new Error(data.error || 'Apps Script แจ้งข้อผิดพลาดในการอ่านข้อมูล');
  }

  const spreadsheetId = data.spreadsheetId || 'apps-script-sheet';
  const sheetTitle = data.sheetTitle || data.sheets?.[0]?.title || 'Sheet1';
  return {
    spreadsheetId,
    spreadsheetTitle: data.spreadsheetTitle || 'Google Sheet (Apps Script)',
    spreadsheetUrl:
      data.spreadsheetUrl ||
      (spreadsheetId !== 'apps-script-sheet'
        ? `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`
        : cleanUrl),
    sheetTitle,
    sheets: data.sheets || [{ sheetId: 0, title: sheetTitle }],
    items: parseRowsToNpdItems(data.values || []),
  };
}

export async function readNpdFromAppsScript(
  scriptUrl: string,
  sheetTitle?: string
): Promise<AppsScriptInspection> {
  return inspectAppsScriptConnection(scriptUrl, sheetTitle);
}

export async function writeNpdToAppsScript(
  scriptUrl: string,
  sheetTitle: string,
  items: NpdItem[]
): Promise<{
  spreadsheetId: string;
  spreadsheetTitle: string;
  spreadsheetUrl: string;
  sheetTitle: string;
}> {
  const cleanUrl = scriptUrl.trim();
  if (!isValidAppsScriptUrl(cleanUrl)) {
    throw new Error('รูปแบบ Apps Script Web App URL ไม่ถูกต้อง');
  }

  const values = buildStructuredSheetRows(items);
  let res: Response;
  try {
    // Use text/plain so browsers avoid CORS OPTIONS preflight (Apps Script Web Apps do not handle OPTIONS)
    res = await fetch(cleanUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify({
        sheetTitle,
        values,
      }),
    });
  } catch {
    throw new Error(
      'ส่งข้อมูลไปยัง Apps Script ไม่สำเร็จ กรุณาตรวจสอบการ Deploy แบบ "Anyone" และลองใหม่'
    );
  }

  const text = await res.text();
  if (!res.ok || text.trim().startsWith('<')) {
    if (
      text.includes('doPost') ||
      text.toLowerCase().includes('script function not found')
    ) {
      throw new Error(
        'Apps Script ยังไม่มีฟังก์ชัน doPost หรือยังไม่ได้ Deploy เวอร์ชันใหม่ กรุณาวางโค้ดชุดล่าสุดใน Apps Script แล้วกด Deploy > Manage deployments > แก้ไข > เลือก Version: New version'
      );
    }
    throw new Error(
      'ไม่สามารถเขียนข้อมูลผ่าน Apps Script ได้ กรุณาตรวจสอบสิทธิ์ผู้ Deploy และตั้งค่า Who has access เป็น "Anyone"'
    );
  }

  let data: AppsScriptGetResponse;
  try {
    data = JSON.parse(text) as AppsScriptGetResponse;
  } catch {
    throw new Error('Apps Script ตอบกลับไม่ถูกต้องหลังบันทึกข้อมูล');
  }

  if (!data.ok) {
    throw new Error(data.error || 'Apps Script ไม่สามารถเขียนข้อมูลลงชีตได้');
  }

  const spreadsheetId = data.spreadsheetId || 'apps-script-sheet';
  return {
    spreadsheetId,
    spreadsheetTitle: data.spreadsheetTitle || 'Google Sheet (Apps Script)',
    spreadsheetUrl:
      data.spreadsheetUrl ||
      (spreadsheetId !== 'apps-script-sheet'
        ? `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`
        : cleanUrl),
    sheetTitle: data.sheetTitle || sheetTitle,
  };
}

export async function readNpdFromPublicSheet(
  spreadsheetId: string,
  sheetTitle?: string
): Promise<NpdItem[]> {
  const cleanId = spreadsheetId.trim();
  const baseUrl = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(
    cleanId
  )}/gviz/tq?tqx=out:csv&_t=${Date.now()}`;
  const url = sheetTitle?.trim()
    ? `${baseUrl}&sheet=${encodeURIComponent(sheetTitle.trim())}`
    : baseUrl;

  let res: Response;
  try {
    res = await fetch(url, { method: 'GET', cache: 'no-store' });
  } catch {
    throw new Error(
      'ไม่สามารถดึงข้อมูลจากลิงก์นี้ได้ กรุณาตรวจสอบว่าเปิดแชร์ไฟล์เป็น "ทุกคนที่มีลิงก์สามารถดูได้" (Anyone with the link) หรือใช้โหมด Apps Script แทน'
    );
  }

  const text = await res.text();
  const trimmed = text.trim().toLowerCase();
  if (
    !res.ok ||
    trimmed.startsWith('<!doctype') ||
    trimmed.startsWith('<html')
  ) {
    throw new Error(
      'สเปรดชีตนี้ยังไม่ได้เปิดแชร์สาธารณะ (Anyone with the link) กรุณาเปิดสิทธิ์การดูใน Google Sheets หรือใช้โหมด Apps Script'
    );
  }

  return parseCsvToNpdItems(text);
}
