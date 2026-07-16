/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { 
  ServiceComplaint, 
  DatabaseSchema, 
  Asset, 
  UserRole 
} from "../types";
import { 
  Plus, 
  Wrench, 
  CheckCircle, 
  AlertCircle, 
  Search, 
  User, 
  Clock, 
  Clipboard, 
  Activity, 
  Bookmark,
  DollarSign,
  X
} from "lucide-react";

interface ServiceProps {
  db: DatabaseSchema;
  onAddComplaint: (srv: Omit<ServiceComplaint, "id">) => void;
  onUpdateComplaint: (id: string, updates: Partial<ServiceComplaint>) => void;
}

export default function ServiceLab({ db, onAddComplaint, onUpdateComplaint }: ServiceProps) {
  const [searchVal, setSearchVal] = React.useState("");
  const [isNewTicketOpen, setIsNewTicketOpen] = React.useState(false);
  
  // Diagnostic Panel states
  const [selectedTicket, setSelectedTicket] = React.useState<ServiceComplaint | null>(null);
  const [diagnosisText, setDiagnosisText] = React.useState("");
  const [partsText, setPartsText] = React.useState("");
  const [serviceCharge, setServiceCharge] = React.useState(0);
  const [techStatus, setTechStatus] = React.useState<"In Progress" | "Completed" | "Cancelled">("In Progress");

  // Form Fields: Register Complaint
  const [customerId, setCustomerId] = React.useState("");
  const [contactPerson, setContactPerson] = React.useState("");
  const [contactPhone, setContactPhone] = React.useState("");
  const [assetId, setAssetId] = React.useState("");
  const [complaintDesc, setComplaintDesc] = React.useState("");
  const [engineer, setEngineer] = React.useState("Anand Selvam");
  const [warrantyStatus, setWarrantyStatus] = React.useState<"In Warranty" | "Out of Warranty" | "AMC">("In Warranty");

  const resetForm = () => {
    setCustomerId("");
    setContactPerson("");
    setContactPhone("");
    setAssetId("");
    setComplaintDesc("");
    setEngineer("Anand Selvam");
    setWarrantyStatus("In Warranty");
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    const cust = db.customers.find(c => c.id === customerId);
    const asset = db.assets.find(a => a.id === assetId || a.assetId === assetId);
    
    if (!cust) return alert("Select customer profile");
    if (!asset) return alert("Select target asset to track complaint history");

    onAddComplaint({
      ticketNo: "", // server generated
      customerId: cust.id,
      customerName: cust.customerName,
      contactPerson,
      phone: contactPhone,
      assetId: asset.assetId,
      serialNumber: asset.serialNumber,
      category: asset.category,
      brand: asset.brand,
      model: asset.model,
      complaintDate: new Date().toISOString().split("T")[0],
      complaintDescription: complaintDesc,
      serviceEngineer: engineer,
      status: "Registered",
      warrantyStatus,
      serviceCharges: 0
    });

    setIsNewTicketOpen(false);
    resetForm();
  };

  const handleApplyDiagnosis = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket) return;

    onUpdateComplaint(selectedTicket.id, {
      diagnosis: diagnosisText,
      partsChanged: partsText,
      serviceCharges: Number(serviceCharge),
      status: techStatus,
      completionDate: techStatus === "Completed" ? new Date().toISOString().split("T")[0] : undefined
    });

    setSelectedTicket(null);
    setDiagnosisText("");
    setPartsText("");
    setServiceCharge(0);
    alert(`Support Ticket updated with current diagnostics: ${techStatus}`);
  };

  const openDiagPanel = (ticket: ServiceComplaint) => {
    setSelectedTicket(ticket);
    setDiagnosisText(ticket.diagnosis || "");
    setPartsText(ticket.partsChanged || "");
    setServiceCharge(ticket.serviceCharges || 0);
    setTechStatus(ticket.status === "Registered" ? "In Progress" : ticket.status as any);
  };

  const filteredTickets = db.complaints.filter(t => 
    t.customerName.toLowerCase().includes(searchVal.toLowerCase()) ||
    t.ticketNo.toLowerCase().includes(searchVal.toLowerCase()) ||
    t.serialNumber.toLowerCase().includes(searchVal.toLowerCase())
  );

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">
            Technical Support & Diagnostics Lab
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Register machine breakdown requests, perform component replacements, and audit hardware warranties.
          </p>
        </div>

        <button
          onClick={() => setIsNewTicketOpen(true)}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold flex items-center gap-2 shadow"
        >
          <Plus className="h-4 w-4" />
          <span>Register Repair Ticket</span>
        </button>
      </div>

      {/* Filter and stats banner */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="md:col-span-3 relative">
          <input
            type="text"
            placeholder="Search tickets by ticket ID, customer name, asset serial..."
            value={searchVal}
            onChange={(e) => setSearchVal(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg"
          />
          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-gray-400" />
        </div>
        <div className="bg-blue-50 dark:bg-blue-950/20 px-4 py-2 rounded-lg text-xs font-bold text-blue-600 dark:text-blue-400 flex items-center justify-between">
          <span>Active Workshop Queue:</span>
          <span>{db.complaints.filter(c => c.status !== "Completed" && c.status !== "Cancelled").length} tickets</span>
        </div>
      </div>

      {/* Complaints List */}
      <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl overflow-hidden shadow-sm">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="bg-gray-50 dark:bg-gray-800 text-gray-500 font-semibold border-b">
              <th className="p-4">Ticket ID</th>
              <th className="p-4">Customer</th>
              <th className="p-4">Hardware Breakdown</th>
              <th className="p-4">Assigned Engineer</th>
              <th className="p-4">Warranty Scope</th>
              <th className="p-4 text-center">Status</th>
              <th className="p-4 text-center">Diagnostic Logs</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-gray-700 dark:text-gray-300">
            {filteredTickets.map((ticket) => (
              <tr key={ticket.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/40 transition">
                <td className="p-4 font-bold font-mono text-gray-900 dark:text-white">
                  {ticket.ticketNo}
                </td>
                <td className="p-4">
                  <p className="font-semibold text-gray-800 dark:text-gray-200">{ticket.customerName}</p>
                  <span className="text-[10px] text-gray-400 block mt-0.5">Contact: {ticket.contactPerson} ({ticket.phone})</span>
                </td>
                <td className="p-4">
                  <p className="font-semibold text-gray-800 dark:text-gray-200">
                    {ticket.brand} {ticket.model} ({ticket.category})
                  </p>
                  <p className="text-[10px] text-gray-400 font-mono mt-0.5">S/N: {ticket.serialNumber}</p>
                </td>
                <td className="p-4">
                  <span className="font-semibold text-gray-600 dark:text-gray-400">{ticket.serviceEngineer}</span>
                </td>
                <td className="p-4">
                  <span className="font-semibold text-purple-600">{ticket.warrantyStatus}</span>
                </td>
                <td className="p-4 text-center">
                  <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full ${
                    ticket.status === "Completed" ? "bg-green-100 text-green-700" :
                    ticket.status === "In Progress" ? "bg-blue-100 text-blue-700" :
                    ticket.status === "Registered" ? "bg-amber-100 text-amber-700" :
                    "bg-gray-100 text-gray-600"
                  }`}>
                    {ticket.status}
                  </span>
                </td>
                <td className="p-4">
                  <div className="flex items-center justify-center">
                    <button
                      onClick={() => openDiagPanel(ticket)}
                      className="px-2.5 py-1 bg-blue-50 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400 hover:bg-blue-100 rounded-md transition font-bold"
                    >
                      {ticket.status === "Completed" ? "Review Diagnostic" : "Update Logs"}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {filteredTickets.length === 0 && (
              <tr>
                <td colSpan={7} className="p-8 text-center text-gray-400">
                  No registered hardware breakdown issues found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* INLINE DIAGNOSTIC PANEL MODAL */}
      {selectedTicket && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl w-full max-w-xl p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            
            <div className="flex justify-between items-center mb-6 border-b pb-3">
              <h2 className="text-base font-bold text-gray-900 dark:text-white uppercase tracking-wider">
                Support Ticket Diagnostics Log: {selectedTicket.ticketNo}
              </h2>
              <button onClick={() => setSelectedTicket(null)} className="p-1 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 text-gray-500 rounded-full">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="border border-red-100 dark:border-red-950/40 rounded-xl p-3 bg-red-50/40 dark:bg-red-950/20 text-xs mb-4">
              <p className="font-bold text-red-800 dark:text-red-300">Issue Reported by Client:</p>
              <p className="text-red-700 dark:text-red-400 mt-1 leading-relaxed italic">{selectedTicket.complaintDescription}</p>
            </div>

            <form onSubmit={handleApplyDiagnosis} className="space-y-4 text-xs">
              
              {/* Diagnosis */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Diagnosis Findings</label>
                <textarea
                  required
                  placeholder="e.g. Memory channel corruption. Swapped RAM block with default DDR5 store spares."
                  value={diagnosisText}
                  onChange={(e) => setDiagnosisText(e.target.value)}
                  className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white h-20"
                />
              </div>

              {/* Parts replaced */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Components / Parts Changed</label>
                <input
                  type="text"
                  placeholder="e.g. Swapped Crucial DDR5 16GB RAM"
                  value={partsText}
                  onChange={(e) => setPartsText(e.target.value)}
                  className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white"
                />
              </div>

              {/* Pricing & State */}
              <div className="grid grid-cols-2 gap-4">
                
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Service / Support Cost (₹)</label>
                  <input
                    type="number"
                    value={serviceCharge}
                    onChange={(e) => setServiceCharge(Number(e.target.value))}
                    className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg font-mono text-right"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Repair Progress Status</label>
                  <select
                    value={techStatus}
                    onChange={(e) => setTechStatus(e.target.value as any)}
                    className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white"
                  >
                    <option value="In Progress">In Progress (Keep in shop)</option>
                    <option value="Completed">Completed (Ready / Swaps Done)</option>
                    <option value="Cancelled">Cancelled (No issue found)</option>
                  </select>
                </div>

              </div>

              <div className="flex justify-end gap-3 border-t pt-4">
                <button
                  type="button"
                  onClick={() => setSelectedTicket(null)}
                  className="px-4 py-2 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 text-gray-600 dark:text-gray-400 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold shadow"
                >
                  Apply Diagnosis & Return Logs
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* REGISTER REPAIR MODAL */}
      {isNewTicketOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl w-full max-w-2xl p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            
            <div className="flex justify-between items-center mb-6 border-b pb-3">
              <h2 className="text-base font-bold text-gray-900 dark:text-white uppercase tracking-wider">
                Register New Customer Breakdown Request
              </h2>
              <button onClick={() => setIsNewTicketOpen(false)} className="p-1 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 text-gray-500 rounded-full">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleRegister} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Customer select */}
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Customer Profile</label>
                  <select
                    required
                    value={customerId}
                    onChange={(e) => setCustomerId(e.target.value)}
                    className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white"
                  >
                    <option value="">-- Choose Profile --</option>
                    {db.customers.map(c => (
                      <option key={c.id} value={c.id}>{c.customerName}</option>
                    ))}
                  </select>
                </div>

                {/* Target Fleet Asset */}
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Hardware Fleet (Under Contract)</label>
                  <select
                    required
                    value={assetId}
                    onChange={(e) => setAssetId(e.target.value)}
                    className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white"
                  >
                    <option value="">-- Choose Asset --</option>
                    {db.assets.map(a => (
                      <option key={a.id} value={a.id}>{a.brand} {a.model} ({a.serialNumber})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Client Contact Person</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Mr. Mahendran"
                    value={contactPerson}
                    onChange={(e) => setContactPerson(e.target.value)}
                    className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Client Contact Phone</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 9841122334"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Allocated Support Engineer</label>
                  <input
                    type="text"
                    required
                    value={engineer}
                    onChange={(e) => setEngineer(e.target.value)}
                    className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Warranty Bracket Coverage</label>
                  <select
                    value={warrantyStatus}
                    onChange={(e) => setWarrantyStatus(e.target.value as any)}
                    className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white"
                  >
                    <option value="In Warranty">In Warranty (OEM Direct)</option>
                    <option value="Out of Warranty">Out of Warranty (Billed Repairs)</option>
                    <option value="AMC">Annual Maintenance Contract (AMC)</option>
                  </select>
                </div>

              </div>

              {/* Details */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Description of Issues / Breakdown Symptoms</label>
                <textarea
                  required
                  placeholder="Describe screen flickers, bootloops, liquid entry, physical keyboard breakage..."
                  value={complaintDesc}
                  onChange={(e) => setComplaintDesc(e.target.value)}
                  className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg h-16"
                />
              </div>

              <div className="flex justify-end gap-3 border-t pt-4">
                <button
                  type="button"
                  onClick={() => setIsNewTicketOpen(false)}
                  className="px-4 py-2 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 text-gray-600 dark:text-gray-400 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold shadow"
                >
                  Raise Support Ticket
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
}
