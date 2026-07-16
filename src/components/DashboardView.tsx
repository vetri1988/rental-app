/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { 
  DatabaseSchema, 
  AssetStatus, 
  RentalStatus 
} from "../types";
import { 
  TrendingUp, 
  Layers, 
  Users, 
  CheckCircle, 
  Clock, 
  AlertTriangle, 
  FileText, 
  DollarSign, 
  Plus, 
  Search, 
  HelpCircle, 
  Activity, 
  Bell, 
  Laptop, 
  Server, 
  Wrench, 
  TrendingDown, 
  Settings,
  Sliders,
  Package
} from "lucide-react";

interface DashboardProps {
  db: DatabaseSchema;
  onNavigate: (tab: string) => void;
  onQuickSearch: (query: string) => void;
}

export default function DashboardView({ db, onNavigate, onQuickSearch }: DashboardProps) {
  const [searchVal, setSearchVal] = React.useState("");

  // Calculate Dashboard Metrics
  const activeRentals = db.rentals.filter(r => r.status === RentalStatus.ACTIVE || r.status === RentalStatus.EXTENDED);
  const totalRentedMachines = db.assets.filter(a => a.status === AssetStatus.RENTED).length;
  const totalAvailableMachines = db.assets.filter(a => a.status === AssetStatus.AVAILABLE).length;
  const totalServiceMachines = db.assets.filter(a => a.status === AssetStatus.REPAIR).length;
  const totalSoldMachines = db.assets.filter(a => a.status === AssetStatus.SOLD).length;

  const totalInvoiced = db.invoices.reduce((sum, inv) => sum + inv.grandTotal, 0);
  const totalReceived = db.invoices.reduce((sum, inv) => sum + inv.receivedAmount, 0);
  const outstandingBalance = totalInvoiced - totalReceived;

  const rentalRevenue = db.invoices
    .filter(inv => inv.type === "Rental")
    .reduce((sum, inv) => sum + inv.grandTotal, 0);
  const salesRevenue = db.invoices
    .filter(inv => inv.type === "Sales")
    .reduce((sum, inv) => sum + inv.grandTotal, 0);

  const pendingQuotations = db.quotations.filter(q => q.status === "Pending").length;
  const pendingService = db.complaints.filter(c => c.status !== "Completed" && c.status !== "Cancelled").length;

  const handleSubmitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchVal.trim()) {
      onQuickSearch(searchVal);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Top Welcome / Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            ERP Command Center
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Real-time operations dashboard for <strong>{db.settings.companyName}</strong>. Financial Year {db.settings.financialYear}
          </p>
        </div>

        {/* Global Instant Search Panel */}
        <form onSubmit={handleSubmitSearch} className="relative w-full md:w-80">
          <input
            type="text"
            placeholder="Search everything... (serial, customer, DC)"
            value={searchVal}
            onChange={(e) => setSearchVal(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-xs transition"
          />
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
        </form>
      </div>

      {/* Operational Highlights Banner / Notifications */}
      {pendingService > 0 && (
        <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 rounded-xl p-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-amber-100 dark:bg-amber-900/40 rounded-lg text-amber-800 dark:text-amber-300">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">
                Action Required: {pendingService} Pending Service Diagnostics
              </p>
              <p className="text-xs text-amber-600 dark:text-amber-400 mt-0.5">
                Technical complaints require engineer diagnosis and customer return verification.
              </p>
            </div>
          </div>
          <button 
            onClick={() => onNavigate("service")} 
            className="px-3.5 py-1.5 bg-amber-100 dark:bg-amber-900/50 hover:bg-amber-200 dark:hover:bg-amber-900 text-amber-800 dark:text-amber-200 rounded-lg text-xs font-semibold transition"
          >
            Manage Support
          </button>
        </div>
      )}

      {/* Primary KPI Bento Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Card 1: Assets Out on Rent */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs hover:shadow-sm transition">
          <div className="flex justify-between items-start">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Assets On Rent
              </p>
              <h3 className="text-3xl font-extrabold text-indigo-600 dark:text-indigo-400">
                {totalRentedMachines}
              </h3>
            </div>
            <span className="p-2.5 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 rounded-xl">
              <Laptop className="h-5 w-5" />
            </span>
          </div>
          <div className="flex items-center space-x-2 mt-4 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-green-500 flex items-center">
              <TrendingUp className="h-3 w-3 mr-0.5" />
              Active
            </span>
            <span>across {activeRentals.length} contracts</span>
          </div>
        </div>

        {/* Card 2: Rental Income */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs hover:shadow-sm transition">
          <div className="flex justify-between items-start">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Rental Revenue
              </p>
              <h3 className="text-3xl font-extrabold text-indigo-600 dark:text-indigo-400 font-mono">
                ₹{rentalRevenue.toLocaleString("en-IN")}
              </h3>
            </div>
            <span className="p-2.5 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 rounded-xl">
              <DollarSign className="h-5 w-5" />
            </span>
          </div>
          <div className="flex items-center space-x-2 mt-4 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-indigo-600 dark:text-indigo-400">
              Tax Invoiced
            </span>
            <span>GST Rates (18%) inclusive</span>
          </div>
        </div>

        {/* Card 3: Sales Income */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs hover:shadow-sm transition">
          <div className="flex justify-between items-start">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Sales Revenue
              </p>
              <h3 className="text-3xl font-extrabold text-indigo-500 dark:text-indigo-300 font-mono">
                ₹{salesRevenue.toLocaleString("en-IN")}
              </h3>
            </div>
            <span className="p-2.5 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-500 dark:text-indigo-300 rounded-xl">
              <TrendingUp className="h-5 w-5" />
            </span>
          </div>
          <div className="flex items-center space-x-2 mt-4 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-indigo-600 dark:text-indigo-400">
              Material Supply
            </span>
            <span>and parts service invoice</span>
          </div>
        </div>

        {/* Card 4: Outstanding Invoiced */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs hover:shadow-sm transition">
          <div className="flex justify-between items-start">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Outstanding Balance
              </p>
              <h3 className="text-3xl font-extrabold text-slate-900 dark:text-white font-mono">
                ₹{outstandingBalance.toLocaleString("en-IN")}
              </h3>
            </div>
            <span className="p-2.5 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-xl">
              <TrendingDown className="h-5 w-5" />
            </span>
          </div>
          <div className="flex items-center space-x-2 mt-4 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-slate-600">Pending</span>
            <span>Uncollected tax bills</span>
          </div>
        </div>

      </div>

      {/* Main Grid: Data Visualization & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left 2 Cols: Asset Inventory Levels & Revenue Chart */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Revenue Distribution Visual representation */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-xs">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Revenue Distribution Breakdown
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">Rental Agreement billing compared against equipment direct sales</p>
              </div>
              <div className="flex items-center space-x-4 text-xs">
                <span className="flex items-center text-slate-600 dark:text-slate-300">
                  <span className="w-2.5 h-2.5 bg-indigo-600 rounded-full mr-1.5" />
                  Rentals (₹{rentalRevenue})
                </span>
                <span className="flex items-center text-slate-600 dark:text-slate-300">
                  <span className="w-2.5 h-2.5 bg-indigo-300 rounded-full mr-1.5" />
                  Sales (₹{salesRevenue})
                </span>
              </div>
            </div>

            {/* Custom SVG Bar Visualization */}
            <div className="space-y-4">
              <div className="h-8 w-full bg-slate-100 dark:bg-slate-800 rounded-lg overflow-hidden flex">
                {rentalRevenue + salesRevenue === 0 ? (
                  <div className="w-full flex items-center justify-center text-xs text-slate-400 font-semibold">
                    No Rental or Sales Transactions Captured Yet
                  </div>
                ) : (
                  <>
                    <div 
                      style={{ width: `${(rentalRevenue / (rentalRevenue + salesRevenue)) * 100}%` }} 
                      className="bg-indigo-600 hover:opacity-95 transition-all cursor-pointer flex items-center justify-center text-[10px] text-white font-bold"
                      title={`Rentals: ₹${rentalRevenue}`}
                    >
                      {rentalRevenue > 0 && `${Math.round((rentalRevenue / (rentalRevenue + salesRevenue)) * 100)}%`}
                    </div>
                    <div 
                      style={{ width: `${(salesRevenue / (rentalRevenue + salesRevenue)) * 100}%` }} 
                      className="bg-indigo-300 hover:opacity-95 transition-all cursor-pointer flex items-center justify-center text-[10px] text-slate-900 font-bold"
                      title={`Sales: ₹${salesRevenue}`}
                    >
                      {salesRevenue > 0 && `${Math.round((salesRevenue / (rentalRevenue + salesRevenue)) * 100)}%`}
                    </div>
                  </>
                )}
              </div>

              {/* Outstanding payment warning meter */}
              <div>
                <div className="flex justify-between text-xs font-semibold mb-1 text-slate-600 dark:text-slate-400">
                  <span>Outstanding Realization Ratio</span>
                  <span>
                    {totalInvoiced > 0 ? `${Math.round((totalReceived / totalInvoiced) * 100)}% collected` : "100% realized"}
                  </span>
                </div>
                <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div 
                    style={{ width: `${totalInvoiced > 0 ? (totalReceived / totalInvoiced) * 100 : 100}%` }} 
                    className="h-full bg-indigo-600 rounded-full"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Asset Status distribution / Bento grid segment */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-xs">
            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-4">
              Hardware Fleet Status & Service Utilization
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
              
              <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-100 dark:border-slate-800/80">
                <p className="text-[11px] font-semibold uppercase text-slate-400 tracking-wider">Available Fleet</p>
                <p className="text-2xl font-black text-slate-800 dark:text-white mt-1">{totalAvailableMachines}</p>
                <span className="text-[10px] text-green-500 font-semibold block mt-1">Ready for deployment</span>
              </div>

              <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-100 dark:border-slate-800/80">
                <p className="text-[11px] font-semibold uppercase text-slate-400 tracking-wider">Dispatched (Rent)</p>
                <p className="text-2xl font-black text-indigo-600 dark:text-indigo-400 mt-1">{totalRentedMachines}</p>
                <span className="text-[10px] text-indigo-500 font-semibold block mt-1">Generating revenue</span>
              </div>

              <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-100 dark:border-slate-800/80">
                <p className="text-[11px] font-semibold uppercase text-slate-400 tracking-wider">In Service Lab</p>
                <p className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1">{totalServiceMachines}</p>
                <span className="text-[10px] text-amber-600 font-semibold block mt-1">Under diagnosis</span>
              </div>

              <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-100 dark:border-slate-800/80">
                <p className="text-[11px] font-semibold uppercase text-slate-400 tracking-wider">Decommissioned</p>
                <p className="text-2xl font-black text-slate-500 mt-1">{totalSoldMachines}</p>
                <span className="text-[10px] text-slate-400 block mt-1">Sold / Scrapped</span>
              </div>

            </div>
          </div>

        </div>

        {/* Right 1 Col: Quick Actions & Live Activities */}
        <div className="space-y-6">
          
          {/* Quick Actions Panel */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider mb-4">
              Operation Shortcuts
            </h3>
            <div className="grid grid-cols-2 gap-2 text-center text-xs font-medium">
              <button 
                onClick={() => onNavigate("rental")}
                className="p-3 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/20 dark:hover:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 rounded-xl border border-indigo-100 dark:border-indigo-900/40 transition flex flex-col items-center justify-center gap-1.5 font-bold"
              >
                <Plus className="h-4 w-4" />
                <span>Rent Out Fleet</span>
              </button>

              <button 
                onClick={() => onNavigate("invoices")}
                className="p-3 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/20 dark:hover:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 rounded-xl border border-indigo-100 dark:border-indigo-900/40 transition flex flex-col items-center justify-center gap-1.5 font-bold"
              >
                <FileText className="h-4 w-4" />
                <span>Draft Bill / Quote</span>
              </button>

              <button 
                onClick={() => onNavigate("dc")}
                className="p-3 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-300 rounded-xl border border-slate-200 dark:border-slate-700/80 transition flex flex-col items-center justify-center gap-1.5"
              >
                <Sliders className="h-4 w-4 text-indigo-500" />
                <span>Gate Challans</span>
              </button>

              <button 
                onClick={() => onNavigate("service")}
                className="p-3 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-300 rounded-xl border border-slate-200 dark:border-slate-700/80 transition flex flex-col items-center justify-center gap-1.5"
              >
                <Wrench className="h-4 w-4 text-indigo-500" />
                <span>Service Item Details</span>
              </button>

              <button 
                onClick={() => onNavigate("asset_report")}
                className="p-3 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-300 rounded-xl border border-slate-200 dark:border-slate-700/80 transition flex flex-col items-center justify-center gap-1.5"
              >
                <Layers className="h-4 w-4 text-indigo-500" />
                <span>Asset Reports</span>
              </button>

              <button 
                onClick={() => onNavigate("inventory_dashboard")}
                className="p-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-xs transition col-span-2 flex items-center justify-center gap-2 font-bold text-xs"
              >
                <Package className="h-4 w-4" />
                <span>Fleet Sourcing & Stock SOH</span>
              </button>
            </div>
          </div>

          {/* Audit Logs / Activity Stream */}
          <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-xl p-5 shadow-sm">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wider">
                Audit Trail Logs
              </h3>
              <Activity className="h-4 w-4 text-gray-400" />
            </div>

            <div className="space-y-4 max-h-[280px] overflow-y-auto pr-1">
              {db.logs.slice(0, 8).map((log, index) => (
                <div key={log.id || index} className="flex items-start space-x-3 text-xs">
                  <div className="p-1.5 bg-gray-50 dark:bg-gray-800 rounded-md mt-0.5 text-gray-500">
                    <Clock className="h-3.5 w-3.5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-800 dark:text-gray-200">
                      {log.action}
                    </p>
                    <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5 truncate">
                      {log.details}
                    </p>
                    <div className="flex items-center space-x-2 mt-1 text-[10px] text-gray-400">
                      <span className="font-medium bg-gray-100 dark:bg-gray-800 px-1 py-0.5 rounded text-gray-600 dark:text-gray-400">
                        {log.username} ({log.role})
                      </span>
                      <span>
                        {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
              {db.logs.length === 0 && (
                <p className="text-center text-xs text-gray-400 py-4">No logged operations yet.</p>
              )}
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
