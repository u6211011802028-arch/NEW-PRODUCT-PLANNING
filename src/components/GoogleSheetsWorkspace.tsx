import React, { useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Download,
  ExternalLink,
  FileSpreadsheet,
  FolderSync,
  LogOut,
  PlusCircle,
  RefreshCw,
  Unlink,
  Upload,
} from 'lucide-react';
import { NpdItem, SheetConnection, SheetTabInfo } from '../types/npd';
import {
  extractSpreadsheetId,
  getSpreadsheetMetadata,
  SheetsApiError,
} from '../services/googleSheetsService';
import { GoogleSignInButton } from './GoogleSignInButton';

interface GoogleSheetsWorkspaceProps {
  user: User | null;
  needsAuth: boolean;
  isLoggingIn: boolean;
  accessToken: string | null;
  items: NpdItem[];
  connection: SheetConnection | null;
  isSyncing: boolean;
  onLogin: () => void;
  onLogout: () => void;
  onAuthExpired: () => void;
  onRequestCreateSheet: (title: string) => void;
  onRequestPullFromSheet: (
    spreadsheetId: string,
    spreadsheetTitle: string,
    sheetTitle: string,
    spreadsheetUrl: string
  ) => void;
  onRequestPushToSheet: (
    spreadsheetId: string,
    spreadsheetTitle: string,
    sheetTitle: string,
    spreadsheetUrl: string
  ) => void;
  onExportCsv: () => void;
  onRequestImportCsv: (file: File) => void;
  onDisconnectSheet: () => void;
}

export const GoogleSheetsWorkspace: React.FC<GoogleSheetsWorkspaceProps> = ({
  user,
  needsAuth,
  isLoggingIn,
  accessToken,
  items,
  connection,
  isSyncing,
  onLogin,
  onLogout,
  onAuthExpired,
  onRequestCreateSheet,
  onRequestPullFromSheet,
  onRequestPushToSheet,
  onExportCsv,
  onRequestImportCsv,
  onDisconnectSheet,
}) => {
  const [newSheetTitle, setNewSheetTitle] = useState(
    'NEW PRODUCT PLANNING 2027 • NPD TRACKER'
  );
  const [sheetUrlInput, setSheetUrlInput] = useState(
    connection?.spreadsheetUrl || ''
  );
  const [inspectedMeta, setInspectedMeta] = useState<{
    spreadsheetId: string;
    title: string;
    spreadsheetUrl: string;
    sheets: SheetTabInfo[];
  } | null>(null);
  const [selectedTab, setSelectedTab] = useState<string>('');
  const [inspectLoading, setInspectLoading] = useState(false);
  const [inspectError, setInspectError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleInspectSpreadsheet = async (e: React.FormEvent) => {
    e.preventDefault();
    setInspectError(null);

    if (!accessToken) {
      onAuthExpired();
      return;
    }

    const spreadsheetId = extractSpreadsheetId(sheetUrlInput);
    if (!spreadsheetId) {
      setInspectError(
        'กรุณาวางลิงก์ Google Sheets หรือ Spreadsheet ID ที่ถูกต้อง'
      );
      return;
    }

    setInspectLoading(true);
    try {
      const meta = await getSpreadsheetMetadata(accessToken, spreadsheetId);
      setInspectedMeta(meta);
      setSelectedTab(meta.sheets[0]?.title || '');
    } catch (err) {
      if (err instanceof SheetsApiError && err.isAuthError) {
        onAuthExpired();
      }
      setInspectError(
        err instanceof Error
          ? err.message
          : 'ไม่สามารถอ่านข้อมูลสเปรดชีตได้ กรุณาตรวจสอบสิทธิ์การเข้าถึง'
      );
    } finally {
      setInspectLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Google Account Connection Section */}
      <div className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              เชื่อมต่อบัญชี Google Sheets
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              เข้าสู่ระบบด้วยบัญชี Google เพื่อสร้างไฟล์สเปรดชีตใหม่ ดึงข้อมูลจากชีตที่มีอยู่
              หรืออัปเดตข้อมูลแผนสินค้า 2027 กลับไปยัง Google Sheets ได้โดยตรง
            </p>
          </div>

          <div className="shrink-0">
            {needsAuth || !accessToken ? (
              <GoogleSignInButton
                onClick={onLogin}
                disabled={isLoggingIn}
                label={
                  isLoggingIn ? 'กำลังเข้าสู่ระบบ...' : 'Sign in with Google'
                }
              />
            ) : (
              <div className="flex items-center gap-3 rounded-md border border-slate-200 bg-slate-50 px-3.5 py-2">
                {user?.photoURL && (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'Google User'}
                    referrerPolicy="no-referrer"
                    className="h-7 w-7 rounded-full object-cover"
                  />
                )}
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold text-slate-900">
                    {user?.displayName || 'เชื่อมต่อแล้ว'}
                  </div>
                  <div className="truncate text-[11px] text-slate-500">
                    {user?.email}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onLogout}
                  className="ml-2 inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                >
                  <LogOut className="h-3 w-3" />
                  ออกจากระบบ
                </button>
              </div>
            )}
          </div>
        </div>

        {connection && (
          <div className="mt-4 flex flex-col gap-3 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-0.5 text-xs">
              <div className="font-semibold text-slate-900">
                ชีตที่เชื่อมต่ออยู่: {connection.spreadsheetTitle}
              </div>
              <div className="text-slate-500">
                แท็บ: <span className="font-mono text-slate-700">{connection.sheetTitle}</span>
                {connection.lastSyncedAt && (
                  <>
                    <span className="mx-1.5" aria-hidden="true">
                      ·
                    </span>
                    <span>ซิงค์ล่าสุด: {connection.lastSyncedAt}</span>
                  </>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <a
                href={connection.spreadsheetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                เปิดใน Google Sheets
              </a>
              <button
                type="button"
                disabled={isSyncing || !accessToken}
                onClick={() =>
                  onRequestPullFromSheet(
                    connection.spreadsheetId,
                    connection.spreadsheetTitle,
                    connection.sheetTitle,
                    connection.spreadsheetUrl
                  )
                }
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                ดึงข้อมูลล่าสุด (Pull)
              </button>
              <button
                type="button"
                disabled={isSyncing || !accessToken}
                onClick={() =>
                  onRequestPushToSheet(
                    connection.spreadsheetId,
                    connection.spreadsheetTitle,
                    connection.sheetTitle,
                    connection.spreadsheetUrl
                  )
                }
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
              >
                <FolderSync className="h-3.5 w-3.5" />
                อัปเดตขึ้น Sheet ({items.length} รายการ)
              </button>
              <button
                type="button"
                disabled={isSyncing}
                onClick={onDisconnectSheet}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-800 disabled:opacity-50"
                title="ยกเลิกการเชื่อมต่อสเปรดชีตนี้"
              >
                <Unlink className="h-3.5 w-3.5" />
                ยกเลิกการเชื่อมต่อ
              </button>
            </div>
          </div>
        )}

        {(needsAuth || !accessToken) && (
          <div className="mt-4 rounded-md border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
            กรุณากดปุ่ม <strong>Sign in with Google</strong> ด้านบนก่อนสร้างไฟล์หรือเชื่อมต่อ Google Sheets (คุณยังสามารถนำเข้า/ส่งออกไฟล์ CSV ด้านล่างได้ทันที)
          </div>
        )}
      </div>

      {/* Two-Column Action Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Create New Google Sheet */}
        <div className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-5">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <PlusCircle className="h-4 w-4 text-blue-700" />
              สร้าง Google Sheet ใหม่จากตารางปัจจุบัน
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
              สร้างสเปรดชีตใหม่ใน Google Sheets ของคุณ พร้อมจัดหัวตาราง 16 คอลัมน์
              และรายการสินค้าทั้งหมด {items.length} รายการในรูปแบบมาตรฐาน NPD 2027
            </p>

            <div className="mt-4">
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                ชื่อไฟล์ Google Sheet
              </label>
              <input
                type="text"
                value={newSheetTitle}
                onChange={(e) => setNewSheetTitle(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-5 flex items-center justify-end border-t border-slate-100 pt-4">
            <button
              type="button"
              disabled={!accessToken || isSyncing}
              onClick={() => onRequestCreateSheet(newSheetTitle)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-blue-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <FileSpreadsheet className="h-4 w-4" />
              สร้าง Google Sheet ใหม่
            </button>
          </div>
        </div>

        {/* Connect Existing Google Sheet */}
        <div className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-5">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <FolderSync className="h-4 w-4 text-blue-700" />
              เชื่อมต่อกับ Google Sheet ที่มีอยู่แล้ว
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
              วางลิงก์ (URL) หรือ Spreadsheet ID ของไฟล์ Google Sheets ที่ต้องการเชื่อมต่อ
              ระบบจะอ่านรายชื่อแท็บจริงในไฟล์เพื่อให้คุณเลือกดึงหรืออัปเดตข้อมูล
            </p>

            <form onSubmit={handleInspectSpreadsheet} className="mt-4 space-y-3">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">
                  ลิงก์ Google Sheets หรือ Spreadsheet ID
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={sheetUrlInput}
                    onChange={(e) => setSheetUrlInput(e.target.value)}
                    placeholder="https://docs.google.com/spreadsheets/d/..."
                    className="flex-1 rounded-md border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!accessToken || inspectLoading}
                    className="whitespace-nowrap rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    {inspectLoading ? 'กำลังตรวจสอบ...' : 'ตรวจสอบไฟล์'}
                  </button>
                </div>
              </div>

              {inspectError && (
                <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {inspectError}
                </div>
              )}

              {inspectedMeta && (
                <div className="space-y-3 rounded-md border border-slate-200 bg-slate-50 p-3.5">
                  <div>
                    <div className="text-xs font-semibold text-slate-900">
                      {inspectedMeta.title}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500">
                      เลือกแท็บ (Sheet Tab) ที่ต้องการใช้งาน:
                    </div>
                  </div>
                  <select
                    aria-label="เลือกแท็บสเปรดชีต"
                    value={selectedTab}
                    onChange={(e) => setSelectedTab(e.target.value)}
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-blue-600 focus:outline-none"
                  >
                    {inspectedMeta.sheets.map((tab) => (
                      <option key={tab.sheetId} value={tab.title}>
                        {tab.title}
                      </option>
                    ))}
                  </select>

                  <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      disabled={!selectedTab || isSyncing}
                      onClick={() =>
                        onRequestPullFromSheet(
                          inspectedMeta.spreadsheetId,
                          inspectedMeta.title,
                          selectedTab,
                          inspectedMeta.spreadsheetUrl
                        )
                      }
                      className="whitespace-nowrap rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                    >
                      นำเข้าข้อมูลจากแท็บนี้ (Pull)
                    </button>
                    <button
                      type="button"
                      disabled={!selectedTab || isSyncing}
                      onClick={() =>
                        onRequestPushToSheet(
                          inspectedMeta.spreadsheetId,
                          inspectedMeta.title,
                          selectedTab,
                          inspectedMeta.spreadsheetUrl
                        )
                      }
                      className="whitespace-nowrap rounded-md bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                    >
                      เขียนข้อมูลทับแท็บนี้ (Push)
                    </button>
                  </div>
                </div>
              )}
            </form>
          </div>
        </div>
      </div>

      {/* Offline CSV Import / Export */}
      <div className="flex flex-col gap-4 rounded-lg border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            สำรองและนำเข้าไฟล์ CSV (Local Backup)
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            ส่งออกตารางเป็นไฟล์ CSV ภาษาไทย (UTF-8) หรืออัปโหลดไฟล์ CSV โครงสร้างเดียวกันเพื่ออัปเดตรายการ
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                onRequestImportCsv(file);
                e.target.value = '';
              }
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Upload className="h-3.5 w-3.5" />
            นำเข้าไฟล์ CSV
          </button>
          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            ดาวน์โหลด CSV
          </button>
        </div>
      </div>
    </div>
  );
};
