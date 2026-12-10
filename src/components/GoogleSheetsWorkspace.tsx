import React, { useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Check,
  Code2,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FolderSync,
  Globe,
  KeyRound,
  LogOut,
  PlusCircle,
  RefreshCw,
  Unlink,
  Upload,
  Zap,
} from 'lucide-react';
import {
  ConnectionMode,
  NpdItem,
  SheetConnection,
  SheetTabInfo,
} from '../types/npd';
import {
  APPS_SCRIPT_CODE,
  AppsScriptInspection,
  extractSpreadsheetId,
  getSpreadsheetMetadata,
  inspectAppsScriptConnection,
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
  onRequestPullFromAppsScript: (
    scriptUrl: string,
    sheetTitle: string,
    inspection?: AppsScriptInspection
  ) => void;
  onRequestPushToAppsScript: (
    scriptUrl: string,
    spreadsheetId: string,
    spreadsheetTitle: string,
    sheetTitle: string,
    spreadsheetUrl: string
  ) => void;
  onRequestConnectPublicSheet: (
    spreadsheetId: string,
    sheetTitle: string
  ) => void;
  onToggleAutoPull: (enabled: boolean) => void;
  onRequestToggleAutoSync: (enabled: boolean) => void;
  onExportCsv: () => void;
  onRequestImportCsv: (file: File) => void;
  onDisconnectSheet: () => void;
}

function getConnectionModeLabel(mode?: ConnectionMode): string {
  switch (mode) {
    case 'apps_script':
      return 'Apps Script (ซิงค์อัตโนมัติ ไม่ต้องล็อคอิน)';
    case 'public_csv':
      return 'ลิงก์แชร์สาธารณะ (ดึงข้อมูลอย่างเดียว ไม่ต้องล็อคอิน)';
    default:
      return 'บัญชี Google ส่วนตัว (OAuth)';
  }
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
  onRequestPullFromAppsScript,
  onRequestPushToAppsScript,
  onRequestConnectPublicSheet,
  onToggleAutoPull,
  onRequestToggleAutoSync,
  onExportCsv,
  onRequestImportCsv,
  onDisconnectSheet,
}) => {
  const [selectedModeTab, setSelectedModeTab] = useState<ConnectionMode>(
    connection?.mode || 'apps_script'
  );

  // Apps Script state
  const [appsScriptUrlInput, setAppsScriptUrlInput] = useState(
    connection?.appsScriptUrl || ''
  );
  const [scriptInspectLoading, setScriptInspectLoading] = useState(false);
  const [scriptInspectError, setScriptInspectError] = useState<string | null>(
    null
  );
  const [inspectedScript, setInspectedScript] =
    useState<AppsScriptInspection | null>(null);
  const [selectedScriptTab, setSelectedScriptTab] = useState('');
  const [showScriptCode, setShowScriptCode] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  // Public CSV state
  const [publicUrlInput, setPublicUrlInput] = useState(
    connection?.mode === 'public_csv' ? connection.spreadsheetUrl : ''
  );
  const [publicSheetTabInput, setPublicSheetTabInput] = useState(
    connection?.mode === 'public_csv' ? connection.sheetTitle : ''
  );
  const [publicError, setPublicError] = useState<string | null>(null);

  // OAuth state
  const [newSheetTitle, setNewSheetTitle] = useState(
    'NEW PRODUCT PLANNING 2027 • NPD TRACKER'
  );
  const [sheetUrlInput, setSheetUrlInput] = useState(
    connection?.mode !== 'apps_script' ? connection?.spreadsheetUrl || '' : ''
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

  const activeMode: ConnectionMode = connection?.mode || 'oauth';
  const canPullCurrent = Boolean(
    connection &&
      (activeMode === 'apps_script' ||
        activeMode === 'public_csv' ||
        accessToken)
  );
  const canPushCurrent = Boolean(
    connection &&
      ((activeMode === 'apps_script' && connection.appsScriptUrl) ||
        (activeMode === 'oauth' && accessToken))
  );

  const handleCopyScriptCode = async () => {
    try {
      await navigator.clipboard.writeText(APPS_SCRIPT_CODE);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2500);
    } catch {
      setShowScriptCode(true);
    }
  };

  const handleInspectAppsScript = async (e: React.FormEvent) => {
    e.preventDefault();
    setScriptInspectError(null);
    setScriptInspectLoading(true);
    try {
      const result = await inspectAppsScriptConnection(appsScriptUrlInput);
      setInspectedScript(result);
      setSelectedScriptTab(result.sheetTitle);
    } catch (err) {
      setScriptInspectError(
        err instanceof Error
          ? err.message
          : 'ไม่สามารถตรวจสอบ Apps Script URL ได้'
      );
    } finally {
      setScriptInspectLoading(false);
    }
  };

  const handleSelectScriptTab = async (tabTitle: string) => {
    setSelectedScriptTab(tabTitle);
    if (!appsScriptUrlInput.trim()) return;
    setScriptInspectError(null);
    setScriptInspectLoading(true);
    try {
      const result = await inspectAppsScriptConnection(
        appsScriptUrlInput,
        tabTitle
      );
      setInspectedScript(result);
    } catch (err) {
      setScriptInspectError(
        err instanceof Error
          ? err.message
          : 'ไม่สามารถตรวจสอบแท็บที่เลือกได้'
      );
    } finally {
      setScriptInspectLoading(false);
    }
  };

  const handleSubmitPublicSheet = (e: React.FormEvent) => {
    e.preventDefault();
    setPublicError(null);
    const id = extractSpreadsheetId(publicUrlInput);
    if (!id) {
      setPublicError('กรุณาวางลิงก์ Google Sheets หรือ Spreadsheet ID ที่ถูกต้อง');
      return;
    }
    onRequestConnectPublicSheet(id, publicSheetTabInput.trim());
  };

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

  const handlePullConnected = () => {
    if (!connection) return;
    if (activeMode === 'apps_script' && connection.appsScriptUrl) {
      onRequestPullFromAppsScript(
        connection.appsScriptUrl,
        connection.sheetTitle
      );
    } else if (activeMode === 'public_csv') {
      onRequestConnectPublicSheet(
        connection.spreadsheetId,
        connection.sheetTitle
      );
    } else {
      onRequestPullFromSheet(
        connection.spreadsheetId,
        connection.spreadsheetTitle,
        connection.sheetTitle,
        connection.spreadsheetUrl
      );
    }
  };

  const handlePushConnected = () => {
    if (!connection) return;
    if (activeMode === 'apps_script' && connection.appsScriptUrl) {
      onRequestPushToAppsScript(
        connection.appsScriptUrl,
        connection.spreadsheetId,
        connection.spreadsheetTitle,
        connection.sheetTitle,
        connection.spreadsheetUrl
      );
    } else {
      onRequestPushToSheet(
        connection.spreadsheetId,
        connection.spreadsheetTitle,
        connection.sheetTitle,
        connection.spreadsheetUrl
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Active Connection Overview Banner */}
      {connection && (
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="font-semibold text-blue-700">
                  {getConnectionModeLabel(connection.mode)}
                </span>
                {connection.lastSyncedAt && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>ซิงค์ล่าสุด: {connection.lastSyncedAt}</span>
                  </>
                )}
              </div>
              <h2 className="text-base font-semibold text-slate-900">
                {connection.spreadsheetTitle}
              </h2>
              <div className="text-xs text-slate-500">
                แท็บที่เชื่อมต่อ:{' '}
                <span className="font-mono font-medium text-slate-800">
                  {connection.sheetTitle || '(แท็บแรกของไฟล์)'}
                </span>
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
                เปิด Google Sheet
              </a>
              <button
                type="button"
                disabled={isSyncing || !canPullCurrent}
                onClick={handlePullConnected}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`}
                />
                ดึงข้อมูลล่าสุด (Pull)
              </button>
              {activeMode !== 'public_csv' && (
                <button
                  type="button"
                  disabled={isSyncing || !canPushCurrent}
                  onClick={handlePushConnected}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                >
                  <FolderSync className="h-3.5 w-3.5" />
                  อัปเดตขึ้น Sheet ({items.length} รายการ)
                </button>
              )}
              <button
                type="button"
                disabled={isSyncing}
                onClick={onDisconnectSheet}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-800 disabled:opacity-50"
              >
                <Unlink className="h-3.5 w-3.5" />
                ยกเลิกการเชื่อมต่อ
              </button>
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:flex-wrap sm:items-center sm:gap-6">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={connection.autoPullOnLoad !== false}
                onChange={(e) => onToggleAutoPull(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
              />
              <span>
                ดึงข้อมูลจาก Google Sheet อัตโนมัติ (เมื่อเปิดแอป / สลับแท็บ / ทุก 25 วินาที)
              </span>
            </label>

            {activeMode !== 'public_csv' && (
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={Boolean(connection.autoSyncOnEdit)}
                  onChange={(e) => onRequestToggleAutoSync(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                />
                <span>
                  อัปเดตขึ้น Sheet อัตโนมัติทันทีเมื่อแก้ไขหรือเปลี่ยนสถานะในแอป
                </span>
              </label>
            )}
          </div>
        </div>
      )}

      {/* Connection Mode Tabs */}
      <div className="rounded-lg border border-slate-200 bg-white">
        <div
          role="tablist"
          aria-label="รูปแบบการเชื่อมต่อ Google Sheets"
          className="flex flex-col border-b border-slate-200 sm:flex-row"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedModeTab === 'apps_script'}
            onClick={() => setSelectedModeTab('apps_script')}
            className={`flex flex-1 items-center justify-center gap-2 border-b-2 px-4 py-3 text-xs font-semibold transition-colors ${
              selectedModeTab === 'apps_script'
                ? 'border-blue-700 bg-blue-50/40 text-blue-800'
                : 'border-transparent text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <Zap className="h-4 w-4 shrink-0" />
            <span>ซิงค์อัตโนมัติ ไม่ต้องล็อคอิน (แนะนำ)</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={selectedModeTab === 'public_csv'}
            onClick={() => setSelectedModeTab('public_csv')}
            className={`flex flex-1 items-center justify-center gap-2 border-b-2 px-4 py-3 text-xs font-semibold transition-colors ${
              selectedModeTab === 'public_csv'
                ? 'border-blue-700 bg-blue-50/40 text-blue-800'
                : 'border-transparent text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <Globe className="h-4 w-4 shrink-0" />
            <span>ดึงจากลิงก์แชร์สาธารณะ (อ่านอย่างเดียว)</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={selectedModeTab === 'oauth'}
            onClick={() => setSelectedModeTab('oauth')}
            className={`flex flex-1 items-center justify-center gap-2 border-b-2 px-4 py-3 text-xs font-semibold transition-colors ${
              selectedModeTab === 'oauth'
                ? 'border-blue-700 bg-blue-50/40 text-blue-800'
                : 'border-transparent text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <KeyRound className="h-4 w-4 shrink-0" />
            <span>เข้าสู่ระบบ Google ส่วนตัว (OAuth)</span>
          </button>
        </div>

        {/* Mode 1: Apps Script Web App Bridge (Zero-login Read & Write) */}
        {selectedModeTab === 'apps_script' && (
          <div className="space-y-5 p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  เชื่อมต่อผ่าน Apps Script Web App (ตั้งค่าครั้งเดียว ใช้งานได้ตลอดโดยไม่ต้องล็อคอิน)
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                  เหมาะสำหรับการใช้งานประจำทุกวัน ทั้ง{' '}
                  <strong className="text-slate-700">ดึงข้อมูลอัตโนมัติ</strong> และ{' '}
                  <strong className="text-slate-700">อัปเดตข้อมูลกลับไปยัง Google Sheet</strong>{' '}
                  โดยไม่ต้องกด Sign in with Google ใหม่ทุกครั้งที่เปิดหน้าเว็บ
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyScriptCode}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  {copiedCode ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      คัดลอกโค้ดแล้ว
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      คัดลอกโค้ด Apps Script
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setShowScriptCode((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  <Code2 className="h-3.5 w-3.5" />
                  {showScriptCode ? 'ซ่อนโค้ด' : 'ดูโค้ด'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 rounded-md border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700 md:grid-cols-3">
              <div>
                <div className="font-semibold text-slate-900">
                  1. เปิด Apps Script ในไฟล์ Sheet
                </div>
                <p className="mt-1 leading-relaxed text-slate-500">
                  เปิดไฟล์ Google Sheet ของคุณ แล้วคลิกเมนู{' '}
                  <span className="font-medium text-slate-700">
                    ส่วนขยาย (Extensions) &gt; Apps Script
                  </span>
                </p>
              </div>
              <div>
                <div className="font-semibold text-slate-900">
                  2. วางโค้ดและ Deploy เป็น Web App
                </div>
                <p className="mt-1 leading-relaxed text-slate-500">
                  วางโค้ดที่คัดลอกลงไป กด{' '}
                  <span className="font-medium text-slate-700">
                    Deploy &gt; New deployment &gt; Web app
                  </span>{' '}
                  ตั้ง <span className="font-mono">Execute as: Me</span> และ{' '}
                  <span className="font-mono">Who has access: Anyone</span>
                </p>
              </div>
              <div>
                <div className="font-semibold text-slate-900">
                  3. วาง Web App URL ด้านล่าง
                </div>
                <p className="mt-1 leading-relaxed text-slate-500">
                  นำลิงก์ที่ลงท้ายด้วย <span className="font-mono">/exec</span>{' '}
                  มาวางและเชื่อมต่อครั้งเดียว หลังจากนั้นเปิดเว็บแอปเมื่อไหร่ก็ซิงค์ได้ทันที
                </p>
              </div>
            </div>

            {showScriptCode && (
              <div className="rounded-md border border-slate-200 bg-slate-900 p-4">
                <div className="mb-2 flex items-center justify-between text-[11px] text-slate-300">
                  <span className="font-mono">Code.gs (Google Apps Script)</span>
                  <button
                    type="button"
                    onClick={handleCopyScriptCode}
                    className="font-medium text-blue-300 hover:text-blue-200"
                  >
                    {copiedCode ? 'คัดลอกเรียบร้อย' : 'คัดลอกทั้งหมด'}
                  </button>
                </div>
                <pre className="max-h-64 overflow-auto font-mono text-[11px] leading-relaxed text-slate-100">
                  {APPS_SCRIPT_CODE}
                </pre>
              </div>
            )}

            <form onSubmit={handleInspectAppsScript} className="space-y-3">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">
                  Apps Script Web App URL
                </label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="url"
                    value={appsScriptUrlInput}
                    onChange={(e) => {
                      setAppsScriptUrlInput(e.target.value);
                      if (inspectedScript) setInspectedScript(null);
                      if (scriptInspectError) setScriptInspectError(null);
                    }}
                    placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                    className="flex-1 rounded-md border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={scriptInspectLoading || !appsScriptUrlInput.trim()}
                    className="whitespace-nowrap rounded-md bg-blue-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800 disabled:opacity-50"
                  >
                    {scriptInspectLoading
                      ? 'กำลังตรวจสอบ...'
                      : 'ตรวจสอบและเชื่อมต่อ'}
                  </button>
                </div>
              </div>

              {scriptInspectError && (
                <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {scriptInspectError}
                </div>
              )}

              {inspectedScript && (
                <div className="space-y-3 rounded-md border border-slate-200 bg-slate-50 p-4">
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <div className="text-xs font-semibold text-slate-900">
                        {inspectedScript.spreadsheetTitle}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {inspectedScript.items.length > 0
                          ? `พบข้อมูลในแท็บ "${selectedScriptTab}" จำนวน ${inspectedScript.items.length} รายการ`
                          : `แท็บ "${selectedScriptTab}" ยังไม่มีรายการสินค้า — กดส่งข้อมูลจากแอปขึ้น Sheet เพื่อเริ่มซิงค์ 2 ทาง`}
                      </div>
                    </div>
                  </div>

                  <select
                    aria-label="เลือกแท็บ Google Sheet"
                    value={selectedScriptTab}
                    disabled={scriptInspectLoading}
                    onChange={(e) => {
                      void handleSelectScriptTab(e.target.value);
                    }}
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-blue-600 focus:outline-none disabled:opacity-60"
                  >
                    {inspectedScript.sheets.map((tab) => (
                      <option key={tab.sheetId} value={tab.title}>
                        {tab.title}
                      </option>
                    ))}
                  </select>

                  <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                    {inspectedScript.items.length > 0 ? (
                      <>
                        <button
                          type="button"
                          disabled={!selectedScriptTab || isSyncing}
                          onClick={() =>
                            onRequestPushToAppsScript(
                              appsScriptUrlInput.trim(),
                              inspectedScript.spreadsheetId,
                              inspectedScript.spreadsheetTitle,
                              selectedScriptTab,
                              inspectedScript.spreadsheetUrl
                            )
                          }
                          className="whitespace-nowrap rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                        >
                          เขียนข้อมูลจากแอป ({items.length} รายการ) ทับแท็บนี้
                        </button>
                        <button
                          type="button"
                          disabled={!selectedScriptTab || isSyncing}
                          onClick={() =>
                            onRequestPullFromAppsScript(
                              appsScriptUrlInput.trim(),
                              selectedScriptTab,
                              selectedScriptTab === inspectedScript.sheetTitle
                                ? inspectedScript
                                : undefined
                            )
                          }
                          className="whitespace-nowrap rounded-md bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                        >
                          เชื่อมต่อและดึงข้อมูล {inspectedScript.items.length} รายการ (ซิงค์ 2 ทาง)
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        disabled={!selectedScriptTab || isSyncing}
                        onClick={() =>
                          onRequestPushToAppsScript(
                            appsScriptUrlInput.trim(),
                            inspectedScript.spreadsheetId,
                            inspectedScript.spreadsheetTitle,
                            selectedScriptTab,
                            inspectedScript.spreadsheetUrl
                          )
                        }
                        className="whitespace-nowrap rounded-md bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                      >
                        เชื่อมต่อและส่งข้อมูลจากแอป ({items.length} รายการ) ขึ้นแท็บนี้ (ซิงค์ 2 ทาง)
                      </button>
                    )}
                  </div>
                </div>
              )}
            </form>
          </div>
        )}

        {/* Mode 2: Public Google Sheet Read-Only (Zero-login Pull) */}
        {selectedModeTab === 'public_csv' && (
          <div className="space-y-4 p-5">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                ดึงข้อมูลจากลิงก์ Google Sheet ที่เปิดแชร์สาธารณะ (ไม่ต้องล็อคอิน)
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                เหมาะสำหรับดูความคืบหน้าและดึงข้อมูลล่าสุดจากไฟล์ที่เปิดแชร์แบบ{' '}
                <span className="font-medium text-slate-700">
                  &ldquo;ทุกคนที่มีลิงก์สามารถดูได้ (Anyone with the link)&rdquo;
                </span>{' '}
                (โหมดนี้ใช้ดึงข้อมูลอย่างเดียว หากต้องการเขียนข้อมูลกลับโดยไม่ต้องล็อคอิน แนะนำใช้แท็บ Apps Script)
              </p>
            </div>

            <form onSubmit={handleSubmitPublicSheet} className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-medium text-slate-700">
                    ลิงก์ Google Sheets หรือ Spreadsheet ID
                  </label>
                  <input
                    type="text"
                    value={publicUrlInput}
                    onChange={(e) => {
                      setPublicUrlInput(e.target.value);
                      if (publicError) setPublicError(null);
                    }}
                    placeholder="https://docs.google.com/spreadsheets/d/..."
                    className="w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700">
                    ชื่อแท็บ (ไม่บังคับ)
                  </label>
                  <input
                    type="text"
                    value={publicSheetTabInput}
                    onChange={(e) => setPublicSheetTabInput(e.target.value)}
                    placeholder="เช่น NPD_2027 (เว้นว่าง=แท็บแรก)"
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              {publicError && (
                <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {publicError}
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={isSyncing || !publicUrlInput.trim()}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  ดึงข้อมูลและเชื่อมต่อทันที
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Mode 3: Private Google Account OAuth */}
        {selectedModeTab === 'oauth' && (
          <div className="space-y-5 p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  เชื่อมต่อด้วยบัญชี Google ส่วนตัว (OAuth)
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                  ใช้สิทธิ์บัญชี Google ของคุณโดยตรงเพื่อสร้างสเปรดชีตใหม่หรือเชื่อมต่อไฟล์ส่วนตัวที่ไม่ได้เปิดแชร์
                </p>
              </div>

              <div className="shrink-0">
                {needsAuth || !accessToken ? (
                  <GoogleSignInButton
                    onClick={onLogin}
                    disabled={isLoggingIn}
                    label={
                      isLoggingIn
                        ? 'กำลังเข้าสู่ระบบ...'
                        : 'Sign in with Google'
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

            {(needsAuth || !accessToken) && (
              <div className="rounded-md border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                โหมด OAuth ต้องกด <strong>Sign in with Google</strong> ในเซสชันปัจจุบัน (หากต้องการใช้งานโดยไม่ต้องล็อคอินทุกครั้ง แนะนำเลือกแท็บ{' '}
                <strong>ซิงค์อัตโนมัติ ไม่ต้องล็อคอิน (Apps Script)</strong>)
              </div>
            )}

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              {/* Create New Google Sheet */}
              <div className="flex flex-col justify-between rounded-lg border border-slate-200 bg-slate-50/50 p-4">
                <div>
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <PlusCircle className="h-4 w-4 text-blue-700" />
                    สร้าง Google Sheet ใหม่จากตารางปัจจุบัน
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                    สร้างสเปรดชีตใหม่ใน Google Sheets ของคุณ พร้อมหัวตาราง 20 คอลัมน์
                    และรายการทั้งหมด {items.length} รายการ
                  </p>

                  <div className="mt-4">
                    <label className="mb-1.5 block text-xs font-medium text-slate-700">
                      ชื่อไฟล์ Google Sheet
                    </label>
                    <input
                      type="text"
                      value={newSheetTitle}
                      onChange={(e) => setNewSheetTitle(e.target.value)}
                      className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-end border-t border-slate-200 pt-3">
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

              {/* Connect Existing Google Sheet via OAuth */}
              <div className="flex flex-col justify-between rounded-lg border border-slate-200 bg-slate-50/50 p-4">
                <div>
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <FolderSync className="h-4 w-4 text-blue-700" />
                    เชื่อมต่อกับไฟล์ส่วนตัวที่มีอยู่แล้ว
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                    วางลิงก์ (URL) หรือ Spreadsheet ID เพื่อดึงรายชื่อแท็บจริงในไฟล์
                  </p>

                  <form
                    onSubmit={handleInspectSpreadsheet}
                    className="mt-4 space-y-3"
                  >
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-slate-700">
                        ลิงก์ Google Sheets หรือ Spreadsheet ID
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={sheetUrlInput}
                          onChange={(e) => {
                            setSheetUrlInput(e.target.value);
                            if (inspectedMeta) setInspectedMeta(null);
                            if (inspectError) setInspectError(null);
                          }}
                          placeholder="https://docs.google.com/spreadsheets/d/..."
                          className="flex-1 rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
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
                      <div className="space-y-3 rounded-md border border-slate-200 bg-white p-3.5">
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
          </div>
        )}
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
