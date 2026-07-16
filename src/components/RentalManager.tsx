/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { 
  RentalBooking, 
  RentalStatus, 
  Asset, 
  DatabaseSchema, 
  Customer 
} from "../types";
import { 
  Calendar, 
  FileText, 
  User, 
  Plus, 
  Search, 
  CheckCircle, 
  XCircle, 
  Clock, 
  ArrowRight,
  ShieldCheck,
  Percent,
  Laptop
} from "lucide-react";

interface RentalProps {
  db: DatabaseSchema;
  onAddRental: (rental: Omit<RentalBooking, "id">) => void;
  onUpdateRental: (id: string, updates: Partial<RentalBooking>) => void;
}

export default function RentalManager({ db, onAddRental, onUpdateRental }: RentalProps) {
  const [searchQuery, setSearchQuery] = React.useState("");
  const [isNewBookingOpen, setIsNewBookingOpen] = React.useState(false);

  // Agreement Extension State
  const [extendingRental, setExtendingRental] = React.useState<RentalBooking | null>(null);
  const [newExtDate, setNewExtDate] = React.useState("");
  const [extRemarks, setExtRemarks] = React.useState("");

  React.useEffect(() => {
    if (extendingRental) {
      const baseDateStr = extendingRental.extensionDate || extendingRental.endDate;
      try {
        const baseDate = new Date(baseDateStr);
        if (!isNaN(baseDate.getTime())) {
          baseDate.setDate(baseDate.getDate() + 30);
          setNewExtDate(baseDate.toISOString().split("T")[0]);
        } else {
          setNewExtDate("");
        }
      } catch (e) {
        setNewExtDate("");
      }
      setExtRemarks(`Rental contract extended. Previous end date was ${baseDateStr}.`);
    } else {
      setNewExtDate("");
      setExtRemarks("");
    }
  }, [extendingRental]);

  // Form Fields
  const [customerId, setCustomerId] = React.useState("");
  const [startDate, setStartDate] = React.useState("");
  const [endDate, setEndDate] = React.useState("");
  const [selectedAssetIds, setSelectedAssetIds] = React.useState<string[]>([]);
  const [securityDeposit, setSecurityDeposit] = React.useState(0);
  const [lateFeesRate, setLateFeesRate] = React.useState(200);
  const [billingFrequency, setBillingFrequency] = React.useState<"Monthly" | "One-Time">("Monthly");
  const [projectDetails, setProjectDetails] = React.useState("Laptop Rental");
  const [remarks, setRemarks] = React.useState("");

  // Get only AVAILABLE assets for bookings
  const availableAssets = db.assets.filter(a => a.status === "Available");

  const resetForm = () => {
    setCustomerId("");
    setStartDate("");
    setEndDate("");
    setSelectedAssetIds([]);
    setSecurityDeposit(0);
    setLateFeesRate(200);
    setBillingFrequency("Monthly");
    setProjectDetails("Laptop Rental");
    setRemarks("");
  };

  const handleAssetSelect = (assetId: string) => {
    setSelectedAssetIds(prev => 
      prev.includes(assetId) 
        ? prev.filter(id => id !== assetId) 
        : [...prev, assetId]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cust = db.customers.find(c => c.id === customerId);
    if (!cust) return alert("Select a valid customer first");
    if (selectedAssetIds.length === 0) return alert("Select at least one machine from the fleet list");

    const rentalItems = selectedAssetIds.map(id => {
      const ast = db.assets.find(a => a.id === id);
      return {
        assetId: ast!.assetId,
        category: ast!.category,
        brand: ast!.brand,
        model: ast!.model,
        serialNumber: ast!.serialNumber,
        biosSerialNumber: ast!.biosSerialNumber,
        configuration: `${ast!.processor} / ${ast!.ram} / ${ast!.storage} / ${ast!.graphics}`,
        rentalRate: ast!.rentalPrice
      };
    });

    onAddRental({
      rentalNo: "", // generated on server
      customerId: cust.id,
      customerName: cust.customerName,
      customerGst: cust.gstin,
      contactPerson: cust.contactPerson,
      startDate,
      endDate,
      status: RentalStatus.ACTIVE,
      items: rentalItems,
      securityDeposit: Number(securityDeposit),
      lateFeesRate: Number(lateFeesRate),
      remarks,
      billingFrequency,
      projectDetails
    });

    setIsNewBookingOpen(false);
    resetForm();
  };

  const handleConfirmExtend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!extendingRental) return;
    if (!newExtDate) {
      alert("Please select a valid extension date.");
      return;
    }

    onUpdateRental(extendingRental.id, {
      status: RentalStatus.EXTENDED,
      extensionDate: newExtDate,
      remarks: extRemarks || `Rental contract extended to ${newExtDate}.`
    });

    setExtendingRental(null);
  };

  const handleComplete = (id: string) => {
    onUpdateRental(id, {
      status: RentalStatus.COMPLETED,
      remarks: "Rental returned and cleared in full."
    });
  };

  const filteredRentals = db.rentals.filter(r => 
    r.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    r.rentalNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
    r.projectDetails.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">
            Rental Agreements & Bookings
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Track active computer rentals, issue renewals, and coordinate equipment returns.
          </p>
        </div>
        <button
          onClick={() => setIsNewBookingOpen(true)}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition flex items-center gap-2 shadow"
        >
          <Plus className="h-4 w-4" />
          <span>New Rental Booking</span>
        </button>
      </div>

      {/* Filters Search */}
      <div className="relative max-w-md">
        <input
          type="text"
          placeholder="Search by Rental No, Customer Name..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-9 pr-4 py-2 text-sm bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white"
        />
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
      </div>

      {/* Main Agreements List */}
      <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl overflow-hidden shadow-sm">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="bg-gray-50 dark:bg-gray-800 text-gray-500 font-semibold border-b border-gray-100 dark:border-gray-800">
              <th className="p-4">Agreement No</th>
              <th className="p-4">Customer</th>
              <th className="p-4">Duration</th>
              <th className="p-4">Reserved Hardware</th>
              <th className="p-4 text-right">Rent / Mo</th>
              <th className="p-4 text-center">Status</th>
              <th className="p-4 text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-gray-700 dark:text-gray-300">
            {filteredRentals.map((r) => {
              const totalMonthlyRate = r.items.reduce((sum, i) => sum + i.rentalRate, 0);
              return (
                <tr key={r.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/40 transition">
                  <td className="p-4 font-bold font-mono text-gray-900 dark:text-white">
                    {r.rentalNo}
                  </td>
                  <td className="p-4">
                    <p className="font-semibold text-gray-800 dark:text-gray-200">{r.customerName}</p>
                    <span className="text-[10px] text-gray-400 block mt-0.5">{r.projectDetails}</span>
                  </td>
                  <td className="p-4">
                    <p className="font-medium text-gray-600 dark:text-gray-400">
                      {r.startDate} to {r.endDate}
                    </p>
                    {r.extensionDate && (
                      <span className="text-[10px] text-orange-500 font-bold block mt-0.5">
                        Extended: {r.extensionDate}
                      </span>
                    )}
                  </td>
                  <td className="p-4 max-w-[200px]">
                    <div className="space-y-1">
                      {r.items.map((it, idx) => (
                        <div key={idx} className="flex items-center space-x-1.5 text-[11px]">
                          <Laptop className="h-3 w-3 text-gray-400" />
                          <span className="truncate">{it.brand} {it.model} ({it.serialNumber})</span>
                        </div>
                      ))}
                    </div>
                  </td>
                  <td className="p-4 text-right font-bold font-mono text-gray-900 dark:text-white">
                    ₹{totalMonthlyRate.toLocaleString("en-IN")}
                  </td>
                  <td className="p-4 text-center">
                    <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full ${
                      r.status === RentalStatus.ACTIVE ? "bg-green-100 text-green-700" :
                      r.status === RentalStatus.EXTENDED ? "bg-amber-100 text-amber-700" :
                      "bg-gray-100 text-gray-600"
                    }`}>
                      {r.status}
                    </span>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center justify-center space-x-1">
                      {(r.status === RentalStatus.ACTIVE || r.status === RentalStatus.EXTENDED) && (
                        <button
                          onClick={() => setExtendingRental(r)}
                          className="px-2.5 py-1 bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400 rounded-md hover:bg-amber-100 transition text-[11px] font-semibold"
                        >
                          Extend
                        </button>
                      )}
                      {(r.status === RentalStatus.ACTIVE || r.status === RentalStatus.EXTENDED) && (
                        <button
                          onClick={() => handleComplete(r.id)}
                          className="px-2.5 py-1 bg-green-50 dark:bg-green-950/20 text-green-600 dark:text-green-400 rounded-md hover:bg-green-100 transition text-[11px] font-semibold"
                        >
                          Clear Return
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
            {filteredRentals.length === 0 && (
              <tr>
                <td colSpan={7} className="p-8 text-center text-gray-400">
                  No rental contracts recorded in this system.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* New Booking Modal */}
      {isNewBookingOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl w-full max-w-3xl p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            
            <div className="flex justify-between items-center mb-6 border-b pb-3">
              <h2 className="text-base font-bold text-gray-900 dark:text-white uppercase tracking-wider">
                Establish New Rental Agreement & Reserve Inventory
              </h2>
              <button 
                onClick={() => {
                  setIsNewBookingOpen(false);
                  resetForm();
                }}
                className="p-1 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 text-gray-500 rounded-full"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Customer */}
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Contract Customer</label>
                  <select
                    required
                    value={customerId}
                    onChange={(e) => setCustomerId(e.target.value)}
                    className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white"
                  >
                    <option value="">-- Choose Customer --</option>
                    {db.customers.map((c) => (
                      <option key={c.id} value={c.id}>{c.customerName} ({c.companyName})</option>
                    ))}
                  </select>
                </div>

                {/* Project details */}
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Project Details / Purpose</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Laptop Rental, RMZ Phase 2 Server Setup"
                    value={projectDetails}
                    onChange={(e) => setProjectDetails(e.target.value)}
                    className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg"
                  />
                </div>

                {/* Start Date */}
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Rent Commencement Date</label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg"
                  />
                </div>

                {/* End Date */}
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Agreement Lock-in Expiry Date</label>
                  <input
                    type="date"
                    required
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg"
                  />
                </div>

                {/* Security Deposit */}
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Security Deposit Collected (₹)</label>
                  <input
                    type="number"
                    value={securityDeposit}
                    onChange={(e) => setSecurityDeposit(Number(e.target.value))}
                    className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg font-mono"
                  />
                </div>

                {/* Late fee charge */}
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Late Return Charge Rate (₹ / Day)</label>
                  <input
                    type="number"
                    value={lateFeesRate}
                    onChange={(e) => setLateFeesRate(Number(e.target.value))}
                    className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg font-mono"
                  />
                </div>

              </div>

              {/* Multi-Select Available Hardware Fleet */}
              <div className="border border-gray-100 dark:border-gray-800 rounded-xl p-4">
                <h3 className="font-bold text-gray-700 dark:text-gray-300 mb-3 flex items-center justify-between">
                  <span>Reserve Fleet Hardware (Multi-select Available Stock)</span>
                  <span className="text-[10px] font-mono bg-blue-50 text-blue-600 px-2.5 py-0.5 rounded">
                    {availableAssets.length} Ready in Store
                  </span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[160px] overflow-y-auto pr-1">
                  {availableAssets.map((asset) => (
                    <div
                      key={asset.id}
                      onClick={() => handleAssetSelect(asset.id)}
                      className={`p-2.5 border rounded-lg cursor-pointer transition flex items-center justify-between ${
                        selectedAssetIds.includes(asset.id)
                          ? "border-blue-500 bg-blue-50/40 dark:bg-blue-950/20"
                          : "border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900"
                      }`}
                    >
                      <div>
                        <p className="font-bold text-gray-800 dark:text-gray-200">
                          {asset.brand} {asset.model}
                        </p>
                        <p className="text-[10px] text-gray-500 font-mono mt-0.5">
                          S/N: {asset.serialNumber} | Rs. {asset.rentalPrice}/mo
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={selectedAssetIds.includes(asset.id)}
                        onChange={() => {}} // handled by div click
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 h-3.5 w-3.5"
                      />
                    </div>
                  ))}
                  {availableAssets.length === 0 && (
                    <p className="col-span-full text-center text-gray-400 py-4 italic">
                      No available assets currently. Restock or clear returns to register rentals.
                    </p>
                  )}
                </div>
              </div>

              {/* Remarks */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Contract Conditions & Remarks</label>
                <textarea
                  placeholder="Terms, specific user software setups, delivery instructions..."
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg h-16"
                />
              </div>

              <div className="flex justify-end gap-3 border-t pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setIsNewBookingOpen(false);
                    resetForm();
                  }}
                  className="px-4 py-2 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 text-gray-600 dark:text-gray-400 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold shadow"
                >
                  Generate Agreement
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* Interactive Agreement Extension Dialog */}
      {extendingRental && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl w-full max-w-md p-6 shadow-2xl animate-fade-in">
            
            <div className="flex justify-between items-center mb-5 border-b pb-3 border-gray-100 dark:border-gray-800">
              <h3 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                <Calendar className="h-4 w-4 text-amber-500" />
                <span>Extend Rental Contract</span>
              </h3>
              <button 
                onClick={() => setExtendingRental(null)}
                className="p-1 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-500 rounded-full transition"
              >
                <XCircle className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmExtend} className="space-y-4 text-xs">
              
              {/* Info summary */}
              <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-4 border border-gray-100 dark:border-gray-800 space-y-1.5 text-gray-600 dark:text-gray-300">
                <div className="flex justify-between">
                  <span className="font-semibold text-gray-400">Agreement No:</span>
                  <span className="font-mono font-bold text-gray-900 dark:text-white">{extendingRental.rentalNo}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-semibold text-gray-400">Customer:</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-200">{extendingRental.customerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-semibold text-gray-400">Current End Date:</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-200">{extendingRental.extensionDate || extendingRental.endDate}</span>
                </div>
              </div>

              {/* Date Input */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">
                  New Extension Expiry Date
                </label>
                <input
                  type="date"
                  required
                  value={newExtDate}
                  onChange={(e) => setNewExtDate(e.target.value)}
                  className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Remarks Area */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">
                  Extension Remarks & Conditions
                </label>
                <textarea
                  placeholder="e.g. Rate revised to ₹X,000 for extension term."
                  value={extRemarks}
                  onChange={(e) => setExtRemarks(e.target.value)}
                  className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg h-20 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Bottom Actions */}
              <div className="flex justify-end gap-3 pt-3 border-t border-gray-100 dark:border-gray-800">
                <button
                  type="button"
                  onClick={() => setExtendingRental(null)}
                  className="px-4 py-2 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-lg font-bold transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-bold shadow transition flex items-center gap-1.5"
                >
                  <Calendar className="h-4 w-4" />
                  <span>Confirm Extension</span>
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
}
