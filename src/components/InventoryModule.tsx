import React from "react";
import { 
  DatabaseSchema, 
  Asset, 
  AssetCategory, 
  AssetStatus 
} from "../types";
import { 
  Search, 
  Cpu, 
  HardDrive, 
  TrendingUp, 
  DollarSign, 
  Package, 
  ExternalLink, 
  CheckCircle, 
  Info,
  Calendar,
  Layers,
  ArrowRight
} from "lucide-react";

interface InventoryModuleProps {
  db: DatabaseSchema;
  onNavigate?: (tab: string) => void;
}

export default function InventoryModule({ db, onNavigate }: InventoryModuleProps) {
  const [activeSubTab, setActiveSubTab] = React.useState<"purchased" | "rented_in" | "rented_out">("purchased");
  const [searchVal, setSearchVal] = React.useState("");
  const [selectedCategory, setSelectedCategory] = React.useState<string>("All");
  const [selectedAsset, setSelectedAsset] = React.useState<Asset | null>(null);

  // 1. Items Purchased & Available
  const purchasedAvailable = db.assets.filter(a => 
    (a.acquisitionType === "Purchased" || !a.acquisitionType) && 
    a.status === AssetStatus.AVAILABLE
  );

  // 2. Items Rented by Us & Available
  const rentedInAvailable = db.assets.filter(a => 
    a.acquisitionType === "Rented by us" && 
    a.status === AssetStatus.AVAILABLE
  );

  // 3. Items Given for Rental (status is Rented, whether purchased or rented-in)
  const rentedOut = db.assets.filter(a => 
    a.status === AssetStatus.RENTED
  );

  // Filter based on active tab & sub-filters
  const getActiveList = () => {
    switch (activeSubTab) {
      case "purchased":
        return purchasedAvailable;
      case "rented_in":
        return rentedInAvailable;
      case "rented_out":
        return rentedOut;
      default:
        return [];
    }
  };

  const filteredItems = getActiveList().filter(item => {
    const matchesSearch = 
      item.brand.toLowerCase().includes(searchVal.toLowerCase()) ||
      item.model.toLowerCase().includes(searchVal.toLowerCase()) ||
      item.serialNumber.toLowerCase().includes(searchVal.toLowerCase()) ||
      item.assetId.toLowerCase().includes(searchVal.toLowerCase()) ||
      (item.processor && item.processor.toLowerCase().includes(searchVal.toLowerCase()));

    const matchesCategory = selectedCategory === "All" || item.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  // Calculate stats
  const totalPurchasedCost = purchasedAvailable.reduce((acc, a) => acc + (a.purchaseCost || 0), 0);
  const prospectivePurchasedYield = purchasedAvailable.reduce((acc, a) => acc + (a.rentalPrice || 0), 0);
  
  const totalRentedInPotentialYield = rentedInAvailable.reduce((acc, a) => acc + (a.rentalPrice || 0), 0);
  
  const currentMonthlyRentalRevenue = rentedOut.reduce((acc, a) => acc + (a.rentalPrice || 0), 0);

  // Helper to find vendor name
  const getVendorName = (vendorId?: string) => {
    if (!vendorId) return "N/A";
    const vend = db.vendors.find(v => v.id === vendorId);
    return vend ? vend.vendorName : vendorId;
  };

  return (
    <div className="space-y-6">
      {/* Header section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Package className="h-5 w-5 text-indigo-600" />
            Inventory Fleet & Sourcing Dashboard
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Segmented tracking of purchased assets, sub-leased client fleet, and active rental allocations.
          </p>
        </div>
        
        {onNavigate && (
          <button
            onClick={() => onNavigate("asset_report")}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold flex items-center gap-2 shadow-xs transition"
          >
            <span>Manage All Fleet Assets</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Corporate Sourcing Status Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Purchased Available */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-3">
              <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">Purchased (Available)</span>
              <span className="p-1.5 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 rounded-lg">
                <CheckCircle className="h-4 w-4" />
              </span>
            </div>
            <h3 className="text-2xl font-bold text-slate-900 dark:text-white font-mono">
              {purchasedAvailable.length} <span className="text-xs font-sans text-slate-400">units</span>
            </h3>
            <p className="text-[10px] text-slate-400 dark:text-slate-500 font-medium mt-1">
              CapEx Sourced • Owned Fleet Asset Inventory
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-850 flex justify-between text-[11px] font-mono">
            <span className="text-slate-500">Asset Value:</span>
            <span className="font-bold text-slate-800 dark:text-slate-200">₹{totalPurchasedCost.toLocaleString("en-IN")}</span>
          </div>
        </div>

        {/* Rented-In / Sub-leased */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-3">
              <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">Rented By Us (Available)</span>
              <span className="p-1.5 bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400 rounded-lg">
                <TrendingUp className="h-4 w-4" />
              </span>
            </div>
            <h3 className="text-2xl font-bold text-slate-900 dark:text-white font-mono">
              {rentedInAvailable.length} <span className="text-xs font-sans text-slate-400">units</span>
            </h3>
            <p className="text-[10px] text-slate-400 dark:text-slate-500 font-medium mt-1">
              Sub-leased Sourced • In Store, Ready for Hire
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-850 flex justify-between text-[11px] font-mono">
            <span className="text-slate-500">Est. Rental Value:</span>
            <span className="font-bold text-slate-800 dark:text-slate-200">₹{totalRentedInPotentialYield.toLocaleString("en-IN")}/mo</span>
          </div>
        </div>

        {/* Given For Rental */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-3">
              <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">Given for Rental</span>
              <span className="p-1.5 bg-indigo-50 dark:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400 rounded-lg">
                <DollarSign className="h-4 w-4" />
              </span>
            </div>
            <h3 className="text-2xl font-bold text-slate-900 dark:text-white font-mono">
              {rentedOut.length} <span className="text-xs font-sans text-slate-400">units</span>
            </h3>
            <p className="text-[10px] text-slate-400 dark:text-slate-500 font-medium mt-1">
              Active Leases (Sourced via Purchase or Rent)
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-850 flex justify-between text-[11px] font-mono">
            <span className="text-slate-500">Current MRR:</span>
            <span className="font-bold text-indigo-600 dark:text-indigo-400">₹{currentMonthlyRentalRevenue.toLocaleString("en-IN")}/mo</span>
          </div>
        </div>
      </div>

      {/* Filter and Tab Section Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-4">
        {/* Navigation Tabs */}
        <div className="flex flex-wrap border-b border-slate-100 dark:border-slate-800 pb-2 gap-2">
          <button
            onClick={() => { setActiveSubTab("purchased"); setSearchVal(""); }}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 ${
              activeSubTab === "purchased"
                ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-100/50 dark:border-emerald-900/30"
                : "text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-850"
            }`}
          >
            <span>Items Purchased (Available)</span>
            <span className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-[10px] font-mono font-bold text-slate-500 dark:text-slate-400">
              {purchasedAvailable.length}
            </span>
          </button>

          <button
            onClick={() => { setActiveSubTab("rented_in"); setSearchVal(""); }}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 ${
              activeSubTab === "rented_in"
                ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-100/50 dark:border-emerald-900/30"
                : "text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-850"
            }`}
          >
            <span>Items Rented by Us (Available)</span>
            <span className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-[10px] font-mono font-bold text-slate-500 dark:text-slate-400">
              {rentedInAvailable.length}
            </span>
          </button>

          <button
            onClick={() => { setActiveSubTab("rented_out"); setSearchVal(""); }}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 ${
              activeSubTab === "rented_out"
                ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-100/50 dark:border-emerald-900/30"
                : "text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-850"
            }`}
          >
            <span>Items Given for Rental (Hired Out)</span>
            <span className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-[10px] font-mono font-bold text-slate-500 dark:text-slate-400">
              {rentedOut.length}
            </span>
          </button>
        </div>

        {/* Sub search & Category dropdown filter */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <input
              type="text"
              placeholder={`Search by model, specs, serial or asset ID in ${activeSubTab === "purchased" ? "purchased list" : activeSubTab === "rented_in" ? "rented-in list" : "hired out list"}...`}
              value={searchVal}
              onChange={(e) => setSearchVal(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
          </div>

          <div className="flex items-center space-x-2">
            <span className="text-xs text-slate-400 whitespace-nowrap">Filter Category:</span>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="py-1.5 px-3 text-xs bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="All">All Categories</option>
              {Object.values(AssetCategory).map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Display descriptive info note */}
        <div className="p-3 bg-slate-50 dark:bg-slate-850/60 border border-slate-100 dark:border-slate-800 rounded-xl flex items-start gap-2.5 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
          <Info className="h-4 w-4 text-indigo-500 flex-shrink-0 mt-0.5" />
          <div>
            {activeSubTab === "purchased" && (
              <span>This list displays company-owned inventory assets purchased from OEMs / Suppliers. These are currently <strong>Available</strong> in our warehouse/store to be rented out or sold.</span>
            )}
            {activeSubTab === "rented_in" && (
              <span>These are assets we have <strong>sub-leased/rented in</strong> from partner vendors (OEM suppliers). They are currently <strong>Available</strong> in our store ready to be sub-leased to clients for high rental margins.</span>
            )}
            {activeSubTab === "rented_out" && (
              <span>All assets currently deployed to customer project locations. This includes both owned (Purchased) and sub-leased (Rented by Us) machines currently generating monthly rental revenue.</span>
            )}
          </div>
        </div>

        {/* Dynamic Table / Grid */}
        {filteredItems.length === 0 ? (
          <div className="py-12 text-center text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
            <Package className="h-8 w-8 mx-auto text-slate-300 dark:text-slate-700 mb-2" />
            <p className="text-xs font-semibold">No equipment matches found</p>
            <p className="text-[10px] text-slate-400 mt-1">Try adjusting your filters or search terms</p>
          </div>
        ) : (
          <div className="overflow-x-auto border border-slate-100 dark:border-slate-800/80 rounded-xl">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-850 text-slate-400 font-bold border-b border-slate-100 dark:border-slate-800">
                  <th className="p-3">Asset Code</th>
                  <th className="p-3">Make & Model</th>
                  <th className="p-3">Specs (CPU/RAM/Drive)</th>
                  <th className="p-3">Sourcing Type</th>
                  <th className="p-3">Commercial Metrics</th>
                  <th className="p-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/40">
                {filteredItems.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/55 dark:hover:bg-slate-850/40 transition">
                    <td className="p-3">
                      <div className="space-y-1">
                        <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono text-[10px] rounded font-semibold text-slate-600 dark:text-slate-300">
                          {item.assetId}
                        </span>
                        <div className="text-[9px] text-slate-400 font-mono">S/N: {item.serialNumber}</div>
                      </div>
                    </td>
                    <td className="p-3">
                      <div className="font-bold text-slate-800 dark:text-slate-200">{item.brand} {item.model}</div>
                      <div className="text-[10px] text-slate-400 font-medium">{item.category}</div>
                    </td>
                    <td className="p-3">
                      <div className="space-y-1 max-w-[200px] truncate text-slate-500 dark:text-slate-400">
                        <div className="flex items-center gap-1">
                          <Cpu className="h-3 w-3 text-slate-400" />
                          <span>{item.processor || "N/A"}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <HardDrive className="h-3 w-3 text-slate-400" />
                          <span>{item.ram} / {item.storage}</span>
                        </div>
                      </div>
                    </td>
                    <td className="p-3">
                      <div className="space-y-1">
                        <span className={`px-2 py-0.5 text-[9px] font-bold rounded-sm uppercase ${
                          item.acquisitionType === "Rented by us"
                            ? "bg-amber-50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-400 border border-amber-100 dark:border-amber-900"
                            : "bg-teal-50 dark:bg-teal-950/20 text-teal-700 dark:text-teal-400 border border-teal-100 dark:border-teal-900"
                        }`}>
                          {item.acquisitionType || "Purchased"}
                        </span>
                        
                        {item.purchaseVendorId && (
                          <div className="text-[9px] text-slate-400 max-w-[120px] truncate" title={getVendorName(item.purchaseVendorId)}>
                            Vendor: {getVendorName(item.purchaseVendorId)}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="p-3">
                      <div className="space-y-1">
                        {item.status === AssetStatus.RENTED ? (
                          <div className="text-[10px] text-indigo-600 dark:text-indigo-400 font-bold font-mono">
                            Hired at: ₹{item.rentalPrice.toLocaleString("en-IN")}/mo
                          </div>
                        ) : (
                          <div className="text-[10px] text-emerald-600 font-bold font-mono">
                            Yield rate: ₹{item.rentalPrice.toLocaleString("en-IN")}/mo
                          </div>
                        )}
                        
                        {(item.acquisitionType === "Purchased" || !item.acquisitionType) ? (
                          <div className="text-[9px] text-slate-400 font-mono">
                            Cost: ₹{item.purchaseCost ? item.purchaseCost.toLocaleString("en-IN") : "0"}
                          </div>
                        ) : (
                          <div className="text-[9px] text-amber-500 font-mono">
                            Sub-leased code
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="p-3 text-right">
                      <button
                        onClick={() => setSelectedAsset(item)}
                        className="p-1 text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-950/20 rounded transition"
                        title="View specifications detail sheet"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Asset Specifications Sheet Dialog popup */}
      {selectedAsset && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-lg p-6 shadow-2xl relative">
            <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
              <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                Spec Sheet: {selectedAsset.brand} {selectedAsset.model} ({selectedAsset.assetId})
              </h3>
              <button
                onClick={() => setSelectedAsset(null)}
                className="p-1 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-500 rounded-full transition text-xs font-semibold px-2"
              >
                Close
              </button>
            </div>

            <div className="space-y-4 text-xs">
              {/* Category and Condition header */}
              <div className="grid grid-cols-2 gap-4 bg-slate-50 dark:bg-slate-850 p-3 rounded-xl">
                <div>
                  <span className="block text-[10px] text-slate-400 font-bold uppercase">Sourcing Type</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200 uppercase text-[10px]">
                    {selectedAsset.acquisitionType || "Purchased"}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] text-slate-400 font-bold uppercase">Current Fleet Status</span>
                  <span className="font-bold text-indigo-600 dark:text-indigo-400 uppercase text-[10px]">
                    {selectedAsset.status}
                  </span>
                </div>
              </div>

              {/* Hardware specifications list */}
              <div className="space-y-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                <h4 className="font-bold text-slate-400 text-[10px] uppercase tracking-wider">Hardware Specifications</h4>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <p className="flex justify-between col-span-2 text-slate-600 dark:text-slate-400 border-b border-slate-50 dark:border-slate-850 py-1">
                    <strong>Processor (CPU):</strong> <span>{selectedAsset.processor || "N/A"}</span>
                  </p>
                  <p className="flex justify-between text-slate-600 dark:text-slate-400 border-b border-slate-50 dark:border-slate-850 py-1">
                    <strong>RAM Memory:</strong> <span>{selectedAsset.ram || "N/A"}</span>
                  </p>
                  <p className="flex justify-between text-slate-600 dark:text-slate-400 border-b border-slate-50 dark:border-slate-850 py-1">
                    <strong>Storage Drive:</strong> <span>{selectedAsset.storage || "N/A"}</span>
                  </p>
                  <p className="flex justify-between text-slate-600 dark:text-slate-400 border-b border-slate-50 dark:border-slate-850 py-1">
                    <strong>Graphics (GPU):</strong> <span className="truncate max-w-[100px]">{selectedAsset.graphics || "N/A"}</span>
                  </p>
                  <p className="flex justify-between text-slate-600 dark:text-slate-400 border-b border-slate-50 dark:border-slate-850 py-1">
                    <strong>Operating Sys:</strong> <span>{selectedAsset.operatingSystem || "N/A"}</span>
                  </p>
                </div>
              </div>

              {/* Acquisition details and Commercial values */}
              <div className="space-y-2 pb-1">
                <h4 className="font-bold text-slate-400 text-[10px] uppercase tracking-wider">Acquisition & Mappings</h4>
                <div className="grid grid-cols-1 gap-2 text-[11px] text-slate-600 dark:text-slate-400">
                  <div className="flex justify-between py-1 border-b border-slate-50 dark:border-slate-850">
                    <strong>Supplier Vendor:</strong>
                    <span>{getVendorName(selectedAsset.purchaseVendorId)}</span>
                  </div>
                  
                  {selectedAsset.acquisitionType !== "Rented by us" && (
                    <div className="flex justify-between py-1 border-b border-slate-50 dark:border-slate-850">
                      <strong>Acquisition Cost:</strong>
                      <span className="font-mono">₹{selectedAsset.purchaseCost.toLocaleString("en-IN")}</span>
                    </div>
                  )}

                  <div className="flex justify-between py-1 border-b border-slate-50 dark:border-slate-850">
                    <strong>Current Fleet Location:</strong>
                    <span className="font-semibold text-slate-700 dark:text-slate-300">{selectedAsset.currentLocation}</span>
                  </div>

                  <div className="flex justify-between py-1">
                    <strong>Remarks / Status Note:</strong>
                    <span className="italic max-w-[240px] text-right truncate">{selectedAsset.remarks || "No comments log"}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
