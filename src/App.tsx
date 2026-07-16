/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { 
  DatabaseSchema, 
  User, 
  UserRole, 
  Asset, 
  Customer, 
  Vendor, 
  RentalBooking, 
  Invoice, 
  Quotation, 
  DeliveryChallan, 
  ReturnableDC, 
  ServiceComplaint 
} from "./types";

// Views
import DashboardView from "./components/DashboardView";
import InventoryModule from "./components/InventoryModule";
import CustomerManager from "./components/CustomerManager";
import VendorManager from "./components/VendorManager";
import RentalManager from "./components/RentalManager";
import InvoiceAndQuotation from "./components/InvoiceAndQuotation";
import DocumentManager from "./components/DocumentManager";
import ServiceLab from "./components/ServiceLab";
import MasterSettings from "./components/MasterSettings";
import PrintLayouts from "./components/PrintLayouts";
import AssetReport from "./components/AssetReport";
import DailyFollowUpManager from "./components/DailyFollowUpManager";

// Icons
import { 
  LayoutDashboard, 
  Laptop, 
  Users, 
  Truck, 
  FileText, 
  Wrench, 
  Settings, 
  Lock, 
  UserCheck, 
  LogOut, 
  Printer, 
  DollarSign, 
  Plus, 
  Sliders,
  ChevronRight,
  ShieldCheck,
  Building2,
  Moon,
  Sun,
  Package,
  FileSpreadsheet,
  RefreshCw,
  ClipboardList,
  Receipt,
  CalendarCheck,
  Trash2,
  PlusCircle
} from "lucide-react";

export default function App() {
  const [db, setDb] = React.useState<DatabaseSchema | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [currentUser, setCurrentUser] = React.useState<User | null>(null);
  const [token, setToken] = React.useState<string | null>(null);

  // Authentication Fields
  const [username, setUsername] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [loginError, setLoginError] = React.useState("");

  // Navigation tab
  const [activeTab, setActiveTab] = React.useState<string>(() => {
    return localStorage.getItem("sp_active_tab") || "dashboard";
  });
  const [dashboardSubTab, setDashboardSubTab] = React.useState<"metrics" | "inventory">("metrics");

  React.useEffect(() => {
    if (activeTab === "inventory_dashboard") {
      setActiveTab("dashboard");
      setDashboardSubTab("inventory");
    } else {
      localStorage.setItem("sp_active_tab", activeTab);
    }
  }, [activeTab]);

  // Print Preview layout state
  const [printDoc, setPrintDoc] = React.useState<{ type: "invoice" | "quotation" | "dc" | "rdc"; data: any } | null>(null);

  // Row markers state for color highlighting (Yellow / Green)
  const [rowMarkers, setRowMarkers] = React.useState<Record<string, "yellow" | "green">>(() => {
    try {
      const saved = localStorage.getItem("rented_asset_markers_v2");
      return saved ? JSON.parse(saved) : {};
    } catch (err) {
      return {};
    }
  });

  React.useEffect(() => {
    try {
      localStorage.setItem("rented_asset_markers_v2", JSON.stringify(rowMarkers));
    } catch (err) {
      console.error(err);
    }
  }, [rowMarkers]);

  // Theme support
  const [darkMode, setDarkMode] = React.useState(false);
  const [isPurchaseOpenGlobal, setIsPurchaseOpenGlobal] = React.useState(false);
  const [isQuotationOpenGlobal, setIsQuotationOpenGlobal] = React.useState(false);
  const [pendingDCFromQuotation, setPendingDCFromQuotation] = React.useState<any | null>(null);

  React.useEffect(() => {
    // Check if user is cached in local storage
    const cachedUser = localStorage.getItem("sp_user");
    const cachedToken = localStorage.getItem("sp_token");
    if (cachedUser && cachedToken) {
      setCurrentUser(JSON.parse(cachedUser));
      setToken(cachedToken);
    } else {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    if (token) {
      fetchDB();
    }
  }, [token]);

  React.useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [darkMode]);

  const fetchDB = async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const [settings, users, customers, vendors, assets, rentals, quotations, invoices, dcs, rdcs, replacements, complaints, inventory, purchases, logs, dailyFollowUps] = await Promise.all([
        fetch("/api/settings").then(r => r.json()),
        fetch("/api/users").then(r => r.json()),
        fetch("/api/customers").then(r => r.json()),
        fetch("/api/vendors").then(r => r.json()),
        fetch("/api/assets").then(r => r.json()),
        fetch("/api/rentals").then(r => r.json()),
        fetch("/api/quotations").then(r => r.json()),
        fetch("/api/invoices").then(r => r.json()),
        fetch("/api/dcs").then(r => r.json()),
        fetch("/api/rdcs").then(r => r.json()),
        fetch("/api/replacements").then(r => r.json()),
        fetch("/api/complaints").then(r => r.json()),
        fetch("/api/inventory").then(r => r.json()),
        fetch("/api/purchases").then(r => r.json()),
        fetch("/api/logs").then(r => r.json()),
        fetch("/api/dailyFollowUps").then(r => r.json())
      ]);

      setDb({
        settings,
        users,
        customers,
        vendors,
        assets,
        rentals,
        quotations,
        invoices,
        dcs,
        rdcs,
        replacements,
        complaints,
        inventory,
        purchaseOrders: purchases,
        logs,
        dailyFollowUps
      });
      if (!silent) setLoading(false);
    } catch (err) {
      console.error("Failed to load database state from REST API", err);
      if (!silent) setLoading(false);
    }
  };

  // Auth Submit
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem("sp_user", JSON.stringify(data.user));
        localStorage.setItem("sp_token", data.token);
        setCurrentUser(data.user);
        setToken(data.token);
      } else {
        setLoginError(data.error || "Login parameters mismatch.");
      }
    } catch (err) {
      setLoginError("Server communication breakdown. Try again.");
    }
  };

  // Log Out
  const handleLogout = () => {
    localStorage.removeItem("sp_user");
    localStorage.removeItem("sp_token");
    setCurrentUser(null);
    setToken(null);
    setDb(null);
    setActiveTab("dashboard");
  };

  // Master Settings updates API
  const handleUpdateSettings = async (settings: any, pass: string) => {
    const res = await fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ settings, password: pass })
    });
    if (res.ok) {
      await fetchDB(true);
    } else {
      throw new Error("Rejected Settings Update");
    }
  };

  // API wrappers
  const makePostCall = async (endpoint: string, payload: any) => {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      await fetchDB(true);
    } else {
      alert("Database Synchronization failed during write.");
    }
  };

  const makePutCall = async (endpoint: string, payload: any) => {
    const res = await fetch(endpoint, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      await fetchDB(true);
    } else {
      alert("Database Synchronization failed during edit.");
    }
  };

  const makeDeleteCall = async (endpoint: string) => {
    const res = await fetch(endpoint, { method: "DELETE" });
    if (res.ok) {
      await fetchDB(true);
    } else {
      alert("Database Synchronization failed during delete.");
    }
  };

  // BACKEND DB OPERATIONS API
  const handleAddUser = (user: any) => makePostCall("/api/users", user);
  const handleAddCustomer = (cust: any) => makePostCall("/api/customers", cust);
  const handleUpdateCustomer = (id: string, updates: any) => makePutCall(`/api/customers/${id}`, updates);
  const handleDeleteCustomer = (id: string) => makeDeleteCall(`/api/customers/${id}`);
  const handleAddVendor = (vend: any) => makePostCall("/api/vendors", vend);
  const handleUpdateVendor = (id: string, updates: any) => makePutCall(`/api/vendors/${id}`, updates);
  const handleDeleteVendor = (id: string) => makeDeleteCall(`/api/vendors/${id}`);
  const handleAddAsset = (ast: any) => makePostCall("/api/assets", ast);
  const handleBulkAddAssets = (assets: any[]) => makePostCall("/api/assets/bulk", assets);
  const handleBulkAddRentedAssets = (assets: any[]) => makePostCall("/api/assets/bulk-rented", assets);
  const handleBulkAddReturnedAssets = (assets: any[]) => makePostCall("/api/assets/bulk-returned", assets);
  const handleUpdateAsset = (id: string, updates: any) => makePutCall(`/api/assets/${id}`, updates);
  const handleDeleteAsset = (id: string) => makeDeleteCall(`/api/assets/${id}`);
  const handleAddRental = (rnt: any) => makePostCall("/api/rentals", rnt);
  const handleUpdateRental = (id: string, updates: any) => makePutCall(`/api/rentals/${id}`, updates);
  const handleAddInvoice = (inv: any) => makePostCall("/api/invoices", inv);
  const handleUpdateInvoice = (id: string, updates: any) => makePutCall(`/api/invoices/${id}`, updates);
  const handleAddQuotation = (qot: any) => makePostCall("/api/quotations", qot);
  const handleUpdateQuotation = (id: string, updates: any) => makePutCall(`/api/quotations/${id}`, updates);
  const handleAddDC = (dc: any) => makePostCall("/api/dcs", dc);
  const handleUpdateDC = (id: string, updates: any) => makePutCall(`/api/dcs/${id}`, updates);
  const handleAddRDC = (rdc: any) => makePostCall("/api/rdcs", rdc);
  const handleUpdateRDC = (id: string, updates: any) => makePutCall(`/api/rdcs/${id}`, updates);
  const handleAddReplacement = (mrdc: any) => makePostCall("/api/replacements", mrdc);
  const handleUpdateReplacement = (id: string, updates: any) => makePutCall(`/api/replacements/${id}`, updates);
  const handleAddComplaint = (srv: any) => makePostCall("/api/complaints", srv);
  const handleUpdateComplaint = (id: string, updates: any) => makePutCall(`/api/complaints/${id}`, updates);
  const handleAddPurchase = (pur: any) => makePostCall("/api/purchases", pur);
  const handleAddDailyFollowUp = (dfu: any) => makePostCall("/api/dailyFollowUps", dfu);
  const handleUpdateDailyFollowUp = (id: string, updates: any) => makePutCall(`/api/dailyFollowUps/${id}`, updates);
  const handleDeleteDailyFollowUp = (id: string) => makeDeleteCall(`/api/dailyFollowUps/${id}`);

  const handleBackupDatabase = async (pass: string) => {
    const res = await fetch("/api/database/backup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: pass })
    });
    const data = await res.json();
    if (!res.ok || data.error) {
      throw new Error(data.error || "Backup creation failed");
    }
    return data;
  };

  const handleRestoreDatabase = async (pass: string, file: string) => {
    const res = await fetch("/api/database/restore", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: pass, filename: file })
    });
    const data = await res.json();
    if (!res.ok || data.error) {
      throw new Error(data.error || "Restoration failed");
    }
    return data;
  };

  const handleImportDatabase = async (pass: string, databaseData: any) => {
    const res = await fetch("/api/database/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: pass, databaseData })
    });
    const data = await res.json();
    if (!res.ok || data.error) {
      throw new Error(data.error || "Import failed");
    }
    return data;
  };

  const handleWipeDatabase = async (pass: string, dbC: boolean, trC: boolean) => {
    const res = await fetch("/api/database/wipe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: pass, doubleConfirmation: dbC, tripleConfirmation: trC })
    });
    const data = await res.json();
    if (!res.ok || data.error) {
      throw new Error(data.error || "Database wipe failed");
    }
    return data;
  };

  // Document Printing
  const handleTriggerPrint = (type: "invoice" | "quotation" | "dc" | "rdc", data: any) => {
    setPrintDoc({ type, data });
  };

  // Render Full Screen Printout Layouts
  if (printDoc && db) {
    return (
      <PrintLayouts 
        documentType={printDoc.type} 
        data={printDoc.data} 
        settings={db.settings} 
        db={db}
        onClose={() => setPrintDoc(null)}
      />
    );
  }

  // Not logged in: Clean Minimalism Gateway
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 shadow-sm space-y-6">
          <div className="text-center space-y-2">
            <div className="w-10 h-10 bg-indigo-500 text-white rounded-lg flex items-center justify-center mx-auto font-bold text-base shadow-sm">
              SP
            </div>
            <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white uppercase font-sans">
              SP NETWORK ERP
            </h1>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold tracking-wider uppercase">
              ENTERPRISE FLEET & RENTAL CONTROL LAYER
            </p>
          </div>

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">Operator Username</label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg py-2 px-3 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-sans"
                placeholder="e.g. admin"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">Gateway Key</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg py-2 px-3 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
                placeholder="••••••••"
              />
            </div>

            {loginError && <p className="text-[10px] text-red-500 font-semibold">{loginError}</p>}

            <button
              type="submit"
              className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold tracking-wide transition shadow-sm"
            >
              Access System Gate
            </button>
          </form>

          <div className="border-t border-slate-100 dark:border-slate-800 pt-4 text-center">
            <p className="text-[9px] text-slate-400 dark:text-slate-500 font-mono">
              Demo Credentials: <br />
              <span className="font-bold">admin / admin123</span> (Full Permissions) <br />
              <span className="font-bold">accounts / password</span> (Billing logs)
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Dashboard Loading Screen
  if (loading || !db) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center p-4">
        <div className="text-center space-y-3">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="text-xs font-bold text-slate-500 uppercase tracking-widest animate-pulse">Syncing corporate ledger registries...</p>
        </div>
      </div>
    );
  }

  // Active Modules Map
  const tabs = [
    { id: "dashboard", label: "Dashboard & Inventory", icon: LayoutDashboard, roles: [UserRole.ADMIN, UserRole.ACCOUNTS, UserRole.SALES, UserRole.SERVICE, UserRole.STORE] },
    { id: "purchases", label: "Purchase Invoice", icon: Laptop, roles: [UserRole.ADMIN, UserRole.STORE, UserRole.ACCOUNTS, UserRole.SALES] },
    { id: "invoices", label: "Sales Invoice", icon: Receipt, roles: [UserRole.ADMIN, UserRole.ACCOUNTS, UserRole.SALES, UserRole.STORE] },
    { id: "quotations", label: "Draft Quotation", icon: FileText, roles: [UserRole.ADMIN, UserRole.ACCOUNTS, UserRole.SALES, UserRole.STORE] },
    { id: "dc", label: "Delivery Challan / DC", icon: ClipboardList, roles: [UserRole.ADMIN, UserRole.ACCOUNTS, UserRole.SALES, UserRole.STORE] },
    { id: "daily_followup", label: "Daily follow-up", icon: CalendarCheck, roles: [UserRole.ADMIN, UserRole.ACCOUNTS, UserRole.SALES, UserRole.STORE, UserRole.SERVICE] },
    { id: "asset_report", label: "Asset Reports", icon: FileSpreadsheet, roles: [UserRole.ADMIN, UserRole.ACCOUNTS, UserRole.SALES, UserRole.STORE, UserRole.SERVICE] },
    { id: "service", label: "Service Item Details", icon: Wrench, roles: [UserRole.ADMIN, UserRole.SERVICE] },
    { id: "customer", label: "Client Registry", icon: Users, roles: [UserRole.ADMIN, UserRole.ACCOUNTS, UserRole.SALES] },
    { id: "vendor", label: "Supplier Registry", icon: Truck, roles: [UserRole.ADMIN, UserRole.STORE] },
    { id: "rental", label: "Monthly Contracts", icon: FileText, roles: [UserRole.ADMIN, UserRole.SALES, UserRole.RENTAL] },
    { id: "settings", label: "Console Core Settings", icon: Settings, roles: [UserRole.ADMIN, UserRole.ACCOUNTS] }
  ];

  // Filter tabs by role
  const allowedTabs = tabs.filter(t => t.roles.includes(currentUser.role));

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex font-sans text-slate-900 dark:text-slate-100">
      
      {/* Sidebar Layout */}
      <aside className="w-64 bg-slate-900 border-r border-slate-800 text-slate-400 flex flex-col justify-between flex-shrink-0 z-30">
        <div>
          {/* Brand header */}
          <div className="p-6 border-b border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-indigo-500 rounded-lg flex items-center justify-center font-bold text-white">SP</div>
              <h1 className="text-white font-bold text-lg tracking-tight">SP NETWORK</h1>
            </div>
            <p className="text-slate-500 text-[10px] mt-1 uppercase tracking-widest font-semibold">Enterprise ERP v2.0</p>
          </div>

          {/* Navigation Links list */}
          <nav className="p-4 space-y-1">
            {allowedTabs.map(t => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition ${
                  activeTab === t.id 
                    ? "bg-indigo-600 text-white shadow-sm" 
                    : "text-slate-400 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <div className="flex items-center space-x-3">
                  <t.icon className="h-4 w-4 flex-shrink-0" />
                  <span>{t.label}</span>
                </div>
                {activeTab === t.id && <ChevronRight className="h-3 w-3" />}
              </button>
            ))}
          </nav>
        </div>

        {/* Footer operator status */}
        <div className="p-4 bg-slate-950">
          <div className="flex items-center gap-3 px-2.5 py-3 bg-slate-900 rounded-lg border border-slate-800">
            <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center font-bold text-white text-xs uppercase">
              {currentUser.username.substring(0, 2).toUpperCase()}
            </div>
            <div>
              <p className="text-xs text-white font-medium leading-none">{currentUser.fullName}</p>
              <p className="text-[10px] text-slate-500 mt-1">{currentUser.role} Mode</p>
            </div>
          </div>
          
          <div className="flex justify-between items-center mt-3 pt-2 border-t border-slate-800/40">
            {/* Dark mode slider */}
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-lg transition"
              title="Toggle system theme"
            >
              {darkMode ? <Sun className="h-3.5 w-3.5 text-yellow-500" /> : <Moon className="h-3.5 w-3.5 text-blue-400" />}
            </button>

            <button
              onClick={handleLogout}
              className="px-3 py-1.5 bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white font-bold rounded-lg text-[10px] flex items-center gap-1.5 transition uppercase"
            >
              <LogOut className="h-3 w-3" />
              <span>Log out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Workspace Frame */}
      <main className="flex-1 overflow-y-auto p-8 relative">
        
        {/* TAB CONTROLLERS */}
        {activeTab === "dashboard" && (
          <div className="space-y-6">
            {/* Elegant Sub-tabs */}
            <div className="flex items-center gap-2 p-1 bg-slate-100 dark:bg-slate-900 rounded-xl w-fit border border-slate-200/50 dark:border-slate-800/50">
              <button
                onClick={() => setDashboardSubTab("metrics")}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  dashboardSubTab === "metrics"
                    ? "bg-white dark:bg-slate-850 text-indigo-600 dark:text-indigo-400 shadow-xs"
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-950 dark:hover:text-slate-100"
                }`}
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                <span>Overview Metrics</span>
              </button>
              <button
                onClick={() => setDashboardSubTab("inventory")}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  dashboardSubTab === "inventory"
                    ? "bg-white dark:bg-slate-850 text-indigo-600 dark:text-indigo-400 shadow-xs"
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-950 dark:hover:text-slate-100"
                }`}
              >
                <Package className="h-3.5 w-3.5" />
                <span>Inventory Dashboard</span>
              </button>
            </div>

            {dashboardSubTab === "metrics" ? (
              <DashboardView 
                db={db} 
                onNavigate={(tab) => {
                  if (tab === "inventory_dashboard") {
                    setDashboardSubTab("inventory");
                  } else {
                    setActiveTab(tab);
                  }
                }} 
                onQuickSearch={() => {}} 
              />
            ) : (
              <InventoryModule 
                db={db} 
                onNavigate={(tab) => {
                  if (tab === "inventory_dashboard") {
                    setDashboardSubTab("inventory");
                  } else {
                    setActiveTab(tab);
                  }
                }}
              />
            )}
          </div>
        )}
        {activeTab === "customer" && (
          <CustomerManager 
            db={db} 
            onAddCustomer={handleAddCustomer} 
            onUpdateCustomer={handleUpdateCustomer} 
            onDeleteCustomer={handleDeleteCustomer} 
          />
        )}
        {activeTab === "vendor" && (
          <VendorManager 
            db={db} 
            onAddVendor={handleAddVendor} 
            onUpdateVendor={handleUpdateVendor} 
            onDeleteVendor={handleDeleteVendor} 
            onAddPurchase={handleAddPurchase}
            onAddAsset={handleAddAsset}
            isPurchaseOpen={isPurchaseOpenGlobal}
            setIsPurchaseOpen={setIsPurchaseOpenGlobal}
          />
        )}
        {activeTab === "purchases" && (
          <VendorManager 
            db={db} 
            onAddVendor={handleAddVendor} 
            onUpdateVendor={handleUpdateVendor} 
            onDeleteVendor={handleDeleteVendor} 
            onAddPurchase={handleAddPurchase}
            onAddAsset={handleAddAsset}
            viewMode="purchases_only"
          />
        )}
        {activeTab === "asset_report" && (
          <AssetReport 
            db={db}
            onBulkAddAssets={handleBulkAddAssets}
            onBulkAddRentedAssets={handleBulkAddRentedAssets}
            onBulkAddReturnedAssets={handleBulkAddReturnedAssets}
            rowMarkers={rowMarkers}
            setRowMarkers={setRowMarkers}
          />
        )}
        {activeTab === "rental" && (
          <RentalManager 
            db={db} 
            onAddRental={handleAddRental} 
            onUpdateRental={handleUpdateRental} 
          />
        )}
        {activeTab === "quotations" && (
          <InvoiceAndQuotation 
            db={db} 
            onAddInvoice={handleAddInvoice} 
            onUpdateInvoice={handleUpdateInvoice} 
            onAddQuotation={handleAddQuotation} 
            onUpdateQuotation={handleUpdateQuotation} 
            onTriggerPrint={handleTriggerPrint} 
            onAddDC={handleAddDC}
            onUpdateDC={handleUpdateDC}
            onAddRDC={handleAddRDC}
            onUpdateRDC={handleUpdateRDC}
            onAddComplaint={handleAddComplaint}
            onAddAsset={handleAddAsset}
            onUpdateAsset={handleUpdateAsset}
            onDeleteAsset={handleDeleteAsset}
            isQuotationOpen={isQuotationOpenGlobal}
            setIsQuotationOpen={setIsQuotationOpenGlobal}
            viewMode="quotations_only"
            onDirectToDC={(qot) => {
              setPendingDCFromQuotation(qot);
              setActiveTab("dc");
            }}
          />
        )}
        {activeTab === "dc" && (
          <DocumentManager 
            db={db} 
            onAddDC={handleAddDC} 
            onUpdateDC={handleUpdateDC}
            onAddRDC={handleAddRDC} 
            onUpdateRDC={handleUpdateRDC} 
            onAddReplacement={handleAddReplacement}
            onUpdateReplacement={handleUpdateReplacement}
            onTriggerPrint={handleTriggerPrint} 
            onAddInvoice={handleAddInvoice}
            initialDCFromQuotation={pendingDCFromQuotation}
            onClearInitialDCFromQuotation={() => setPendingDCFromQuotation(null)}
            onAddComplaint={handleAddComplaint}
            onAddAsset={handleAddAsset}
            onUpdateAsset={handleUpdateAsset}
            onDeleteAsset={handleDeleteAsset}
          />
        )}
        {activeTab === "invoices" && (
          <InvoiceAndQuotation 
            db={db} 
            onAddInvoice={handleAddInvoice} 
            onUpdateInvoice={handleUpdateInvoice} 
            onAddQuotation={handleAddQuotation} 
            onUpdateQuotation={handleUpdateQuotation} 
            onTriggerPrint={handleTriggerPrint} 
            onAddDC={handleAddDC}
            onUpdateDC={handleUpdateDC}
            onAddRDC={handleAddRDC}
            onUpdateRDC={handleUpdateRDC}
            onAddComplaint={handleAddComplaint}
            onAddAsset={handleAddAsset}
            onUpdateAsset={handleUpdateAsset}
            onDeleteAsset={handleDeleteAsset}
            isQuotationOpen={isQuotationOpenGlobal}
            setIsQuotationOpen={setIsQuotationOpenGlobal}
            viewMode="invoices_only"
          />
        )}
        {activeTab === "service" && (
          <ServiceLab 
            db={db} 
            onAddComplaint={handleAddComplaint} 
            onUpdateComplaint={handleUpdateComplaint} 
          />
        )}
        {activeTab === "daily_followup" && (
          <DailyFollowUpManager
            db={db}
            onAdd={handleAddDailyFollowUp}
            onUpdate={handleUpdateDailyFollowUp}
            onDelete={handleDeleteDailyFollowUp}
          />
        )}
        {activeTab === "settings" && (
          <MasterSettings 
            db={db} 
            onUpdateSettings={handleUpdateSettings} 
            onAddUser={handleAddUser} 
            onBackupDatabase={handleBackupDatabase} 
            onRestoreDatabase={handleRestoreDatabase} 
            onWipeDatabase={handleWipeDatabase} 
            onImportDatabase={handleImportDatabase}
          />
        )}

      </main>

    </div>
  );
}
