/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { 
  DatabaseSchema, 
  CompanySettings, 
  User, 
  UserRole 
} from "../types";
import { 
  Lock, 
  Settings, 
  ShieldCheck, 
  Users, 
  Database, 
  Sliders, 
  RefreshCw, 
  FileSpreadsheet, 
  AlertOctagon, 
  Save, 
  CheckCircle,
  Plus,
  Layers,
  Trash2
} from "lucide-react";

interface SettingsProps {
  db: DatabaseSchema;
  onUpdateSettings: (settings: CompanySettings, pass: string) => Promise<any>;
  onAddUser: (user: Omit<User, "id">) => void;
  onBackupDatabase: (pass: string) => Promise<any>;
  onRestoreDatabase: (pass: string, file: string) => Promise<any>;
  onWipeDatabase: (pass: string, doubleConf: boolean, tripleConf: boolean) => Promise<any>;
  onImportDatabase: (pass: string, databaseData: any) => Promise<any>;
}

export default function MasterSettings({ 
  db, 
  onUpdateSettings, 
  onAddUser, 
  onBackupDatabase, 
  onRestoreDatabase, 
  onWipeDatabase,
  onImportDatabase
}: SettingsProps) {
  const [isDbAuthenticated, setIsDbAuthenticated] = React.useState(() => {
    return sessionStorage.getItem("is_db_authenticated") === "true";
  });
  const [dbPassword, setDbPassword] = React.useState("");
  const [dbAuthError, setDbAuthError] = React.useState("");

  // Sub tab selection
  const [activeSubTab, setActiveSubTab] = React.useState<"company" | "prefixes" | "users" | "database" | "categories">("company");

  // Category State
  const [newCategoryName, setNewCategoryName] = React.useState("");
  const [toastMsg, setToastMsg] = React.useState<{ text: string; type: "success" | "error" } | null>(null);
  const [categoryToDelete, setCategoryToDelete] = React.useState<string | null>(null);

  const showToast = (text: string, type: "success" | "error" = "success") => {
    setToastMsg({ text, type });
    setTimeout(() => {
      setToastMsg(prev => prev?.text === text ? null : prev);
    }, 4000);
  };

  const currentCategories = db.settings.categories || [
    "Laptop",
    "Desktop",
    "Server",
    "Workstation",
    "Printer",
    "Networking",
    "Monitor",
    "Accessory"
  ];

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    if (currentCategories.some(c => c.toLowerCase() === trimmed.toLowerCase())) {
      showToast("Category already exists!", "error");
      return;
    }
    const updated = [...currentCategories, trimmed];
    try {
      await onUpdateSettings({
        ...db.settings,
        categories: updated
      }, "securebase");
      setNewCategoryName("");
      showToast("Category added successfully!");
    } catch (err) {
      showToast("Failed to save category.", "error");
    }
  };

  const handleDeleteCategoryLocal = (cat: string) => {
    setCategoryToDelete(cat);
  };

  const confirmDeleteCategory = async () => {
    if (!categoryToDelete) return;
    const cat = categoryToDelete;
    setCategoryToDelete(null);
    const updated = currentCategories.filter(c => c !== cat);
    try {
      await onUpdateSettings({
        ...db.settings,
        categories: updated
      }, "securebase");
      showToast("Category deleted successfully!");
    } catch (err) {
      showToast("Failed to delete category.", "error");
    }
  };

  // Company settings fields
  const [companyName, setCompanyName] = React.useState(db.settings.companyName);
  const [gstin, setGstin] = React.useState(db.settings.gstin);
  const [address, setAddress] = React.useState(db.settings.address);
  const [phone, setPhone] = React.useState(db.settings.phone);
  const [email, setEmail] = React.useState(db.settings.email);
  const [website, setWebsite] = React.useState(db.settings.website);
  
  const [bankName, setBankName] = React.useState(db.settings.bankName);
  const [accountName, setAccountName] = React.useState(db.settings.accountName);
  const [accountNo, setAccountNo] = React.useState(db.settings.accountNo);
  const [ifscCode, setIfscCode] = React.useState(db.settings.ifscCode);
  const [branch, setBranch] = React.useState(db.settings.branch);

  const [invoicePrefix, setInvoicePrefix] = React.useState(db.settings.invoicePrefix);
  const [quotationPrefix, setQuotationPrefix] = React.useState(db.settings.quotationPrefix);
  const [rentalPrefix, setRentalPrefix] = React.useState(db.settings.rentalPrefix);
  const [dcPrefix, setDcPrefix] = React.useState(db.settings.dcPrefix);
  const [rdcPrefix, setRdcPrefix] = React.useState(db.settings.rdcPrefix);
  const [financialYear, setFinancialYear] = React.useState(db.settings.financialYear);

  // Users Form State
  const [newUsername, setNewUsername] = React.useState("");
  const [newUserPassword, setNewUserPassword] = React.useState("");
  const [newFullName, setNewFullName] = React.useState("");
  const [newUserRole, setNewUserRole] = React.useState<UserRole>(UserRole.READ_ONLY);
  const [newUserEmail, setNewUserEmail] = React.useState("");
  const [newUserPhone, setNewUserPhone] = React.useState("");

  // Backups list fetched from server
  const [backups, setBackups] = React.useState<string[]>([]);
  
  // Safety checks for Wipe Database
  const [doubleCheck, setDoubleCheck] = React.useState(false);
  const [tripleCheck, setTripleCheck] = React.useState(false);
  const [restoreFileTarget, setRestoreFileTarget] = React.useState<string | null>(null);
  const [wipePhrase, setWipePhrase] = React.useState("");
  const [showWipeDialog, setShowWipeDialog] = React.useState(false);

  React.useEffect(() => {
    if (isDbAuthenticated) {
      fetchBackups();
    }
  }, [isDbAuthenticated]);

  const fetchBackups = async () => {
    try {
      const res = await fetch("/api/database/backups");
      const list = await res.json();
      setBackups(list);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDbAuth = (e: React.FormEvent) => {
    e.preventDefault();
    if (dbPassword === "securebase") {
      setIsDbAuthenticated(true);
      sessionStorage.setItem("is_db_authenticated", "true");
      setDbAuthError("");
    } else {
      setDbAuthError("Incorrect database password. Access denied.");
    }
  };

  const handleExportDatabase = () => {
    try {
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(db, null, 2));
      const downloadAnchor = document.createElement("a");
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", `database-export-${Date.now()}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      showToast("Database exported successfully as JSON file.");
    } catch (err) {
      showToast("Export failed.", "error");
    }
  };

  const handleImportDatabaseFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const rawText = event.target?.result;
        if (typeof rawText !== "string") {
          throw new Error("Unable to read snapshot file.");
        }
        const parsed = JSON.parse(rawText);
        
        if (!parsed.users || !parsed.settings || !parsed.customers || !parsed.assets) {
          throw new Error("Invalid database schema. Missing required tables.");
        }

        await onImportDatabase("securebase", parsed);
        showToast("Database imported successfully! Reloading...");
        setTimeout(() => {
          window.location.reload();
        }, 1500);
      } catch (err: any) {
        showToast(err.message || "Failed to import JSON database file.", "error");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handleDownloadBackup = async (bk: string) => {
    try {
      const res = await fetch(`/api/database/download?filename=${encodeURIComponent(bk)}`);
      if (!res.ok) throw new Error("Could not download snapshot file.");
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = bk;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      showToast("Snapshot file downloaded successfully.");
    } catch (err: any) {
      showToast(err.message || "Failed to download snapshot.", "error");
    }
  };

  const handleUpdateCompanySettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await onUpdateSettings({
        companyName,
        gstin,
        address,
        phone,
        email,
        website,
        bankName,
        accountName,
        accountNo,
        ifscCode,
        branch,
        invoiceFooter: db.settings.invoiceFooter,
        termsAndConditions: db.settings.termsAndConditions,
        defaultTaxRate: db.settings.defaultTaxRate,
        invoicePrefix,
        quotationPrefix,
        rentalPrefix,
        dcPrefix,
        rdcPrefix,
        financialYear
      }, "securebase");
      showToast("System Settings saved successfully!");
    } catch (err) {
      showToast("Failed to save settings: Unauthorized", "error");
    }
  };

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    onAddUser({
      username: newUsername,
      password: newUserPassword,
      fullName: newFullName,
      role: newUserRole,
      email: newUserEmail,
      phone: newUserPhone,
      status: "Active"
    });
    setNewUsername("");
    setNewUserPassword("");
    setNewFullName("");
    setNewUserEmail("");
    setNewUserPhone("");
    showToast("New system user added successfully!");
  };

  const handleBackupNow = async () => {
    try {
      await onBackupDatabase("securebase");
      showToast("Database physical snapshot created successfully.");
      fetchBackups();
    } catch (err) {
      showToast("Backup creation failed.", "error");
    }
  };

  const handleRestoreNow = (file: string) => {
    setRestoreFileTarget(file);
  };

  const confirmRestoreNow = async () => {
    if (!restoreFileTarget) return;
    const file = restoreFileTarget;
    setRestoreFileTarget(null);
    try {
      await onRestoreDatabase("securebase", file);
      showToast("Data snapshot restored! Reloading...");
      setTimeout(() => {
        window.location.reload();
      }, 1500);
    } catch (err) {
      showToast("Restoration process aborted due to validation failure.", "error");
    }
  };

  const handleWipeNow = () => {
    if (!doubleCheck || !tripleCheck) {
      showToast("All confirmations required before database formatting.", "error");
      return;
    }
    setWipePhrase("");
    setShowWipeDialog(true);
  };

  const confirmWipeNow = async () => {
    if (wipePhrase.toLowerCase() !== "confirm") {
      showToast("Confirmation phrase mismatches. Formatting aborted.", "error");
      return;
    }
    setShowWipeDialog(false);
    try {
      await onWipeDatabase("securebase", doubleCheck, tripleCheck);
      showToast("Database wiped and seeded cleanly! Reloading...");
      setTimeout(() => {
        window.location.reload();
      }, 1500);
    } catch (err) {
      showToast("Wipe failed.", "error");
    }
  };



  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
      
      {/* Sub navigation bar */}
      <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-4 h-fit space-y-1.5">
        <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest px-3 mb-3">Admin Controls</h3>
        <button
          onClick={() => setActiveSubTab("company")}
          className={`w-full flex items-center space-x-2.5 px-3.5 py-2.5 rounded-lg text-xs font-bold transition ${
            activeSubTab === "company" 
              ? "bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 shadow-xs" 
              : "text-gray-600 hover:bg-gray-50 dark:hover:bg-gray-800"
          }`}
        >
          <Settings className="h-4 w-4" />
          <span>Company profile & Banks</span>
        </button>

        <button
          onClick={() => setActiveSubTab("prefixes")}
          className={`w-full flex items-center space-x-2.5 px-3.5 py-2.5 rounded-lg text-xs font-bold transition ${
            activeSubTab === "prefixes" 
              ? "bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 shadow-xs" 
              : "text-gray-600 hover:bg-gray-50 dark:hover:bg-gray-800"
          }`}
        >
          <Sliders className="h-4 w-4" />
          <span>Document Prefix & FY</span>
        </button>

        <button
          onClick={() => setActiveSubTab("users")}
          className={`w-full flex items-center space-x-2.5 px-3.5 py-2.5 rounded-lg text-xs font-bold transition ${
            activeSubTab === "users" 
              ? "bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 shadow-xs" 
              : "text-gray-600 hover:bg-gray-50 dark:hover:bg-gray-800"
          }`}
        >
          <Users className="h-4 w-4" />
          <span>User Role Permissions</span>
        </button>

        <button
          onClick={() => setActiveSubTab("categories")}
          className={`w-full flex items-center space-x-2.5 px-3.5 py-2.5 rounded-lg text-xs font-bold transition ${
            activeSubTab === "categories" 
              ? "bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 shadow-xs" 
              : "text-gray-600 hover:bg-gray-50 dark:hover:bg-gray-800"
          }`}
        >
          <Layers className="h-4 w-4" />
          <span>Fleet Categories</span>
        </button>

        <button
          onClick={() => setActiveSubTab("database")}
          className={`w-full flex items-center space-x-2.5 px-3.5 py-2.5 rounded-lg text-xs font-bold transition ${
            activeSubTab === "database" 
              ? "bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 shadow-xs" 
              : "text-gray-600 hover:bg-gray-50 dark:hover:bg-gray-800"
          }`}
        >
          <Database className="h-4 w-4" />
          <span>Database Management</span>
        </button>
      </div>

      {/* Settings Form Body */}
      <div className="md:col-span-3 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm">
        
        {/* COMPANY PROFILE */}
        {activeSubTab === "company" && (
          <form onSubmit={handleUpdateCompanySettings} className="space-y-6 text-xs">
            <div>
              <h3 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wider border-b pb-2 mb-4">
                Corporate Entity Details & Contact Info
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-gray-400 mb-1">Company Registered Name</label>
                  <input type="text" required value={companyName} onChange={(e) => setCompanyName(e.target.value)} className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border rounded-lg text-gray-900 dark:text-white" />
                </div>
                <div>
                  <label className="block text-gray-400 mb-1">GSTIN</label>
                  <input type="text" required value={gstin} onChange={(e) => setGstin(e.target.value)} className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border rounded-lg font-mono text-gray-900 dark:text-white" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-gray-400 mb-1">Registered Address (Street, City, Pincode)</label>
                  <input type="text" required value={address} onChange={(e) => setAddress(e.target.value)} className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border rounded-lg text-gray-900 dark:text-white" />
                </div>
                <div>
                  <label className="block text-gray-400 mb-1">Primary Phone</label>
                  <input type="text" required value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border rounded-lg" />
                </div>
                <div>
                  <label className="block text-gray-400 mb-1">Email ID</label>
                  <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border rounded-lg" />
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wider border-b pb-2 mb-4">
                Company Bank Details (For Invoice Printing)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-gray-400 mb-1">Bank Name</label>
                  <input type="text" required value={bankName} onChange={(e) => setBankName(e.target.value)} className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border rounded-lg" />
                </div>
                <div>
                  <label className="block text-gray-400 mb-1">Account Holder Name</label>
                  <input type="text" required value={accountName} onChange={(e) => setAccountName(e.target.value)} className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border rounded-lg" />
                </div>
                <div>
                  <label className="block text-gray-400 mb-1">Account Number</label>
                  <input type="text" required value={accountNo} onChange={(e) => setAccountNo(e.target.value)} className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border rounded-lg font-mono" />
                </div>
                <div>
                  <label className="block text-gray-400 mb-1">IFSC Code</label>
                  <input type="text" required value={ifscCode} onChange={(e) => setIfscCode(e.target.value)} className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border rounded-lg font-mono" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-gray-400 mb-1">Branch Name</label>
                  <input type="text" required value={branch} onChange={(e) => setBranch(e.target.value)} className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border rounded-lg" />
                </div>
              </div>
            </div>

            <div className="flex justify-end border-t pt-4">
              <button type="submit" className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg shadow-md flex items-center gap-2 transition text-xs">
                <Save className="h-4 w-4" />
                <span>Save Company Profile</span>
              </button>
            </div>
          </form>
        )}

        {/* PREFIXES & FINANCIAL YEAR */}
        {activeSubTab === "prefixes" && (
          <form onSubmit={handleUpdateCompanySettings} className="space-y-6 text-xs">
            <div>
              <h3 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wider border-b pb-2 mb-4">
                Auto-Numbering Prefix Customization
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-gray-400 mb-1">Tax Invoice Prefix</label>
                  <input type="text" required value={invoicePrefix} onChange={(e) => setInvoicePrefix(e.target.value)} className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border rounded-lg text-gray-900 dark:text-white" />
                </div>
                <div>
                  <label className="block text-gray-400 mb-1">Quotation Prefix</label>
                  <input type="text" required value={quotationPrefix} onChange={(e) => setQuotationPrefix(e.target.value)} className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border rounded-lg text-gray-900 dark:text-white" />
                </div>
                <div>
                  <label className="block text-gray-400 mb-1">Rental Prefix</label>
                  <input type="text" required value={rentalPrefix} onChange={(e) => setRentalPrefix(e.target.value)} className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border rounded-lg text-gray-900 dark:text-white" />
                </div>
                <div>
                  <label className="block text-gray-400 mb-1">Delivery Challan Prefix</label>
                  <input type="text" required value={dcPrefix} onChange={(e) => setDcPrefix(e.target.value)} className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border rounded-lg text-gray-900 dark:text-white" />
                </div>
                <div>
                  <label className="block text-gray-400 mb-1">Returnable DC Prefix</label>
                  <input type="text" required value={rdcPrefix} onChange={(e) => setRdcPrefix(e.target.value)} className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border rounded-lg text-gray-900 dark:text-white" />
                </div>
                <div>
                  <label className="block text-gray-400 mb-1">Current Active Financial Year</label>
                  <input type="text" required placeholder="e.g. 26-27" value={financialYear} onChange={(e) => setFinancialYear(e.target.value)} className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border rounded-lg text-gray-900 dark:text-white" />
                </div>
              </div>
            </div>

            <div className="flex justify-end border-t pt-4">
              <button type="submit" className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg shadow-md flex items-center gap-2 transition text-xs">
                <Save className="h-4 w-4" />
                <span>Save Prefixes</span>
              </button>
            </div>
          </form>
        )}

        {/* USERS & PERMISSIONS */}
        {activeSubTab === "users" && (
          <div className="space-y-6 text-xs">
            <div>
              <h3 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wider border-b pb-2 mb-4">
                Create System Operator Accounts
              </h3>
              <form onSubmit={handleCreateUser} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <div>
                  <label className="block text-gray-400 mb-1">Login Username</label>
                  <input type="text" required value={newUsername} onChange={(e) => setNewUsername(e.target.value)} className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border rounded-lg text-gray-900 dark:text-white font-semibold" />
                </div>
                <div>
                  <label className="block text-gray-400 mb-1">Login Password</label>
                  <input type="password" required value={newUserPassword} onChange={(e) => setNewUserPassword(e.target.value)} className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border rounded-lg text-gray-900 dark:text-white font-semibold" placeholder="••••••••" />
                </div>
                <div>
                  <label className="block text-gray-400 mb-1">Operator Full Name</label>
                  <input type="text" required value={newFullName} onChange={(e) => setNewFullName(e.target.value)} className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border rounded-lg text-gray-900 dark:text-white font-semibold" />
                </div>
                <div>
                  <label className="block text-gray-400 mb-1">Assigned Role</label>
                  <select value={newUserRole} onChange={(e) => setNewUserRole(e.target.value as any)} className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border rounded-lg text-gray-900 dark:text-white font-semibold">
                    {Object.values(UserRole).map(role => (
                      <option key={role} value={role}>{role}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-gray-400 mb-1">Contact Email</label>
                  <input type="email" required value={newUserEmail} onChange={(e) => setNewUserEmail(e.target.value)} className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border rounded-lg text-gray-900 dark:text-white" />
                </div>
                <div>
                  <label className="block text-gray-400 mb-1">Contact Phone</label>
                  <input type="text" required value={newUserPhone} onChange={(e) => setNewUserPhone(e.target.value)} className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border rounded-lg text-gray-900 dark:text-white" />
                </div>
                <div className="sm:col-span-3 flex justify-end mt-2">
                  <button type="submit" className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg shadow flex items-center justify-center gap-1.5 transition">
                    <Plus className="h-4 w-4" />
                    <span>Create Account</span>
                  </button>
                </div>
              </form>
            </div>

            <div>
              <h3 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wider border-b pb-2 mb-4">
                Active System Operators Panel
              </h3>
              <div className="bg-gray-50 dark:bg-gray-800/40 rounded-xl overflow-hidden">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-gray-100 dark:bg-gray-800 text-gray-500 font-semibold border-b">
                      <th className="p-3">Username</th>
                      <th className="p-3">Password</th>
                      <th className="p-3">Full Name</th>
                      <th className="p-3">Role Designation</th>
                      <th className="p-3">Email Address</th>
                      <th className="p-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {db.users.map((u) => (
                      <tr key={u.id} className="hover:bg-gray-100/50">
                        <td className="p-3 font-semibold text-gray-800 dark:text-gray-200">{u.username}</td>
                        <td className="p-3 text-gray-500 font-mono">{u.password || "admin123 / password"}</td>
                        <td className="p-3">{u.fullName}</td>
                        <td className="p-3">
                          <span className="font-bold text-blue-600 dark:text-blue-400">{u.role}</span>
                        </td>
                        <td className="p-3">{u.email}</td>
                        <td className="p-3">
                          <span className="px-1.5 py-0.5 bg-green-100 text-green-700 rounded-full font-bold text-[9px]">{u.status}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* DATABASE OPERATIONS */}
        {activeSubTab === "database" && (
          !isDbAuthenticated ? (
            <div className="max-w-md mx-auto my-12 bg-white dark:bg-gray-900 border border-gray-150 dark:border-gray-800 rounded-2xl p-8 shadow-xl text-center space-y-6">
              <div className="mx-auto w-12 h-12 bg-blue-50 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400 rounded-full flex items-center justify-center">
                <Lock className="h-6 w-6" />
              </div>
              
              <div>
                <h2 className="text-lg font-extrabold text-gray-900 dark:text-white uppercase tracking-wider">
                  Secure Database Administration
                </h2>
                <p className="text-xs text-gray-500 mt-1">
                  Access requires database credential verification. Default password is <code className="bg-gray-100 dark:bg-gray-800 px-1.5 py-0.5 rounded font-bold">securebase</code>.
                </p>
              </div>

              <form onSubmit={handleDbAuth} className="space-y-4">
                <input
                  type="password"
                  required
                  placeholder="Enter Database Password"
                  value={dbPassword}
                  onChange={(e) => setDbPassword(e.target.value)}
                  className="w-full py-2.5 px-4 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-center font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-950 dark:text-white"
                />
                {dbAuthError && <p className="text-xs text-red-600 font-semibold">{dbAuthError}</p>}
                <button
                  type="submit"
                  className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold transition shadow-md"
                >
                  Authenticate Database
                </button>
              </form>
            </div>
          ) : (
            <div className="space-y-6 text-xs">
              <div>
                <h3 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wider border-b pb-2 mb-4">
                  Physical Snapshot Backup & Restoration
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-gray-50 dark:bg-gray-800/40 p-5 rounded-xl border border-gray-100 dark:border-gray-800 flex flex-col justify-between">
                    <div>
                      <h4 className="font-bold text-gray-800 dark:text-gray-200">Create Database Backup File</h4>
                      <p className="text-gray-400 mt-1 leading-relaxed">
                        Saves an identical copy of all database tables (Fleet, Invoices, Customers, DC) locally on the server.
                      </p>
                    </div>
                    <button
                      onClick={handleBackupNow}
                      className="mt-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition shadow-md flex items-center justify-center gap-1.5"
                    >
                      <RefreshCw className="h-4 w-4" />
                      <span>Run Data Backup</span>
                    </button>
                  </div>

                  {/* Backups List */}
                  <div className="border border-gray-100 dark:border-gray-800 rounded-xl p-4 bg-white dark:bg-gray-900">
                    <h4 className="font-bold text-gray-800 dark:text-gray-200 border-b pb-1.5 mb-2">Available Server Snapshots</h4>
                    <div className="space-y-1.5 max-h-[140px] overflow-y-auto pr-1">
                      {backups.map((bk, idx) => (
                        <div key={idx} className="flex justify-between items-center text-[11px] p-2 bg-gray-50 dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700">
                          <span className="font-mono truncate mr-2 text-gray-700 dark:text-gray-300">{bk}</span>
                          <div className="flex gap-1.5 flex-shrink-0">
                            <button
                              onClick={() => handleDownloadBackup(bk)}
                              className="px-2 py-0.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded text-[10px] cursor-pointer"
                            >
                              Download
                            </button>
                            <button
                              onClick={() => handleRestoreNow(bk)}
                              className="px-2 py-0.5 bg-green-600 hover:bg-green-700 text-white font-bold rounded text-[10px] cursor-pointer"
                            >
                              Restore
                            </button>
                          </div>
                        </div>
                      ))}
                      {backups.length === 0 && (
                        <p className="text-center text-gray-400 italic py-4">No physical backups registered on server.</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wider border-b pb-2 mb-4">
                  Local PC Backup Operations
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-gray-50 dark:bg-gray-800/40 p-5 rounded-xl border border-gray-100 dark:border-gray-800 flex flex-col justify-between">
                    <div>
                      <h4 className="font-bold text-gray-800 dark:text-gray-200">Export Database as JSON File</h4>
                      <p className="text-gray-400 mt-1 leading-relaxed">
                        Downloads the entire live database structure as a JSON file directly onto your personal computer for local physical backup.
                      </p>
                    </div>
                    <button
                      onClick={handleExportDatabase}
                      className="mt-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg transition shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <FileSpreadsheet className="h-4 w-4" />
                      <span>Export Database File</span>
                    </button>
                  </div>

                  <div className="bg-gray-50 dark:bg-gray-800/40 p-5 rounded-xl border border-gray-100 dark:border-gray-800 flex flex-col justify-between">
                    <div>
                      <h4 className="font-bold text-gray-800 dark:text-gray-200">Import / Upload Database JSON File</h4>
                      <p className="text-gray-400 mt-1 leading-relaxed">
                        Uploads and restores a previously exported database JSON file from your personal computer. This will overwrite all tables.
                      </p>
                    </div>
                    <label className="mt-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg transition shadow-md flex items-center justify-center gap-1.5 cursor-pointer text-center">
                      <Plus className="h-4 w-4" />
                      <span>Upload & Restore File</span>
                      <input
                        type="file"
                        accept=".json"
                        onChange={handleImportDatabaseFile}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* Wipe database with double check confirmations */}
              <div className="border border-red-200 dark:border-red-950/40 rounded-2xl p-5 bg-red-50/20 dark:bg-red-950/10 space-y-4">
                <div className="flex items-center space-x-2 text-red-700 dark:text-red-400">
                  <AlertOctagon className="h-5 w-5 flex-shrink-0" />
                  <h4 className="font-extrabold uppercase tracking-wider">Format / Wipe Entire Database</h4>
                </div>
                <p className="text-red-700/80 dark:text-red-400/80 leading-relaxed">
                  Wipes all live transactions, quotations, delivery challans, service tickets, and registers. Resetting formatting can NOT be undone. All parameters re-seed back to basic default state.
                </p>

                <div className="space-y-2 font-semibold">
                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={doubleCheck}
                      onChange={(e) => setDoubleCheck(e.target.checked)}
                      className="rounded border-red-300 text-red-600 focus:ring-red-500 h-3.5 w-3.5"
                    />
                    <span>Double check: I confirm I have a backup copy and wish to format all transactional history.</span>
                  </label>

                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tripleCheck}
                      onChange={(e) => setTripleCheck(e.target.checked)}
                      className="rounded border-red-300 text-red-600 focus:ring-red-500 h-3.5 w-3.5"
                    />
                    <span>Triple check: I acknowledge this will wipe all customers, assets, and invoices from this system.</span>
                  </label>
                </div>

                <button
                  onClick={handleWipeNow}
                  disabled={!doubleCheck || !tripleCheck}
                  className="py-2.5 px-5 bg-red-600 hover:bg-red-700 text-white font-extrabold rounded-lg transition shadow-md flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  <Database className="h-4 w-4" />
                  <span>Format and Seed Blank DB</span>
                </button>
              </div>

            </div>
          )
        )}

        {/* FLEET CATEGORIES */}
        {activeSubTab === "categories" && (
          <div className="space-y-6 text-xs">
            <div>
              <h3 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wider border-b pb-2 mb-4 flex items-center gap-2">
                <Layers className="h-4 w-4 text-indigo-500" />
                <span>Fleet Categories Management</span>
              </h3>
              <p className="text-gray-500 mb-4">
                Define the categories of machinery, fleet, and hardware accessories available in your inventory.
              </p>

              {/* Add New Category form */}
              <form onSubmit={handleAddCategory} className="flex gap-2 max-w-md mb-6">
                <input
                  type="text"
                  required
                  placeholder="e.g. UPS, Tablet, Scanner"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  className="flex-1 py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="submit"
                  className="py-2 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg transition shadow-xs flex items-center gap-1.5"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add Category</span>
                </button>
              </form>

              {/* Current Categories List */}
              <div className="border border-gray-100 dark:border-gray-800 rounded-xl p-4 bg-white dark:bg-gray-900 max-w-xl">
                <h4 className="font-bold text-gray-800 dark:text-gray-200 border-b pb-1.5 mb-3">
                  Registered Fleet Categories ({currentCategories.length})
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[300px] overflow-y-auto pr-1">
                  {currentCategories.map((cat) => (
                    <div
                      key={cat}
                      className="flex justify-between items-center p-2.5 bg-gray-50 dark:bg-gray-800/50 rounded-lg border border-gray-100 dark:border-gray-800"
                    >
                      <span className="font-medium text-gray-700 dark:text-gray-300">{cat}</span>
                      <button
                        type="button"
                        onClick={() => handleDeleteCategoryLocal(cat)}
                        className="text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 p-1.5 rounded transition"
                        title="Delete category"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                  {currentCategories.length === 0 && (
                    <p className="text-center text-gray-400 italic py-4 col-span-2">No categories registered.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

      </div>

      {/* Toast Notifications */}
      {toastMsg && (
        <div className={`fixed bottom-4 right-4 z-[9999] flex items-center gap-2 px-4 py-3 rounded-lg shadow-lg text-white font-medium ${
          toastMsg.type === "success" ? "bg-emerald-600" : "bg-rose-600"
        }`}>
          <span>{toastMsg.text}</span>
          <button onClick={() => setToastMsg(null)} className="ml-2 hover:opacity-80 font-bold">×</button>
        </div>
      )}

      {/* Custom Delete Confirmation Modal */}
      {categoryToDelete && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-6 max-w-sm w-full shadow-xl">
            <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2 mb-3">
              <AlertOctagon className="h-5 w-5 text-red-500" />
              <span>Confirm Delete Category</span>
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-5 leading-relaxed">
              Are you sure you want to delete <strong className="text-gray-900 dark:text-white">"{categoryToDelete}"</strong>?
              <br /><br />
              Existing assets in this category will not be altered, but it will be removed from future selection options.
            </p>
            <div className="flex justify-end gap-3 text-xs font-bold">
              <button
                type="button"
                onClick={() => setCategoryToDelete(null)}
                className="py-2 px-4 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-lg transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteCategory}
                className="py-2 px-4 bg-red-600 hover:bg-red-700 text-white rounded-lg transition"
              >
                Delete Category
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Database Restore Confirmation Modal */}
      {restoreFileTarget && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-6 max-w-sm w-full shadow-xl">
            <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2 mb-3">
              <RefreshCw className="h-5 w-5 text-indigo-500" />
              <span>Confirm Database Restore</span>
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-5 leading-relaxed">
              Are you sure you want to restore the data snapshot from <strong className="text-gray-900 dark:text-white">"{restoreFileTarget}"</strong>?
              <br /><br />
              All current data will be permanently overwritten by the snapshot.
            </p>
            <div className="flex justify-end gap-3 text-xs font-bold">
              <button
                type="button"
                onClick={() => setRestoreFileTarget(null)}
                className="py-2 px-4 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-lg transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmRestoreNow}
                className="py-2 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition"
              >
                Restore Snapshot
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Database Wipe Confirmation Modal */}
      {showWipeDialog && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-6 max-w-sm w-full shadow-xl">
            <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2 mb-3">
              <AlertOctagon className="h-5 w-5 text-red-600" />
              <span>Wipe & Format Database</span>
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-4 leading-relaxed">
              This action is destructive and resets all ERP tables back to standard seed defaults.
              <br /><br />
              To continue, type <strong className="text-red-600 dark:text-red-400">"CONFIRM"</strong> below:
            </p>
            <input
              type="text"
              placeholder="Type CONFIRM here"
              value={wipePhrase}
              onChange={(e) => setWipePhrase(e.target.value)}
              className="w-full mb-5 py-2 px-3 text-xs bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500"
            />
            <div className="flex justify-end gap-3 text-xs font-bold">
              <button
                type="button"
                onClick={() => {
                  setShowWipeDialog(false);
                  setWipePhrase("");
                }}
                className="py-2 px-4 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-lg transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmWipeNow}
                disabled={wipePhrase.toLowerCase() !== "confirm"}
                className={`py-2 px-4 rounded-lg transition text-white font-bold ${
                  wipePhrase.toLowerCase() === "confirm"
                    ? "bg-red-600 hover:bg-red-700"
                    : "bg-gray-300 dark:bg-gray-800 cursor-not-allowed opacity-50 text-gray-500"
                }`}
              >
                Format Database
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
