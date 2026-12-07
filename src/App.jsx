import React, { useState, useEffect, useRef } from 'react';
import {
  UtensilsCrossed, Armchair, QrCode, LayoutGrid, BarChart3, Settings,
  ExternalLink, ShoppingBag, CheckCircle2, AlertCircle,
  Building2, ShieldCheck, LogOut, RefreshCw, Zap, ClipboardList
} from 'lucide-react';
import QRCode from 'qrcode';
import LoginScreen from './components/LoginScreen';
import KdsTab from './components/KdsTab';
import SeatMapTab from './components/SeatMapTab';
import QrHubTab from './components/QrHubTab';
import MenuTab from './components/MenuTab';
import ScreensTab from './components/ScreensTab';
import AnalyticsTab from './components/AnalyticsTab';
import SettingsTab from './components/SettingsTab';
import TheatresTab from './components/TheatresTab';
import TheatreIntakeTab from './components/TheatreIntakeTab';
import AccessControlTab from './components/AccessControlTab';
import RechargeTab from './components/RechargeTab';
import RechargeMonitorTab from './components/RechargeMonitorTab';
import { loadRazorpayCheckoutScript, launchRazorpayCheckout } from './utils/razorpay';
import {
  DEFAULT_SEAT_STICKER_DESIGN,
  DEFAULT_COUNTER_STICKER_DESIGN
} from './utils/stickerCanvas';

const API_BASE = '/api';
const TOKEN_STORAGE_KEY = 'seatbae_dashboard_token';

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY) || '');
  const [currentUser, setCurrentUser] = useState(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(Boolean(localStorage.getItem(TOKEN_STORAGE_KEY)));

  const [activeTab, setActiveTab] = useState('kds');
  const [toast, setToast] = useState(null);
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  // Theatre scoping: 'ALL' (Super Admin global monitor) or numeric string ID
  const [activeTheatreId, setActiveTheatreId] = useState('ALL');
  const [qrTheatreId, setQrTheatreId] = useState('');
  const [qrScreens, setQrScreens] = useState([]);
  const [theatres, setTheatres] = useState([]);

  // KDS state
  const [orders, setOrders] = useState([]);
  const [selectedStatusFilter, setSelectedStatusFilter] = useState('ALL');
  const [selectedScreenFilter, setSelectedScreenFilter] = useState('ALL');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isRefreshingOrders, setIsRefreshingOrders] = useState(false);
  const prevOrderCountRef = useRef(0);

  // QR Generator state
  const defaultWebsiteUrl =
    typeof window !== 'undefined'
      ? `${window.location.protocol}//${window.location.hostname}:5173`
      : 'http://localhost:5173';
  const [qrType, setQrType] = useState('seat');
  const [selectedScreen, setSelectedScreen] = useState('Screen 1');
  const [selectedRow, setSelectedRow] = useState('A');
  const [selectedSeatNum, setSelectedSeatNum] = useState('1');
  const [seatsPerRow, setSeatsPerRow] = useState(15);
  const [selectedRowBatch, setSelectedRowBatch] = useState(['A', 'B', 'C', 'D', 'E', 'F']);
  const [singleQrPreview, setSingleQrPreview] = useState(null);
  const [batchQrStickers, setBatchQrStickers] = useState([]);
  const [qrHistory, setQrHistory] = useState([]);
  const [isGeneratingBatch, setIsGeneratingBatch] = useState(false);
  const [customerWebsiteUrl, setCustomerWebsiteUrl] = useState(defaultWebsiteUrl);
  const [seatStickerDesign, setSeatStickerDesign] = useState(() => {
    try {
      const saved = localStorage.getItem('seatbae_seat_sticker_design');
      return saved ? { ...DEFAULT_SEAT_STICKER_DESIGN, ...JSON.parse(saved) } : DEFAULT_SEAT_STICKER_DESIGN;
    } catch {
      return DEFAULT_SEAT_STICKER_DESIGN;
    }
  });
  const [counterStickerDesign, setCounterStickerDesign] = useState(() => {
    try {
      const saved = localStorage.getItem('seatbae_counter_sticker_design');
      return saved
        ? { ...DEFAULT_COUNTER_STICKER_DESIGN, ...JSON.parse(saved) }
        : DEFAULT_COUNTER_STICKER_DESIGN;
    } catch {
      return DEFAULT_COUNTER_STICKER_DESIGN;
    }
  });

  const activeStickerDesign = qrType === 'counter' ? counterStickerDesign : seatStickerDesign;
  const updateActiveStickerDesign = (updater) => {
    if (qrType === 'counter') {
      setCounterStickerDesign((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        try {
          localStorage.setItem('seatbae_counter_sticker_design', JSON.stringify(next));
        } catch {}
        return next;
      });
    } else {
      setSeatStickerDesign((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        try {
          localStorage.setItem('seatbae_seat_sticker_design', JSON.stringify(next));
        } catch {}
        return next;
      });
    }
  };
  const resetActiveStickerDesign = () => {
    updateActiveStickerDesign(
      qrType === 'counter' ? { ...DEFAULT_COUNTER_STICKER_DESIGN } : { ...DEFAULT_SEAT_STICKER_DESIGN }
    );
  };

  // Operational state
  const [menuItems, setMenuItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [screens, setScreens] = useState([]);
  const [analytics, setAnalytics] = useState({
    metrics: { total_revenue: 0, total_orders: 0, active_orders: 0, delivered_orders: 0 },
    topItems: [],
    screenBreakdown: []
  });
  const [theatreInfo, setTheatreInfo] = useState({
    id: 1,
    name: 'Seatbae Cinema Systems',
    tagline: 'Powered by Seatbae',
    location: 'Main Auditorium Complex',
    phone: '+91 9876543210',
    gst_rate: 0.0,
    delivery_charge: 0.0
  });

  // Access Control state
  const [usersList, setUsersList] = useState([]);
  const [rolesList, setRolesList] = useState([]);

  // Dynamic Settings & Recharge state
  const [platformSettings, setPlatformSettings] = useState({
    default_commission_percent: 5,
    warning_threshold_percent: 80,
    block_orders_on_expiry: true,
    require_active_plan: false,
    order_count_rule: 'PAID_NON_CANCELLED',
    custom_fee_name: '',
    custom_fee_amount: 0,
    razorpay_key_id: 'rzp_test_U84mk0LZSxL22Q',
    razorpay_key_secret: '5E5hUNC2At9qpiCC7ujlgtlS',
    razorpay_mode: 'TEST',
    razorpay_enabled: true
  });
  const [rechargePlans, setRechargePlans] = useState([]);
  const [rechargeData, setRechargeData] = useState({ statuses: [], summary: {} });
  const [rechargeHistory, setRechargeHistory] = useState([]);
  const [theatreIntakeRecords, setTheatreIntakeRecords] = useState([]);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3200);
  };

  const handleLogout = () => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken('');
    setCurrentUser(null);
    setOrders([]);
    setTheatres([]);
  };

  const authFetch = async (url, options = {}) => {
    const res = await fetch(url, {
      ...options,
      headers: {
        ...(options.headers || {}),
        Authorization: `Bearer ${token}`
      }
    });
    if (res.status === 401) {
      handleLogout();
    }
    return res;
  };

  const playChime = () => {
    if (!soundEnabled) return;
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, audioCtx.currentTime + 0.15);
      gain.gain.setValueAtTime(0.18, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.45);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.45);
    } catch {
      // Autoplay restriction prior to user gesture
    }
  };

  useEffect(() => {
    if (!token) {
      setIsCheckingAuth(false);
      return;
    }
    (async () => {
      try {
        const res = await fetch(`${API_BASE}/dashboard/me`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          initializeAuthenticatedUser(data.user);
        } else {
          handleLogout();
        }
      } catch {
        handleLogout();
      } finally {
        setIsCheckingAuth(false);
      }
    })();
  }, []);

  const initializeAuthenticatedUser = (user) => {
    setCurrentUser(user);
    const scope = user.is_super_admin ? 'ALL' : String(user.theatre_id);
    setActiveTheatreId(scope);
    setQrTheatreId(user.is_super_admin ? '' : String(user.theatre_id));

    const orderedTabs = user.is_super_admin
      ? ['kds', 'seat_map', 'qr', 'menu', 'theatres', 'theatre_intake', 'analytics', 'recharge_monitor', 'access_control', 'settings']
      : ['kds', 'seat_map', 'qr', 'menu', 'screens', 'analytics', 'recharge', 'access_control', 'settings'];
    const firstAllowed = orderedTabs.find((t) => user.is_super_admin || user.permissions?.includes(t));
    if (firstAllowed) setActiveTab(firstAllowed);
  };

  const handleLoginSuccess = (newToken, user) => {
    localStorage.setItem(TOKEN_STORAGE_KEY, newToken);
    setToken(newToken);
    initializeAuthenticatedUser(user);
  };

  const canAccess = (moduleKey) =>
    Boolean(currentUser?.is_super_admin || currentUser?.permissions?.includes(moduleKey));

  const resolvedSingleTheatreId = currentUser?.is_super_admin
    ? activeTheatreId !== 'ALL'
      ? activeTheatreId
      : theatres[0]?.id
      ? String(theatres[0].id)
      : ''
    : String(currentUser?.theatre_id || '');

  const effectiveQrTheatreId = currentUser?.is_super_admin
    ? qrTheatreId || (activeTheatreId !== 'ALL' ? activeTheatreId : theatres[0]?.id ? String(theatres[0].id) : '')
    : String(currentUser?.theatre_id || '');

  const qrTheatreObj =
    theatres.find((t) => String(t.id) === String(effectiveQrTheatreId)) ||
    (!currentUser?.is_super_admin ? theatreInfo : null);

  useEffect(() => {
    if (!currentUser || !token) return;

    setSelectedScreenFilter('ALL');
    prevOrderCountRef.current = 0;

    fetchTheatres();
    fetchCategories();
    if (canAccess('kds') || canAccess('seat_map')) fetchOrders();
    if (canAccess('screens') || canAccess('kds') || canAccess('seat_map') || canAccess('qr') || canAccess('theatres')) {
      fetchScreens();
    }
    if (canAccess('menu')) fetchMenuItems();
    if (canAccess('analytics') || canAccess('kds')) fetchAnalytics();
    fetchTheatreSettings();
    fetchPlatformConfig();
    if (canAccess('kds') || canAccess('seat_map') || canAccess('recharge') || canAccess('recharge_monitor') || canAccess('settings')) {
      fetchRechargeStatus();
    }
    if (canAccess('recharge') || canAccess('recharge_monitor')) {
      fetchRechargeHistory();
    }

    if (canAccess('access_control')) {
      fetchAccessData();
    }

    if (canAccess('qr')) {
      fetchQrHistory();
    }

    if (currentUser?.is_super_admin) {
      fetchTheatreIntake();
    }

    const kdsInterval = setInterval(() => {
      if (canAccess('kds') || canAccess('seat_map')) {
        fetchOrders(true);
        fetchRechargeStatus();
      }
    }, 5000);

    return () => clearInterval(kdsInterval);
  }, [currentUser?.id, activeTheatreId, token]);

  // Keep QR theatre synced if Super Admin switches global monitor to a specific theatre
  useEffect(() => {
    if (!currentUser) return;
    if (resolvedSingleTheatreId) {
      fetchTheatreSettings();
    }
  }, [currentUser?.id, resolvedSingleTheatreId, token]);

  useEffect(() => {
    if (!currentUser) return;
    if (currentUser.is_super_admin) {
      if (activeTheatreId !== 'ALL') {
        setQrTheatreId(activeTheatreId);
      } else if (!qrTheatreId && theatres[0]?.id) {
        setQrTheatreId(String(theatres[0].id));
      }
    } else if (currentUser.theatre_id) {
      setQrTheatreId(String(currentUser.theatre_id));
    }
  }, [currentUser?.id, activeTheatreId, theatres]);

  // Fetch screens strictly for the selected QR theatre
  useEffect(() => {
    if (!currentUser || !token || !effectiveQrTheatreId || !canAccess('qr')) return;
    fetchQrScreens(effectiveQrTheatreId);
    setBatchQrStickers([]);
  }, [currentUser?.id, effectiveQrTheatreId, token]);

  useEffect(() => {
    if (currentUser && effectiveQrTheatreId) {
      generateSingleQrPreview();
    } else {
      setSingleQrPreview(null);
    }
  }, [
    currentUser?.id,
    qrType,
    selectedScreen,
    selectedRow,
    selectedSeatNum,
    customerWebsiteUrl,
    effectiveQrTheatreId,
    qrTheatreObj?.name,
    qrScreens.length,
    activeStickerDesign.qrColor,
    activeStickerDesign.qrBgColor
  ]);

  const fetchTheatres = async () => {
    try {
      const res = await authFetch(`${API_BASE}/theatres`);
      if (res.ok) setTheatres(await res.json());
    } catch (err) {
      console.error(err);
    }
  };

  const fetchOrders = async (isBackground = false) => {
    if (!canAccess('kds') && !canAccess('seat_map')) return;
    if (!isBackground) setIsRefreshingOrders(true);
    try {
      const res = await authFetch(
        `${API_BASE}/orders?theatre_id=${encodeURIComponent(activeTheatreId)}`
      );
      if (res.ok) {
        const data = await res.json();
        if (isBackground && prevOrderCountRef.current > 0 && data.length > prevOrderCountRef.current) {
          playChime();
          showToast('New snack order received!');
        }
        prevOrderCountRef.current = data.length;
        setOrders(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      if (!isBackground) setIsRefreshingOrders(false);
    }
  };

  const fetchScreens = async () => {
    if (!canAccess('screens') && !canAccess('kds') && !canAccess('seat_map') && !canAccess('qr') && !canAccess('theatres')) {
      return;
    }
    try {
      const targetScope = currentUser?.is_super_admin ? activeTheatreId : String(currentUser.theatre_id);
      const res = await authFetch(
        `${API_BASE}/dashboard/screens?theatre_id=${encodeURIComponent(targetScope)}`
      );
      if (res.ok) {
        setScreens(await res.json());
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchQrScreens = async (tId) => {
    if (!tId) return;
    try {
      const res = await authFetch(`${API_BASE}/dashboard/screens?theatre_id=${encodeURIComponent(tId)}`);
      if (res.ok) {
        const data = await res.json();
        setQrScreens(data);
        if (data.length > 0 && !data.some((s) => s.name === selectedScreen)) {
          setSelectedScreen(data[0].name);
        } else if (data.length === 0) {
          setSelectedScreen('');
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await fetch(`${API_BASE}/categories`);
      if (res.ok) setCategories(await res.json());
    } catch (err) {
      console.error(err);
    }
  };

  const fetchMenuItems = async () => {
    if (!canAccess('menu')) return;
    try {
      const scope = currentUser?.is_super_admin ? activeTheatreId : String(currentUser.theatre_id);
      const res = await authFetch(`${API_BASE}/dashboard/menu?theatre_id=${encodeURIComponent(scope)}`);
      if (res.ok) setMenuItems(await res.json());
    } catch (err) {
      console.error(err);
    }
  };

  const fetchAnalytics = async () => {
    if (!canAccess('analytics') && !canAccess('kds')) return;
    try {
      const res = await authFetch(
        `${API_BASE}/stats/summary?theatre_id=${encodeURIComponent(activeTheatreId)}`
      );
      if (res.ok) setAnalytics(await res.json());
    } catch (err) {
      console.error(err);
    }
  };

  const fetchTheatreSettings = async () => {
    const targetId = currentUser?.is_super_admin
      ? activeTheatreId !== 'ALL'
        ? activeTheatreId
        : theatres[0]?.id
        ? String(theatres[0].id)
        : ''
      : String(currentUser?.theatre_id || '');
    if (!targetId) return;
    try {
      const res = await authFetch(
        `${API_BASE}/dashboard/theatre?id=${encodeURIComponent(targetId)}`
      );
      if (res.ok) setTheatreInfo(await res.json());
    } catch (err) {
      console.error(err);
    }
  };

  const fetchPlatformConfig = async () => {
    try {
      const res = await authFetch(`${API_BASE}/settings/platform`);
      if (res.ok) {
        const data = await res.json();
        if (data.settings) setPlatformSettings(data.settings);
        if (Array.isArray(data.plans)) setRechargePlans(data.plans);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchRechargeStatus = async () => {
    try {
      const scope = currentUser?.is_super_admin ? activeTheatreId : String(currentUser.theatre_id);
      const res = await authFetch(`${API_BASE}/recharges/status?theatre_id=${encodeURIComponent(scope)}`);
      if (res.ok) setRechargeData(await res.json());
    } catch (err) {
      console.error(err);
    }
  };

  const fetchRechargeHistory = async () => {
    if (!canAccess('recharge') && !canAccess('recharge_monitor')) return;
    try {
      const scope = currentUser?.is_super_admin ? activeTheatreId : String(currentUser.theatre_id);
      const res = await authFetch(`${API_BASE}/recharges/history?theatre_id=${encodeURIComponent(scope)}`);
      if (res.ok) setRechargeHistory(await res.json());
    } catch (err) {
      console.error(err);
    }
  };

  const handleSavePlatformSettings = async (form) => {
    try {
      const res = await authFetch(`${API_BASE}/settings/platform`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Failed to save platform rules', 'error');
        return false;
      }
      setPlatformSettings(data);
      fetchRechargeStatus();
      showToast('Platform recharge rules updated!');
      return true;
    } catch {
      showToast('Failed to save platform rules', 'error');
      return false;
    }
  };

  const handleSaveRechargePlan = async (payload, editId = null) => {
    try {
      const url = editId ? `${API_BASE}/recharge-plans/${editId}` : `${API_BASE}/recharge-plans`;
      const method = editId ? 'PUT' : 'POST';
      const res = await authFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Failed to save recharge plan', 'error');
        return false;
      }
      fetchPlatformConfig();
      showToast(editId ? 'Recharge plan updated!' : 'New recharge plan added!');
      return true;
    } catch {
      showToast('Failed to save recharge plan', 'error');
      return false;
    }
  };

  const handleDeleteRechargePlan = async (planId) => {
    if (!window.confirm('Delete this recharge plan? Past theatre recharge records will be preserved.')) {
      return;
    }
    try {
      const res = await authFetch(`${API_BASE}/recharge-plans/${planId}`, { method: 'DELETE' });
      if (res.ok) {
        fetchPlatformConfig();
        showToast('Recharge plan deleted');
      } else {
        const data = await res.json();
        showToast(data.error || 'Failed to delete plan', 'error');
      }
    } catch {
      showToast('Failed to delete plan', 'error');
    }
  };

  const handleProcessRecharge = async (payload) => {
    try {
      const res = await authFetch(`${API_BASE}/recharges/checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Failed to complete recharge', 'error');
        return false;
      }
      fetchRechargeStatus();
      fetchRechargeHistory();
      showToast(data.message || 'Theatre recharged successfully!');
      return true;
    } catch {
      showToast('Network error during recharge', 'error');
      return false;
    }
  };

  const fetchTheatreIntake = async () => {
    if (!currentUser?.is_super_admin) return;
    try {
      const res = await authFetch(`${API_BASE}/theatre-intake`);
      if (res.ok) setTheatreIntakeRecords(await res.json());
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveTheatreIntake = async (payload, editId = null) => {
    try {
      const url = editId ? `${API_BASE}/theatre-intake/${editId}` : `${API_BASE}/theatre-intake`;
      const method = editId ? 'PUT' : 'POST';
      const res = await authFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Failed to save theatre data form', 'error');
        return false;
      }
      await fetchTheatreIntake();
      if (data.provisionedTheatre) {
        await fetchTheatres();
        await fetchScreens();
        await fetchAccessData();
      }
      showToast(data.message || (editId ? 'Collected theatre data updated!' : 'Theatre data saved!'));
      return true;
    } catch {
      showToast('Failed to save theatre data form', 'error');
      return false;
    }
  };

  const handleProvisionTheatreIntake = async (recordId, payload) => {
    try {
      const res = await authFetch(`${API_BASE}/theatre-intake/${recordId}/provision`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Failed to create Theatre ID', 'error');
        return false;
      }
      await Promise.all([fetchTheatreIntake(), fetchTheatres(), fetchScreens(), fetchAccessData()]);
      showToast(data.message || 'Theatre ID provisioned!');
      return true;
    } catch {
      showToast('Failed to provision Theatre ID', 'error');
      return false;
    }
  };

  const handleDeleteTheatreIntake = async (recordId) => {
    if (!window.confirm('Delete this saved theatre data collection record from history?')) return;
    try {
      const res = await authFetch(`${API_BASE}/theatre-intake/${recordId}`, { method: 'DELETE' });
      if (res.ok) {
        fetchTheatreIntake();
        showToast('Theatre collection record deleted');
      } else {
        const data = await res.json();
        showToast(data.error || 'Failed to delete record', 'error');
      }
    } catch {
      showToast('Failed to delete record', 'error');
    }
  };

  const handleStartRazorpayRecharge = async (payload) => {
    const loaded = await loadRazorpayCheckoutScript();
    if (!loaded) {
      showToast('Could not load Razorpay Checkout SDK. Check your internet connection.', 'error');
      return false;
    }

    try {
      const orderRes = await authFetch(`${API_BASE}/recharges/razorpay/create-order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const orderData = await orderRes.json();
      if (!orderRes.ok) {
        showToast(orderData.error || 'Failed to initialize Razorpay order', 'error');
        return false;
      }

      return await new Promise((resolve) => {
        launchRazorpayCheckout({
          orderData,
          prefill: {
            name: currentUser?.full_name || 'Seatbae Partner',
            email: currentUser?.email || ''
          },
          description: `${orderData.plan_name} — ${orderData.theatre_name} (Limit: ₹${Math.round(
            orderData.order_limit_amount || 0
          ).toLocaleString('en-IN')})`,
          onSuccess: async (rzpResp) => {
            try {
              const verifyRes = await authFetch(`${API_BASE}/recharges/razorpay/verify`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  ...payload,
                  razorpay_order_id: rzpResp.razorpay_order_id,
                  razorpay_payment_id: rzpResp.razorpay_payment_id,
                  razorpay_signature: rzpResp.razorpay_signature
                })
              });
              const verifyData = await verifyRes.json();
              if (!verifyRes.ok) {
                showToast(verifyData.error || 'Payment signature verification failed', 'error');
                resolve(false);
                return;
              }
              fetchRechargeStatus();
              fetchRechargeHistory();
              showToast(verifyData.message || 'Payment verified & quota activated!');
              resolve(true);
            } catch {
              showToast('Network error verifying Razorpay payment', 'error');
              resolve(false);
            }
          },
          onFailure: (err) => {
            showToast(err?.description || 'Razorpay payment failed. Please try again.', 'error');
            resolve(false);
          },
          onDismiss: () => {
            showToast('Razorpay payment window closed', 'error');
            resolve(false);
          }
        });
      });
    } catch {
      showToast('Network error starting Razorpay Checkout', 'error');
      return false;
    }
  };

  const fetchQrHistory = async (overrideTheatreId = null) => {
    if (!canAccess('qr')) return;
    try {
      const scope = currentUser?.is_super_admin
        ? overrideTheatreId || activeTheatreId
        : String(currentUser.theatre_id);
      const res = await authFetch(`${API_BASE}/qr/history?theatre_id=${encodeURIComponent(scope)}`);
      if (res.ok) setQrHistory(await res.json());
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveSingleQrToHistory = async () => {
    if (!singleQrPreview || !effectiveQrTheatreId) return;
    try {
      const res = await authFetch(`${API_BASE}/qr/history`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          theatre_id: parseInt(effectiveQrTheatreId, 10),
          stickers: [
            {
              sticker_type: qrType === 'counter' ? 'COUNTER' : 'SEAT',
              screen_name: qrType === 'counter' ? 'Counter' : singleQrPreview.screen,
              row_label: qrType === 'counter' ? 'Lobby' : singleQrPreview.row,
              seat_number: qrType === 'counter' ? 'Standee' : singleQrPreview.seat,
              target_url: singleQrPreview.targetUrl,
              design_config: activeStickerDesign
            }
          ]
        })
      });
      if (res.ok) {
        fetchQrHistory();
        showToast('QR sticker saved to history!');
      } else {
        const d = await res.json();
        showToast(d.error || 'Failed to save QR sticker', 'error');
      }
    } catch {
      showToast('Failed to save QR sticker', 'error');
    }
  };

  const handleDeleteQrHistory = async (id) => {
    if (!window.confirm('Delete this QR sticker record from history?')) return;
    try {
      const res = await authFetch(`${API_BASE}/qr/history/${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchQrHistory();
        showToast('QR record deleted');
      }
    } catch {
      showToast('Failed to delete QR record', 'error');
    }
  };

  const fetchAccessData = async () => {
    try {
      const [uRes, rRes] = await Promise.all([
        authFetch(`${API_BASE}/access/users`),
        authFetch(`${API_BASE}/access/roles`)
      ]);
      if (uRes.ok) setUsersList(await uRes.json());
      if (rRes.ok) setRolesList(await rRes.json());
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateOrderStatus = async (orderId, newStatus, etaMinutes = null, notes = undefined) => {
    try {
      const res = await authFetch(`${API_BASE}/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: newStatus,
          ...(etaMinutes ? { estimated_delivery_minutes: etaMinutes } : {}),
          ...(notes !== undefined ? { notes } : {})
        })
      });
      if (res.ok) {
        playChime();
        fetchOrders(true);
        fetchAnalytics();
        fetchRechargeStatus();
        const msgMap = {
          ACCEPTED: 'Order accepted! Preparing in kitchen.',
          CANCELLED: 'Order rejected',
          ON_THE_WAY: 'Order dispatched to seat!',
          DELIVERED: 'Order marked delivered!'
        };
        showToast(msgMap[newStatus] || 'Order updated!');
      }
    } catch (err) {
      console.error(err);
      showToast('Failed to update order status', 'error');
    }
  };

  const generateSingleQrPreview = async () => {
    try {
      if (!effectiveQrTheatreId) return;
      if (qrType === 'seat' && !selectedScreen) {
        setSingleQrPreview(null);
        return;
      }
      const base = customerWebsiteUrl.replace(/\/+$/, '');
      const tId = effectiveQrTheatreId;
      const tName = qrTheatreObj?.name || 'Seatbae Cinema';
      const theatreQuery = `theatre_id=${encodeURIComponent(tId)}&theatre=${encodeURIComponent(tName)}`;

      const targetUrl =
        qrType === 'counter'
          ? `${base}/?mode=counter&${theatreQuery}`
          : `${base}/?screen=${encodeURIComponent(selectedScreen)}&row=${encodeURIComponent(
              `Row ${selectedRow}`
            )}&seat=${encodeURIComponent(`Seat ${selectedSeatNum}`)}&type=seat&${theatreQuery}`;

      const qrDataUrl = await QRCode.toDataURL(targetUrl, {
        errorCorrectionLevel: 'H',
        margin: 2,
        width: 380,
        color: {
          dark: activeStickerDesign.qrColor || '#000000',
          light: activeStickerDesign.qrBgColor || '#FFFFFF'
        }
      });

      setSingleQrPreview({
        targetUrl,
        qrDataUrl,
        theatreName: tName,
        screen: selectedScreen,
        row: `Row ${selectedRow}`,
        seat: `Seat ${selectedSeatNum}`,
        type: qrType
      });
    } catch (err) {
      console.error(err);
    }
  };

  const handleGenerateBatch = async () => {
    if (!effectiveQrTheatreId || !selectedScreen) {
      showToast('Select a theatre screen first', 'error');
      return;
    }
    setIsGeneratingBatch(true);
    try {
      const base = customerWebsiteUrl.replace(/\/+$/, '');
      const tId = effectiveQrTheatreId;
      const tName = qrTheatreObj?.name || 'Seatbae Cinema';
      const theatreQuery = `theatre_id=${encodeURIComponent(tId)}&theatre=${encodeURIComponent(tName)}`;

      const results = [];
      const sortedRows = [...selectedRowBatch].sort();
      for (const r of sortedRows) {
        for (let s = 1; s <= seatsPerRow; s++) {
          const rowLabel = `Row ${r}`;
          const seatLabel = `Seat ${s}`;
          const targetUrl = `${base}/?screen=${encodeURIComponent(
            selectedScreen
          )}&row=${encodeURIComponent(rowLabel)}&seat=${encodeURIComponent(
            seatLabel
          )}&type=seat&${theatreQuery}`;

          const qrDataUrl = await QRCode.toDataURL(targetUrl, {
            errorCorrectionLevel: 'M',
            margin: 1,
            width: 240,
            color: {
              dark: seatStickerDesign.qrColor || '#000000',
              light: seatStickerDesign.qrBgColor || '#FFFFFF'
            }
          });

          results.push({
            theatreName: tName,
            screen: selectedScreen,
            row: rowLabel,
            seat: seatLabel,
            targetUrl,
            qrDataUrl,
            designConfig: seatStickerDesign
          });
        }
      }
      setBatchQrStickers(results);
      // Persist batch stickers in QR history
      await authFetch(`${API_BASE}/qr/history`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          theatre_id: parseInt(effectiveQrTheatreId, 10),
          stickers: results.map((stk) => ({
            sticker_type: 'SEAT',
            screen_name: stk.screen,
            row_label: stk.row,
            seat_number: stk.seat,
            target_url: stk.targetUrl,
            design_config: seatStickerDesign
          }))
        })
      });
      fetchQrHistory();
      showToast(`Generated & saved ${results.length} QR stickers for ${tName}`);
    } catch (err) {
      console.error(err);
      showToast('Failed to generate QR batch', 'error');
    } finally {
      setIsGeneratingBatch(false);
    }
  };

  // Menu handlers
  const handleToggleItemStock = async (item) => {
    try {
      const res = await authFetch(`${API_BASE}/menu/${item.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_available: !item.is_available })
      });
      if (res.ok) {
        fetchMenuItems();
        showToast(`${item.name} marked ${!item.is_available ? 'In Stock' : 'Sold Out'}`);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveMenuItem = async (formState, existingId) => {
    try {
      const payload = {
        ...formState,
        theatre_id: parseInt(formState.theatre_id || resolvedSingleTheatreId, 10),
        price: parseFloat(formState.price),
        discount_price: formState.discount_price ? parseFloat(formState.discount_price) : null
      };
      const url = existingId ? `${API_BASE}/menu/${existingId}` : `${API_BASE}/menu`;
      const method = existingId ? 'PUT' : 'POST';

      const res = await authFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        fetchMenuItems();
        showToast(existingId ? 'Menu item updated!' : 'Menu item added!');
        return true;
      }
    } catch (err) {
      console.error(err);
      showToast('Failed to save menu item', 'error');
    }
    return false;
  };

  const handleDeleteMenuItem = async (id) => {
    if (!window.confirm('Delete this snack item from the menu?')) return;
    try {
      const res = await authFetch(`${API_BASE}/menu/${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchMenuItems();
        showToast('Menu item deleted');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Screens create / update / delete handlers
  const handleSaveScreen = async (screenPayload, existingId) => {
    try {
      const url = existingId ? `${API_BASE}/screens/${existingId}` : `${API_BASE}/screens`;
      const method = existingId ? 'PUT' : 'POST';
      const res = await authFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...screenPayload,
          theatre_id: parseInt(screenPayload.theatre_id || resolvedSingleTheatreId, 10)
        })
      });
      if (res.ok) {
        fetchScreens();
        fetchTheatres();
        if (effectiveQrTheatreId) fetchQrScreens(effectiveQrTheatreId);
        showToast(existingId ? 'Screen updated!' : 'New screen added!');
        return true;
      }
      const data = await res.json();
      showToast(data.error || 'Failed to save screen', 'error');
    } catch {
      showToast('Failed to save screen', 'error');
    }
    return false;
  };

  const handleDeleteScreen = async (id) => {
    if (!window.confirm('Delete this screen?')) return;
    try {
      const res = await authFetch(`${API_BASE}/screens/${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchScreens();
        fetchTheatres();
        if (effectiveQrTheatreId) fetchQrScreens(effectiveQrTheatreId);
        showToast('Screen deleted');
      }
    } catch {
      showToast('Failed to delete screen', 'error');
    }
  };

  // Theatre settings / update handler
  const handleUpdateTheatre = async (payload) => {
    try {
      const res = await authFetch(`${API_BASE}/theatre`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Failed to save theatre settings', 'error');
        return false;
      }
      fetchTheatres();
      fetchTheatreSettings();
      showToast('Theatre profile saved!');
      return true;
    } catch {
      showToast('Failed to save settings', 'error');
      return false;
    }
  };

  const handleSaveSettings = async (e, formattedPhone) => {
    e.preventDefault();
    await handleUpdateTheatre({
      ...theatreInfo,
      ...(formattedPhone ? { phone: formattedPhone } : {}),
      id: parseInt(resolvedSingleTheatreId, 10)
    });
  };

  const handleCreateTheatre = async (form) => {
    try {
      const res = await authFetch(`${API_BASE}/theatres`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Failed to create theatre', 'error');
        return false;
      }
      await fetchTheatres();
      await fetchScreens();
      showToast(`Theatre "${data.name}" onboarded!`);
      return true;
    } catch {
      showToast('Failed to create theatre', 'error');
      return false;
    }
  };

  const handleDeleteTheatre = async (id) => {
    if (!window.confirm('Delete this theatre and its screens/menu?')) return;
    try {
      const res = await authFetch(`${API_BASE}/theatres/${id}`, { method: 'DELETE' });
      if (res.ok) {
        if (String(activeTheatreId) === String(id)) setActiveTheatreId('ALL');
        fetchTheatres();
        fetchScreens();
        showToast('Theatre deleted');
      }
    } catch {
      showToast('Failed to delete theatre', 'error');
    }
  };

  // Access Control handlers
  const handleSaveUser = async (form, existingId) => {
    try {
      const url = existingId ? `${API_BASE}/access/users/${existingId}` : `${API_BASE}/access/users`;
      const method = existingId ? 'PUT' : 'POST';
      const res = await authFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          role_id: parseInt(form.role_id, 10),
          theatre_id: form.theatre_id ? parseInt(form.theatre_id, 10) : null
        })
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Failed to save user', 'error');
        return false;
      }
      fetchAccessData();
      showToast(existingId ? 'User updated!' : 'User created!');
      return true;
    } catch {
      showToast('Failed to save user', 'error');
      return false;
    }
  };

  const handleToggleUserStatus = async (user) => {
    try {
      const res = await authFetch(`${API_BASE}/access/users/${user.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: !user.is_active })
      });
      if (res.ok) {
        fetchAccessData();
        showToast(`${user.full_name} ${!user.is_active ? 'activated' : 'disabled'}`);
      }
    } catch {
      showToast('Failed to update status', 'error');
    }
  };

  const handleDeleteUser = async (id) => {
    if (!window.confirm('Delete this user account permanently?')) return;
    try {
      const res = await authFetch(`${API_BASE}/access/users/${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchAccessData();
        showToast('User removed');
      }
    } catch {
      showToast('Failed to delete user', 'error');
    }
  };

  const handleSaveRole = async (form, existingId) => {
    try {
      const url = existingId ? `${API_BASE}/access/roles/${existingId}` : `${API_BASE}/access/roles`;
      const method = existingId ? 'PUT' : 'POST';
      const res = await authFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Failed to save role', 'error');
        return false;
      }
      fetchAccessData();
      showToast(existingId ? 'Role permissions updated!' : 'Custom role created!');
      return true;
    } catch {
      showToast('Failed to save role', 'error');
      return false;
    }
  };

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900 flex items-center justify-center">
        <RefreshCw className="w-7 h-7 animate-spin text-[#E50914]" />
      </div>
    );
  }

  if (!currentUser) {
    return <LoginScreen onLoginSuccess={handleLoginSuccess} />;
  }

  const activeOrderBadge = orders.filter((o) =>
    ['PLACED', 'ACCEPTED', 'PREPARING', 'ON_THE_WAY'].includes(o.order_status)
  ).length;

  const rechargeAlertBadge = (rechargeData?.statuses || []).filter(
    (s) => s.status === 'EXPIRED' || s.status === 'EXPIRING_SOON'
  ).length;

  const pendingIntakeBadge = theatreIntakeRecords.filter((r) => r.status !== 'ONBOARDED').length;

  // Streamlined navigation: Super Admin gets Settings + Theatres Recharge alongside management tabs;
  // Theatre Users see only their exact assigned modules.
  const allNavItems = currentUser.is_super_admin
    ? [
        { id: 'kds', label: 'Live KDS Orders', icon: UtensilsCrossed, badge: activeOrderBadge },
        { id: 'seat_map', label: 'Live Seat Map', icon: Armchair, badge: activeOrderBadge },
        { id: 'qr', label: 'QR Stickers Hub', icon: QrCode },
        { id: 'menu', label: 'Menu & Pricing', icon: ShoppingBag },
        { id: 'theatres', label: 'Theatres & Screens', icon: Building2 },
        { id: 'theatre_intake', label: 'Theatre Data Form', icon: ClipboardList, badge: pendingIntakeBadge },
        { id: 'analytics', label: 'Sales & Analytics', icon: BarChart3 },
        { id: 'recharge_monitor', label: 'Recharge Monitor', icon: Zap, badge: rechargeAlertBadge },
        { id: 'access_control', label: 'Access Control', icon: ShieldCheck },
        { id: 'settings', label: 'Settings', icon: Settings }
      ]
    : [
        { id: 'kds', label: 'Live KDS Orders', icon: UtensilsCrossed, badge: activeOrderBadge },
        { id: 'seat_map', label: 'Live Seat Map', icon: Armchair, badge: activeOrderBadge },
        { id: 'qr', label: 'QR Stickers Hub', icon: QrCode },
        { id: 'menu', label: 'Menu & Pricing', icon: ShoppingBag },
        { id: 'screens', label: 'Screens & Halls', icon: LayoutGrid },
        { id: 'analytics', label: 'Sales & Analytics', icon: BarChart3 },
        { id: 'recharge', label: 'Recharge & Plan', icon: Zap, badge: rechargeAlertBadge },
        { id: 'access_control', label: 'Access Control', icon: ShieldCheck },
        { id: 'settings', label: 'Settings', icon: Settings }
      ];

  const permittedNavItems = allNavItems.filter(
    (item) => currentUser.is_super_admin || currentUser.permissions?.includes(item.id)
  );

  const isGlobalMonitor = currentUser.is_super_admin && activeTheatreId === 'ALL';
  const activeMonitorTheatre = theatres.find((t) => String(t.id) === String(activeTheatreId));
  // Super Admin header ALWAYS displays "Seatbae Super Admin" (never duplicated with a theatre name);
  // Theatre Users see their exact assigned theatre name.
  const headerTheatreTitle = currentUser.is_super_admin
    ? 'Seatbae Super Admin'
    : currentUser.theatre_name || theatreInfo.name || 'Seatbae Theatre';

  const customerTestUrl =
    currentUser.is_super_admin && isGlobalMonitor
      ? customerWebsiteUrl
      : `${customerWebsiteUrl.replace(/\/+$/, '')}/?theatre_id=${encodeURIComponent(
          currentUser.is_super_admin ? activeTheatreId : currentUser.theatre_id
        )}&theatre=${encodeURIComponent(
          (currentUser.is_super_admin ? activeMonitorTheatre?.name : currentUser.theatre_name || theatreInfo.name) || ''
        )}&mode=counter`;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {toast && (
        <div className="no-print fixed bottom-5 right-5 z-50 px-4 py-3 rounded-2xl bg-white border border-slate-200 shadow-xl flex items-center gap-2.5 text-xs font-bold">
          {toast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-[#E50914] shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          )}
          <span className="text-slate-900">{toast.message}</span>
        </div>
      )}

      {/* Top Navbar (Clean White with Visible Logo & Non-Overlapping Mobile Layout) */}
      <header className="no-print bg-white border-b border-slate-200 px-3.5 sm:px-6 py-2.5 sm:py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3 sticky top-0 z-40 shadow-xs">
        <div className="flex items-center justify-between gap-2.5 min-w-0 w-full sm:w-auto">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="p-0.5 rounded-full bg-white border border-slate-200 shadow-sm shrink-0">
              <img src="/seatbae-logo.svg" alt="Seatbae" className="w-9 h-9 sm:w-10 sm:h-10 rounded-full" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-sm sm:text-lg font-black text-slate-900 tracking-tight font-heading truncate">
                  {headerTheatreTitle}
                </h1>
                <span className="inline-flex text-[9px] sm:text-[10px] bg-red-50 text-[#E50914] border border-red-200 px-2 sm:px-2.5 py-0.5 rounded-full font-extrabold uppercase tracking-wider shrink-0">
                  {currentUser.role_name}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 truncate">
                Signed in as <strong className="text-slate-800">{currentUser.full_name}</strong>
              </p>
            </div>
          </div>

          {/* Mobile quick actions when no theatre switcher or keep Row 2 unified cleanly */}
        </div>

        <div className="flex items-center justify-end gap-2 w-full sm:w-auto shrink-0">
          {currentUser.is_super_admin && (
            <div className="flex-1 sm:flex-initial min-w-0 flex items-center gap-1.5 bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-2 sm:py-1.5">
              <Building2 className="w-3.5 h-3.5 text-[#E50914] shrink-0" />
              <select
                value={activeTheatreId}
                onChange={(e) => setActiveTheatreId(e.target.value)}
                className="w-full sm:w-auto bg-transparent text-xs font-extrabold text-slate-900 outline-none cursor-pointer sm:max-w-[175px] truncate"
                title="Monitor specific theatre or all theatres"
              >
                <option value="ALL">All Theatres (Monitor)</option>
                {theatres.map((t) => (
                  <option key={t.id} value={String(t.id)}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <a
            href={customerTestUrl}
            target="_blank"
            rel="noreferrer"
            className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 border border-slate-300 text-xs font-bold flex items-center gap-1.5 transition-colors shrink-0"
            title="Open Customer App"
          >
            <span className="hidden md:inline">Customer App</span>
            <ExternalLink className="w-3.5 h-3.5 text-[#E50914]" />
          </a>

          <button
            type="button"
            onClick={() => setShowLogoutModal(true)}
            className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-red-50 border border-slate-300 hover:border-red-300 text-slate-700 hover:text-[#E50914] text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
            title="Sign Out"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </header>

      {/* Main Layout */}
      <div className="flex-1 flex flex-col md:flex-row">
        {/* Sticky White Sidebar */}
        <aside className="no-print w-full md:w-64 shrink-0 bg-white border-b md:border-b-0 md:border-r border-slate-200 p-3 md:p-4 flex md:flex-col justify-between md:sticky md:top-[69px] md:h-[calc(100vh-69px)] md:overflow-y-auto">
          <nav className="flex md:flex-col gap-1.5 overflow-x-auto no-scrollbar w-full">
            {permittedNavItems.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center justify-between gap-2.5 px-3.5 py-2.5 md:py-3 rounded-xl text-xs font-extrabold whitespace-nowrap transition-all cursor-pointer shrink-0 md:w-full ${
                    isActive
                      ? 'bg-[#E50914] text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{tab.label}</span>
                  </div>
                  {tab.badge > 0 && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                        isActive ? 'bg-white text-[#E50914]' : 'bg-[#E50914] text-white'
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="hidden md:block pt-5 mt-5 border-t border-slate-200 text-[11px] text-slate-500 space-y-1">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="font-bold text-slate-800 truncate">
                {currentUser.is_super_admin
                  ? isGlobalMonitor
                    ? 'All Theatres Monitor'
                    : `Filter: ${activeMonitorTheatre?.name || 'Theatre'}`
                  : headerTheatreTitle}
              </span>
            </div>
            <p className="pl-4">RBAC & Live Sync Active</p>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 bg-slate-50 min-w-0">
          {activeTab === 'kds' && canAccess('kds') && (
            <KdsTab
              orders={orders}
              screens={screens}
              analytics={analytics}
              theatres={theatres}
              isSuperAdmin={currentUser.is_super_admin}
              activeTheatreId={activeTheatreId}
              onChangeTheatreFilter={(id) => setActiveTheatreId(id)}
              selectedStatusFilter={selectedStatusFilter}
              setSelectedStatusFilter={setSelectedStatusFilter}
              selectedScreenFilter={selectedScreenFilter}
              setSelectedScreenFilter={setSelectedScreenFilter}
              isRefreshingOrders={isRefreshingOrders}
              onRefresh={() => fetchOrders()}
              onUpdateStatus={handleUpdateOrderStatus}
              rechargeStatuses={rechargeData?.statuses || []}
              canAccessRecharge={canAccess('recharge') || canAccess('recharge_monitor')}
              onGoToRecharge={() =>
                setActiveTab(currentUser.is_super_admin ? 'recharge_monitor' : 'recharge')
              }
            />
          )}

          {activeTab === 'seat_map' && canAccess('seat_map') && (
            <SeatMapTab
              orders={orders}
              screens={screens}
              theatres={theatres}
              currentUser={currentUser}
              isSuperAdmin={currentUser.is_super_admin}
              activeTheatreId={activeTheatreId}
              onChangeTheatreFilter={(id) => setActiveTheatreId(id)}
              isRefreshingOrders={isRefreshingOrders}
              onRefresh={() => fetchOrders()}
              onUpdateStatus={handleUpdateOrderStatus}
            />
          )}

          {activeTab === 'qr' && canAccess('qr') && (
            <QrHubTab
              theatreInfo={qrTheatreObj || theatreInfo}
              theatres={theatres}
              isSuperAdmin={currentUser.is_super_admin}
              activeTheatreId={activeTheatreId}
              onChangeTheatreFilter={(id) => setActiveTheatreId(id)}
              selectedQrTheatreId={effectiveQrTheatreId}
              onSelectQrTheatreId={(id) => setQrTheatreId(id)}
              screens={qrScreens}
              qrType={qrType}
              setQrType={setQrType}
              customerWebsiteUrl={customerWebsiteUrl}
              setCustomerWebsiteUrl={setCustomerWebsiteUrl}
              selectedScreen={selectedScreen}
              setSelectedScreen={setSelectedScreen}
              selectedRow={selectedRow}
              setSelectedRow={setSelectedRow}
              selectedSeatNum={selectedSeatNum}
              setSelectedSeatNum={setSelectedSeatNum}
              seatsPerRow={seatsPerRow}
              setSeatsPerRow={setSeatsPerRow}
              selectedRowBatch={selectedRowBatch}
              setSelectedRowBatch={setSelectedRowBatch}
              singleQrPreview={singleQrPreview}
              batchQrStickers={batchQrStickers}
              isGeneratingBatch={isGeneratingBatch}
              onGenerateBatch={handleGenerateBatch}
              onSaveSingleQrToHistory={handleSaveSingleQrToHistory}
              qrHistory={qrHistory}
              onRefreshQrHistory={fetchQrHistory}
              onDeleteQrHistory={handleDeleteQrHistory}
              onPrintStickers={() => window.print()}
              stickerDesign={activeStickerDesign}
              onUpdateStickerDesign={updateActiveStickerDesign}
              onResetStickerDesign={resetActiveStickerDesign}
            />
          )}

          {activeTab === 'menu' && canAccess('menu') && (
            <MenuTab
              menuItems={menuItems}
              categories={categories}
              theatres={theatres}
              isSuperAdmin={currentUser.is_super_admin}
              activeTheatreId={activeTheatreId}
              onChangeTheatreFilter={(id) => setActiveTheatreId(id)}
              onToggleStock={handleToggleItemStock}
              onSaveItem={handleSaveMenuItem}
              onDeleteItem={handleDeleteMenuItem}
            />
          )}

          {activeTab === 'screens' && canAccess('screens') && (
            <ScreensTab
              screens={screens}
              theatres={theatres}
              isSuperAdmin={currentUser.is_super_admin}
              activeTheatreId={activeTheatreId}
              onChangeTheatreFilter={(id) => setActiveTheatreId(id)}
              onSaveScreen={handleSaveScreen}
              onDeleteScreen={handleDeleteScreen}
              onSelectScreenForQr={(sc) => {
                if (sc.theatre_id) setQrTheatreId(String(sc.theatre_id));
                setSelectedScreen(sc.name);
                setActiveTab('qr');
              }}
            />
          )}

          {activeTab === 'theatres' && canAccess('theatres') && (
            <TheatresTab
              theatres={theatres}
              screens={screens}
              activeTheatreId={activeTheatreId}
              onChangeTheatreFilter={(id) => setActiveTheatreId(id)}
              onSelectTheatre={(id) => {
                setActiveTheatreId(id);
                setActiveTab('kds');
                showToast('Switched active theatre monitor');
              }}
              onCreateTheatre={handleCreateTheatre}
              onUpdateTheatre={handleUpdateTheatre}
              onDeleteTheatre={handleDeleteTheatre}
              onSaveScreen={handleSaveScreen}
              onDeleteScreen={handleDeleteScreen}
              onSelectScreenForQr={(sc) => {
                if (sc.theatre_id) setQrTheatreId(String(sc.theatre_id));
                setSelectedScreen(sc.name);
                setActiveTab('qr');
              }}
            />
          )}

          {activeTab === 'analytics' && canAccess('analytics') && (
            <AnalyticsTab
              analytics={analytics}
              theatres={theatres}
              isSuperAdmin={currentUser.is_super_admin}
              activeTheatreId={activeTheatreId}
              onChangeTheatreFilter={(id) => setActiveTheatreId(id)}
              onRefresh={() => fetchAnalytics()}
            />
          )}

          {activeTab === 'theatre_intake' && currentUser.is_super_admin && (
            <TheatreIntakeTab
              records={theatreIntakeRecords}
              rechargePlans={rechargePlans}
              onSaveIntake={handleSaveTheatreIntake}
              onProvisionIntake={handleProvisionTheatreIntake}
              onDeleteIntake={handleDeleteTheatreIntake}
              onOpenTheatresTab={() => setActiveTab('theatres')}
            />
          )}

          {activeTab === 'recharge_monitor' && currentUser.is_super_admin && (
            <RechargeMonitorTab
              theatres={theatres}
              activeTheatreId={activeTheatreId}
              onChangeTheatreFilter={(id) => setActiveTheatreId(id)}
              plans={rechargePlans}
              platformSettings={platformSettings}
              rechargeData={rechargeData}
              rechargeHistory={rechargeHistory}
              onProcessRecharge={handleProcessRecharge}
              onRazorpayRecharge={handleStartRazorpayRecharge}
              onGoToSettings={() => setActiveTab('settings')}
            />
          )}

          {activeTab === 'recharge' && !currentUser.is_super_admin && canAccess('recharge') && (
            <RechargeTab
              currentUser={currentUser}
              plans={rechargePlans}
              platformSettings={platformSettings}
              rechargeData={rechargeData}
              rechargeHistory={rechargeHistory}
              onRazorpayRecharge={handleStartRazorpayRecharge}
            />
          )}

          {activeTab === 'access_control' && canAccess('access_control') && (
            <AccessControlTab
              currentUser={currentUser}
              users={usersList}
              roles={rolesList}
              theatres={theatres}
              onSaveUser={handleSaveUser}
              onToggleUserStatus={handleToggleUserStatus}
              onDeleteUser={handleDeleteUser}
              onSaveRole={handleSaveRole}
            />
          )}

          {activeTab === 'settings' && canAccess('settings') && (
            <SettingsTab
              currentUser={currentUser}
              theatres={theatres}
              activeTheatreId={activeTheatreId}
              onChangeTheatreFilter={(id) => setActiveTheatreId(id)}
              theatreInfo={theatreInfo}
              setTheatreInfo={setTheatreInfo}
              onSaveSettings={handleSaveSettings}
              platformSettings={platformSettings}
              rechargePlans={rechargePlans}
              onSavePlatformSettings={handleSavePlatformSettings}
              onSaveRechargePlan={handleSaveRechargePlan}
              onDeleteRechargePlan={handleDeleteRechargePlan}
            />
          )}
        </main>
      </div>

      {/* Logout Confirmation Modal */}
      {showLogoutModal && (
        <div
          className="no-print fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowLogoutModal(false)}
        >
          <div
            className="w-full max-w-sm bg-white border border-slate-200 rounded-3xl p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center text-[#E50914] shrink-0">
                <LogOut className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900 font-heading">
                  Confirm Logout
                </h3>
                <p className="text-xs text-slate-500">
                  Signed in as <strong className="text-slate-800">{currentUser.full_name}</strong>
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to sign out of the Seatbae Operations Dashboard?
            </p>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setShowLogoutModal(false)}
                className="py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-xs font-extrabold text-slate-800 cursor-pointer transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowLogoutModal(false);
                  handleLogout();
                }}
                className="py-2.5 rounded-xl bg-[#E50914] hover:bg-red-700 text-xs font-black text-white shadow-sm cursor-pointer transition-all"
              >
                Yes, Log Out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
