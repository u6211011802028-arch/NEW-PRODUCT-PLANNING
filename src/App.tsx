import React, { useEffect, useMemo, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  CalendarRange,
  CheckCircle2,
  ClipboardEdit,
  ExternalLink,
  FileSpreadsheet,
  FolderSync,
  Kanban,
  Menu,
  Plus,
  RefreshCw,
  RotateCcw,
  Table2,
  X,
} from 'lucide-react';
import {
  ActiveView,
  NpdItem,
  NpdStatus,
  PersonRole,
  SheetConnection,
  StatusUpdateEntry,
} from './types/npd';
import {
  areNpdListsEqual,
  computeMetrics,
  exportNpdItemsToCsv,
  INITIAL_NPD_ITEMS,
  parseCsvToNpdItems,
  reconcilePulledItemIds,
} from './data/initialNpdData';
import {
  getCurrentDateTimeString,
  getTodayDateString,
} from './utils/npdHelpers';
import {
  clearCachedToken,
  getAccessToken,
  googleSignIn,
  initAuth,
  logout,
} from './services/googleAuth';
import {
  AppsScriptInspection,
  createNpdSpreadsheet,
  readNpdFromAppsScript,
  readNpdFromPublicSheet,
  readNpdFromSheet,
  SheetsApiError,
  writeNpdToAppsScript,
  writeNpdToSheet,
} from './services/googleSheetsService';
import { NpdKpiStrip, MetricFilterKey } from './components/NpdKpiStrip';
import { NpdMasterTable } from './components/NpdMasterTable';
import { NpdRoadmapView } from './components/NpdRoadmapView';
import { NpdBoardView } from './components/NpdBoardView';
import { GoogleSheetsWorkspace } from './components/GoogleSheetsWorkspace';
import { NpdUpdateFormPage } from './components/NpdUpdateFormPage';
import { EMPTY_DRAFT, NpdItemDrawer } from './components/NpdItemDrawer';
import { NpdStatusUpdateModal } from './components/NpdStatusUpdateModal';
import { ImageLightboxModal } from './components/ProductThumbnail';
import {
  ConfirmationConfig,
  ConfirmationDialog,
} from './components/ConfirmationDialog';
import { GoogleSignInButton } from './components/GoogleSignInButton';
import npdAppIcon from './assets/images/npd_app_icon_1796873368345.jpg';

const ITEMS_STORAGE_KEY = 'npd_2027_items_v1';
const CONNECTION_STORAGE_KEY = 'npd_2027_sheet_conn_v1';
const PENDING_SYNC_STORAGE_KEY = 'npd_2027_pending_sync_v1';
const BRANDS_STORAGE_KEY = 'npd_2027_brands_v1';
const CATEGORIES_STORAGE_KEY = 'npd_2027_categories_v1';
const DESIGNERS_STORAGE_KEY = 'npd_2027_designers_v1';
const PURCHASERS_STORAGE_KEY = 'npd_2027_purchasers_v1';
const MARKETING_STORAGE_KEY = 'npd_2027_marketing_v1';

const DEFAULT_BRANDS = ['SAKURA', 'I-PAINT'];
const DEFAULT_CATEGORIES = ['ART'];
const DEFAULT_DESIGNERS = ['Bo'];
const DEFAULT_PURCHASERS = ['Dew', 'Faii'];
const DEFAULT_MARKETING = ['Terdkwan'];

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

  const [customBrands, setCustomBrands] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(BRANDS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter((x): x is string => typeof x === 'string' && x.trim().length > 0);
        }
      }
    } catch {
      // ignore invalid storage
    }
    return DEFAULT_BRANDS;
  });

  const [customCategories, setCustomCategories] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(CATEGORIES_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter((x): x is string => typeof x === 'string' && x.trim().length > 0);
        }
      }
    } catch {
      // ignore invalid storage
    }
    return DEFAULT_CATEGORIES;
  });

  const [customDesigners, setCustomDesigners] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(DESIGNERS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter((x): x is string => typeof x === 'string' && x.trim().length > 0);
        }
      }
    } catch {
      // ignore invalid storage
    }
    return DEFAULT_DESIGNERS;
  });

  const [customPurchasers, setCustomPurchasers] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(PURCHASERS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter((x): x is string => typeof x === 'string' && x.trim().length > 0);
        }
      }
    } catch {
      // ignore invalid storage
    }
    return DEFAULT_PURCHASERS;
  });

  const [customMarketing, setCustomMarketing] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(MARKETING_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter((x): x is string => typeof x === 'string' && x.trim().length > 0);
        }
      }
    } catch {
      // ignore invalid storage
    }
    return DEFAULT_MARKETING;
  });

  const [activeView, setActiveView] = useState<ActiveView>('table');
  const [metricFilter, setMetricFilter] = useState<MetricFilterKey>('all');
  const [brandFilter, setBrandFilter] = useState<string>('ALL');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [updateSelectedId, setUpdateSelectedId] = useState<string | null>(null);
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [addingSidebarBrand, setAddingSidebarBrand] = useState(false);
  const [sidebarBrandInput, setSidebarBrandInput] = useState('');

  // Drawer, Status Modal & Image Preview State
  const [drawerItem, setDrawerItem] = useState<NpdItem | null>(null);
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [statusUpdateTargetId, setStatusUpdateTargetId] = useState<
    string | null
  >(null);
  const [previewImage, setPreviewImage] = useState<{
    src: string;
    alt: string;
  } | null>(null);

  // Google Auth State
  const [needsAuth, setNeedsAuth] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Sync & Confirmation State
  const [isSyncing, setIsSyncing] = useState(false);
  const [hasPendingSync, setHasPendingSync] = useState<boolean>(() => {
    try {
      return localStorage.getItem(PENDING_SYNC_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [confirmConfig, setConfirmConfig] =
    useState<ConfirmationConfig | null>(null);
  const [notice, setNotice] = useState<NoticeState | null>(null);

  useEffect(() => {
    try {
      if (hasPendingSync) {
        localStorage.setItem(PENDING_SYNC_STORAGE_KEY, 'true');
      } else {
        localStorage.removeItem(PENDING_SYNC_STORAGE_KEY);
      }
    } catch {
      // ignore quota errors
    }
  }, [hasPendingSync]);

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
    try {
      localStorage.setItem(BRANDS_STORAGE_KEY, JSON.stringify(customBrands));
    } catch {
      // ignore quota errors
    }
  }, [customBrands]);

  useEffect(() => {
    try {
      localStorage.setItem(
        CATEGORIES_STORAGE_KEY,
        JSON.stringify(customCategories)
      );
    } catch {
      // ignore quota errors
    }
  }, [customCategories]);

  useEffect(() => {
    try {
      localStorage.setItem(
        DESIGNERS_STORAGE_KEY,
        JSON.stringify(customDesigners)
      );
    } catch {
      // ignore quota errors
    }
  }, [customDesigners]);

  useEffect(() => {
    try {
      localStorage.setItem(
        PURCHASERS_STORAGE_KEY,
        JSON.stringify(customPurchasers)
      );
    } catch {
      // ignore quota errors
    }
  }, [customPurchasers]);

  useEffect(() => {
    try {
      localStorage.setItem(
        MARKETING_STORAGE_KEY,
        JSON.stringify(customMarketing)
      );
    } catch {
      // ignore quota errors
    }
  }, [customMarketing]);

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

  const connectionRef = useRef<SheetConnection | null>(connection);
  connectionRef.current = connection;
  const itemsRef = useRef<NpdItem[]>(items);
  itemsRef.current = items;
  const accessTokenRef = useRef<string | null>(accessToken);
  accessTokenRef.current = accessToken;
  const isEditingBusyRef = useRef<boolean>(false);
  isEditingBusyRef.current =
    Boolean(drawerItem) ||
    Boolean(confirmConfig) ||
    Boolean(statusUpdateTargetId) ||
    isUpdateModalOpen;
  const hasPendingSyncRef = useRef<boolean>(hasPendingSync);
  hasPendingSyncRef.current = hasPendingSync;
  const writeInFlightCountRef = useRef<number>(0);
  const lastWriteAtRef = useRef<number>(0);
  const lastPullAtRef = useRef<number>(0);
  const pullInFlightRef = useRef<boolean>(false);

  const runLivePullFromConnection = async (silent: boolean) => {
    const conn = connectionRef.current;
    if (!conn || conn.autoPullOnLoad === false) return;
    if (pullInFlightRef.current || writeInFlightCountRef.current > 0) return;

    // Never overwrite unsaved local edits with older Google Sheet data
    if (hasPendingSyncRef.current) {
      if (!silent) {
        setNotice({
          type: 'error',
          message:
            'มีข้อมูลที่แก้ไขไว้ในแอปและยังไม่ได้บันทึกลง Google Sheet — กรุณากด "บันทึกลง Sheet ตอนนี้" เพื่อป้องกันข้อมูลหาย',
        });
      }
      return;
    }

    if (
      silent &&
      (isEditingBusyRef.current || Date.now() - lastWriteAtRef.current < 15000)
    ) {
      return;
    }

    const mode = conn.mode || 'oauth';
    if (mode === 'oauth' && !accessTokenRef.current) return;
    if (mode === 'apps_script' && !conn.appsScriptUrl) return;
    if (mode === 'public_csv' && !conn.spreadsheetId) return;

    pullInFlightRef.current = true;
    lastPullAtRef.current = Date.now();
    if (!silent) setIsSyncing(true);

    try {
      let pulledItems: NpdItem[] = [];
      let nextMeta: Partial<SheetConnection> = {};

      if (mode === 'apps_script' && conn.appsScriptUrl) {
        const result = await readNpdFromAppsScript(
          conn.appsScriptUrl,
          conn.sheetTitle
        );
        pulledItems = result.items;
        nextMeta = {
          spreadsheetId: result.spreadsheetId,
          spreadsheetTitle: result.spreadsheetTitle,
          spreadsheetUrl: result.spreadsheetUrl,
          sheetTitle: result.sheetTitle,
        };
      } else if (mode === 'public_csv') {
        pulledItems = await readNpdFromPublicSheet(
          conn.spreadsheetId,
          conn.sheetTitle
        );
      } else if (mode === 'oauth' && accessTokenRef.current) {
        pulledItems = await readNpdFromSheet(
          accessTokenRef.current,
          conn.spreadsheetId,
          conn.sheetTitle
        );
      }

      if (
        writeInFlightCountRef.current > 0 ||
        hasPendingSyncRef.current ||
        isEditingBusyRef.current ||
        Date.now() - lastWriteAtRef.current < 15000
      ) {
        return;
      }

      const nowLabel = new Date().toLocaleTimeString('th-TH', {
        hour: '2-digit',
        minute: '2-digit',
      });

      if (pulledItems.length > 0) {
        const reconciled = reconcilePulledItemIds(
          pulledItems,
          itemsRef.current
        );
        const changed = !areNpdListsEqual(reconciled, itemsRef.current);
        if (changed) {
          setItems(reconciled);
          setNotice({
            type: 'success',
            message: `อัปเดตข้อมูลล่าสุดจาก Google Sheet (${reconciled.length} รายการ) แล้ว`,
          });
        } else if (!silent) {
          setNotice({
            type: 'success',
            message: `ดึงข้อมูลล่าสุดจาก Google Sheet (${reconciled.length} รายการ) เรียบร้อยแล้ว`,
          });
        }
        setConnection((prev) =>
          prev ? { ...prev, ...nextMeta, lastSyncedAt: nowLabel } : prev
        );
      }
    } catch (err) {
      if (!silent) {
        setNotice({
          type: 'error',
          message:
            err instanceof Error
              ? `ดึงข้อมูลอัตโนมัติไม่สำเร็จ: ${err.message}`
              : 'ไม่สามารถดึงข้อมูลอัตโนมัติจาก Google Sheet ได้',
        });
      }
    } finally {
      pullInFlightRef.current = false;
      if (!silent) setIsSyncing(false);
    }
  };

  useEffect(() => {
    // Initial pull on mount when connected (or auto-push pending local changes if writable)
    if (
      hasPendingSyncRef.current &&
      connectionRef.current?.autoSyncOnEdit &&
      connectionRef.current.mode === 'apps_script' &&
      connectionRef.current.appsScriptUrl
    ) {
      void syncViaAppsScriptIfEnabled(
        itemsRef.current,
        'ซิงค์ข้อมูลที่ค้างอยู่'
      );
    } else {
      void runLivePullFromConnection(false);
    }

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState !== 'visible') return;
      if (Date.now() - lastPullAtRef.current < 8000) return;
      void runLivePullFromConnection(true);
    };

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void runLivePullFromConnection(true);
      }
    }, 25000);

    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleVisibilityOrFocus);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleVisibilityOrFocus);
    };
  }, []);

  useEffect(() => {
    if (!notice || notice.type === 'error' || notice.linkUrl) return;
    const timer = window.setTimeout(() => {
      setNotice(null);
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const metrics = useMemo(() => computeMetrics(items), [items]);

  const allBrands = useMemo(() => {
    const set = new Set<string>(customBrands);
    items.forEach((item) => {
      if (item.brand) set.add(item.brand);
    });
    return Array.from(set).sort();
  }, [customBrands, items]);

  const allCategories = useMemo(() => {
    const set = new Set<string>(customCategories);
    items.forEach((item) => {
      if (item.category) set.add(item.category);
    });
    return Array.from(set).sort();
  }, [customCategories, items]);

  const allDesigners = useMemo(() => {
    const set = new Set<string>(customDesigners);
    items.forEach((item) => {
      if (item.designer?.trim()) set.add(item.designer.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [customDesigners, items]);

  const allPurchasers = useMemo(() => {
    const set = new Set<string>(customPurchasers);
    items.forEach((item) => {
      if (item.purchaser?.trim()) set.add(item.purchaser.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [customPurchasers, items]);

  const allMarketing = useMemo(() => {
    const set = new Set<string>(customMarketing);
    items.forEach((item) => {
      if (item.marketing?.trim()) set.add(item.marketing.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [customMarketing, items]);

  const allTeamMembers = useMemo(() => {
    const set = new Set<string>([
      ...allDesigners,
      ...allPurchasers,
      ...allMarketing,
    ]);
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [allDesigners, allPurchasers, allMarketing]);

  const statusUpdateItem = useMemo(
    () =>
      statusUpdateTargetId
        ? items.find((i) => i.id === statusUpdateTargetId) || null
        : null,
    [items, statusUpdateTargetId]
  );

  const handleAddBrand = (rawBrand: string) => {
    const trimmed = rawBrand.trim();
    if (!trimmed) return;
    setCustomBrands((prev) =>
      prev.includes(trimmed) ? prev : [...prev, trimmed]
    );
  };

  const handleRemoveBrand = (brand: string) => {
    setCustomBrands((prev) => prev.filter((b) => b !== brand));
    if (brandFilter === brand) {
      setBrandFilter('ALL');
    }
  };

  const handleAddCategory = (rawCategory: string) => {
    const trimmed = rawCategory.trim();
    if (!trimmed) return;
    setCustomCategories((prev) =>
      prev.includes(trimmed) ? prev : [...prev, trimmed]
    );
  };

  const handleRemoveCategory = (category: string) => {
    setCustomCategories((prev) => prev.filter((c) => c !== category));
  };

  const handleAddPerson = (role: PersonRole, rawName: string) => {
    const trimmed = rawName.trim();
    if (!trimmed) return;
    if (role === 'designer') {
      setCustomDesigners((prev) =>
        prev.includes(trimmed) ? prev : [...prev, trimmed]
      );
    } else if (role === 'purchaser') {
      setCustomPurchasers((prev) =>
        prev.includes(trimmed) ? prev : [...prev, trimmed]
      );
    } else {
      setCustomMarketing((prev) =>
        prev.includes(trimmed) ? prev : [...prev, trimmed]
      );
    }
  };

  const handleRemovePerson = (role: PersonRole, name: string) => {
    if (role === 'designer') {
      setCustomDesigners((prev) => prev.filter((p) => p !== name));
    } else if (role === 'purchaser') {
      setCustomPurchasers((prev) => prev.filter((p) => p !== name));
    } else {
      setCustomMarketing((prev) => prev.filter((p) => p !== name));
    }
  };

  const brandCounts = useMemo(() => {
    const map = new Map<string, number>();
    customBrands.forEach((b) => map.set(b, 0));
    items.forEach((item) => {
      const b = item.brand || 'อื่นๆ';
      map.set(b, (map.get(b) || 0) + 1);
    });
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [items, customBrands]);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setNotice(null);
    try {
      const result = await googleSignIn(user?.email || undefined);
      setUser(result.user);
      setAccessToken(result.accessToken);
      accessTokenRef.current = result.accessToken;
      setNeedsAuth(false);
      if (
        hasPendingSyncRef.current &&
        connectionRef.current?.mode === 'oauth' &&
        connectionRef.current.autoSyncOnEdit
      ) {
        void syncViaAppsScriptIfEnabled(
          itemsRef.current,
          'เชื่อมต่อ Google และซิงค์ข้อมูลที่ค้างไว้'
        );
      } else {
        setNotice({
          type: 'success',
          message: `เชื่อมต่อบัญชี Google (${result.user.email || result.user.displayName}) สำเร็จ`,
        });
      }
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

  const syncQueueRef = useRef<Promise<void>>(Promise.resolve());
  const syncSeqRef = useRef<number>(0);

  const syncViaAppsScriptIfEnabled = (
    nextItems: NpdItem[],
    successPrefix?: string,
    connOverride?: SheetConnection
  ) => {
    const conn = connOverride || connectionRef.current;
    lastWriteAtRef.current = Date.now();

    if (!conn) {
      hasPendingSyncRef.current = false;
      setHasPendingSync(false);
      if (successPrefix) {
        setNotice({ type: 'success', message: successPrefix });
      }
      return;
    }

    hasPendingSyncRef.current = true;
    setHasPendingSync(true);

    const mode = conn.mode || 'oauth';
    if (mode === 'public_csv') {
      setNotice({
        type: 'error',
        message: `${successPrefix ? `${successPrefix} — ` : ''}บันทึกในแอปแล้ว แต่ยังไม่ได้ลง Google Sheet (โหมดลิงก์สาธารณะอ่านได้อย่างเดียว กรุณาใช้โหมด Apps Script หรือ OAuth เพื่อบันทึกอัตโนมัติ)`,
      });
      return;
    }
    if (mode === 'apps_script' && !conn.appsScriptUrl) {
      setNotice({
        type: 'error',
        message: `${successPrefix ? `${successPrefix} — ` : ''}ยังไม่ได้ระบุ Apps Script Web App URL กรุณาตั้งค่าการเชื่อมต่อ Google Sheets`,
      });
      return;
    }
    if (mode === 'oauth' && !accessTokenRef.current) {
      setNotice({
        type: 'error',
        message: `${successPrefix ? `${successPrefix} — ` : ''}บันทึกในแอปแล้ว แต่ยังไม่ได้บันทึกลง Google Sheet กรุณากด "Sign in with Google" เพื่อส่งข้อมูลขึ้น Sheet`,
      });
      return;
    }
    if (!conn.autoSyncOnEdit) {
      setNotice({
        type: 'error',
        message: `${successPrefix ? `${successPrefix} — ` : ''}บันทึกในแอปแล้ว แต่ยังไม่ได้บันทึกลง Google Sheet (ปิดการซิงค์อัตโนมัติไว้) กรุณากดปุ่ม "อัปเดตขึ้น Sheet"`,
      });
      return;
    }

    const reqSeq = ++syncSeqRef.current;
    writeInFlightCountRef.current += 1;

    syncQueueRef.current = syncQueueRef.current
      .catch(() => undefined)
      .then(async () => {
        setIsSyncing(true);
        lastWriteAtRef.current = Date.now();
        try {
          let metaUpdate: Partial<SheetConnection> = {};
          if (mode === 'apps_script' && conn.appsScriptUrl) {
            const synced = await writeNpdToAppsScript(
              conn.appsScriptUrl,
              conn.sheetTitle,
              nextItems
            );
            metaUpdate = {
              spreadsheetId: synced.spreadsheetId,
              spreadsheetTitle: synced.spreadsheetTitle,
              spreadsheetUrl: synced.spreadsheetUrl,
              sheetTitle: synced.sheetTitle,
            };
          } else if (mode === 'oauth' && accessTokenRef.current) {
            await writeNpdToSheet(
              accessTokenRef.current,
              conn.spreadsheetId,
              conn.sheetTitle,
              nextItems
            );
          }

          lastWriteAtRef.current = Date.now();
          const nowLabel = new Date().toLocaleTimeString('th-TH', {
            hour: '2-digit',
            minute: '2-digit',
          });
          setConnection((prev) =>
            prev ? { ...prev, ...metaUpdate, lastSyncedAt: nowLabel } : prev
          );
          if (reqSeq === syncSeqRef.current) {
            hasPendingSyncRef.current = false;
            setHasPendingSync(false);
            if (successPrefix) {
              setNotice({
                type: 'success',
                message: `${successPrefix} และบันทึกลง Google Sheet เรียบร้อยแล้ว`,
              });
            }
          }
        } catch (err) {
          if (reqSeq === syncSeqRef.current) {
            if (err instanceof SheetsApiError && err.isAuthError) {
              handleAuthExpired();
            } else {
              setNotice({
                type: 'error',
                message:
                  err instanceof Error
                    ? `บันทึกในแอปแล้ว แต่ซิงค์ลง Google Sheet ไม่สำเร็จ: ${err.message}`
                    : 'บันทึกในแอปแล้ว แต่ไม่สามารถซิงค์ลง Google Sheet ได้',
              });
            }
          }
        } finally {
          writeInFlightCountRef.current = Math.max(
            0,
            writeInFlightCountRef.current - 1
          );
          lastWriteAtRef.current = Date.now();
          if (reqSeq === syncSeqRef.current) {
            setIsSyncing(false);
          }
        }
      });
  };

  const handleStatusChange = (id: string, status: NpdStatus) => {
    const nowTs = getCurrentDateTimeString();
    const nextItems = items.map((item) => {
      if (item.id !== id) return item;
      const entry: StatusUpdateEntry = {
        id: `sh-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        updatedAt: nowTs,
        status,
        note: `เปลี่ยนสถานะเป็น ${status}`,
      };
      return {
        ...item,
        status,
        updatedAt: nowTs,
        statusHistory: [entry, ...(item.statusHistory || [])],
      };
    });
    setItems(nextItems);
    void syncViaAppsScriptIfEnabled(nextItems, 'อัปเดตสถานะแล้ว');
  };

  const handleSaveStatusUpdate = (
    itemId: string,
    nextStatus: NpdStatus,
    entry: StatusUpdateEntry
  ) => {
    const nextItems = items.map((item) => {
      if (item.id !== itemId) return item;
      return {
        ...item,
        status: nextStatus,
        updatedAt: entry.updatedAt,
        statusHistory: [entry, ...(item.statusHistory || [])],
      };
    });
    setItems(nextItems);
    void syncViaAppsScriptIfEnabled(
      nextItems,
      `อัปเดตสถานะเป็น ${nextStatus} แล้ว`
    );
  };

  const handleDeleteStatusHistoryEntry = (itemId: string, entryId: string) => {
    const nextItems = items.map((item) => {
      if (item.id !== itemId) return item;
      return {
        ...item,
        statusHistory: (item.statusHistory || []).filter(
          (e) => e.id !== entryId
        ),
      };
    });
    setItems(nextItems);
    void syncViaAppsScriptIfEnabled(nextItems, 'ลบประวัติอัปเดตสถานะแล้ว');
  };

  const handleSaveItem = (savedItem: NpdItem) => {
    let nextItems: NpdItem[];
    let msg: string;
    if (isCreatingNew) {
      nextItems = [...items, savedItem].map((item, idx) => ({
        ...item,
        seq: idx + 1,
      }));
      msg = `เพิ่มรายการ "${savedItem.description}" เรียบร้อยแล้ว`;
    } else {
      nextItems = items.map((item) =>
        item.id === savedItem.id ? savedItem : item
      );
      msg = `บันทึกรายการ "${savedItem.description}" เรียบร้อยแล้ว`;
    }
    setItems(nextItems);
    setDrawerItem(null);
    setIsCreatingNew(false);
    void syncViaAppsScriptIfEnabled(nextItems, msg);
  };

  const handleSaveFromUpdatePage = (savedItem: NpdItem, isNew: boolean) => {
    let nextItems: NpdItem[];
    let msg: string;
    if (isNew) {
      nextItems = [...items, savedItem].map((item, idx) => ({
        ...item,
        seq: idx + 1,
      }));
      msg = `เพิ่มรายการ "${savedItem.description}" เรียบร้อยแล้ว`;
    } else {
      nextItems = items.map((item) =>
        item.id === savedItem.id ? savedItem : item
      );
      msg = `อัปเดตรายการ "${savedItem.description}" เรียบร้อยแล้ว`;
    }
    setItems(nextItems);
    void syncViaAppsScriptIfEnabled(nextItems, msg);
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
        const nextItems = items
          .filter((i) => i.id !== target.id)
          .map((item, idx) => ({ ...item, seq: idx + 1 }));
        setItems(nextItems);
        setDrawerItem(null);
        setIsCreatingNew(false);
        setConfirmConfig(null);
        const msg = `ลบรายการ "${target.description}" ออกจากตารางแล้ว`;
        void syncViaAppsScriptIfEnabled(nextItems, msg);
      },
    });
  };

  const handleRequestCreateSheet = (title: string) => {
    setConfirmConfig({
      title: 'ยืนยันการสร้าง Google Sheet ใหม่',
      description:
        'ระบบจะสร้างไฟล์สเปรดชีตใหม่ในบัญชี Google ของคุณ และเขียนข้อมูลแผนผลิตภัณฑ์ใหม่ทั้ง 20 คอลัมน์ลงในแท็บ NPD_2027',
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
            mode: 'oauth',
            ...created,
            autoPullOnLoad: true,
            autoSyncOnEdit: true,
            lastSyncedAt: nowLabel,
          });
          hasPendingSyncRef.current = false;
          setHasPendingSync(false);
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
              `ไม่พบแถวข้อมูลสินค้าในแท็บ "${sheetTitle}" (หากเป็นชีตว่าง สามารถกดปุ่ม "เขียนข้อมูลทับแท็บนี้ (Push)" เพื่อส่งรายการจากแอปขึ้นไปได้เลย)`
            );
          }
          const reconciled = reconcilePulledItemIds(
            pulledItems,
            itemsRef.current
          );
          const nowLabel = new Date().toLocaleTimeString('th-TH', {
            hour: '2-digit',
            minute: '2-digit',
          });
          setItems(reconciled);
          setConnection((prev) => ({
            mode: 'oauth',
            spreadsheetId,
            spreadsheetTitle,
            sheetTitle,
            spreadsheetUrl,
            autoPullOnLoad: prev?.autoPullOnLoad ?? true,
            autoSyncOnEdit:
              prev?.mode === 'oauth' ? (prev.autoSyncOnEdit ?? true) : true,
            lastSyncedAt: nowLabel,
          }));
          hasPendingSyncRef.current = false;
          setHasPendingSync(false);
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
        'ระบบจะล้างข้อมูลเดิมในช่วง A1:T1000 ของแท็บที่เลือก แล้วเขียนข้อมูลแผนสินค้า 2027 ชุดปัจจุบันลงไปแทนที่',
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
          setConnection((prev) => ({
            mode: 'oauth',
            spreadsheetId,
            spreadsheetTitle,
            sheetTitle,
            spreadsheetUrl,
            autoPullOnLoad: prev?.autoPullOnLoad ?? true,
            autoSyncOnEdit:
              prev?.mode === 'oauth' ? (prev.autoSyncOnEdit ?? true) : true,
            lastSyncedAt: nowLabel,
          }));
          hasPendingSyncRef.current = false;
          setHasPendingSync(false);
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

  const handleRequestPullFromAppsScript = (
    scriptUrl: string,
    sheetTitle: string,
    _preInspection?: AppsScriptInspection
  ) => {
    setConfirmConfig({
      title: 'ยืนยันการดึงข้อมูลผ่าน Apps Script',
      description:
        'การดึงข้อมูลจาก Google Sheet จะนำรายการล่าสุดจากแท็บที่เลือกมาแทนที่ข้อมูลในเว็บแอป และเปิดการดึงข้อมูลอัตโนมัติเมื่อเปิดแอป',
      details: [
        `แท็บต้นทาง: ${sheetTitle}`,
        `ข้อมูลในแอปปัจจุบัน (${items.length} รายการ) จะถูกอัปเดตตาม Sheet`,
      ],
      confirmLabel: 'ดึงข้อมูลมาแสดง',
      onConfirm: async () => {
        setIsSyncing(true);
        try {
          const result = await readNpdFromAppsScript(scriptUrl, sheetTitle);
          if (result.items.length === 0) {
            throw new Error(
              `ไม่พบแถวข้อมูลสินค้าในแท็บ "${result.sheetTitle}" กรุณาตรวจสอบหัวตาราง หรือกด "เขียนข้อมูลปัจจุบันขึ้นแท็บนี้ (Push)" ก่อน`
            );
          }
          const reconciled = reconcilePulledItemIds(
            result.items,
            itemsRef.current
          );
          const nowLabel = new Date().toLocaleTimeString('th-TH', {
            hour: '2-digit',
            minute: '2-digit',
          });
          setItems(reconciled);
          setConnection((prev) => ({
            mode: 'apps_script',
            appsScriptUrl: scriptUrl,
            spreadsheetId: result.spreadsheetId,
            spreadsheetTitle: result.spreadsheetTitle,
            sheetTitle: result.sheetTitle,
            spreadsheetUrl: result.spreadsheetUrl,
            autoPullOnLoad: prev?.autoPullOnLoad ?? true,
            autoSyncOnEdit: true,
            lastSyncedAt: nowLabel,
          }));
          hasPendingSyncRef.current = false;
          setHasPendingSync(false);
          setConfirmConfig(null);
          setNotice({
            type: 'success',
            message: `เชื่อมต่อและดึงข้อมูลจาก "${result.spreadsheetTitle}" (${result.sheetTitle}) จำนวน ${result.items.length} รายการสำเร็จ (เปิดซิงค์ 2 ทางอัตโนมัติแล้ว)`,
          });
        } catch (err) {
          setConfirmConfig(null);
          setNotice({
            type: 'error',
            message:
              err instanceof Error
                ? err.message
                : 'ไม่สามารถดึงข้อมูลผ่าน Apps Script ได้',
          });
        } finally {
          setIsSyncing(false);
        }
      },
    });
  };

  const handleRequestPushToAppsScript = (
    scriptUrl: string,
    spreadsheetId: string,
    spreadsheetTitle: string,
    sheetTitle: string,
    spreadsheetUrl: string
  ) => {
    setConfirmConfig({
      title: 'ยืนยันการอัปเดตข้อมูลขึ้น Google Sheet',
      description:
        'ระบบจะอัปเดตแท็บที่เลือกผ่าน Apps Script ด้วยข้อมูลแผนสินค้า 2027 ปัจจุบัน และเปิดการซิงค์ 2 ทางอัตโนมัติ (ไม่ต้องล็อคอิน)',
      details: [
        `ไฟล์ปลายทาง: ${spreadsheetTitle}`,
        `แท็บปลายทาง: ${sheetTitle}`,
        `จำนวนรายการที่จะอัปเดต: ${items.length} รายการ`,
      ],
      confirmLabel: 'อัปเดตและเปิดซิงค์อัตโนมัติ',
      onConfirm: async () => {
        setIsSyncing(true);
        lastWriteAtRef.current = Date.now();
        try {
          const synced = await writeNpdToAppsScript(
            scriptUrl,
            sheetTitle,
            items
          );
          lastWriteAtRef.current = Date.now();
          const nowLabel = new Date().toLocaleTimeString('th-TH', {
            hour: '2-digit',
            minute: '2-digit',
          });
          setConnection((prev) => ({
            mode: 'apps_script',
            appsScriptUrl: scriptUrl,
            spreadsheetId: synced.spreadsheetId || spreadsheetId,
            spreadsheetTitle: synced.spreadsheetTitle || spreadsheetTitle,
            sheetTitle: synced.sheetTitle || sheetTitle,
            spreadsheetUrl: synced.spreadsheetUrl || spreadsheetUrl,
            autoPullOnLoad: prev?.autoPullOnLoad ?? true,
            autoSyncOnEdit: true,
            lastSyncedAt: nowLabel,
          }));
          hasPendingSyncRef.current = false;
          setHasPendingSync(false);
          setConfirmConfig(null);
          setNotice({
            type: 'success',
            message: `อัปเดตข้อมูล ${items.length} รายการขึ้น "${synced.spreadsheetTitle}" (${synced.sheetTitle}) และเปิดซิงค์ 2 ทางอัตโนมัติแล้ว`,
            linkUrl: synced.spreadsheetUrl || spreadsheetUrl,
            linkLabel: 'เปิดสเปรดชีต',
          });
        } catch (err) {
          setConfirmConfig(null);
          setNotice({
            type: 'error',
            message:
              err instanceof Error
                ? err.message
                : 'ไม่สามารถอัปเดตข้อมูลผ่าน Apps Script ได้',
          });
        } finally {
          setIsSyncing(false);
        }
      },
    });
  };

  const handleRequestConnectPublicSheet = (
    spreadsheetId: string,
    sheetTitle: string
  ) => {
    setConfirmConfig({
      title: 'ยืนยันการดึงข้อมูลจากลิงก์แชร์สาธารณะ',
      description:
        'ระบบจะดึงข้อมูลล่าสุดจาก Google Sheet ที่เปิดแชร์สาธารณะมาแสดงในเว็บแอป (ไม่ต้องล็อคอิน)',
      details: [
        `Spreadsheet ID: ${spreadsheetId}`,
        `แท็บ: ${sheetTitle || '(แท็บแรกของไฟล์)'}`,
        `ข้อมูลปัจจุบันในแอป (${items.length} รายการ) จะถูกแทนที่ด้วยข้อมูลจาก Sheet`,
      ],
      confirmLabel: 'ดึงข้อมูลและเชื่อมต่อ',
      onConfirm: async () => {
        setIsSyncing(true);
        try {
          const pulled = await readNpdFromPublicSheet(spreadsheetId, sheetTitle);
          if (pulled.length === 0) {
            throw new Error(
              'ไม่พบรายการสินค้าในแท็บที่ระบุ กรุณาตรวจสอบหัวตารางหรือชื่อแท็บ'
            );
          }
          const reconciled = reconcilePulledItemIds(pulled, itemsRef.current);
          const nowLabel = new Date().toLocaleTimeString('th-TH', {
            hour: '2-digit',
            minute: '2-digit',
          });
          setItems(reconciled);
          setConnection({
            mode: 'public_csv',
            spreadsheetId,
            spreadsheetTitle: `Google Sheet (${spreadsheetId.slice(0, 8)}...)`,
            sheetTitle,
            spreadsheetUrl: `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`,
            autoPullOnLoad: true,
            autoSyncOnEdit: false,
            lastSyncedAt: nowLabel,
          });
          hasPendingSyncRef.current = false;
          setHasPendingSync(false);
          setConfirmConfig(null);
          setNotice({
            type: 'success',
            message: `ดึงข้อมูลจากลิงก์ Google Sheet จำนวน ${pulled.length} รายการสำเร็จ`,
          });
        } catch (err) {
          setConfirmConfig(null);
          setNotice({
            type: 'error',
            message:
              err instanceof Error
                ? err.message
                : 'ไม่สามารถดึงข้อมูลจากลิงก์นี้ได้',
          });
        } finally {
          setIsSyncing(false);
        }
      },
    });
  };

  const handleToggleAutoPull = (enabled: boolean) => {
    setConnection((prev) =>
      prev ? { ...prev, autoPullOnLoad: enabled } : prev
    );
    setNotice({
      type: 'success',
      message: enabled
        ? 'เปิดการดึงข้อมูลอัตโนมัติเมื่อเปิดเว็บแอปแล้ว'
        : 'ปิดการดึงข้อมูลอัตโนมัติเมื่อเปิดเว็บแอปแล้ว',
    });
  };

  const handleRequestToggleAutoSync = (enabled: boolean) => {
    if (!enabled) {
      setConnection((prev) =>
        prev ? { ...prev, autoSyncOnEdit: false } : prev
      );
      setNotice({
        type: 'success',
        message: 'ปิดการซิงค์ขึ้น Google Sheet อัตโนมัติแล้ว',
      });
      return;
    }

    setConfirmConfig({
      title: 'เปิดการซิงค์ขึ้น Google Sheet อัตโนมัติ',
      description:
        'เมื่อเปิดใช้งาน ทุกครั้งที่คุณเพิ่ม แก้ไข เปลี่ยนสถานะ หรือลบรายการ ระบบจะอัปเดตข้อมูลชุดล่าสุดขึ้น Google Sheet โดยอัตโนมัติทันที',
      details: [
        `ไฟล์: ${connection?.spreadsheetTitle || '-'}`,
        `แท็บ: ${connection?.sheetTitle || '-'}`,
      ],
      confirmLabel: 'เปิดการซิงค์อัตโนมัติ',
      onConfirm: () => {
        const nextConn = connectionRef.current
          ? { ...connectionRef.current, autoSyncOnEdit: true }
          : null;
        setConnection(nextConn);
        setConfirmConfig(null);
        if (hasPendingSyncRef.current && nextConn) {
          void syncViaAppsScriptIfEnabled(
            itemsRef.current,
            'เปิดการซิงค์อัตโนมัติ',
            nextConn
          );
        } else {
          setNotice({
            type: 'success',
            message:
              'เปิดการอัปเดตขึ้น Google Sheet อัตโนมัติเมื่อมีการแก้ไขแล้ว',
          });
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
          const msg = `นำเข้าข้อมูลจากไฟล์ "${file.name}" จำนวน ${parsed.length} รายการสำเร็จ`;
          void syncViaAppsScriptIfEnabled(parsed, msg);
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
        hasPendingSyncRef.current = false;
        setHasPendingSync(false);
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
      id: `npd-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      seq: items.length + 1,
      itemCode: '',
      description: `${sourceItem.description} (สำเนา)`,
      createdAt: getTodayDateString(),
      updatedAt: getCurrentDateTimeString(),
      statusHistory: [],
    });
  };

  const handleDisconnectSheet = () => {
    setConnection(null);
    hasPendingSyncRef.current = false;
    setHasPendingSync(false);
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

  const isAppsScriptConnected = Boolean(
    connection?.mode === 'apps_script' && connection.appsScriptUrl
  );
  const isPublicCsvConnected = Boolean(
    connection?.mode === 'public_csv' && connection.spreadsheetId
  );
  const isZeroLoginConnected = isAppsScriptConnected || isPublicCsvConnected;
  const canPushActiveSheet = Boolean(
    connection &&
      (isAppsScriptConnected || (connection.mode !== 'public_csv' && accessToken))
  );

  const handleHeaderPull = () => {
    if (!connection) return;
    if (isAppsScriptConnected && connection.appsScriptUrl) {
      handleRequestPullFromAppsScript(
        connection.appsScriptUrl,
        connection.sheetTitle
      );
    } else if (isPublicCsvConnected) {
      handleRequestConnectPublicSheet(
        connection.spreadsheetId,
        connection.sheetTitle
      );
    } else if (accessToken) {
      handleRequestPullFromSheet(
        connection.spreadsheetId,
        connection.spreadsheetTitle,
        connection.sheetTitle,
        connection.spreadsheetUrl
      );
    }
  };

  const handleHeaderPush = () => {
    if (!connection) return;
    if (isAppsScriptConnected && connection.appsScriptUrl) {
      handleRequestPushToAppsScript(
        connection.appsScriptUrl,
        connection.spreadsheetId,
        connection.spreadsheetTitle,
        connection.sheetTitle,
        connection.spreadsheetUrl
      );
    } else {
      handleRequestPushToSheet(
        connection.spreadsheetId,
        connection.spreadsheetTitle,
        connection.sheetTitle,
        connection.spreadsheetUrl
      );
    }
  };

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-[#F6F8FB] text-slate-900 lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3.5">
          <div className="h-9 w-9 shrink-0 overflow-hidden rounded-lg bg-[#172554] shadow-xs">
            <img
              src={npdAppIcon}
              alt="NPD Tracker 2027"
              referrerPolicy="no-referrer"
              className="h-full w-full scale-[1.64] object-cover"
            />
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-bold tracking-tight text-slate-900">
              NPD Tracker 2027
            </div>
            <div className="truncate text-[11px] text-slate-500">
              New Product Planning
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="เมนูหลัก">
          {navItems.map((nav) => {
            const Icon = nav.icon;
            const active = activeView === nav.key;
            return (
              <button
                key={nav.key}
                type="button"
                onClick={() => setActiveView(nav.key)}
                className={`flex w-full items-center gap-2.5 whitespace-nowrap rounded-lg px-3 py-2.5 text-left text-xs transition-colors ${
                  active
                    ? 'bg-blue-50 font-semibold text-blue-800 ring-1 ring-inset ring-blue-200/80'
                    : 'font-medium text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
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
            <div className="flex items-center justify-between px-3 pb-2">
              <span className="text-[11px] font-semibold text-slate-500">
                กรองตามแบรนด์
              </span>
              <button
                type="button"
                onClick={() => {
                  setAddingSidebarBrand((prev) => !prev);
                  setSidebarBrandInput('');
                }}
                className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-blue-700 hover:text-blue-800"
              >
                <Plus className="h-3 w-3" />
                เพิ่ม
              </button>
            </div>
            {addingSidebarBrand && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const trimmed = sidebarBrandInput.trim();
                  if (!trimmed) return;
                  handleAddBrand(trimmed);
                  setSidebarBrandInput('');
                  setAddingSidebarBrand(false);
                }}
                className="mb-2 flex items-center gap-1 px-2"
              >
                <input
                  type="text"
                  autoFocus
                  value={sidebarBrandInput}
                  onChange={(e) => setSidebarBrandInput(e.target.value)}
                  placeholder="ชื่อแบรนด์ใหม่"
                  className="min-w-0 flex-1 rounded-md border border-blue-500 px-2 py-1 text-xs text-slate-900 focus:outline-none"
                />
                <button
                  type="submit"
                  className="shrink-0 rounded-md bg-blue-700 px-2 py-1 text-[11px] font-semibold text-white hover:bg-blue-800"
                >
                  เพิ่ม
                </button>
              </form>
            )}
            <div className="space-y-0.5">
              <button
                type="button"
                onClick={() => {
                  setBrandFilter('ALL');
                  setActiveView('table');
                }}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-xs transition-colors ${
                  brandFilter === 'ALL' && activeView === 'table'
                    ? 'bg-indigo-50/80 font-semibold text-indigo-900'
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
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-xs transition-colors ${
                      isSelected
                        ? 'bg-indigo-50/80 font-semibold text-indigo-900'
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

        <div className="space-y-3 border-t border-slate-200 bg-slate-50/70 p-4">
          {connection ? (
            <div className="space-y-1 text-xs">
              <div className="font-semibold text-emerald-800">
                เชื่อมต่อ Google Sheet แล้ว
              </div>
              <div className="truncate text-[11px] text-slate-600">
                {connection.spreadsheetTitle} ({connection.sheetTitle})
              </div>
              {connection.lastSyncedAt && (
                <div className="font-mono text-[11px] text-slate-500 tabular-nums">
                  ซิงค์ล่าสุด: {connection.lastSyncedAt}
                </div>
              )}
              <a
                href={connection.spreadsheetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 pt-0.5 text-[11px] font-semibold text-blue-700 hover:underline"
              >
                เปิดสเปรดชีต
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setActiveView('sheets')}
              className="text-left text-[11px] font-medium text-slate-500 hover:text-blue-700"
            >
              ยังไม่ได้เชื่อมต่อ Google Sheets · คลิกเพื่อตั้งค่า
            </button>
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
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3.5">
              <div className="flex min-w-0 items-center gap-3">
                <div className="h-9 w-9 shrink-0 overflow-hidden rounded-lg bg-[#172554] shadow-xs">
                  <img
                    src={npdAppIcon}
                    alt="NPD Tracker 2027"
                    referrerPolicy="no-referrer"
                    className="h-full w-full scale-[1.64] object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold text-slate-900">
                    NPD Tracker 2027
                  </div>
                  <div className="truncate text-[11px] text-slate-500">
                    New Product Planning
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="shrink-0 rounded p-1 text-slate-500 hover:bg-slate-100"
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
              {isZeroLoginConnected && connection ? (
                <div className="space-y-1 text-xs text-slate-600">
                  <div className="truncate font-semibold text-slate-900">
                    {connection.spreadsheetTitle}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    ซิงค์อัตโนมัติ (ไม่ต้องล็อคอิน)
                  </div>
                </div>
              ) : needsAuth || !accessToken ? (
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

          <div className="flex shrink-0 items-center gap-2">
            {isZeroLoginConnected && connection ? (
              <>
                <div className="flex items-center gap-1.5 sm:hidden">
                  <button
                    type="button"
                    disabled={isSyncing}
                    onClick={handleHeaderPull}
                    aria-label="ดึงข้อมูลล่าสุดจาก Google Sheet"
                    title="ดึงข้อมูลล่าสุด"
                    className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white p-2 text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`h-4 w-4 text-blue-700 ${
                        isSyncing ? 'animate-spin' : ''
                      }`}
                    />
                  </button>
                  {isAppsScriptConnected && (
                    <button
                      type="button"
                      disabled={isSyncing}
                      onClick={handleHeaderPush}
                      aria-label="อัปเดตขึ้น Google Sheet"
                      title="อัปเดตขึ้น Sheet"
                      className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white p-2 text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                    >
                      <FolderSync className="h-4 w-4 text-emerald-700" />
                    </button>
                  )}
                </div>
                <div className="hidden items-center gap-2 sm:flex">
                  <button
                    type="button"
                    disabled={isSyncing}
                    onClick={handleHeaderPull}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 text-blue-700 ${
                        isSyncing ? 'animate-spin' : ''
                      }`}
                    />
                    ดึงข้อมูลล่าสุด
                  </button>
                  {isAppsScriptConnected && (
                    <button
                      type="button"
                      disabled={isSyncing}
                      onClick={handleHeaderPush}
                      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
                    >
                      <FolderSync className="h-3.5 w-3.5 text-emerald-700" />
                      อัปเดตขึ้น Sheet
                    </button>
                  )}
                </div>
              </>
            ) : needsAuth || !accessToken ? (
              <div className="hidden items-center gap-2 sm:flex">
                <button
                  type="button"
                  onClick={() => setActiveView('sheets')}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 text-blue-700" />
                  ซิงค์ไม่ต้องล็อคอิน
                </button>
                <GoogleSignInButton
                  onClick={handleLogin}
                  disabled={isLoggingIn}
                  label={isLoggingIn ? 'Signing in...' : 'Sign in with Google'}
                />
              </div>
            ) : connection ? (
              <>
                <div className="flex items-center gap-1.5 sm:hidden">
                  <button
                    type="button"
                    disabled={isSyncing}
                    onClick={handleHeaderPull}
                    aria-label="ดึงข้อมูลล่าสุด"
                    className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white p-2 text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`h-4 w-4 text-blue-700 ${
                        isSyncing ? 'animate-spin' : ''
                      }`}
                    />
                  </button>
                  <button
                    type="button"
                    disabled={isSyncing}
                    onClick={handleHeaderPush}
                    aria-label="ซิงค์ขึ้น Sheet"
                    className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white p-2 text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    <FileSpreadsheet className="h-4 w-4 text-emerald-700" />
                  </button>
                </div>
                <div className="hidden items-center gap-2 sm:flex">
                  <button
                    type="button"
                    disabled={isSyncing}
                    onClick={handleHeaderPull}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 text-blue-700 ${
                        isSyncing ? 'animate-spin' : ''
                      }`}
                    />
                    ดึงข้อมูลล่าสุด
                  </button>
                  <button
                    type="button"
                    disabled={isSyncing}
                    onClick={handleHeaderPush}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700" />
                    ซิงค์ขึ้น Sheet
                  </button>
                </div>
              </>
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
            {connection && hasPendingSync && !isSyncing && (
              <div className="flex flex-col gap-2.5 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <span className="font-semibold">
                    มีข้อมูลที่แก้ไขไว้ในแอปและยังไม่ได้บันทึกลง Google Sheets
                  </span>
                  <span className="ml-1.5 text-amber-800">
                    {isPublicCsvConnected
                      ? '(โหมดลิงก์สาธารณะอ่านได้อย่างเดียว กรุณาใช้โหมด Apps Script หรือ OAuth)'
                      : connection.mode === 'oauth' && !accessToken
                        ? '(กรุณาเข้าสู่ระบบ Google เพื่อส่งข้อมูลขึ้น Sheet)'
                        : !connection.autoSyncOnEdit
                          ? '(ปิดการซิงค์อัตโนมัติไว้)'
                          : '(การซิงค์ครั้งล่าสุดไม่สำเร็จ — ระบบจะเก็บข้อมูลของคุณไว้ไม่ให้หาย)'}
                  </span>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {isPublicCsvConnected ? (
                    <button
                      type="button"
                      onClick={() => setActiveView('sheets')}
                      className="whitespace-nowrap rounded-md bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-800"
                    >
                      ตั้งค่าซิงค์ 2 ทาง
                    </button>
                  ) : connection.mode === 'oauth' && !accessToken ? (
                    <button
                      type="button"
                      disabled={isLoggingIn}
                      onClick={handleLogin}
                      className="whitespace-nowrap rounded-md bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-800 disabled:opacity-50"
                    >
                      {isLoggingIn
                        ? 'กำลังเข้าสู่ระบบ...'
                        : 'Sign in เพื่อบันทึกขึ้น Sheet'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        const updatedConn: SheetConnection = {
                          ...connection,
                          autoSyncOnEdit: true,
                        };
                        if (!connection.autoSyncOnEdit) {
                          setConnection(updatedConn);
                        }
                        void syncViaAppsScriptIfEnabled(
                          items,
                          'บันทึกรายการที่ค้างอยู่',
                          updatedConn
                        );
                      }}
                      className="whitespace-nowrap rounded-md bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-800"
                    >
                      บันทึกลง Sheet ตอนนี้
                    </button>
                  )}
                </div>
              </div>
            )}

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
                availableBrands={allBrands}
                availablePurchasers={allPurchasers}
                metricFilter={metricFilter}
                brandFilter={brandFilter}
                onBrandFilterChange={setBrandFilter}
                onClearMetricFilter={() => setMetricFilter('all')}
                onStatusChange={handleStatusChange}
                onOpenStatusUpdate={(item) => setStatusUpdateTargetId(item.id)}
                onPreviewImage={(src, alt) => setPreviewImage({ src, alt })}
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
              hasGoogleToken={canPushActiveSheet}
              isSyncing={isSyncing}
              customBrands={customBrands}
              customCategories={customCategories}
              customDesigners={customDesigners}
              customPurchasers={customPurchasers}
              customMarketing={customMarketing}
              onAddBrand={handleAddBrand}
              onAddCategory={handleAddCategory}
              onAddPerson={handleAddPerson}
              onRemoveBrand={handleRemoveBrand}
              onRemoveCategory={handleRemoveCategory}
              onRemovePerson={handleRemovePerson}
              onEditingModalChange={setIsUpdateModalOpen}
              onSaveItem={handleSaveFromUpdatePage}
              onRequestDeleteItem={handleRequestDeleteItem}
              onRequestPushToSheet={handleHeaderPush}
            />
          )}

          {activeView === 'roadmap' && (
            <NpdRoadmapView items={items} onSelectItem={openEditDrawer} />
          )}

          {activeView === 'board' && (
            <NpdBoardView
              items={items}
              onStatusChange={handleStatusChange}
              onOpenStatusUpdate={(item) => setStatusUpdateTargetId(item.id)}
              onPreviewImage={(src, alt) => setPreviewImage({ src, alt })}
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
              onRequestPullFromAppsScript={handleRequestPullFromAppsScript}
              onRequestPushToAppsScript={handleRequestPushToAppsScript}
              onRequestConnectPublicSheet={handleRequestConnectPublicSheet}
              onToggleAutoPull={handleToggleAutoPull}
              onRequestToggleAutoSync={handleRequestToggleAutoSync}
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
        availableBrands={allBrands}
        availableCategories={allCategories}
        availableDesigners={allDesigners}
        availablePurchasers={allPurchasers}
        availableMarketing={allMarketing}
        onAddBrand={handleAddBrand}
        onAddCategory={handleAddCategory}
        onAddPerson={handleAddPerson}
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

      {/* Status Update & Timeline Modal */}
      <NpdStatusUpdateModal
        item={statusUpdateItem}
        availableTeam={allTeamMembers}
        onClose={() => setStatusUpdateTargetId(null)}
        onSaveStatusUpdate={handleSaveStatusUpdate}
        onDeleteHistoryEntry={handleDeleteStatusHistoryEntry}
      />

      {/* Product Image Lightbox */}
      <ImageLightboxModal
        image={previewImage}
        onClose={() => setPreviewImage(null)}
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
