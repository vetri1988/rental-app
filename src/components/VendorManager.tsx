/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { Vendor, DatabaseSchema, AssetCategory, AssetStatus } from "../types";
import { 
  Plus, 
  Search, 
  ShieldAlert, 
  Bookmark, 
  MapPin, 
  Mail, 
  Phone, 
  Activity, 
  Truck, 
  Calendar,
  X,
  Trash2,
  Cpu,
  HardDrive,
  Laptop,
  History
} from "lucide-react";

interface VendorProps {
  db: DatabaseSchema;
  onAddVendor: (vendor: Omit<Vendor, "id">) => void;
  onUpdateVendor: (id: string, updates: Partial<Vendor>) => void;
  onDeleteVendor: (id: string) => void;
  onAddPurchase: (purchase: any) => void;
  onAddAsset?: (ast: any) => void;
  isPurchaseOpen?: boolean;
  setIsPurchaseOpen?: (open: boolean) => void;
  viewMode?: "vendors_only" | "purchases_only";
}

export default function VendorManager({ 
  db, 
  onAddVendor, 
  onUpdateVendor, 
  onDeleteVendor, 
  onAddPurchase, 
  onAddAsset,
  isPurchaseOpen: isPurchaseOpenProp,
  setIsPurchaseOpen: setIsPurchaseOpenProp,
  viewMode = "vendors_only"
}: VendorProps) {
  const categoriesList = db.settings.categories || [
    "Laptop",
    "Desktop",
    "Server",
    "Workstation",
    "Printer",
    "Networking",
    "Monitor",
    "Accessory"
  ];

  const [searchVal, setSearchVal] = React.useState("");
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [selectedVendorForLedger, setSelectedVendorForLedger] = React.useState<Vendor | null>(null);

  // Form State: Vendor
  const [editingVendor, setEditingVendor] = React.useState<Vendor | null>(null);
  const [vendorName, setVendorName] = React.useState("");
  const [companyName, setCompanyName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [gstin, setGstin] = React.useState("");
  const [address, setAddress] = React.useState("");
  const [contactPerson, setContactPerson] = React.useState("");
  const [paymentTerms, setPaymentTerms] = React.useState("Net 30");

  // Form State: Purchase/Procurement
  const [localIsPurchaseOpen, setLocalIsPurchaseOpen] = React.useState(false);
  const isPurchaseOpen = isPurchaseOpenProp !== undefined ? isPurchaseOpenProp : localIsPurchaseOpen;
  const setIsPurchaseOpen = setIsPurchaseOpenProp !== undefined ? setIsPurchaseOpenProp : setLocalIsPurchaseOpen;
  const [activePurchaseModalTab, setActivePurchaseModalTab] = React.useState<"log" | "history">("history");
  const [historySearch, setHistorySearch] = React.useState("");

  React.useEffect(() => {
    if (isPurchaseOpen) {
      setActivePurchaseModalTab("history");
      setHistorySearch("");
    }
  }, [isPurchaseOpen]);

  const [purVendorId, setPurVendorId] = React.useState("");
  const [purDate, setPurDate] = React.useState(new Date().toISOString().split("T")[0]);
  const [purBillNo, setPurBillNo] = React.useState("");
  const [sourcingMode, setSourcingMode] = React.useState<"Purchased" | "Rented by us">("Purchased");
  const [purItems, setPurItems] = React.useState<{ 
    description: string; 
    qty: number; 
    rate: number;
    registerAsAsset?: boolean;
    category?: string;
    brand?: string;
    model?: string;
    serialNumber?: string;
    processor?: string;
    ram?: string;
    storage?: string;
    rentalPrice?: number;
  }[]>([
    { 
      description: "", 
      qty: 1, 
      rate: 0,
      registerAsAsset: false,
      category: categoriesList[0] || "Laptop",
      brand: "",
      model: "",
      serialNumber: "",
      processor: "Intel Core i5",
      ram: "16GB",
      storage: "512GB SSD",
      rentalPrice: 3000
    }
  ]);

  const resetForm = () => {
    setVendorName("");
    setCompanyName("");
    setEmail("");
    setPhone("");
    setGstin("");
    setAddress("");
    setContactPerson("");
    setPaymentTerms("Net 30");
    setEditingVendor(null);
  };

  const handleEdit = (vend: Vendor) => {
    setEditingVendor(vend);
    setVendorName(vend.vendorName);
    setCompanyName(vend.companyName);
    setEmail(vend.email);
    setPhone(vend.phone);
    setGstin(vend.gstin || "");
    setAddress(vend.address);
    setContactPerson(vend.contactPerson);
    setPaymentTerms(vend.paymentDetails || "Net 30");
    setIsModalOpen(true);
  };

  const handleSubmitVendor = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      vendorName,
      companyName,
      email,
      phone,
      gstin,
      pan: "",
      address,
      contactPerson,
      paymentDetails: paymentTerms,
      status: "Active" as const
    };

    if (editingVendor) {
      onUpdateVendor(editingVendor.id, payload);
    } else {
      onAddVendor(payload);
    }

    setIsModalOpen(false);
    resetForm();
  };

  const handleDelete = (id: string) => {
    if (window.confirm("Are you sure you want to delete this vendor record?")) {
      onDeleteVendor(id);
    }
  };

  const handleAddPurchaseLine = () => {
    setPurItems([
      ...purItems,
      { 
        description: "", 
        qty: 1, 
        rate: 0,
        registerAsAsset: false,
        category: categoriesList[0] || "Laptop",
        brand: "",
        model: "",
        serialNumber: "",
        processor: "Intel Core i5",
        ram: "16GB",
        storage: "512GB SSD",
        rentalPrice: 3000
      }
    ]);
  };

  const handleSubmitPurchase = (e: React.FormEvent) => {
    e.preventDefault();
    const vend = db.vendors.find(v => v.id === purVendorId);
    if (!vend) return alert("Select a supplier");

    const totalVal = purItems.reduce((sum, i) => sum + (i.qty * i.rate), 0);
    const taxAmt = Math.round((totalVal * 0.18) * 100) / 100;
    const grandTot = totalVal + taxAmt;

    const formattedItems = purItems.map(i => ({
      description: i.description,
      qty: Number(i.qty),
      rate: Number(i.rate),
      amount: i.qty * i.rate,
      sourcingMode
    }));

    onAddPurchase({
      vendorId: vend.id,
      vendorName: vend.vendorName,
      poDate: purDate,
      poNo: purBillNo,
      items: formattedItems,
      grandTotal: grandTot,
      status: "Received" as const
    });

    // Automatically register selected items in the Rental Fleet
    if (onAddAsset) {
      purItems.forEach((item, idx) => {
        if (item.registerAsAsset) {
          const qty = Number(item.qty) || 1;
          for (let q = 1; q <= qty; q++) {
            const serialNo = qty > 1 
              ? `${item.serialNumber || "SN"}-${q}` 
              : (item.serialNumber || `SN-${Date.now()}-${idx}-${q}`);

            const astPayload = {
              category: item.category || AssetCategory.LAPTOP,
              brand: item.brand || item.description.split(" ")[0] || "Generic",
              model: item.model || item.description || "Model",
              serialNumber: serialNo,
              biosSerialNumber: serialNo,
              processor: item.processor || "Intel Core i5",
              ram: item.ram || "16GB",
              storage: item.storage || "512GB SSD",
              purchaseCost: Number(item.rate),
              rentalPrice: Number(item.rentalPrice || 3000),
              status: "Available",
              remarks: `Sourced via PO ${purBillNo} from ${vend.vendorName} (${sourcingMode})`,
              acquisitionType: sourcingMode,
              currentLocation: "Store - Chennai",
              condition: "Excellent",
              purchaseVendorId: purVendorId
            };
            onAddAsset(astPayload);
          }
        }
      });
    }

    setIsPurchaseOpen(false);
    setPurItems([
      { 
        description: "", 
        qty: 1, 
        rate: 0,
        registerAsAsset: false,
        category: categoriesList[0] || "Laptop",
        brand: "",
        model: "",
        serialNumber: "",
        processor: "Intel Core i5",
        ram: "16GB",
        storage: "512GB SSD",
        rentalPrice: 3000
      }
    ]);
    alert("Purchase / Sourcing Bill logged successfully! The selected machinery items have been automatically created inside the Rental Fleet & SOH Inventory.");
  };

  const allPurchaseItems = React.useMemo(() => {
    const list: {
      poNo: string;
      poDate: string;
      vendorName: string;
      description: string;
      qty: number;
      rate: number;
      amount: number;
      sourcingMode?: string;
    }[] = [];

    if (db.purchaseOrders) {
      db.purchaseOrders.forEach(po => {
        if (po.items) {
          po.items.forEach(item => {
            const mode = (item as any).sourcingMode || "Purchased";
            list.push({
              poNo: po.poNo,
              poDate: po.poDate,
              vendorName: po.vendorName,
              description: item.description,
              qty: item.qty,
              rate: item.rate,
              amount: item.amount,
              sourcingMode: mode
            });
          });
        }
      });
    }
    return list;
  }, [db.purchaseOrders]);

  const filteredPurchaseItems = React.useMemo(() => {
    const query = historySearch.toLowerCase().trim();
    if (!query) return allPurchaseItems;
    return allPurchaseItems.filter(item => 
      item.poNo.toLowerCase().includes(query) ||
      item.vendorName.toLowerCase().includes(query) ||
      item.description.toLowerCase().includes(query) ||
      (item.sourcingMode || "").toLowerCase().includes(query)
    );
  }, [allPurchaseItems, historySearch]);

  const filteredVendors = db.vendors.filter(v => 
    v.vendorName.toLowerCase().includes(searchVal.toLowerCase()) ||
    v.companyName.toLowerCase().includes(searchVal.toLowerCase()) ||
    v.id.toLowerCase().includes(searchVal.toLowerCase())
  );

  if (viewMode === "purchases_only") {
    return (
      <div className="space-y-6">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
              <Laptop className="h-6 w-6 text-purple-500" />
              Sourcing Purchase Bills & Sub-Leases
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Log and review purchase logs, CapEx sourcing, and rental sub-lease contracts in one integrated workspace.
            </p>
          </div>
        </div>

        {/* TAB SELECTOR */}
        <div className="flex border-b border-gray-200 dark:border-gray-800 mb-5">
          <button
            type="button"
            onClick={() => setActivePurchaseModalTab("history")}
            className={`flex-1 pb-3 text-xs font-bold uppercase tracking-wider border-b-2 text-center transition flex items-center justify-center gap-2 ${
              activePurchaseModalTab === "history"
                ? "border-purple-600 text-purple-600 dark:text-purple-400"
                : "border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
            }`}
          >
            <History className="h-4 w-4" />
            <span>Purchase Details & Items (Row-Wise)</span>
          </button>
          <button
            type="button"
            onClick={() => setActivePurchaseModalTab("log")}
            className={`flex-1 pb-3 text-xs font-bold uppercase tracking-wider border-b-2 text-center transition flex items-center justify-center gap-2 ${
              activePurchaseModalTab === "log"
                ? "border-purple-600 text-purple-600 dark:text-purple-400"
                : "border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
            }`}
          >
            <Plus className="h-4 w-4" />
            <span>Log New Purchase / Lease Bill</span>
          </button>
        </div>

        {activePurchaseModalTab === "history" ? (
          <div className="space-y-4">
            {/* Search and Metadata */}
            <div className="flex flex-col sm:flex-row gap-3 justify-between items-center bg-gray-50 dark:bg-gray-800/40 p-4 rounded-xl border border-gray-150 dark:border-gray-800">
              <div className="relative w-full sm:w-72">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                  <Search className="h-4 w-4 text-gray-400" />
                </span>
                <input
                  type="text"
                  placeholder="Search items, POs, suppliers..."
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg text-xs text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>
              <div className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">
                Total Sourced Items: <span className="text-purple-600 dark:text-purple-400 font-mono text-xs font-bold bg-purple-50 dark:bg-purple-950/20 px-2.5 py-1 rounded ml-1">{filteredPurchaseItems.length}</span>
              </div>
            </div>

            {/* Row-Wise Purchases Table */}
            <div className="border border-gray-100 dark:border-gray-800 rounded-xl overflow-hidden bg-white dark:bg-gray-900 shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-gray-100 dark:border-gray-800">
                      <th className="px-4 py-3 bg-gray-50 dark:bg-gray-800 text-[10px] font-bold text-gray-400 uppercase tracking-wider">Date</th>
                      <th className="px-4 py-3 bg-gray-50 dark:bg-gray-800 text-[10px] font-bold text-gray-400 uppercase tracking-wider whitespace-nowrap">PO/Bill No</th>
                      <th className="px-4 py-3 bg-gray-50 dark:bg-gray-800 text-[10px] font-bold text-gray-400 uppercase tracking-wider">OEM Supplier</th>
                      <th className="px-4 py-3 bg-gray-50 dark:bg-gray-800 text-[10px] font-bold text-gray-400 uppercase tracking-wider whitespace-nowrap">Sourcing Mode</th>
                      <th className="px-4 py-3 bg-gray-50 dark:bg-gray-800 text-[10px] font-bold text-gray-400 uppercase tracking-wider">Item Description</th>
                      <th className="px-4 py-3 bg-gray-50 dark:bg-gray-800 text-[10px] font-bold text-gray-400 uppercase tracking-wider text-center">Qty</th>
                      <th className="px-4 py-3 bg-gray-50 dark:bg-gray-800 text-[10px] font-bold text-gray-400 uppercase tracking-wider text-right whitespace-nowrap">Unit Cost (₹)</th>
                      <th className="px-4 py-3 bg-gray-50 dark:bg-gray-800 text-[10px] font-bold text-gray-400 uppercase tracking-wider text-right whitespace-nowrap">Total Value (₹)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/60">
                    {filteredPurchaseItems.map((item, idx) => (
                      <tr key={idx} className="hover:bg-gray-50/50 dark:hover:bg-gray-850/20 transition-colors">
                        <td className="px-4 py-3 font-medium text-gray-600 dark:text-gray-300 whitespace-nowrap">{item.poDate}</td>
                        <td className="px-4 py-3 font-mono font-bold text-purple-600 dark:text-purple-400 whitespace-nowrap">{item.poNo}</td>
                        <td className="px-4 py-3 font-semibold text-gray-800 dark:text-gray-200">{item.vendorName}</td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                            item.sourcingMode === "Rented by us"
                              ? "bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400 border border-amber-100 dark:border-amber-900/30"
                              : "bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/30"
                          }`}>
                            {item.sourcingMode === "Rented by us" ? "Sub-Leased" : "Owned (CapEx)"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-300 font-medium">{item.description}</td>
                        <td className="px-4 py-3 text-center font-bold text-gray-900 dark:text-white font-mono">{item.qty}</td>
                        <td className="px-4 py-3 text-right font-mono text-gray-600 dark:text-gray-400">₹{item.rate.toLocaleString("en-IN")}</td>
                        <td className="px-4 py-3 text-right font-mono font-bold text-gray-900 dark:text-white">₹{item.amount.toLocaleString("en-IN")}</td>
                      </tr>
                    ))}
                    {filteredPurchaseItems.length === 0 && (
                      <tr>
                        <td colSpan={8} className="px-4 py-12 text-center text-gray-400 dark:text-gray-500 italic">
                          No purchase item records found matching your search.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-gray-100 dark:border-gray-800 pt-4">
              <button
                type="button"
                onClick={() => setActivePurchaseModalTab("log")}
                className="px-5 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-semibold shadow flex items-center gap-2 transition"
              >
                <Plus className="h-4 w-4" />
                <span>Log New Purchase</span>
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmitPurchase} className="space-y-4 text-xs">
            
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-gray-50 dark:bg-gray-800/40 p-4 rounded-xl border border-gray-150 dark:border-gray-800">
              <div>
                <label className="block text-gray-400 mb-1 font-semibold">OEM Supplier Profile</label>
                <select
                  required
                  value={purVendorId}
                  onChange={(e) => setPurVendorId(e.target.value)}
                  className="w-full py-2 px-3 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                >
                  <option value="">-- Choose OEM Supplier --</option>
                  {db.vendors.map(v => (
                    <option key={v.id} value={v.id}>{v.vendorName} (ID: {v.id})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-gray-400 mb-1 font-semibold">Sourcing Mode</label>
                <select
                  value={sourcingMode}
                  onChange={(e) => setSourcingMode(e.target.value as "Purchased" | "Rented by us")}
                  className="w-full py-2 px-3 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                >
                  <option value="Purchased">Purchase (CapEx - Owned Asset)</option>
                  <option value="Rented by us">Rent In (OpEx - Sub-Leased)</option>
                </select>
              </div>

              <div>
                <label className="block text-gray-400 mb-1 font-semibold">Purchase/Lease Date</label>
                <input type="date" required value={purDate} onChange={(e) => setPurDate(e.target.value)} className="w-full py-2 px-3 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500" />
              </div>

              <div>
                <label className="block text-gray-400 mb-1 font-semibold">Vendor Invoice / PO No.</label>
                <input type="text" required placeholder="e.g. BILL-9842" value={purBillNo} onChange={(e) => setPurBillNo(e.target.value)} className="w-full py-2 px-3 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500" />
              </div>
            </div>

            {/* Items Grid */}
            <div className="border border-gray-100 dark:border-gray-800 rounded-xl p-4 bg-gray-50 dark:bg-gray-800/20">
              <div className="flex justify-between items-center mb-3">
                <h4 className="font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wide">Procured Materials</h4>
                <button
                  type="button"
                  onClick={handleAddPurchaseLine}
                  className="px-2.5 py-1 bg-purple-50 dark:bg-purple-950/20 text-purple-600 dark:text-purple-400 font-bold rounded flex items-center gap-1 hover:bg-purple-100 transition cursor-pointer"
                >
                  <Plus className="h-3 w-3" />
                  <span>Add Component</span>
                </button>
              </div>

              <div className="space-y-4 max-h-[400px] overflow-y-auto pr-1">
                {purItems.map((item, idx) => (
                  <div key={idx} className="bg-white dark:bg-gray-900 p-3.5 rounded-xl border border-gray-200 dark:border-gray-800 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
                      <div className="sm:col-span-5">
                        <label className="block text-[10px] text-gray-400 mb-0.5 font-semibold">Item Description / Basic Title</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. HP EliteBook 840 G10"
                          value={item.description}
                          onChange={(e) => {
                            const copy = [...purItems];
                            copy[idx].description = e.target.value;
                            if (!copy[idx].brand) {
                              copy[idx].brand = e.target.value.split(" ")[0] || "";
                            }
                            if (!copy[idx].model) {
                              copy[idx].model = e.target.value.split(" ").slice(1).join(" ") || "";
                            }
                            setPurItems(copy);
                          }}
                          className="w-full py-1.5 px-2.5 border rounded bg-gray-50/50 dark:bg-gray-850 text-gray-900 dark:text-white"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[10px] text-gray-400 mb-0.5 font-semibold">Qty</label>
                        <input
                          type="number"
                          required
                          min="1"
                          value={item.qty}
                          onChange={(e) => {
                            const copy = [...purItems];
                            copy[idx].qty = Number(e.target.value);
                            setPurItems(copy);
                          }}
                          className="w-full py-1.5 px-2 border rounded bg-gray-50/50 dark:bg-gray-850 text-center text-gray-900 dark:text-white"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-[10px] text-gray-400 mb-0.5 font-semibold">Unit Procurement Cost (₹)</label>
                        <input
                          type="number"
                          required
                          value={item.rate}
                          onChange={(e) => {
                            const copy = [...purItems];
                            copy[idx].rate = Number(e.target.value);
                            setPurItems(copy);
                          }}
                          className="w-full py-1.5 px-2 border rounded bg-gray-50/50 dark:bg-gray-850 font-mono text-right text-gray-900 dark:text-white"
                        />
                      </div>
                      <div className="sm:col-span-2 text-right">
                        <button
                          type="button"
                          disabled={purItems.length === 1}
                          onClick={() => setPurItems(purItems.filter((_, i) => i !== idx))}
                          className="text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 p-2 rounded disabled:opacity-30 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4 inline" />
                        </button>
                      </div>
                    </div>

                    {/* Toggle for fleet registration */}
                    <div className="pt-2 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between">
                      <label className="inline-flex items-center space-x-2 cursor-pointer text-[10px] text-gray-500 font-bold uppercase tracking-wide">
                        <input
                          type="checkbox"
                          checked={!!item.registerAsAsset}
                          onChange={(e) => {
                            const copy = [...purItems];
                            copy[idx].registerAsAsset = e.target.checked;
                            setPurItems(copy);
                          }}
                          className="rounded text-purple-600 focus:ring-purple-500 h-3.5 w-3.5"
                        />
                        <span>Register & Map directly as Rental Fleet Asset</span>
                      </label>
                      {item.registerAsAsset && (
                        <span className="text-[10px] text-purple-500 font-semibold bg-purple-50 dark:bg-purple-950/20 px-2 py-0.5 rounded">
                          Automated Integration Active
                        </span>
                      )}
                    </div>

                    {/* Extended Asset Registration Form */}
                    {item.registerAsAsset && (
                      <div className="bg-purple-50/30 dark:bg-purple-950/5 p-3 rounded-xl border border-purple-100 dark:border-purple-900/40 grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                        <div>
                          <label className="block text-[10px] text-purple-700 dark:text-purple-400 font-semibold mb-0.5">Asset Category</label>
                          <select
                            value={item.category}
                            onChange={(e) => {
                              const copy = [...purItems];
                              copy[idx].category = e.target.value;
                              setPurItems(copy);
                            }}
                            className="w-full p-1 border rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                          >
                            {categoriesList.map(cat => (
                              <option key={cat} value={cat}>{cat}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] text-purple-700 dark:text-purple-400 font-semibold mb-0.5">Make / Brand</label>
                          <input
                            type="text"
                            required
                            value={item.brand}
                            onChange={(e) => {
                              const copy = [...purItems];
                              copy[idx].brand = e.target.value;
                              setPurItems(copy);
                            }}
                            placeholder="e.g. Dell"
                            className="w-full p-1 border rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-purple-700 dark:text-purple-400 font-semibold mb-0.5">Model Identifier</label>
                          <input
                            type="text"
                            required
                            value={item.model}
                            onChange={(e) => {
                              const copy = [...purItems];
                              copy[idx].model = e.target.value;
                              setPurItems(copy);
                            }}
                            placeholder="e.g. Latitude 5440"
                            className="w-full p-1 border rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] text-purple-700 dark:text-purple-400 font-semibold mb-0.5">
                            Base Serial No (Unique)
                          </label>
                          <input
                            type="text"
                            required
                            value={item.serialNumber}
                            onChange={(e) => {
                              const copy = [...purItems];
                              copy[idx].serialNumber = e.target.value;
                              setPurItems(copy);
                            }}
                            placeholder="e.g. DELL72109X"
                            className="w-full p-1 border rounded bg-white dark:bg-gray-800 font-mono text-gray-900 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-purple-700 dark:text-purple-400 font-semibold mb-0.5">Processor Specs</label>
                          <input
                            type="text"
                            value={item.processor}
                            onChange={(e) => {
                              const copy = [...purItems];
                              copy[idx].processor = e.target.value;
                              setPurItems(copy);
                            }}
                            className="w-full p-1 border rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-purple-700 dark:text-purple-400 font-semibold mb-0.5">RAM & Storage Config</label>
                          <div className="grid grid-cols-2 gap-1">
                            <input
                              type="text"
                              placeholder="16GB"
                              value={item.ram}
                              onChange={(e) => {
                                const copy = [...purItems];
                                copy[idx].ram = e.target.value;
                                setPurItems(copy);
                              }}
                              className="w-full p-1 border rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                            />
                            <input
                              type="text"
                              placeholder="512GB SSD"
                              value={item.storage}
                              onChange={(e) => {
                                const copy = [...purItems];
                                copy[idx].storage = e.target.value;
                                setPurItems(copy);
                              }}
                              className="w-full p-1 border rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                            />
                          </div>
                        </div>

                        <div className="sm:col-span-3">
                          <div className="flex items-center justify-between border-t border-purple-100 pt-2 mt-1">
                            <span className="text-[10px] text-purple-700 font-semibold">Target Client Rental Yield Rate:</span>
                            <div className="flex items-center space-x-1.5">
                              <span className="text-gray-400">₹</span>
                              <input
                                type="number"
                                value={item.rentalPrice}
                                onChange={(e) => {
                                  const copy = [...purItems];
                                  copy[idx].rentalPrice = Number(e.target.value);
                                  setPurItems(copy);
                                }}
                                className="w-24 p-1 border rounded bg-white dark:bg-gray-800 text-right font-mono font-bold text-purple-600"
                              />
                              <span className="text-gray-400">/ mo</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t pt-4">
              <button
                type="submit"
                className="px-5 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-semibold shadow transition cursor-pointer"
              >
                Record Bill In Store
              </button>
            </div>

          </form>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Procurement & Vendor Master
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Maintain OEM supplier directories, issue purchase logs, and audit replacement spare components.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => {
              resetForm();
              setIsModalOpen(true);
            }}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold flex items-center gap-2 shadow-xs transition"
          >
            <Plus className="h-4 w-4" />
            <span>Add Vendor</span>
          </button>
        </div>
      </div>

      {/* Filter bar */}
      <div className="relative max-w-md">
        <input
          type="text"
          placeholder="Search suppliers by name, ID, brand, contact..."
          value={searchVal}
          onChange={(e) => setSearchVal(e.target.value)}
          className="w-full pl-9 pr-4 py-2 text-xs bg-white dark:bg-slate-850 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
      </div>

      {/* Content Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Vendor list */}
        <div className="md:col-span-2 space-y-3">
          {filteredVendors.map((vend) => (
            <div 
              key={vend.id} 
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-2xl p-4 shadow-xs flex flex-col justify-between hover:border-slate-300 dark:hover:border-slate-700 transition"
            >
              <div className="flex justify-between items-start">
                <div className="flex items-center space-x-3">
                  <div className="w-9 h-9 bg-indigo-50 dark:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400 rounded-full flex items-center justify-center font-bold">
                    {vend.vendorName.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-bold text-slate-800 dark:text-slate-200">{vend.vendorName}</h3>
                      <span className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-[9px] font-mono rounded border border-slate-200 dark:border-slate-700 font-semibold" title="Vendor ID">
                        ID: {vend.id}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-400 font-medium">{vend.companyName}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-1.5">
                  <button
                    onClick={() => setSelectedVendorForLedger(vend)}
                    className="px-2.5 py-1 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-600 dark:text-slate-300 rounded text-[10px] font-bold border border-slate-200 dark:border-slate-700"
                  >
                    Purchase Log
                  </button>
                  <button
                    onClick={() => handleEdit(vend)}
                    className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400 rounded text-[10px] font-bold"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(vend.id)}
                    className="p-1 text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/20 rounded"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-slate-100 dark:border-slate-850 text-[11px] text-slate-600 dark:text-slate-400">
                <div className="flex items-center space-x-1.5">
                  <Phone className="h-3 w-3 text-slate-400" />
                  <span>{vend.phone}</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <Mail className="h-3 w-3 text-slate-400" />
                  <span className="truncate">{vend.email}</span>
                </div>
                <div className="flex items-center space-x-1.5 col-span-2">
                  <MapPin className="h-3 w-3 text-slate-400" />
                  <span className="truncate">{vend.address}</span>
                </div>
              </div>
            </div>
          ))}

          {filteredVendors.length === 0 && (
            <p className="text-center text-gray-400 py-12 italic">No vendor profiles configured.</p>
          )}
        </div>

        {/* Procurement ledger sidebar */}
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-5 h-fit space-y-4 shadow-sm text-xs">
          <div className="border-b pb-2">
            <h3 className="font-bold text-gray-800 dark:text-gray-200 flex items-center justify-between">
              <span>Spares & Asset Purchases</span>
              <Activity className="h-4 w-4 text-purple-500" />
            </h3>
            <p className="text-[10px] text-gray-400 mt-0.5">
              {selectedVendorForLedger ? `Procured items from ${selectedVendorForLedger.vendorName}` : "Select a purchase log on the left to review procurement ledgers."}
            </p>
          </div>

          {selectedVendorForLedger ? (
            <div className="space-y-3 max-h-[360px] overflow-y-auto">
              {db.purchaseOrders?.filter(p => p.vendorId === selectedVendorForLedger.id).map((pur, idx) => (
                <div key={idx} className="p-3 bg-gray-50 dark:bg-gray-800/40 rounded-xl border space-y-1.5">
                  <div className="flex justify-between font-bold">
                    <span>PO/Bill: {pur.poNo}</span>
                    <span className="text-purple-600 font-mono">₹{pur.grandTotal.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="text-[10px] text-gray-400 font-medium">Purchased: {pur.poDate}</div>
                  <div className="border-t pt-1.5 space-y-1">
                    {pur.items.map((item: any, i: number) => (
                      <div key={i} className="flex justify-between text-[10px] text-gray-500">
                        <span>{item.description} (x{item.qty})</span>
                        <span>₹{item.rate}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
              {(!db.purchaseOrders || db.purchaseOrders.filter(p => p.vendorId === selectedVendorForLedger.id).length === 0) && (
                <p className="text-center text-gray-400 py-6 italic">No procurement bills recorded against this profile.</p>
              )}
            </div>
          ) : (
            <div className="text-center py-12 text-gray-400 italic">
              Select "Purchase Log" to trace hardware delivery bills and spare stocks.
            </div>
          )}
        </div>

      </div>

      {/* CREATE/EDIT VENDOR MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl w-full max-w-xl p-6 shadow-2xl">
            
            <div className="flex justify-between items-center mb-5 border-b pb-3">
              <h2 className="text-base font-bold text-gray-900 dark:text-white uppercase tracking-wider">
                {editingVendor ? "Configure OEM Vendor profile" : "Create New Supplier Profile"}
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="p-1 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 text-gray-500 rounded-full">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitVendor} className="space-y-4 text-xs">
              
              {editingVendor ? (
                <div className="p-3 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700/60 rounded-xl flex items-center justify-between">
                  <span className="text-slate-500 font-medium font-sans">System Assigned Vendor ID:</span>
                  <span className="font-mono text-indigo-600 dark:text-indigo-400 font-bold bg-white dark:bg-slate-900 px-2.5 py-1 rounded border border-slate-200 dark:border-slate-800 text-sm">
                    {editingVendor.id}
                  </span>
                </div>
              ) : (
                <div className="p-3 bg-slate-50 dark:bg-slate-850/50 border border-slate-100 dark:border-slate-800/80 rounded-xl flex items-center justify-between text-slate-400 text-[10px]">
                  <span>System Assigned Vendor ID:</span>
                  <span className="font-mono italic font-semibold">Will be auto-generated</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                <div>
                  <label className="block text-gray-400 mb-1">Vendor Manager Full Name</label>
                  <input type="text" required value={vendorName} onChange={(e) => setVendorName(e.target.value)} className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border rounded-lg text-gray-900 dark:text-white" />
                </div>

                <div>
                  <label className="block text-gray-400 mb-1">Company Registered Name</label>
                  <input type="text" required value={companyName} onChange={(e) => setCompanyName(e.target.value)} className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border rounded-lg text-gray-900 dark:text-white" />
                </div>

                <div>
                  <label className="block text-gray-400 mb-1">Email ID</label>
                  <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border rounded-lg" />
                </div>

                <div>
                  <label className="block text-gray-400 mb-1">Phone Number</label>
                  <input type="text" required value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border rounded-lg" />
                </div>

                <div>
                  <label className="block text-gray-400 mb-1">GSTIN (Optional)</label>
                  <input type="text" maxLength={15} value={gstin} onChange={(e) => setGstin(e.target.value.toUpperCase())} className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border rounded-lg font-mono text-gray-900 dark:text-white" />
                </div>

                <div>
                  <label className="block text-gray-400 mb-1">Corporate Contact Person</label>
                  <input type="text" required value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border rounded-lg" />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-gray-400 mb-1">Office / Warehouse Address</label>
                  <input type="text" required value={address} onChange={(e) => setAddress(e.target.value)} className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border rounded-lg" />
                </div>

                <div>
                  <label className="block text-gray-400 mb-1">Payment Term Duration</label>
                  <select value={paymentTerms} onChange={(e) => setPaymentTerms(e.target.value)} className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border rounded-lg text-gray-900 dark:text-white">
                    <option value="Net 15">Net 15 Days</option>
                    <option value="Net 30">Net 30 Days</option>
                    <option value="Net 45">Net 45 Days</option>
                    <option value="Immediate">Immediate / Advance cash</option>
                  </select>
                </div>

              </div>

              <div className="flex justify-end gap-3 border-t pt-4">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 text-gray-600 dark:text-gray-400 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-semibold shadow"
                >
                  Save Vendor Profile
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* LOG PROCUREMENT PO / BILL MODAL */}
      {isPurchaseOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex justify-end">
          {/* Backdrop overlay to close drawer on click outside */}
          <div className="absolute inset-0" onClick={() => setIsPurchaseOpen(false)} />
          
          <div className={`relative bg-white dark:bg-gray-900 border-l border-gray-200 dark:border-gray-800 rounded-l-3xl h-full w-full ${activePurchaseModalTab === "history" ? "max-w-5xl" : "max-w-3xl"} p-8 shadow-2xl overflow-y-auto flex flex-col transition-all duration-300`}>
            
            <div className="flex justify-between items-center mb-6 border-b pb-4">
              <h2 className="text-base font-bold text-gray-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                <Laptop className="h-5 w-5 text-purple-500" />
                Log Sourcing Purchase Bill & Sub-Lease
              </h2>
              <button onClick={() => setIsPurchaseOpen(false)} className="p-1 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 text-gray-500 rounded-full">
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* TAB SELECTOR */}
            <div className="flex border-b border-gray-200 dark:border-gray-800 mb-5">
              <button
                type="button"
                onClick={() => setActivePurchaseModalTab("history")}
                className={`flex-1 pb-3 text-xs font-bold uppercase tracking-wider border-b-2 text-center transition flex items-center justify-center gap-2 ${
                  activePurchaseModalTab === "history"
                    ? "border-purple-600 text-purple-600 dark:text-purple-400"
                    : "border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                }`}
              >
                <History className="h-4 w-4" />
                <span>Purchase Details & Items (Row-Wise)</span>
              </button>
              <button
                type="button"
                onClick={() => setActivePurchaseModalTab("log")}
                className={`flex-1 pb-3 text-xs font-bold uppercase tracking-wider border-b-2 text-center transition flex items-center justify-center gap-2 ${
                  activePurchaseModalTab === "log"
                    ? "border-purple-600 text-purple-600 dark:text-purple-400"
                    : "border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                }`}
              >
                <Plus className="h-4 w-4" />
                <span>Log New Purchase / Lease Bill</span>
              </button>
            </div>

            {activePurchaseModalTab === "history" ? (
              <div className="space-y-4">
                {/* Search and Metadata */}
                <div className="flex flex-col sm:flex-row gap-3 justify-between items-center bg-gray-50 dark:bg-gray-800/40 p-4 rounded-xl border">
                  <div className="relative w-full sm:w-72">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                      <Search className="h-4 w-4 text-gray-400" />
                    </span>
                    <input
                      type="text"
                      placeholder="Search items, POs, suppliers..."
                      value={historySearch}
                      onChange={(e) => setHistorySearch(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 bg-white dark:bg-gray-900 border rounded-lg text-xs text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                  <div className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">
                    Total Sourced Items: <span className="text-purple-600 dark:text-purple-400 font-mono text-xs font-bold bg-purple-50 dark:bg-purple-950/20 px-2.5 py-1 rounded ml-1">{filteredPurchaseItems.length}</span>
                  </div>
                </div>

                {/* Row-Wise Purchases Table */}
                <div className="border border-gray-100 dark:border-gray-800 rounded-xl overflow-hidden bg-white dark:bg-gray-900 shadow-sm">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-gray-100 dark:border-gray-800">
                          <th className="px-4 py-3 bg-gray-50 dark:bg-gray-800 text-[10px] font-bold text-gray-400 uppercase tracking-wider">Date</th>
                          <th className="px-4 py-3 bg-gray-50 dark:bg-gray-800 text-[10px] font-bold text-gray-400 uppercase tracking-wider whitespace-nowrap">PO/Bill No</th>
                          <th className="px-4 py-3 bg-gray-50 dark:bg-gray-800 text-[10px] font-bold text-gray-400 uppercase tracking-wider">OEM Supplier</th>
                          <th className="px-4 py-3 bg-gray-50 dark:bg-gray-800 text-[10px] font-bold text-gray-400 uppercase tracking-wider whitespace-nowrap">Sourcing Mode</th>
                          <th className="px-4 py-3 bg-gray-50 dark:bg-gray-800 text-[10px] font-bold text-gray-400 uppercase tracking-wider">Item Description</th>
                          <th className="px-4 py-3 bg-gray-50 dark:bg-gray-800 text-[10px] font-bold text-gray-400 uppercase tracking-wider text-center">Qty</th>
                          <th className="px-4 py-3 bg-gray-50 dark:bg-gray-800 text-[10px] font-bold text-gray-400 uppercase tracking-wider text-right whitespace-nowrap">Unit Cost (₹)</th>
                          <th className="px-4 py-3 bg-gray-50 dark:bg-gray-800 text-[10px] font-bold text-gray-400 uppercase tracking-wider text-right whitespace-nowrap">Total Value (₹)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-gray-800/60">
                        {filteredPurchaseItems.map((item, idx) => (
                          <tr key={idx} className="hover:bg-gray-50/50 dark:hover:bg-gray-850/20 transition-colors">
                            <td className="px-4 py-3 font-medium text-gray-600 dark:text-gray-300 whitespace-nowrap">{item.poDate}</td>
                            <td className="px-4 py-3 font-mono font-bold text-purple-600 dark:text-purple-400 whitespace-nowrap">{item.poNo}</td>
                            <td className="px-4 py-3 font-semibold text-gray-800 dark:text-gray-200">{item.vendorName}</td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                                item.sourcingMode === "Rented by us"
                                  ? "bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400 border border-amber-100 dark:border-amber-900/30"
                                  : "bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/30"
                              }`}>
                                {item.sourcingMode === "Rented by us" ? "Sub-Leased" : "Owned (CapEx)"}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-gray-700 dark:text-gray-300 font-medium">{item.description}</td>
                            <td className="px-4 py-3 text-center font-bold text-gray-900 dark:text-white font-mono">{item.qty}</td>
                            <td className="px-4 py-3 text-right font-mono text-gray-600 dark:text-gray-400">₹{item.rate.toLocaleString("en-IN")}</td>
                            <td className="px-4 py-3 text-right font-mono font-bold text-gray-900 dark:text-white">₹{item.amount.toLocaleString("en-IN")}</td>
                          </tr>
                        ))}
                        {filteredPurchaseItems.length === 0 && (
                          <tr>
                            <td colSpan={8} className="px-4 py-12 text-center text-gray-400 dark:text-gray-500 italic">
                              No purchase item records found matching your search.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="flex justify-end gap-3 border-t pt-4">
                  <button
                    type="button"
                    onClick={() => setIsPurchaseOpen(false)}
                    className="px-5 py-2 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 text-gray-600 dark:text-gray-400 rounded-lg font-semibold"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    onClick={() => setActivePurchaseModalTab("log")}
                    className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-semibold shadow flex items-center gap-2"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Log New Purchase</span>
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitPurchase} className="space-y-4 text-xs">
                
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-gray-50 dark:bg-gray-800/40 p-4 rounded-xl border">
                  <div>
                    <label className="block text-gray-400 mb-1 font-semibold">OEM Supplier Profile</label>
                    <select
                      required
                      value={purVendorId}
                      onChange={(e) => setPurVendorId(e.target.value)}
                      className="w-full py-2 px-3 bg-white dark:bg-gray-900 border rounded-lg text-gray-900 dark:text-white"
                    >
                      <option value="">-- Choose OEM Supplier --</option>
                      {db.vendors.map(v => (
                        <option key={v.id} value={v.id}>{v.vendorName} (ID: {v.id})</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-gray-400 mb-1 font-semibold">Sourcing Mode</label>
                    <select
                      value={sourcingMode}
                      onChange={(e) => setSourcingMode(e.target.value as "Purchased" | "Rented by us")}
                      className="w-full py-2 px-3 bg-white dark:bg-gray-900 border rounded-lg text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500"
                    >
                      <option value="Purchased">Purchase (CapEx - Owned Asset)</option>
                      <option value="Rented by us">Rent In (OpEx - Sub-Leased)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-gray-400 mb-1 font-semibold">Purchase/Lease Date</label>
                    <input type="date" required value={purDate} onChange={(e) => setPurDate(e.target.value)} className="w-full py-2 px-3 bg-white dark:bg-gray-900 border rounded-lg text-gray-900 dark:text-white" />
                  </div>

                  <div>
                    <label className="block text-gray-400 mb-1 font-semibold">Vendor Invoice / PO No.</label>
                    <input type="text" required placeholder="e.g. BILL-9842" value={purBillNo} onChange={(e) => setPurBillNo(e.target.value)} className="w-full py-2 px-3 bg-white dark:bg-gray-900 border rounded-lg text-gray-900 dark:text-white" />
                  </div>
                </div>

                {/* Items Grid */}
                <div className="border border-gray-100 dark:border-gray-800 rounded-xl p-4 bg-gray-50 dark:bg-gray-800/20">
                  <div className="flex justify-between items-center mb-3">
                    <h4 className="font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wide">Procured Materials</h4>
                    <button
                      type="button"
                      onClick={handleAddPurchaseLine}
                      className="px-2.5 py-1 bg-purple-50 dark:bg-purple-950/20 text-purple-600 dark:text-purple-400 font-bold rounded flex items-center gap-1 hover:bg-purple-100 transition"
                    >
                      <Plus className="h-3 w-3" />
                      <span>Add Component</span>
                    </button>
                  </div>

                  <div className="space-y-4 max-h-[300px] overflow-y-auto pr-1">
                    {purItems.map((item, idx) => (
                      <div key={idx} className="bg-white dark:bg-gray-900 p-3.5 rounded-xl border border-gray-200 dark:border-gray-850 space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
                          <div className="sm:col-span-5">
                            <label className="block text-[10px] text-gray-400 mb-0.5 font-semibold">Item Description / Basic Title</label>
                            <input
                              type="text"
                              required
                              placeholder="e.g. HP EliteBook 840 G10"
                              value={item.description}
                              onChange={(e) => {
                                const copy = [...purItems];
                                copy[idx].description = e.target.value;
                                // Auto-fill brand if empty
                                if (!copy[idx].brand) {
                                  copy[idx].brand = e.target.value.split(" ")[0] || "";
                                }
                                if (!copy[idx].model) {
                                  copy[idx].model = e.target.value.split(" ").slice(1).join(" ") || "";
                                }
                                setPurItems(copy);
                              }}
                              className="w-full py-1.5 px-2.5 border rounded bg-gray-50/50 dark:bg-gray-850"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="block text-[10px] text-gray-400 mb-0.5 font-semibold">Qty</label>
                            <input
                              type="number"
                              required
                              min="1"
                              value={item.qty}
                              onChange={(e) => {
                                const copy = [...purItems];
                                copy[idx].qty = Number(e.target.value);
                                setPurItems(copy);
                              }}
                              className="w-full py-1.5 px-2 border rounded bg-gray-50/50 dark:bg-gray-850 text-center"
                            />
                          </div>
                          <div className="sm:col-span-3">
                            <label className="block text-[10px] text-gray-400 mb-0.5 font-semibold">Unit Procurement Cost (₹)</label>
                            <input
                              type="number"
                              required
                              value={item.rate}
                              onChange={(e) => {
                                const copy = [...purItems];
                                copy[idx].rate = Number(e.target.value);
                                setPurItems(copy);
                              }}
                              className="w-full py-1.5 px-2 border rounded bg-gray-50/50 dark:bg-gray-850 font-mono text-right"
                            />
                          </div>
                          <div className="sm:col-span-2 text-right">
                            <button
                              type="button"
                              disabled={purItems.length === 1}
                              onClick={() => setPurItems(purItems.filter((_, i) => i !== idx))}
                              className="text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 p-2 rounded disabled:opacity-30"
                            >
                              <Trash2 className="h-4 w-4 inline" />
                            </button>
                          </div>
                        </div>

                        {/* Toggle for fleet registration */}
                        <div className="pt-2 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between">
                          <label className="inline-flex items-center space-x-2 cursor-pointer text-[10px] text-gray-500 font-bold uppercase tracking-wide">
                            <input
                              type="checkbox"
                              checked={!!item.registerAsAsset}
                              onChange={(e) => {
                                const copy = [...purItems];
                                copy[idx].registerAsAsset = e.target.checked;
                                setPurItems(copy);
                              }}
                              className="rounded text-purple-600 focus:ring-purple-500 h-3.5 w-3.5"
                            />
                            <span>Register & Map directly as Rental Fleet Asset</span>
                          </label>
                          {item.registerAsAsset && (
                            <span className="text-[10px] text-purple-500 font-semibold bg-purple-50 dark:bg-purple-950/20 px-2 py-0.5 rounded">
                              Automated Integration Active
                            </span>
                          )}
                        </div>

                        {/* Extended Asset Registration Form */}
                        {item.registerAsAsset && (
                          <div className="bg-purple-50/30 dark:bg-purple-950/5 p-3 rounded-xl border border-purple-100 dark:border-purple-900/40 grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                            <div>
                              <label className="block text-[10px] text-purple-700 dark:text-purple-400 font-semibold mb-0.5">Asset Category</label>
                              <select
                                value={item.category}
                                onChange={(e) => {
                                  const copy = [...purItems];
                                  copy[idx].category = e.target.value;
                                  setPurItems(copy);
                                }}
                                className="w-full p-1 border rounded bg-white dark:bg-gray-800"
                              >
                                {categoriesList.map(cat => (
                                  <option key={cat} value={cat}>{cat}</option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label className="block text-[10px] text-purple-700 dark:text-purple-400 font-semibold mb-0.5">Make / Brand</label>
                              <input
                                type="text"
                                required
                                value={item.brand}
                                onChange={(e) => {
                                  const copy = [...purItems];
                                  copy[idx].brand = e.target.value;
                                  setPurItems(copy);
                                }}
                                placeholder="e.g. Dell"
                                className="w-full p-1 border rounded bg-white dark:bg-gray-800"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] text-purple-700 dark:text-purple-400 font-semibold mb-0.5">Model Identifier</label>
                              <input
                                type="text"
                                required
                                value={item.model}
                                onChange={(e) => {
                                  const copy = [...purItems];
                                  copy[idx].model = e.target.value;
                                  setPurItems(copy);
                                }}
                                placeholder="e.g. Latitude 5440"
                                className="w-full p-1 border rounded bg-white dark:bg-gray-800"
                              />
                            </div>

                            <div>
                              <label className="block text-[10px] text-purple-700 dark:text-purple-400 font-semibold mb-0.5">
                                Base Serial No (Unique)
                              </label>
                              <input
                                type="text"
                                required
                                value={item.serialNumber}
                                onChange={(e) => {
                                  const copy = [...purItems];
                                  copy[idx].serialNumber = e.target.value;
                                  setPurItems(copy);
                                }}
                                placeholder="e.g. DELL72109X"
                                className="w-full p-1 border rounded bg-white dark:bg-gray-800 font-mono"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] text-purple-700 dark:text-purple-400 font-semibold mb-0.5">Processor Specs</label>
                              <input
                                type="text"
                                value={item.processor}
                                onChange={(e) => {
                                  const copy = [...purItems];
                                  copy[idx].processor = e.target.value;
                                  setPurItems(copy);
                                }}
                                className="w-full p-1 border rounded bg-white dark:bg-gray-800"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] text-purple-700 dark:text-purple-400 font-semibold mb-0.5">RAM & Storage Config</label>
                              <div className="grid grid-cols-2 gap-1">
                                <input
                                  type="text"
                                  placeholder="16GB"
                                  value={item.ram}
                                  onChange={(e) => {
                                    const copy = [...purItems];
                                    copy[idx].ram = e.target.value;
                                    setPurItems(copy);
                                  }}
                                  className="w-full p-1 border rounded bg-white dark:bg-gray-800"
                                />
                                <input
                                  type="text"
                                  placeholder="512GB SSD"
                                  value={item.storage}
                                  onChange={(e) => {
                                    const copy = [...purItems];
                                    copy[idx].storage = e.target.value;
                                    setPurItems(copy);
                                  }}
                                  className="w-full p-1 border rounded bg-white dark:bg-gray-800"
                                />
                              </div>
                            </div>

                            <div className="sm:col-span-3">
                              <div className="flex items-center justify-between border-t border-purple-100 pt-2 mt-1">
                                <span className="text-[10px] text-purple-700 font-semibold">Target Client Rental Yield Rate:</span>
                                <div className="flex items-center space-x-1.5">
                                  <span className="text-gray-400">₹</span>
                                  <input
                                    type="number"
                                    value={item.rentalPrice}
                                    onChange={(e) => {
                                      const copy = [...purItems];
                                      copy[idx].rentalPrice = Number(e.target.value);
                                      setPurItems(copy);
                                    }}
                                    className="w-24 p-1 border rounded bg-white dark:bg-gray-800 text-right font-mono font-bold text-purple-600"
                                  />
                                  <span className="text-gray-400">/ mo</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end gap-3 border-t pt-4">
                  <button
                    type="button"
                    onClick={() => setIsPurchaseOpen(false)}
                    className="px-4 py-2 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 text-gray-600 dark:text-gray-400 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-semibold shadow"
                  >
                    Record Bill In Store
                  </button>
                </div>

              </form>
            )}

          </div>
        </div>
      )}

    </div>
  );
}
