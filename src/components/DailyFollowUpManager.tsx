/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { DatabaseSchema, DailyFollowUp } from "../types";
import { 
  Plus, 
  Search, 
  Calendar, 
  User, 
  FileText, 
  Trash2, 
  Edit2, 
  Check, 
  X, 
  Download,
  CalendarDays,
  FileSpreadsheet,
  Layers,
  Sparkles
} from "lucide-react";

interface DailyFollowUpManagerProps {
  db: DatabaseSchema;
  onAdd: (dfu: Omit<DailyFollowUp, "id">) => void;
  onUpdate: (id: string, updates: Partial<DailyFollowUp>) => void;
  onDelete: (id: string) => void;
}

export default function DailyFollowUpManager({ db, onAdd, onUpdate, onDelete }: DailyFollowUpManagerProps) {
  const followups = db.dailyFollowUps || [];

  // Search & Filtering
  const [searchVal, setSearchVal] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("All");

  // Inline Editing States
  const [editingId, setEditingId] = React.useState<string | null>(null);
  
  // Temporal State for row edit
  const [editDate, setEditDate] = React.useState("");
  const [editClientName, setEditClientName] = React.useState("");
  const [editDescription, setEditDescription] = React.useState("");
  const [editQty, setEditQty] = React.useState(1);
  const [editNos, setEditNos] = React.useState("Nos");
  const [editRate, setEditRate] = React.useState<number | string>("");
  const [editAmount, setEditAmount] = React.useState<number | string>("");
  const [editStatus, setEditStatus] = React.useState("");

  // Auto-suggest state for Client Name
  const [showSuggestions, setShowSuggestions] = React.useState(false);

  // Filtered List
  const filteredFollowUps = followups.filter(f => {
    const sTerm = searchVal.toLowerCase();
    const matchesSearch = 
      (f.clientName || "").toLowerCase().includes(sTerm) ||
      (f.description || "").toLowerCase().includes(sTerm) ||
      (f.date || "").toLowerCase().includes(sTerm) ||
      (f.status || "").toLowerCase().includes(sTerm);
    
    const matchesStatus = statusFilter === "All" || 
      (statusFilter === "Completed" && (f.status || "").toLowerCase() === "completed") ||
      (statusFilter === "Pending" && (f.status || "").toLowerCase() !== "completed");

    return matchesSearch && matchesStatus;
  });

  // Calculate stats
  const totalRows = followups.length;
  const totalQty = followups.reduce((sum, f) => sum + (Number(f.qty) || 0), 0);
  const totalAmount = followups.reduce((sum, f) => {
    const amt = Number(f.amount);
    return sum + (isNaN(amt) ? 0 : amt);
  }, 0);

  // Suggested Customers
  const customerSuggestions = React.useMemo(() => {
    if (!editClientName.trim()) return [];
    return (db.customers || [])
      .filter(c => c.customerName.toLowerCase().includes(editClientName.toLowerCase()))
      .slice(0, 5);
  }, [editClientName, db.customers]);

  // Handle auto-calculation of Amount
  React.useEffect(() => {
    const qtyNum = Number(editQty);
    const rateNum = Number(editRate);
    if (!isNaN(qtyNum) && !isNaN(rateNum) && qtyNum > 0 && rateNum > 0) {
      setEditAmount(qtyNum * rateNum);
    }
  }, [editQty, editRate]);

  // Enter edit mode
  const startEditing = (row: DailyFollowUp) => {
    setEditingId(row.id);
    setEditDate(row.date || "");
    setEditClientName(row.clientName || "");
    setEditDescription(row.description || "");
    setEditQty(row.qty ?? 1);
    setEditNos(row.nos || "Nos");
    setEditRate(row.rate ?? "");
    setEditAmount(row.amount ?? "");
    setEditStatus(row.status || "");
    setShowSuggestions(false);
  };

  // Save edit
  const saveRow = (id: string) => {
    onUpdate(id, {
      date: editDate,
      clientName: editClientName,
      description: editDescription,
      qty: Number(editQty) || 0,
      nos: editNos,
      rate: isNaN(Number(editRate)) ? editRate : Number(editRate),
      amount: isNaN(Number(editAmount)) ? editAmount : Number(editAmount),
      status: editStatus
    });
    setEditingId(null);
  };

  // Cancel edit
  const cancelEditing = () => {
    setEditingId(null);
    setShowSuggestions(false);
  };

  // Quick Add Blank Row
  const handleAddRow = () => {
    const today = new Date().toLocaleDateString("en-US");
    const newRow = {
      date: today,
      clientName: "",
      description: "",
      qty: 1,
      nos: "Nos",
      rate: "",
      amount: "",
      status: "Pending"
    };

    // To add the row and immediately edit it, we will trigger adding.
    // However, onAdd will make a REST POST call and call fetchDB, which will update followups.
    // To make sure they can edit the newly added row, we can assign an ID when added.
    onAdd(newRow);
  };

  // Auto-edit newly added row if it matches
  React.useEffect(() => {
    // If a row was added and has empty client name, automatically start editing it
    const lastRow = followups.find(f => !f.clientName && !f.description);
    if (lastRow && !editingId) {
      startEditing(lastRow);
    }
  }, [followups]);

  // Export to simple CSV
  const exportToCSV = () => {
    const headers = ["Date", "Client Name", "Description", "Qty", "Nos", "Rate", "Amount", "Status"];
    const rows = followups.map(f => [
      f.date || "",
      f.clientName || "",
      f.description || "",
      f.qty || "",
      f.nos || "",
      f.rate || "",
      f.amount || "",
      f.status || ""
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(","), ...rows.map(e => e.map(val => `"${String(val).replace(/"/g, '""')}"`).join(","))].join("\n");
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Daily_Followups_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div id="daily-follow-up-manager" className="space-y-6">
      {/* Title Header Card */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-6 shadow-xl border border-indigo-500/10 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <CalendarDays className="h-40 w-40 text-indigo-400" />
        </div>

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 bg-indigo-500/20 text-indigo-300 rounded-full text-[10px] font-bold uppercase tracking-wider border border-indigo-400/20 flex items-center gap-1">
                <Sparkles className="h-3 w-3" /> Ledger Tool
              </span>
            </div>
            <h2 className="text-xl md:text-2xl font-black tracking-tight flex items-center gap-2">
              Daily Follow-up Registry
            </h2>
            <p className="text-slate-400 text-xs font-semibold max-w-xl">
              Track lead follow-ups, rental inquiries, sales conversions, and customer interactions in an elegant, interactive live spreadsheet grid.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleAddRow}
              className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs flex items-center gap-2 transition-all shadow-md shadow-indigo-600/10 cursor-pointer active:scale-95"
            >
              <Plus className="h-4 w-4" />
              <span>Add Follow-up Row</span>
            </button>
            <button
              onClick={exportToCSV}
              className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl text-xs flex items-center gap-2 transition-all border border-slate-700 cursor-pointer"
              title="Export to CSV"
            >
              <Download className="h-4 w-4" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Stats Section */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mt-6 pt-6 border-t border-slate-800/60">
          <div className="bg-slate-900/40 p-3 rounded-xl border border-slate-800/40">
            <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Total Actions</p>
            <p className="text-xl font-bold text-white mt-1">{totalRows}</p>
          </div>
          <div className="bg-slate-900/40 p-3 rounded-xl border border-slate-800/40">
            <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Total Quantity</p>
            <p className="text-xl font-bold text-indigo-400 mt-1">{totalQty} <span className="text-xs text-slate-400">units</span></p>
          </div>
          <div className="bg-slate-900/40 p-3 rounded-xl border border-slate-800/40 col-span-2 sm:col-span-1">
            <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Estimated Value</p>
            <p className="text-xl font-bold text-emerald-400 mt-1">₹ {totalAmount.toLocaleString("en-IN") || "0"}</p>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row gap-4 items-center justify-between shadow-xs">
        <div className="relative w-full sm:w-80">
          <input
            type="text"
            placeholder="Search client, description, date..."
            value={searchVal}
            onChange={(e) => setSearchVal(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-900 dark:text-slate-100 rounded-xl text-xs focus:ring-1 focus:ring-indigo-500 focus:bg-white outline-none"
          />
          <Search className="absolute left-3 top-3 h-3.5 w-3.5 text-slate-400" />
        </div>

        <div className="flex gap-2 w-full sm:w-auto justify-end">
          <button
            onClick={() => setStatusFilter("All")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
              statusFilter === "All"
                ? "bg-indigo-600 text-white"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
            }`}
          >
            All Follow-ups
          </button>
          <button
            onClick={() => setStatusFilter("Pending")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
              statusFilter === "Pending"
                ? "bg-amber-600 text-white"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
            }`}
          >
            Pending
          </button>
          <button
            onClick={() => setStatusFilter("Completed")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
              statusFilter === "Completed"
                ? "bg-emerald-600 text-white"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
            }`}
          >
            Completed
          </button>
        </div>
      </div>

      {/* Grid spreadsheet-style Table container */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 dark:bg-slate-850/50 text-slate-500 dark:text-slate-400 font-bold uppercase border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="px-4 py-3.5 font-bold tracking-wider w-36">Date</th>
                <th className="px-4 py-3.5 font-bold tracking-wider w-56">Client Name</th>
                <th className="px-4 py-3.5 font-bold tracking-wider">Description</th>
                <th className="px-4 py-3.5 font-bold tracking-wider w-24">Qty</th>
                <th className="px-4 py-3.5 font-bold tracking-wider w-24">Nos</th>
                <th className="px-4 py-3.5 font-bold tracking-wider w-28">Rate</th>
                <th className="px-4 py-3.5 font-bold tracking-wider w-32">Amount</th>
                <th className="px-4 py-3.5 font-bold tracking-wider w-36">Status</th>
                <th className="px-4 py-3.5 font-bold tracking-wider text-right w-28">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredFollowUps.map((row) => {
                const isEditing = editingId === row.id;

                return (
                  <tr 
                    key={row.id} 
                    className={`hover:bg-slate-50/50 dark:hover:bg-slate-850/20 transition-all ${
                      isEditing ? "bg-indigo-50/30 dark:bg-indigo-950/20" : ""
                    }`}
                  >
                    {/* DATE COLUMN */}
                    <td className="px-4 py-3 font-semibold text-slate-800 dark:text-slate-200 align-middle">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editDate}
                          placeholder="MM/DD/YYYY"
                          onChange={(e) => setEditDate(e.target.value)}
                          className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded px-2 py-1 text-xs outline-none focus:border-indigo-500"
                        />
                      ) : (
                        row.date || <span className="text-slate-400 text-xs italic">—</span>
                      )}
                    </td>

                    {/* CLIENT NAME COLUMN */}
                    <td className="px-4 py-3 font-semibold text-slate-800 dark:text-slate-200 align-middle relative">
                      {isEditing ? (
                        <div>
                          <input
                            type="text"
                            value={editClientName}
                            placeholder="Client/Inquirer"
                            onChange={(e) => {
                              setEditClientName(e.target.value);
                              setShowSuggestions(true);
                            }}
                            onFocus={() => setShowSuggestions(true)}
                            onBlur={() => {
                              // Delay hiding to allow suggestion clicks
                              setTimeout(() => setShowSuggestions(false), 200);
                            }}
                            className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded px-2 py-1 text-xs outline-none focus:border-indigo-500"
                          />
                          {/* Client Suggestions list */}
                          {showSuggestions && customerSuggestions.length > 0 && (
                            <div className="absolute left-0 right-0 z-50 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 mt-1 rounded-md shadow-lg overflow-hidden max-h-40 overflow-y-auto">
                              {customerSuggestions.map((cust) => (
                                <button
                                  key={cust.id}
                                  type="button"
                                  onMouseDown={() => {
                                    setEditClientName(cust.customerName);
                                    setShowSuggestions(false);
                                  }}
                                  className="w-full text-left px-3 py-1.5 text-xs hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-medium block"
                                >
                                  {cust.customerName}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      ) : (
                        row.clientName || <span className="text-slate-400 text-xs italic">—</span>
                      )}
                    </td>

                    {/* DESCRIPTION COLUMN */}
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300 align-middle font-medium">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editDescription}
                          placeholder="Requirement / Inquiry notes"
                          onChange={(e) => setEditDescription(e.target.value)}
                          className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded px-2 py-1 text-xs outline-none focus:border-indigo-500"
                        />
                      ) : (
                        row.description || <span className="text-slate-400 text-xs italic">—</span>
                      )}
                    </td>

                    {/* QTY COLUMN */}
                    <td className="px-4 py-3 font-semibold text-slate-700 dark:text-slate-300 align-middle">
                      {isEditing ? (
                        <input
                          type="number"
                          value={editQty}
                          min={0}
                          onChange={(e) => setEditQty(Math.max(0, parseInt(e.target.value) || 0))}
                          className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded px-2 py-1 text-xs outline-none focus:border-indigo-500"
                        />
                      ) : (
                        row.qty ?? ""
                      )}
                    </td>

                    {/* NOS/UNIT COLUMN */}
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400 align-middle font-medium">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editNos}
                          placeholder="Nos"
                          onChange={(e) => setEditNos(e.target.value)}
                          className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded px-2 py-1 text-xs outline-none focus:border-indigo-500"
                        />
                      ) : (
                        row.nos || "Nos"
                      )}
                    </td>

                    {/* RATE COLUMN */}
                    <td className="px-4 py-3 font-semibold text-slate-700 dark:text-slate-300 align-middle">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editRate}
                          placeholder="Rate"
                          onChange={(e) => setEditRate(e.target.value)}
                          className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded px-2 py-1 text-xs outline-none focus:border-indigo-500"
                        />
                      ) : (
                        row.rate !== "" ? `₹ ${Number(row.rate).toLocaleString("en-IN")}` : <span className="text-slate-400 italic">—</span>
                      )}
                    </td>

                    {/* AMOUNT COLUMN */}
                    <td className="px-4 py-3 font-bold text-slate-900 dark:text-slate-100 align-middle">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editAmount}
                          placeholder="Amount"
                          onChange={(e) => setEditAmount(e.target.value)}
                          className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded px-2 py-1 text-xs outline-none focus:border-indigo-500"
                        />
                      ) : (
                        row.amount !== "" ? `₹ ${Number(row.amount).toLocaleString("en-IN")}` : <span className="text-slate-400 italic">—</span>
                      )}
                    </td>

                    {/* STATUS COLUMN */}
                    <td className="px-4 py-3 align-middle">
                      {isEditing ? (
                        <select
                          value={editStatus}
                          onChange={(e) => setEditStatus(e.target.value)}
                          className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded px-2 py-1 text-xs outline-none focus:border-indigo-500 cursor-pointer font-medium"
                        >
                          <option value="">Choose Status...</option>
                          <option value="Pending">Pending</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Completed">Completed / Converted</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>
                      ) : (
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          (row.status || "").toLowerCase() === "completed" || (row.status || "").toLowerCase() === "converted"
                            ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                            : (row.status || "").toLowerCase() === "in progress" || (row.status || "").toLowerCase() === "follow-up"
                            ? "bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20"
                            : (row.status || "").toLowerCase() === "cancelled"
                            ? "bg-slate-500/15 text-slate-600 dark:text-slate-400 border border-slate-500/20"
                            : "bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/20"
                        }`}>
                          {row.status || "Pending"}
                        </span>
                      )}
                    </td>

                    {/* ACTIONS COLUMN */}
                    <td className="px-4 py-3 align-middle text-right">
                      {isEditing ? (
                        <div className="flex justify-end items-center gap-1.5">
                          <button
                            onClick={() => saveRow(row.id)}
                            className="p-1.5 bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-950/40 dark:hover:bg-emerald-900 text-emerald-700 dark:text-emerald-400 rounded-lg transition"
                            title="Save changes"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={cancelEditing}
                            className="p-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-lg transition"
                            title="Cancel edits"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex justify-end items-center gap-1.5">
                          <button
                            onClick={() => startEditing(row)}
                            className="p-1.5 bg-slate-100 hover:bg-indigo-100 dark:bg-slate-800 dark:hover:bg-indigo-950/40 text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-lg transition"
                            title="Edit row"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => {
                              if (confirm("Are you sure you want to delete this follow-up row?")) {
                                onDelete(row.id);
                              }
                            }}
                            className="p-1.5 bg-slate-100 hover:bg-red-100 dark:bg-slate-800 dark:hover:bg-red-950/40 text-slate-600 dark:text-slate-300 hover:text-red-600 dark:hover:text-red-400 rounded-lg transition"
                            title="Delete row"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}

              {filteredFollowUps.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-6 py-12 text-center">
                    <div className="max-w-sm mx-auto space-y-2">
                      <FileSpreadsheet className="h-10 w-10 text-slate-300 dark:text-slate-700 mx-auto" />
                      <p className="text-slate-500 dark:text-slate-400 text-xs font-bold">No matching daily follow-ups found</p>
                      <p className="text-slate-400 text-[11px]">
                        Try refining your search query, selecting another status filter, or add a new spreadsheet row above.
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
