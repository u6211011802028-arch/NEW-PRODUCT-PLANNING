import React, { useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  CalendarRange,
  CheckCircle2,
  ClipboardEdit,
  ExternalLink,
  FileSpreadsheet,
  Kanban,
  Menu,
  Plus,
  RotateCcw,
  Table2,
  X,
} from 'lucide-react';
import {
  ActiveView,
  NpdItem,
  NpdStatus,
  SheetConnection,
} from './types/npd';
import {
  computeMetrics,
  exportNpdItemsToCsv,
  INITIAL_NPD_ITEMS,
  parseCsvToNpdItems,
} from './data/initialNpdData';
import {
  clearCachedToken,
  getAccessToken,
  googleSignIn,
  initAuth,
  logout,
} from './services/googleAuth';
import {
  createNpdSpreadsheet,
  readNpdFromSheet,
  SheetsApiError,
  writeNpdToSheet,
} from './services/googleSheetsService';
import { NpdKpiStrip, MetricFilterKey } from './components/NpdKpiStrip';
import { NpdMasterTable } from './components/NpdMasterTable';
import { NpdRoadmapView } from './components/NpdRoadmapView';
import { NpdBoardView } from './components/NpdBoardView';
import { GoogleSheetsWorkspace } from './components/GoogleSheetsWorkspace';
import { NpdUpdateFormPage } from './components/NpdUpdateFormPage';
import { EMPTY_DRAFT, NpdItemDrawer } from './components/NpdItemDrawer';
import {
  ConfirmationConfig,
  ConfirmationDialog,
} from './components/ConfirmationDialog';
import { GoogleSignInButton } from './components/GoogleSignInButton';

const ITEMS_STORAGE_KEY = 'npd_2027_items_v1';
const CONNECTION_STORAGE_KEY = 'npd_2027_sheet_conn_v1';

interface NoticeState {
  type: 'success' | 'error';
  message: string;
  linkUrl?: string;
  linkLabel?: string;
}

export default function App() {
  const [items, setItems] = useState<NpdItem[]>(() => {
    try {
      const saved = localStorage.getItem(ITEMS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // ignore invalid storage
    }
    return INITIAL_NPD_ITEMS;
  });

  const [connection, setConnection] = useState<SheetConnection | null>(() => {
    try {
      const saved = localStorage.getItem(CONNECTION_STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved) as SheetConnection;
      }
    } catch {
      // ignore invalid storage
    }
    return null;
  });

  const [activeView, setActiveView] = useState<ActiveView>('table');
  const [metricFilter, setMetricFilter] = useState<MetricFilterKey>('all');
  const [brandFilter, setBrandFilter] = useState<string>('ALL');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [updateSelectedId, setUpdateSelectedId] = useState<string | null>(null);

  // Drawer State
  const [drawerItem, setDrawerItem] = useState<NpdItem | null>(null);
  const [isCreatingNew, setIsCreatingNew] = useState(false);

  // Google Auth State
  const [needsAuth, setNeedsAuth] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Sync & Confirmation State
  const [isSyncing, setIsSyncing] = useState(false);
  const [confirmConfig, setConfirmConfig] =
    useState<ConfirmationConfig | null>(null);
  const [notice, setNotice] = useState<NoticeState | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(ITEMS_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore quota errors
    }
  }, [items]);

  useEffect(() => {
    try {
      if (connection) {
        localStorage.setItem(CONNECTION_STORAGE_KEY, JSON.stringify(connection));
      } else {
        localStorage.removeItem(CONNECTION_STORAGE_KEY);
      }
    } catch {
      // ignore quota errors
    }
  }, [connection]);

  useEffect(() => {
    const unsubscribe = initAuth(
      (authedUser, token) => {
        setUser(authedUser);
        setAccessToken(token);
        setNeedsAuth(false);
      },
      (maybeUser) => {
        setUser(maybeUser);
        setAccessToken(null);
        setNeedsAuth(true);
      }
    );
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!notice || notice.type === 'error' || notice.linkUrl) return;
    const timer = window.setTimeout(() => {
      setNotice(null);
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const metrics = useMemo(() => computeMetrics(items), [items]);

  const brandCounts = useMemo(() => {
    const map = new Map<string, number>();
    items.forEach((item) => {
      const b = item.brand || 'อื่นๆ';
      map.set(b, (map.get(b) || 0) + 1);
    });
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [items]);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setNotice(null);
    try {
      const result = await googleSignIn();
      setUser(result.user);
      setAccessToken(result.accessToken);
      setNeedsAuth(false);
      setNotice({
        type: 'success',
        message: `เชื่อมต่อบัญชี Google (${result.user.email || result.user.displayName}) สำเร็จ`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'ไม่สามารถเข้าสู่ระบบด้วย Google ได้',
      });
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    setUser(null);
    setAccessToken(null);
    setNeedsAuth(true);
    setNotice({
      type: 'success',
      message: 'ออกจากระบบบัญชี Google เรียบร้อยแล้ว',
    });
  };

  const handleAuthExpired = () => {
    clearCachedToken();
    setAccessToken(null);
    setNeedsAuth(true);
    setNotice({
      type: 'error',
      message:
        'สิทธิ์การเข้าถึง Google Sheets หมดอายุ กรุณากด Sign in with Google เพื่อเชื่อมต่ออีกครั้ง',
    });
  };

  const handleStatusChange = (id: string, status: NpdStatus) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status } : item))
    );
  };

  const handleSaveItem = (savedItem: NpdItem) => {
    if (isCreatingNew) {
      setItems((prev) =>
        [...prev, savedItem].map((item, idx) => ({ ...item, seq: idx + 1 }))
      );
      setNotice({
        type: 'success',
        message: `เพิ่มรายการ "${savedItem.description}" เรียบร้อยแล้ว`,
      });
    } else {
      setItems((prev) =>
        prev.map((item) => (item.id === savedItem.id ? savedItem : item))
      );
      setNotice({
        type: 'success',
        message: `บันทึกรายการ "${savedItem.description}" เรียบร้อยแล้ว`,
      });
    }
    setDrawerItem(null);
    setIsCreatingNew(false);
  };

  const handleSaveFromUpdatePage = (savedItem: NpdItem, isNew: boolean) => {
    if (isNew) {
      setItems((prev) =>
        [...prev, savedItem].map((item, idx) => ({ ...item, seq: idx + 1 }))
      );
      setNotice({
        type: 'success',
        message: `เพิ่มรายการ "${savedItem.description}" เรียบร้อยแล้ว`,
      });
    } else {
      setItems((prev) =>
        prev.map((item) => (item.id === savedItem.id ? savedItem : item))
      );
      setNotice({
        type: 'success',
        message: `อัปเดตรายการ "${savedItem.description}" เรียบร้อยแล้ว`,
      });
    }
  };

  const handleRequestDeleteItem = (target: NpdItem) => {
    setConfirmConfig({
      title: 'ยืนยันการลบรายการสินค้า',
      description: `คุณต้องการลบรายการ "${target.description}" ออกจากแผน NPD 2027 ใช่หรือไม่?`,
      details: [
        `ลำดับที่: ${target.seq}`,
        `แบรนด์: ${target.brand || '-'} · รหัสสินค้า: ${target.itemCode || '-'}`,
      ],
      confirmLabel: 'ยืนยันการลบ',
      tone: 'danger',
      onConfirm: () => {
        setItems((prev) =>
          prev
            .filter((i) => i.id !== target.id)
            .map((item, idx) => ({ ...item, seq: idx + 1 }))
        );
        setDrawerItem(null);
        setIsCreatingNew(false);
        setConfirmConfig(null);
        setNotice({
          type: 'success',
          message: `ลบรายการ "${target.description}" ออกจากตารางแล้ว`,
        });
      },
    });
  };

  const handleRequestCreateSheet = (title: string) => {
    setConfirmConfig({
      title: 'ยืนยันการสร้าง Google Sheet ใหม่',
      description:
        'ระบบจะสร้างไฟล์สเปรดชีตใหม่ในบัญชี Google ของคุณ และเขียนข้อมูลแผนผลิตภัณฑ์ใหม่ทั้ง 16 คอลัมน์ลงในแท็บ NPD_2027',
      details: [
        `ชื่อไฟล์: ${title.trim() || 'NEW PRODUCT PLANNING 2027 • NPD TRACKER'}`,
        `จำนวนรายการที่จะเขียน: ${items.length} รายการ`,
      ],
      confirmLabel: 'สร้างและบันทึกข้อมูล',
      onConfirm: async () => {
        const token = await getAccessToken();
        if (!token) {
          setConfirmConfig(null);
          handleAuthExpired();
          return;
        }
        setIsSyncing(true);
        try {
          const created = await createNpdSpreadsheet(token, title, items);
          const nowLabel = new Date().toLocaleTimeString('th-TH', {
            hour: '2-digit',
            minute: '2-digit',
          });
          setConnection({
            ...created,
            lastSyncedAt: nowLabel,
          });
          setConfirmConfig(null);
          setNotice({
            type: 'success',
            message: `สร้าง Google Sheet "${created.spreadsheetTitle}" พร้อมข้อมูล ${items.length} รายการสำเร็จ`,
            linkUrl: created.spreadsheetUrl,
            linkLabel: 'เปิดสเปรดชีต',
          });
        } catch (err) {
          setConfirmConfig(null);
          if (err instanceof SheetsApiError && err.isAuthError) {
            handleAuthExpired();
          } else {
            setNotice({
              type: 'error',
              message:
                err instanceof Error
                  ? err.message
                  : 'เกิดข้อผิดพลาดในการสร้าง Google Sheet',
            });
          }
        } finally {
          setIsSyncing(false);
        }
      },
    });
  };

  const handleRequestPullFromSheet = (
    spreadsheetId: string,
    spreadsheetTitle: string,
    sheetTitle: string,
    spreadsheetUrl: string
  ) => {
    setConfirmConfig({
      title: 'ยืนยันการดึงข้อมูลจาก Google Sheets',
      description:
        'การดึงข้อมูลจากสเปรดชีตจะแทนที่รายการปัจจุบันในเว็บแอปด้วยข้อมูลล่าสุดจาก Google Sheets',
      details: [
        `ไฟล์: ${spreadsheetTitle}`,
        `แท็บ: ${sheetTitle}`,
        `ข้อมูลปัจจุบันในเว็บแอป (${items.length} รายการ) จะถูกแทนที่`,
      ],
      confirmLabel: 'ดึงข้อมูลมาแทนที่',
      onConfirm: async () => {
        const token = await getAccessToken();
        if (!token) {
          setConfirmConfig(null);
          handleAuthExpired();
          return;
        }
        setIsSyncing(true);
        try {
          const pulledItems = await readNpdFromSheet(
            token,
            spreadsheetId,
            sheetTitle
          );
          if (pulledItems.length === 0) {
            throw new Error(
              `ไม่พบแถวข้อมูลสินค้าในแท็บ "${sheetTitle}" กรุณาตรวจสอบหัวตารางในสเปรดชีต`
            );
          }
          const nowLabel = new Date().toLocaleTimeString('th-TH', {
            hour: '2-digit',
            minute: '2-digit',
          });
          setItems(pulledItems);
          setConnection({
            spreadsheetId,
            spreadsheetTitle,
            sheetTitle,
            spreadsheetUrl,
            lastSyncedAt: nowLabel,
          });
          setConfirmConfig(null);
          setNotice({
            type: 'success',
            message: `นำเข้าข้อมูลจากแท็บ "${sheetTitle}" จำนวน ${pulledItems.length} รายการสำเร็จ`,
          });
        } catch (err) {
          setConfirmConfig(null);
          if (err instanceof SheetsApiError && err.isAuthError) {
            handleAuthExpired();
          } else {
            setNotice({
              type: 'error',
              message:
                err instanceof Error
                  ? err.message
                  : 'ไม่สามารถดึงข้อมูลจาก Google Sheets ได้',
            });
          }
        } finally {
          setIsSyncing(false);
        }
      },
    });
  };

  const handleRequestPushToSheet = (
    spreadsheetId: string,
    spreadsheetTitle: string,
    sheetTitle: string,
    spreadsheetUrl: string
  ) => {
    setConfirmConfig({
      title: 'ยืนยันการอัปเดตข้อมูลขึ้น Google Sheets',
      description:
        'ระบบจะล้างข้อมูลเดิมในช่วง A1:P500 ของแท็บที่เลือก แล้วเขียนข้อมูลแผนสินค้า 2027 ชุดปัจจุบันลงไปแทนที่',
      details: [
        `ไฟล์ปลายทาง: ${spreadsheetTitle}`,
        `แท็บปลายทาง: ${sheetTitle}`,
        `จำนวนรายการที่จะเขียนทับ: ${items.length} รายการ`,
      ],
      confirmLabel: 'ยืนยันการอัปเดต Sheet',
      onConfirm: async () => {
        const token = await getAccessToken();
        if (!token) {
          setConfirmConfig(null);
          handleAuthExpired();
          return;
        }
        setIsSyncing(true);
        try {
          await writeNpdToSheet(token, spreadsheetId, sheetTitle, items);
          const nowLabel = new Date().toLocaleTimeString('th-TH', {
            hour: '2-digit',
            minute: '2-digit',
          });
          setConnection({
            spreadsheetId,
            spreadsheetTitle,
            sheetTitle,
            spreadsheetUrl,
            lastSyncedAt: nowLabel,
          });
          setConfirmConfig(null);
          setNotice({
            type: 'success',
            message: `อัปเดตข้อมูล ${items.length} รายการไปยัง "${spreadsheetTitle}" (${sheetTitle}) สำเร็จ`,
            linkUrl: spreadsheetUrl,
            linkLabel: 'เปิดสเปรดชีต',
          });
        } catch (err) {
          setConfirmConfig(null);
          if (err instanceof SheetsApiError && err.isAuthError) {
            handleAuthExpired();
          } else {
            setNotice({
              type: 'error',
              message:
                err instanceof Error
                  ? err.message
                  : 'ไม่สามารถอัปเดตข้อมูลไปยัง Google Sheets ได้',
            });
          }
        } finally {
          setIsSyncing(false);
        }
      },
    });
  };

  const handleExportCsv = () => {
    const csvContent = exportNpdItemsToCsv(items);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `NEW_PRODUCT_PLANNING_2027_NPD_TRACKER.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleRequestImportCsv = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const parsed = parseCsvToNpdItems(text);
      if (parsed.length === 0) {
        setNotice({
          type: 'error',
          message:
            'ไม่พบข้อมูลสินค้าในไฟล์ CSV กรุณาตรวจสอบรูปแบบหัวคอลัมน์',
        });
        return;
      }

      setConfirmConfig({
        title: 'ยืนยันการนำเข้าข้อมูลจากไฟล์ CSV',
        description: `พบรายการสินค้า ${parsed.length} รายการในไฟล์ "${file.name}" คุณต้องการนำเข้าแทนที่ข้อมูลในตารางปัจจุบันใช่หรือไม่?`,
        details: [
          `ไฟล์ที่เลือก: ${file.name}`,
          `รายการใหม่: ${parsed.length} รายการ`,
        ],
        confirmLabel: 'นำเข้าข้อมูล CSV',
        onConfirm: () => {
          setItems(parsed);
          setConfirmConfig(null);
          setNotice({
            type: 'success',
            message: `นำเข้าข้อมูลจากไฟล์ "${file.name}" จำนวน ${parsed.length} รายการสำเร็จ`,
          });
        },
      });
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleRequestResetSample = () => {
    setConfirmConfig({
      title: 'รีเซ็ตข้อมูลกลับเป็นชุดตั้งต้น 2027',
      description:
        'รายการที่แก้ไขไว้ในเบราว์เซอร์จะถูกรีเซ็ตกลับเป็นข้อมูลต้นฉบับ 15 รายการของแผน NEW PRODUCT PLANNING 2027',
      confirmLabel: 'รีเซ็ตข้อมูล',
      tone: 'danger',
      onConfirm: () => {
        setItems(INITIAL_NPD_ITEMS);
        setMetricFilter('all');
        setConfirmConfig(null);
        setNotice({
          type: 'success',
          message: 'รีเซ็ตข้อมูลกลับเป็นรายการตั้งต้น 15 รายการเรียบร้อยแล้ว',
        });
      },
    });
  };

  const openNewDrawer = () => {
    setIsCreatingNew(true);
    setDrawerItem(EMPTY_DRAFT(items.length + 1));
  };

  const openEditDrawer = (item: NpdItem) => {
    setIsCreatingNew(false);
    setDrawerItem(item);
  };

  const handleDuplicateFromDrawer = (sourceItem: NpdItem) => {
    setIsCreatingNew(true);
    setDrawerItem({
      ...sourceItem,
      id: `npd-${Date.now()}`,
      seq: items.length + 1,
      itemCode: '',
      description: `${sourceItem.description} (สำเนา)`,
    });
  };

  const handleDisconnectSheet = () => {
    setConnection(null);
    setNotice({
      type: 'success',
      message: 'ยกเลิกการเชื่อมต่อไฟล์ Google Sheets เรียบร้อยแล้ว',
    });
  };

  const navItems: Array<{
    key: ActiveView;
    label: string;
    shortLabel: string;
    icon: React.FC<{ className?: string }>;
  }> = [
    { key: 'table', label: 'ตารางแผนสินค้า', shortLabel: 'ตาราง', icon: Table2 },
    { key: 'update', label: 'กรอก / อัปเดตข้อมูล', shortLabel: 'กรอก', icon: ClipboardEdit },
    { key: 'roadmap', label: 'ไทม์ไลน์เปิดตัว 2027', shortLabel: 'ไทม์ไลน์', icon: CalendarRange },
    { key: 'board', label: 'บอร์ดสถานะ & ทีม', shortLabel: 'บอร์ด', icon: Kanban },
    { key: 'sheets', label: 'เชื่อมต่อ Google Sheets', shortLabel: 'Sheets', icon: FileSpreadsheet },
  ];

  const viewBreadcrumb: Record<ActiveView, string> = {
    table: 'ตารางแผนสินค้าทั้งหมด',
    update: 'กรอกและอัปเดตข้อมูลสินค้า',
    roadmap: 'แผนเปิดตัวรายเดือน 2027',
    board: 'มุมมองบอร์ดสถานะและผู้รับผิดชอบ',
    sheets: 'เชื่อมต่อและซิงค์ Google Sheets',
  };

  const showOverviewChrome =
    activeView === 'table' || activeView === 'roadmap' || activeView === 'board';

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-slate-50 text-slate-900 lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="border-b border-slate-200 px-5 py-4">
          <div className="text-sm font-bold tracking-tight text-slate-900">
            NPD Tracker 2027
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500">
            New Product Planning System
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4" aria-label="เมนูหลัก">
          {navItems.map((nav) => {
            const Icon = nav.icon;
            const active = activeView === nav.key;
            return (
              <button
                key={nav.key}
                type="button"
                onClick={() => setActiveView(nav.key)}
                className={`flex w-full items-center gap-2.5 whitespace-nowrap rounded-md px-3 py-2 text-left text-xs font-medium transition-colors ${
                  active
                    ? 'bg-blue-50 text-blue-800'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? 'text-blue-700' : 'text-slate-400'
                  }`}
                />
                <span>{nav.label}</span>
              </button>
            );
          })}

          <div className="pt-6">
            <div className="px-3 pb-2 text-[11px] font-semibold text-slate-400">
              กรองตามแบรนด์
            </div>
            <div className="space-y-0.5">
              <button
                type="button"
                onClick={() => {
                  setBrandFilter('ALL');
                  setActiveView('table');
                }}
                className={`flex w-full items-center justify-between rounded-md px-3 py-1.5 text-xs transition-colors ${
                  brandFilter === 'ALL' && activeView === 'table'
                    ? 'bg-slate-100 font-semibold text-slate-900'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <span>ทุกแบรนด์</span>
                <span className="font-mono text-slate-500 tabular-nums">
                  {items.length}
                </span>
              </button>
              {brandCounts.map(([brand, count]) => {
                const isSelected =
                  brandFilter === brand && activeView === 'table';
                return (
                  <button
                    key={brand}
                    type="button"
                    onClick={() => {
                      setBrandFilter(brand);
                      setActiveView('table');
                    }}
                    className={`flex w-full items-center justify-between rounded-md px-3 py-1.5 text-xs transition-colors ${
                      isSelected
                        ? 'bg-slate-100 font-semibold text-slate-900'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <span className="truncate font-medium">{brand}</span>
                    <span className="font-mono text-slate-500 tabular-nums">
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </nav>

        <div className="space-y-3 border-t border-slate-200 p-4">
          {connection ? (
            <div className="space-y-1 text-xs">
              <div className="font-medium text-slate-700">
                Google Sheet ที่เชื่อมต่อ
              </div>
              <div className="truncate text-[11px] text-slate-500">
                {connection.spreadsheetTitle} ({connection.sheetTitle})
              </div>
              <a
                href={connection.spreadsheetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-700 hover:underline"
              >
                เปิดชีต
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          ) : (
            <div className="text-[11px] text-slate-500">
              ยังไม่ได้เชื่อมต่อไฟล์ Google Sheets
            </div>
          )}

          <button
            type="button"
            onClick={handleRequestResetSample}
            className="inline-flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
          >
            <RotateCcw className="h-3 w-3" />
            รีเซ็ตข้อมูลตั้งต้น 2027
          </button>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex w-72 flex-col bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <div className="text-sm font-bold text-slate-900">
                  NPD Tracker 2027
                </div>
                <div className="text-[11px] text-slate-500">
                  New Product Planning
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded p-1 text-slate-500 hover:bg-slate-100"
                aria-label="ปิดเมนู"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 p-3">
              {navItems.map((nav) => {
                const Icon = nav.icon;
                const active = activeView === nav.key;
                return (
                  <button
                    key={nav.key}
                    type="button"
                    onClick={() => {
                      setActiveView(nav.key);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-md px-3 py-2.5 text-left text-xs font-medium ${
                      active
                        ? 'bg-blue-50 text-blue-800'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{nav.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="space-y-3 border-t border-slate-200 p-4">
              {needsAuth || !accessToken ? (
                <GoogleSignInButton
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleLogin();
                  }}
                  disabled={isLoggingIn}
                  label={isLoggingIn ? 'Signing in...' : 'Sign in with Google'}
                />
              ) : (
                <div className="text-xs text-slate-600">
                  <div className="truncate font-semibold text-slate-900">
                    {user?.displayName || 'Google Connected'}
                  </div>
                  <div className="truncate text-[11px] text-slate-500">
                    {user?.email}
                  </div>
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleRequestResetSample();
                }}
                className="inline-flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                รีเซ็ตข้อมูลตั้งต้น 2027
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="z-30 flex h-12 shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:h-14 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 lg:hidden"
              aria-label="เปิดเมนู"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-xs">
              <span className="hidden font-medium text-slate-400 sm:inline">
                NPD 2027
              </span>
              <span className="hidden text-slate-300 sm:inline">/</span>
              <h1 className="truncate text-sm font-semibold text-slate-900">
                {viewBreadcrumb[activeView]}
              </h1>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            {needsAuth || !accessToken ? (
              <div className="hidden sm:block">
                <GoogleSignInButton
                  onClick={handleLogin}
                  disabled={isLoggingIn}
                  label={isLoggingIn ? 'Signing in...' : 'Sign in with Google'}
                />
              </div>
            ) : connection ? (
              <button
                type="button"
                disabled={isSyncing}
                onClick={() =>
                  handleRequestPushToSheet(
                    connection.spreadsheetId,
                    connection.spreadsheetTitle,
                    connection.sheetTitle,
                    connection.spreadsheetUrl
                  )
                }
                className="hidden items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 sm:inline-flex"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700" />
                ซิงค์ขึ้น Sheet
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveView('sheets')}
                className="hidden items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 sm:inline-flex"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-blue-700" />
                เชื่อมต่อ Google Sheets
              </button>
            )}

            <button
              type="button"
              onClick={openNewDrawer}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-800 sm:px-3.5 sm:py-2"
            >
              <Plus className="h-4 w-4" />
              <span>เพิ่มรายการ</span>
            </button>
          </div>
        </header>

        {/* Scrollable Workspace Viewport */}
        <main className="flex-1 overflow-y-auto p-4 pb-20 sm:p-6 lg:pb-6">
          <div className="mx-auto w-full max-w-[1440px] space-y-5">
            {/* Contextual Overview Header + KPI Strip */}
            {showOverviewChrome && (
              <>
                <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <h2 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
                      NEW PRODUCT PLANNING 2027 • NPD TRACKER
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      ระบบติดตามสถานะการพัฒนาผลิตภัณฑ์ใหม่และการวางแผนออกสู่ตลาด ประจำปี 2027
                    </p>
                  </div>
                  {user && accessToken && (
                    <div className="text-[11px] text-slate-500">
                      Google Account:{' '}
                      <span className="font-medium text-slate-700">
                        {user.email || user.displayName}
                      </span>
                    </div>
                  )}
                </div>

                <NpdKpiStrip
                  metrics={metrics}
                  activeMetric={metricFilter}
                  onSelectMetric={(key) => {
                    setMetricFilter(key);
                    if (activeView !== 'table') {
                      setActiveView('table');
                    }
                  }}
                />
              </>
            )}

            {/* Active View */}
            {activeView === 'table' && (
              <NpdMasterTable
                items={items}
                metricFilter={metricFilter}
                brandFilter={brandFilter}
                onBrandFilterChange={setBrandFilter}
                onClearMetricFilter={() => setMetricFilter('all')}
                onStatusChange={handleStatusChange}
                onSelectItem={openEditDrawer}
                onCreateNew={openNewDrawer}
              />
            )}

          {activeView === 'update' && (
            <NpdUpdateFormPage
              items={items}
              initialSelectedId={updateSelectedId}
              onConsumeInitialSelection={() => setUpdateSelectedId(null)}
              connection={connection}
              hasGoogleToken={Boolean(accessToken)}
              isSyncing={isSyncing}
              onSaveItem={handleSaveFromUpdatePage}
              onRequestDeleteItem={handleRequestDeleteItem}
              onRequestPushToSheet={() => {
                if (connection) {
                  handleRequestPushToSheet(
                    connection.spreadsheetId,
                    connection.spreadsheetTitle,
                    connection.sheetTitle,
                    connection.spreadsheetUrl
                  );
                }
              }}
            />
          )}

          {activeView === 'roadmap' && (
            <NpdRoadmapView items={items} onSelectItem={openEditDrawer} />
          )}

          {activeView === 'board' && (
            <NpdBoardView
              items={items}
              onStatusChange={handleStatusChange}
              onSelectItem={openEditDrawer}
            />
          )}

          {activeView === 'sheets' && (
            <GoogleSheetsWorkspace
              user={user}
              needsAuth={needsAuth}
              isLoggingIn={isLoggingIn}
              accessToken={accessToken}
              items={items}
              connection={connection}
              isSyncing={isSyncing}
              onLogin={handleLogin}
              onLogout={handleLogout}
              onAuthExpired={handleAuthExpired}
              onRequestCreateSheet={handleRequestCreateSheet}
              onRequestPullFromSheet={handleRequestPullFromSheet}
              onRequestPushToSheet={handleRequestPushToSheet}
              onExportCsv={handleExportCsv}
              onRequestImportCsv={handleRequestImportCsv}
              onDisconnectSheet={handleDisconnectSheet}
            />
          )}
          </div>
        </main>

        {/* Mobile Bottom Tab Bar */}
        <nav
          aria-label="แถบเมนูด้านล่าง"
          className="fixed inset-x-0 bottom-0 z-30 grid h-13 grid-cols-5 border-t border-slate-200 bg-white lg:hidden"
        >
          {navItems.map((nav) => {
            const Icon = nav.icon;
            const active = activeView === nav.key;
            return (
              <button
                key={nav.key}
                type="button"
                onClick={() => setActiveView(nav.key)}
                className={`flex flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-medium transition-colors ${
                  active ? 'text-blue-700' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate whitespace-nowrap">{nav.shortLabel}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Non-shifting Floating Toast Notification */}
      {notice && (
        <div
          role="status"
          className={`fixed bottom-16 right-4 z-40 flex max-w-md items-center justify-between gap-3 rounded-lg border px-4 py-3 text-xs shadow-md lg:bottom-5 lg:right-6 ${
            notice.type === 'success'
              ? 'border-emerald-200 bg-white text-slate-900'
              : 'border-red-200 bg-red-50 text-red-900'
          }`}
        >
          <div className="flex flex-wrap items-center gap-2">
            {notice.type === 'success' && (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            )}
            <span className="font-medium">{notice.message}</span>
            {notice.linkUrl && (
              <a
                href={notice.linkUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-blue-700 underline"
              >
                {notice.linkLabel || 'เปิดลิงก์'}
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="ปิดการแจ้งเตือน"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Item Editor Drawer */}
      <NpdItemDrawer
        item={drawerItem}
        isNew={isCreatingNew}
        onClose={() => {
          setDrawerItem(null);
          setIsCreatingNew(false);
        }}
        onSave={handleSaveItem}
        onRequestDelete={handleRequestDeleteItem}
        onDuplicateItem={handleDuplicateFromDrawer}
        onOpenFullPage={(item) => {
          setUpdateSelectedId(item.id);
          setDrawerItem(null);
          setIsCreatingNew(false);
          setActiveView('update');
        }}
      />

      {/* Mandatory Confirmation Dialog */}
      <ConfirmationDialog
        config={confirmConfig}
        isBusy={isSyncing}
        onClose={() => {
          if (!isSyncing) setConfirmConfig(null);
        }}
      />
    </div>
  );
}
