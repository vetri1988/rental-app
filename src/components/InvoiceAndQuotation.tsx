/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { 
  Invoice, 
  Quotation, 
  DatabaseSchema, 
  Customer, 
  CompanySettings,
  ReplacementDC
} from "../types";
import DocumentManager from "./DocumentManager";
import { 
  Plus, 
  FileText, 
  Printer, 
  Check, 
  X, 
  RotateCcw, 
  Search, 
  TrendingUp, 
  DollarSign, 
  Trash2,
  Bookmark,
  Download,
  FileSpreadsheet,
  ChevronLeft,
  ChevronRight
} from "lucide-react";

interface DocumentProps {
  db: DatabaseSchema;
  onAddInvoice: (inv: Omit<Invoice, "id">) => void;
  onUpdateInvoice: (id: string, updates: Partial<Invoice>) => void;
  onAddQuotation: (qot: Omit<Quotation, "id">) => void;
  onUpdateQuotation: (id: string, updates: Partial<Quotation>) => void;
  onTriggerPrint: (docType: "invoice" | "quotation" | "dc" | "rdc", docData: any) => void;
  onAddDC: (dc: any) => void;
  onUpdateDC: (id: string, updates: any) => void;
  onAddRDC: (rdc: any) => void;
  onUpdateRDC: (id: string, updates: any) => void;
  onAddReplacement?: (mrdc: Omit<ReplacementDC, "id">) => void;
  onUpdateReplacement?: (id: string, updates: Partial<ReplacementDC>) => void;
  onAddComplaint: (srv: any) => void;
  onAddAsset: (ast: any) => void;
  onUpdateAsset: (id: string, updates: any) => void;
  onDeleteAsset: (id: string) => void;
  isQuotationOpen?: boolean;
  setIsQuotationOpen?: (open: boolean) => void;
  viewMode?: "all" | "quotations_only" | "billing_only" | "invoices_only" | "dc_only";
  onDirectToDC?: (qot: any) => void;
}

interface InvoiceNoteFieldProps {
  invoice: Invoice;
  onUpdateInvoice: (id: string, updates: Partial<Invoice>) => void;
}

function InvoiceNoteField({ invoice, onUpdateInvoice }: InvoiceNoteFieldProps) {
  const [value, setValue] = React.useState(invoice.followUpNotes || "");

  React.useEffect(() => {
    setValue(invoice.followUpNotes || "");
  }, [invoice.followUpNotes]);

  const handleBlur = () => {
    if (value !== (invoice.followUpNotes || "")) {
      onUpdateInvoice(invoice.id, { followUpNotes: value });
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.currentTarget.blur();
    }
  };

  return (
    <input
      type="text"
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
      placeholder="Add follow-up notes or payment remarks..."
      className="w-full text-xs p-1 px-2 border border-dashed border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700 rounded bg-transparent text-slate-700 dark:text-slate-300 placeholder-slate-400 focus:border-solid focus:border-indigo-500 dark:focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition"
    />
  );
}

export default function InvoiceAndQuotation({ 
  db, 
  onAddInvoice, 
  onUpdateInvoice, 
  onAddQuotation, 
  onUpdateQuotation,
  onTriggerPrint,
  onAddDC,
  onUpdateDC,
  onAddRDC,
  onUpdateRDC,
  onAddReplacement,
  onUpdateReplacement,
  onAddComplaint,
  onAddAsset,
  onUpdateAsset,
  onDeleteAsset,
  isQuotationOpen: isQuotationOpenProp,
  setIsQuotationOpen: setIsQuotationOpenProp,
  viewMode = "all",
  onDirectToDC
}: DocumentProps) {
  const [activeTab, setActiveTab] = React.useState<"invoices" | "quotations" | "dc">(() => {
    if (viewMode === "quotations_only") return "quotations";
    if (viewMode === "invoices_only") return "invoices";
    if (viewMode === "dc_only") return "dc";
    if (viewMode === "billing_only") {
      const stored = localStorage.getItem("sp_billing_active_tab");
      if (stored === "invoices" || stored === "dc") return stored as any;
      return "dc";
    }
    return (localStorage.getItem("sp_billing_active_tab") as any) || "quotations";
  });

  React.useEffect(() => {
    if (viewMode === "quotations_only") {
      if (activeTab !== "quotations") setActiveTab("quotations");
    } else if (viewMode === "billing_only") {
      if (activeTab === "quotations") setActiveTab("dc");
    } else if (viewMode === "invoices_only") {
      if (activeTab !== "invoices") setActiveTab("invoices");
    } else if (viewMode === "dc_only") {
      if (activeTab !== "dc") setActiveTab("dc");
    }
  }, [viewMode, activeTab]);

  React.useEffect(() => {
    if (viewMode !== "quotations_only" && viewMode !== "invoices_only" && viewMode !== "dc_only") {
      localStorage.setItem("sp_billing_active_tab", activeTab);
    }
  }, [activeTab, viewMode]);

  const [pendingDCFromQuotation, setPendingDCFromQuotation] = React.useState<any | null>(null);
  const [searchVal, setSearchVal] = React.useState("");

  // Invoice Filters & Pagination
  const [invoiceFromDate, setInvoiceFromDate] = React.useState("");
  const [invoiceToDate, setInvoiceToDate] = React.useState("");
  const [invoiceStatusFilter, setInvoiceStatusFilter] = React.useState<"All" | "Paid" | "Unpaid">("All");
  const [invoicePageSize, setInvoicePageSize] = React.useState<number | "All">(10);
  const [invoiceCurrentPage, setInvoiceCurrentPage] = React.useState(1);

  React.useEffect(() => {
    setInvoiceCurrentPage(1);
  }, [searchVal, invoiceFromDate, invoiceToDate, invoiceStatusFilter, invoicePageSize]);

  // Modals
  const [isInvoiceOpen, setIsInvoiceOpen] = React.useState(false);
  const [localIsQuotationOpen, setLocalIsQuotationOpen] = React.useState(false);
  const isQuotationOpen = isQuotationOpenProp !== undefined ? isQuotationOpenProp : localIsQuotationOpen;
  const setIsQuotationOpen = setIsQuotationOpenProp !== undefined ? setIsQuotationOpenProp : setLocalIsQuotationOpen;

  // Export Date-Range Modal States
  const [exportModalType, setExportModalType] = React.useState<"invoices" | "quotations" | null>(null);
  const [exportFilterMode, setExportFilterMode] = React.useState<"all" | "custom">("all");
  const [exportStartDate, setExportStartDate] = React.useState(() => {
    const d = new Date();
    // Default to 1st of current month
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
  });
  const [exportEndDate, setExportEndDate] = React.useState(() => new Date().toISOString().split("T")[0]);

  // Form states: INVOICE
  const [invCustomerId, setInvCustomerId] = React.useState("");
  const [invDate, setInvDate] = React.useState(new Date().toISOString().split("T")[0]);
  const [invType, setInvType] = React.useState<"Rental" | "Sales" | "Service">("Rental");
  const [invBuyerPoNo, setInvBuyerPoNo] = React.useState("");
  const [invBuyerPoDate, setInvBuyerPoDate] = React.useState("");
  const [invDespatchedThrough, setInvDespatchedThrough] = React.useState("BY HAND & COURIER");
  const [invDestination, setInvDestination] = React.useState("CHENNAI");
  const [invProjectDetails, setInvProjectDetails] = React.useState("Laptop Rental");
  const [invRentalDuration, setInvRentalDuration] = React.useState("Minimum 1 Month");
  
  // Invoice line items
  const [invItems, setInvItems] = React.useState<{ description: string; hsnSac: string; qty: number; unit: string; rate: number }[]>([
    { description: "", hsnSac: "84713010", qty: 1, unit: "Nos", rate: 0 }
  ]);

  // Form states: QUOTATION
  const [qCustomerId, setQCustomerId] = React.useState("");
  const [qDate, setQDate] = React.useState(new Date().toISOString().split("T")[0]);
  const [qType, setQType] = React.useState<"Rental" | "Material">("Rental");
  const [qProjectDetails, setQProjectDetails] = React.useState("Material Supply");
  const [qRentalDuration, setQRentalDuration] = React.useState("");
  const [qTaxRate, setQTaxRate] = React.useState(18);
  
  // Quote line items
  const [qItems, setQItems] = React.useState<{ description: string; make: string; qty: number; unit: string; rate: number }[]>([
    { description: "", make: "HP", qty: 1, unit: "Nos", rate: 0 }
  ]);

  // Quote Terms
  const [qTermTax, setQTermTax] = React.useState("Tax additional applicable as per the saturation.");
  const [qTermPayment, setQTermPayment] = React.useState("100 % Advance from the date of invoice.");
  const [qTermDelivery, setQTermDelivery] = React.useState("1 to 3 working days from the date of PO.");
  const [qTermCancellation, setQTermCancellation] = React.useState("No Cancellation once the order has been placed within minimum.");

  // Helpers to add lines
  const addInvoiceLine = () => {
    setInvItems([...invItems, { description: "", hsnSac: "84713010", qty: 1, unit: "Nos", rate: 0 }]);
  };
  const removeInvoiceLine = (idx: number) => {
    setInvItems(invItems.filter((_, i) => i !== idx));
  };
  const addQuoteLine = () => {
    setQItems([...qItems, { description: "", make: "HP", qty: 1, unit: "Nos", rate: 0 }]);
  };
  const removeQuoteLine = (idx: number) => {
    setQItems(qItems.filter((_, i) => i !== idx));
  };

  // Submit Invoice Form
  const handleSubmitInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    const cust = db.customers.find(c => c.id === invCustomerId);
    if (!cust) return alert("Select a customer");

    // Tax rates calculations
    const taxableValue = invItems.reduce((sum, item) => sum + (item.qty * item.rate), 0);
    const cgstRate = 9; // 9%
    const sgstRate = 9; // 9%
    const cgstAmount = Math.round((taxableValue * (cgstRate / 100)) * 100) / 100;
    const sgstAmount = Math.round((taxableValue * (sgstRate / 100)) * 100) / 100;
    const rawTotal = taxableValue + cgstAmount + sgstAmount;
    const grandTotal = Math.round(rawTotal);
    const roundOff = Math.round((grandTotal - rawTotal) * 100) / 100;

    const formattedItems = invItems.map((item, idx) => ({
      slNo: idx + 1,
      description: item.description,
      hsnSac: item.hsnSac,
      qty: Number(item.qty),
      unit: item.unit,
      rate: Number(item.rate),
      amount: Number(item.qty * item.rate)
    }));

    onAddInvoice({
      invoiceNo: "", // server generated
      invoiceDate: invDate,
      customerId: cust.id,
      customerName: cust.customerName,
      billingAddress: cust.billingAddress,
      shippingAddress: cust.shippingAddress,
      customerGst: cust.gstin,
      buyerPoNo: invBuyerPoNo,
      buyerPoDate: invBuyerPoDate,
      despatchedThrough: invDespatchedThrough,
      destination: invDestination,
      projectDetails: invProjectDetails,
      rentalDuration: invRentalDuration,
      type: invType,
      items: formattedItems,
      taxableValue,
      cgstRate,
      sgstRate,
      igstRate: 0,
      cgstAmount,
      sgstAmount,
      igstAmount: 0,
      roundOff,
      grandTotal,
      amountInWords: `${grandTotal.toLocaleString("en-IN")} Rupees Only.`,
      status: "Unpaid",
      receivedAmount: 0
    });

    setIsInvoiceOpen(false);
    // Reset inv items
    setInvItems([{ description: "", hsnSac: "84713010", qty: 1, unit: "Nos", rate: 0 }]);
  };

  // Submit Quotation Form
  const handleSubmitQuotation = (e: React.FormEvent) => {
    e.preventDefault();
    const cust = db.customers.find(c => c.id === qCustomerId);
    if (!cust) return alert("Select a customer");

    const subTotal = qItems.reduce((sum, item) => sum + (item.qty * item.rate), 0);
    const taxAmount = Math.round((subTotal * (qTaxRate / 100)) * 100) / 100;
    const grandTotal = subTotal + taxAmount;

    const formattedItems = qItems.map((item, idx) => ({
      slNo: idx + 1,
      description: item.description,
      make: item.make,
      qty: Number(item.qty),
      unit: item.unit,
      rate: Number(item.rate),
      amount: Number(item.qty * item.rate)
    }));

    onAddQuotation({
      quotNo: "", // server
      quotDate: qDate,
      customerId: cust.id,
      customerName: cust.customerName,
      billingAddress: cust.billingAddress,
      shippingAddress: cust.shippingAddress,
      projectDetails: qProjectDetails,
      rentalDuration: qRentalDuration,
      type: qType,
      items: formattedItems,
      subTotal,
      taxRate: qTaxRate,
      taxAmount,
      grandTotal,
      terms: {
        tax: qTermTax,
        payment: qTermPayment,
        delivery: qTermDelivery,
        cancellation: qTermCancellation
      },
      status: "Pending",
      version: 1
    });

    setIsQuotationOpen(false);
    setQItems([{ description: "", make: "HP", qty: 1, unit: "Nos", rate: 0 }]);
  };

  // One-click convert quote to invoice
  const handleConvertQuote = (qot: Quotation) => {
    // Generate Invoice
    const cgstRate = 9;
    const sgstRate = 9;
    const taxableValue = qot.subTotal;
    const cgstAmount = Math.round((taxableValue * (cgstRate / 100)) * 100) / 100;
    const sgstAmount = Math.round((taxableValue * (sgstRate / 100)) * 100) / 100;
    const rawTotal = taxableValue + cgstAmount + sgstAmount;
    const grandTotal = Math.round(rawTotal);
    const roundOff = Math.round((grandTotal - rawTotal) * 100) / 100;

    const formattedItems = qot.items.map((item, idx) => ({
      slNo: idx + 1,
      description: item.description,
      hsnSac: qot.type === "Rental" ? "997315" : "84713010",
      qty: item.qty,
      unit: item.unit,
      rate: item.rate,
      amount: item.amount
    }));

    onAddInvoice({
      invoiceNo: "",
      invoiceDate: new Date().toISOString().split("T")[0],
      customerId: qot.customerId,
      customerName: qot.customerName,
      billingAddress: qot.billingAddress,
      shippingAddress: qot.shippingAddress,
      customerGst: db.customers.find(c => c.id === qot.customerId)?.gstin,
      buyerPoNo: "PO-FROM-QUOT",
      despatchedThrough: "BY HAND",
      destination: "CHENNAI",
      projectDetails: qot.projectDetails,
      rentalDuration: qot.rentalDuration || "Minimum 1 Month",
      type: qot.type === "Rental" ? "Rental" : "Sales",
      items: formattedItems,
      taxableValue,
      cgstRate,
      sgstRate,
      igstRate: 0,
      cgstAmount,
      sgstAmount,
      igstAmount: 0,
      roundOff,
      grandTotal,
      amountInWords: `${grandTotal.toLocaleString("en-IN")} Rupees Only.`,
      status: "Unpaid",
      receivedAmount: 0
    });

    onUpdateQuotation(qot.id, { status: "Approved" });
    alert(`Quotation ${qot.quotNo} successfully converted to formal TAX INVOICE!`);
  };

  // Set paid status
  const handleMarkAsPaid = (inv: Invoice) => {
    onUpdateInvoice(inv.id, { status: "Paid", receivedAmount: inv.grandTotal });
  };

  const handleDownloadGstInvoicesReport = (startDate?: string, endDate?: string) => {
    if (db.invoices.length === 0) {
      alert("No invoices available to export.");
      return;
    }

    const listToExport = db.invoices.filter(inv => {
      if (!startDate || !endDate) return true;
      return inv.invoiceDate >= startDate && inv.invoiceDate <= endDate;
    });

    if (listToExport.length === 0) {
      alert("No invoices available to export for the selected date range.");
      return;
    }

    const headers = [
      "Invoice Number",
      "Invoice Date",
      "Customer Name",
      "Customer GSTIN",
      "Billing Address",
      "Type of Supply",
      "Project/Contract details",
      "Buyer PO No",
      "Buyer PO Date",
      "Items Breakdown (Qty x Rate = Taxable)",
      "HSN/SAC Codes",
      "Total Taxable Value (₹)",
      "CGST Rate (%)",
      "CGST Amount (₹)",
      "SGST Rate (%)",
      "SGST Amount (₹)",
      "IGST Rate (%)",
      "IGST Amount (₹)",
      "Round Off (₹)",
      "Grand Total (₹)",
      "Payment Status",
      "Amount Received (₹)",
      "Pending Amount (₹)"
    ];

    const csvRows = [headers.join(",")];

    listToExport.forEach(inv => {
      const esc = (val: any) => {
        if (val === undefined || val === null) return '""';
        const str = String(val).replace(/"/g, '""');
        return `"${str}"`;
      };

      const itemsDesc = inv.items.map(item => 
        `${item.description} (${item.qty} ${item.unit} @ ₹${item.rate})`
      ).join(" | ");

      const hsnCodes = Array.from(new Set(inv.items.map(item => item.hsnSac))).join(", ");
      const pendingAmt = inv.grandTotal - (inv.receivedAmount || 0);

      const row = [
        esc(inv.invoiceNo),
        esc(inv.invoiceDate),
        esc(inv.customerName),
        esc(inv.customerGst || "URP (Unregistered)"),
        esc(inv.billingAddress),
        esc(inv.type),
        esc(inv.projectDetails),
        esc(inv.buyerPoNo || "N/A"),
        esc(inv.buyerPoDate || "N/A"),
        esc(itemsDesc),
        esc(hsnCodes),
        inv.taxableValue.toFixed(2),
        inv.cgstRate || 9,
        inv.cgstAmount.toFixed(2),
        inv.sgstRate || 9,
        inv.sgstAmount.toFixed(2),
        inv.igstRate || 0,
        inv.igstAmount.toFixed(2),
        inv.roundOff.toFixed(2),
        inv.grandTotal.toFixed(2),
        esc(inv.status),
        (inv.receivedAmount || 0).toFixed(2),
        pendingAmt.toFixed(2)
      ];

      csvRows.push(row.join(","));
    });

    const csvContent = "\uFEFF" + csvRows.join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    const filenameSuffix = startDate && endDate ? `${startDate}_to_${endDate}` : `${new Date().toISOString().split("T")[0]}`;
    link.setAttribute("download", `SP_Network_GST_Billing_Report_${filenameSuffix}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadQuotationsReport = (startDate?: string, endDate?: string) => {
    if (db.quotations.length === 0) {
      alert("No quotations available to export.");
      return;
    }

    const listToExport = db.quotations.filter(qot => {
      if (!startDate || !endDate) return true;
      return qot.quotDate >= startDate && qot.quotDate <= endDate;
    });

    if (listToExport.length === 0) {
      alert("No quotations available to export for the selected date range.");
      return;
    }

    const headers = [
      "Quotation Number",
      "Quotation Date",
      "Customer Name",
      "Billing Address",
      "Contact Person",
      "Destination",
      "Sourcing Type",
      "Project Details",
      "Rental Duration",
      "Items Breakdown",
      "Subtotal (₹)",
      "Tax Rate (%)",
      "Tax Amount (₹)",
      "Grand Total (₹)",
      "Terms & Conditions",
      "Status"
    ];

    const csvRows = [headers.join(",")];

    listToExport.forEach(qot => {
      const esc = (val: any) => {
        if (val === undefined || val === null) return '""';
        const str = String(val).replace(/"/g, '""');
        return `"${str}"`;
      };

      const itemsDesc = qot.items.map(item => 
        `${item.description} (Brand: ${item.make}, ${item.qty} ${item.unit} @ ₹${item.rate})`
      ).join(" | ");

      const termsCombined = [
        qot.terms?.tax ? `Tax: ${qot.terms.tax}` : "",
        qot.terms?.payment ? `Payment: ${qot.terms.payment}` : "",
        qot.terms?.delivery ? `Delivery: ${qot.terms.delivery}` : "",
        qot.terms?.transportation ? `Transport: ${qot.terms.transportation}` : ""
      ].filter(Boolean).join(" ; ");

      const row = [
        esc(qot.quotNo),
        esc(qot.quotDate),
        esc(qot.customerName),
        esc(qot.billingAddress),
        esc(qot.contactPerson || "N/A"),
        esc(qot.destination || "N/A"),
        esc(qot.type),
        esc(qot.projectDetails),
        esc(qot.rentalDuration || "N/A"),
        esc(itemsDesc),
        qot.subTotal.toFixed(2),
        qot.taxRate,
        qot.taxAmount.toFixed(2),
        qot.grandTotal.toFixed(2),
        esc(termsCombined),
        esc(qot.status)
      ];

      csvRows.push(row.join(","));
    });

    const csvContent = "\uFEFF" + csvRows.join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    const filenameSuffix = startDate && endDate ? `${startDate}_to_${endDate}` : `${new Date().toISOString().split("T")[0]}`;
    link.setAttribute("download", `SP_Network_Estimates_Report_${filenameSuffix}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filteredInvoices = db.invoices.filter(i => {
    const matchesSearch = 
      i.customerName.toLowerCase().includes(searchVal.toLowerCase()) ||
      i.invoiceNo.toLowerCase().includes(searchVal.toLowerCase());
    
    const matchesFromDate = !invoiceFromDate || i.invoiceDate >= invoiceFromDate;
    const matchesToDate = !invoiceToDate || i.invoiceDate <= invoiceToDate;
    
    const matchesStatus = 
      invoiceStatusFilter === "All" || 
      (invoiceStatusFilter === "Paid" && i.status === "Paid") || 
      (invoiceStatusFilter === "Unpaid" && i.status !== "Paid");
      
    return matchesSearch && matchesFromDate && matchesToDate && matchesStatus;
  });

  const paginatedInvoices = React.useMemo(() => {
    if (invoicePageSize === "All") return filteredInvoices;
    const start = (invoiceCurrentPage - 1) * invoicePageSize;
    return filteredInvoices.slice(start, start + invoicePageSize);
  }, [filteredInvoices, invoiceCurrentPage, invoicePageSize]);

  const filteredQuotations = db.quotations.filter(q => 
    q.customerName.toLowerCase().includes(searchVal.toLowerCase()) ||
    q.quotNo.toLowerCase().includes(searchVal.toLowerCase())
  );

  return (
    <div className="space-y-6">
      
      {/* Header and tab layout */}
      {(activeTab !== "dc" || viewMode === "quotations_only" || viewMode === "dc_only") && (
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-xl font-bold text-gray-900 dark:text-white">
              {viewMode === "quotations_only" ? "Quotations & Estimations" : 
               viewMode === "invoices_only" ? "Billing & Tax Invoices Hub" : "Billing & Estimates Hub"}
            </h1>
            <p className="text-xs text-gray-500 mt-1">
              {viewMode === "quotations_only" 
                ? "Draft, approve, and track client quotations and material supply estimates."
                : viewMode === "invoices_only"
                ? "Generate and print tax-compliant rental invoices, direct sales bills, and track payment receipts."
                : "Generate tax-compliant rental invoices, Material Supply quotations, and track outstanding GST bills."}
            </p>
          </div>

          <div className="flex items-center space-x-2 flex-wrap gap-2">
            {activeTab === "invoices" && (
              <>
                <button
                  onClick={() => { setExportModalType("invoices"); setExportFilterMode("all"); }}
                  className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-700 dark:hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow transition"
                  title="Export GST GSTR-1 compliant Report to MS Excel"
                >
                  <FileSpreadsheet className="h-4 w-4 text-emerald-100" />
                  <span>Export GST Report (Excel)</span>
                </button>
                <button
                  onClick={() => setIsInvoiceOpen(true)}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow transition"
                >
                  <Plus className="h-4 w-4" />
                  <span>Raise Tax Invoice</span>
                </button>
              </>
            )}
            {activeTab === "quotations" && (
              <>
                <button
                  onClick={() => { setExportModalType("quotations"); setExportFilterMode("all"); }}
                  className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-700 dark:hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow transition"
                  title="Export Estimates and Quotations Report to MS Excel"
                >
                  <FileSpreadsheet className="h-4 w-4 text-emerald-100" />
                  <span>Export Estimates (Excel)</span>
                </button>
                {viewMode === "quotations_only" && (
                  <button
                    onClick={() => setIsQuotationOpen(true)}
                    className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow transition"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Draft Quotation</span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* Tabs list & Search */}
      {(viewMode !== "quotations_only" && viewMode !== "invoices_only" && viewMode !== "dc_only") ? (
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b pb-4">
          <div className="bg-gray-100 dark:bg-gray-800 p-1 rounded-lg flex space-x-1">
            {viewMode !== "billing_only" && (
              <button
                onClick={() => setActiveTab("quotations")}
                className={`px-4 py-1.5 text-xs font-semibold rounded-md transition ${
                  activeTab === "quotations" 
                    ? "bg-emerald-600 dark:bg-emerald-600 text-white shadow-xs" 
                    : "text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"
                }`}
              >
                Quotations & Estimations ({db.quotations.length})
              </button>
            )}
            <button
              onClick={() => setActiveTab("dc")}
              className={`px-4 py-1.5 text-xs font-semibold rounded-md transition ${
                activeTab === "dc" 
                  ? "bg-emerald-600 dark:bg-emerald-600 text-white shadow-xs" 
                  : "text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"
              }`}
            >
              Delivery Challan / DC ({db.dcs.length + db.rdcs.length})
            </button>
            <button
              onClick={() => setActiveTab("invoices")}
              className={`px-4 py-1.5 text-xs font-semibold rounded-md transition ${
                activeTab === "invoices" 
                  ? "bg-emerald-600 dark:bg-emerald-600 text-white shadow-xs" 
                  : "text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"
              }`}
            >
              Raised Tax Invoices ({db.invoices.length})
            </button>
          </div>

          {activeTab !== "dc" && (
            <div className="relative w-full sm:w-72">
              <input
                type="text"
                placeholder="Search documents..."
                value={searchVal}
                onChange={(e) => setSearchVal(e.target.value)}
                className="w-full pl-9 pr-4 py-1.5 text-xs bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg"
              />
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-gray-400" />
            </div>
          )}
        </div>
      ) : (
        <div className="flex justify-end items-center border-b pb-4">
          <div className="relative w-full sm:w-72">
            <input
              type="text"
              placeholder={viewMode === "invoices_only" ? "Search invoices..." : "Search quotations..."}
              value={searchVal}
              onChange={(e) => setSearchVal(e.target.value)}
              className="w-full pl-9 pr-4 py-1.5 text-xs bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg"
            />
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-gray-400" />
          </div>
        </div>
      )}

      {/* INVOICES SECTION */}
      {activeTab === "invoices" && (
        <div className="space-y-4">
          {/* Enhanced Invoice Filters Bar */}
          <div className="bg-slate-50 dark:bg-slate-900/60 p-4 rounded-xl border border-slate-200/60 dark:border-slate-800/80 flex flex-wrap gap-4 items-end">
            <div className="flex-1 min-w-[140px]">
              <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                Date From
              </label>
              <input
                type="date"
                value={invoiceFromDate}
                onChange={(e) => setInvoiceFromDate(e.target.value)}
                className="w-full p-1.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded text-xs focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
              />
            </div>
            
            <div className="flex-1 min-w-[140px]">
              <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                Date To
              </label>
              <input
                type="date"
                value={invoiceToDate}
                onChange={(e) => setInvoiceToDate(e.target.value)}
                className="w-full p-1.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded text-xs focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
              />
            </div>

            <div className="w-36">
              <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                Payment Status
              </label>
              <select
                value={invoiceStatusFilter}
                onChange={(e) => setInvoiceStatusFilter(e.target.value as any)}
                className="w-full p-1.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded text-xs font-semibold cursor-pointer focus:ring-1 focus:ring-indigo-500 outline-none"
              >
                <option value="All">All Statuses</option>
                <option value="Paid">Paid</option>
                <option value="Unpaid">Unpaid</option>
              </select>
            </div>

            <div className="w-28">
              <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                Rows Count
              </label>
              <select
                value={invoicePageSize}
                onChange={(e) => {
                  const val = e.target.value;
                  setInvoicePageSize(val === "All" ? "All" : Number(val));
                }}
                className="w-full p-1.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded text-xs font-semibold cursor-pointer focus:ring-1 focus:ring-indigo-500 outline-none"
              >
                <option value={10}>10's</option>
                <option value={25}>25's</option>
                <option value={50}>50's</option>
                <option value="All">All</option>
              </select>
            </div>

            <button
              onClick={() => {
                setInvoiceFromDate("");
                setInvoiceToDate("");
                setInvoiceStatusFilter("All");
                setInvoicePageSize(10);
              }}
              className="px-3.5 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-750 text-gray-600 dark:text-gray-300 rounded text-xs font-semibold transition border border-gray-200 dark:border-gray-700"
            >
              Reset Filters
            </button>
          </div>

          <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl overflow-hidden shadow-sm">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-gray-50 dark:bg-gray-800 text-gray-500 font-semibold border-b border-gray-100 dark:border-gray-800">
                  <th className="p-4">Invoice No</th>
                  <th className="p-4">Invoice Date</th>
                  <th className="p-4">Customer</th>
                  <th className="p-4">Billing Category</th>
                  <th className="p-4 text-right">Grand Total</th>
                  <th className="p-4 text-center">Status</th>
                  <th className="p-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-gray-700 dark:text-gray-300">
                {paginatedInvoices.map((inv) => (
                  <React.Fragment key={inv.id}>
                    <tr className="hover:bg-gray-50/50 dark:hover:bg-gray-800/40 transition">
                      <td className="p-4 font-bold font-mono text-gray-900 dark:text-white">
                        {inv.invoiceNo}
                      </td>
                      <td className="p-4 font-mono">{inv.invoiceDate}</td>
                      <td className="p-4 font-semibold text-gray-800 dark:text-gray-200">{inv.customerName}</td>
                      <td className="p-4">
                        <span className="font-semibold block">{inv.projectDetails}</span>
                        <span className="text-[10px] text-gray-400 font-medium block mt-0.5">{inv.type} Contract</span>
                      </td>
                      <td className="p-4 text-right font-bold font-mono text-gray-900 dark:text-white">
                        ₹{inv.grandTotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </td>
                      <td className="p-4 text-center">
                        <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full ${
                          inv.status === "Paid" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                        }`}>
                          {inv.status}
                        </span>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center justify-center space-x-2">
                          <button
                            onClick={() => onTriggerPrint("invoice", inv)}
                            className="p-1.5 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-md transition"
                            title="Print TAX INVOICE (Excel layout)"
                          >
                            <Printer className="h-3.5 w-3.5" />
                          </button>
                          {inv.status !== "Paid" && (
                            <button
                              onClick={() => handleMarkAsPaid(inv)}
                              className="px-2 py-1 bg-green-50 dark:bg-green-950/20 text-green-600 dark:text-green-400 font-bold rounded hover:bg-green-100 transition text-[10px]"
                            >
                              Mark Paid
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                    <tr className="bg-slate-50/30 dark:bg-slate-900/10 border-b border-gray-100 dark:border-gray-800/60">
                      <td colSpan={7} className="px-4 py-2">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400 dark:text-slate-500 flex items-center gap-1 shrink-0 select-none">
                            <Bookmark className="h-3 w-3 text-emerald-500" />
                            Note:
                          </span>
                          <InvoiceNoteField 
                            invoice={inv} 
                            onUpdateInvoice={onUpdateInvoice} 
                          />
                        </div>
                      </td>
                    </tr>
                  </React.Fragment>
                ))}
                {filteredInvoices.length === 0 && (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-gray-400">
                      No formal tax invoices raised yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Invoice Pagination Footer */}
          {invoicePageSize !== "All" && filteredInvoices.length > invoicePageSize && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-gray-100 dark:border-gray-800">
              <div className="text-xs text-gray-500 dark:text-gray-400">
                Showing <span className="font-semibold text-gray-800 dark:text-gray-200">{(invoiceCurrentPage - 1) * invoicePageSize + 1}</span> to{" "}
                <span className="font-semibold text-gray-800 dark:text-gray-200">{Math.min(filteredInvoices.length, invoiceCurrentPage * invoicePageSize)}</span> of{" "}
                <span className="font-semibold text-gray-800 dark:text-gray-200">{filteredInvoices.length}</span> records
              </div>

              <div className="flex items-center gap-1">
                <button
                  disabled={invoiceCurrentPage === 1}
                  onClick={() => setInvoiceCurrentPage(prev => Math.max(1, prev - 1))}
                  className="p-1.5 border border-gray-200 dark:border-gray-700 rounded bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400 disabled:opacity-50 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition flex items-center"
                  title="Previous Page"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                {Array.from({ length: Math.ceil(filteredInvoices.length / invoicePageSize) }, (_, i) => i + 1).map((pageNum) => (
                  <button
                    key={pageNum}
                    onClick={() => setInvoiceCurrentPage(pageNum)}
                    className={`px-2.5 py-1 text-xs rounded transition font-bold font-mono ${
                      invoiceCurrentPage === pageNum
                        ? "bg-emerald-600 text-white"
                        : "border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700/50"
                    }`}
                  >
                    {pageNum}
                  </button>
                ))}
                <button
                  disabled={invoiceCurrentPage === Math.ceil(filteredInvoices.length / invoicePageSize)}
                  onClick={() => setInvoiceCurrentPage(prev => Math.min(Math.ceil(filteredInvoices.length / invoicePageSize), prev + 1))}
                  className="p-1.5 border border-gray-200 dark:border-gray-700 rounded bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400 disabled:opacity-50 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition flex items-center"
                  title="Next Page"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* QUOTATIONS SECTION */}
      {activeTab === "quotations" && (
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl overflow-hidden shadow-sm">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-gray-50 dark:bg-gray-800 text-gray-500 font-semibold border-b">
                <th className="p-4">Quotation No</th>
                <th className="p-4">Date</th>
                <th className="p-4">Customer Name</th>
                <th className="p-4">Project Details</th>
                <th className="p-4 text-right">Subtotal</th>
                <th className="p-4 text-center">Status</th>
                <th className="p-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-gray-700 dark:text-gray-300">
              {filteredQuotations.map((qot) => (
                <tr key={qot.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/40 transition">
                  <td className="p-4 font-bold font-mono text-gray-900 dark:text-white">
                    {qot.quotNo} <span className="text-[10px] text-gray-400">(v{qot.version})</span>
                  </td>
                  <td className="p-4 font-mono">{qot.quotDate}</td>
                  <td className="p-4 font-semibold text-gray-800 dark:text-gray-200">{qot.customerName}</td>
                  <td className="p-4">{qot.projectDetails}</td>
                  <td className="p-4 text-right font-mono font-bold text-gray-900 dark:text-white">
                    ₹{qot.subTotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </td>
                  <td className="p-4 text-center">
                    <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full ${
                      qot.status === "Approved" ? "bg-green-100 text-green-700" :
                      qot.status === "Pending" ? "bg-amber-100 text-amber-700" :
                      "bg-gray-100 text-gray-600"
                    }`}>
                      {qot.status}
                    </span>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center justify-center space-x-2">
                      <button
                        onClick={() => onTriggerPrint("quotation", qot)}
                        className="p-1.5 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-md transition"
                        title="Print Quotation"
                      >
                        <Printer className="h-3.5 w-3.5" />
                      </button>
                      {(qot.status === "Pending" || qot.status === "Approved") && (
                        <button
                          onClick={() => {
                            setPendingDCFromQuotation(qot);
                            setActiveTab("dc");
                          }}
                          className="px-2.5 py-1 bg-purple-50 dark:bg-purple-950/20 text-purple-600 dark:text-purple-400 rounded hover:bg-purple-100 font-bold transition text-[10px]"
                        >
                          Direct to DC
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {filteredQuotations.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-gray-400">
                    No quotations generated in this cycle.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* DELIVERY CHALLAN SECTION */}
      {activeTab === "dc" && (
        <DocumentManager 
          db={db} 
          onAddDC={onAddDC} 
          onUpdateDC={onUpdateDC}
          onAddRDC={onAddRDC} 
          onUpdateRDC={onUpdateRDC} 
          onAddReplacement={onAddReplacement}
          onUpdateReplacement={onUpdateReplacement}
          onTriggerPrint={onTriggerPrint} 
          onAddInvoice={onAddInvoice}
          initialDCFromQuotation={pendingDCFromQuotation}
          onClearInitialDCFromQuotation={() => setPendingDCFromQuotation(null)}
          onAddComplaint={onAddComplaint}
          onAddAsset={onAddAsset}
          onUpdateAsset={onUpdateAsset}
          onDeleteAsset={onDeleteAsset}
        />
      )}

      {/* RAISE TAX INVOICE MODAL */}
      {isInvoiceOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl w-full max-w-4xl p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            
            <div className="flex justify-between items-center mb-6 border-b pb-3">
              <h2 className="text-base font-bold text-gray-900 dark:text-white uppercase tracking-wider">
                Generate Formal Tax Invoice (Dual Tax Slabs)
              </h2>
              <button onClick={() => setIsInvoiceOpen(false)} className="p-1 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 text-gray-500 rounded-full">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitInvoice} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                
                {/* Customer select */}
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Customer Profile</label>
                  <select
                    required
                    value={invCustomerId}
                    onChange={(e) => setInvCustomerId(e.target.value)}
                    className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white"
                  >
                    <option value="">-- Choose Customer --</option>
                    {db.customers.map(c => (
                      <option key={c.id} value={c.id}>{c.customerName}</option>
                    ))}
                  </select>
                </div>

                {/* Date */}
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Invoice Date</label>
                  <input
                    type="date"
                    required
                    value={invDate}
                    onChange={(e) => setInvDate(e.target.value)}
                    className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white"
                  />
                </div>

                {/* Type */}
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Billing Classification</label>
                  <select
                    value={invType}
                    onChange={(e) => setInvType(e.target.value as any)}
                    className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white"
                  >
                    <option value="Rental">Rental Invoice (GST 18%)</option>
                    <option value="Sales">Material Supply / Direct Sale (GST 18%)</option>
                    <option value="Service">Technical Service (GST 18%)</option>
                  </select>
                </div>

                {/* Buyer PO */}
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Buyer's PO Number (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. PO-1274"
                    value={invBuyerPoNo}
                    onChange={(e) => setInvBuyerPoNo(e.target.value)}
                    className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white"
                  />
                </div>

                {/* Project details */}
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Project Details Mappings</label>
                  <input
                    type="text"
                    required
                    value={invProjectDetails}
                    onChange={(e) => setInvProjectDetails(e.target.value)}
                    className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white"
                  />
                </div>

                {/* Rental duration */}
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Rental Duration / Validity</label>
                  <input
                    type="text"
                    placeholder="e.g. From 01-06-26 To 30-06-26"
                    value={invRentalDuration}
                    onChange={(e) => setInvRentalDuration(e.target.value)}
                    className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white"
                  />
                </div>

              </div>

              {/* Line Items Grid block */}
              <div className="border border-gray-100 dark:border-gray-800 rounded-xl p-4 bg-gray-50 dark:bg-gray-800/40">
                <div className="flex justify-between items-center mb-3">
                  <h4 className="font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wide">Itemized Billings</h4>
                  <button
                    type="button"
                    onClick={addInvoiceLine}
                    className="px-2.5 py-1 bg-blue-50 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400 font-bold rounded flex items-center gap-1 hover:bg-blue-100 transition"
                  >
                    <Plus className="h-3 w-3" />
                    <span>Add Item</span>
                  </button>
                </div>

                <div className="space-y-3 max-h-[220px] overflow-y-auto pr-1">
                  {invItems.map((item, idx) => (
                    <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end border-b pb-2">
                      <div className="sm:col-span-5">
                        <div className="flex justify-between items-center mb-0.5">
                          <label className="block text-[10px] text-gray-400 font-semibold">
                            Description of Goods / Configs & Serials
                          </label>
                          <select
                            onChange={(e) => {
                              const assetId = e.target.value;
                              if (!assetId) return;
                              const selectedAsset = db.assets.find(a => a.id === assetId);
                              if (selectedAsset) {
                                const copy = [...invItems];
                                copy[idx].description = `${selectedAsset.brand} ${selectedAsset.model} (S/N: ${selectedAsset.serialNumber}) [${selectedAsset.processor || ""} / ${selectedAsset.ram || ""} / ${selectedAsset.storage || ""}]`;
                                copy[idx].rate = Number(selectedAsset.rentalPrice || 3000);
                                setInvItems(copy);
                              }
                            }}
                            className="text-[9px] bg-blue-50 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400 border-none rounded py-0 px-1 font-semibold max-w-[150px]"
                            value=""
                          >
                            <option value="">-- Quick Select Asset --</option>
                            {db.assets.map(asset => (
                              <option key={asset.id} value={asset.id}>
                                [{asset.acquisitionType === "Rented by us" ? "Sub-Lease" : "Owned"}] {asset.brand} {asset.model} ({asset.serialNumber})
                              </option>
                            ))}
                          </select>
                        </div>
                        <input
                          type="text"
                          required
                          placeholder="e.g. HP ProBook 440 G11 (Serial: 1N45370LQ7)"
                          value={item.description}
                          onChange={(e) => {
                            const copy = [...invItems];
                            copy[idx].description = e.target.value;
                            setInvItems(copy);
                          }}
                          className="w-full py-1 px-2 border dark:border-gray-700 rounded bg-white dark:bg-gray-900"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[10px] text-gray-400 mb-0.5">HSN/SAC Code</label>
                        <input
                          type="text"
                          required
                          value={item.hsnSac}
                          onChange={(e) => {
                            const copy = [...invItems];
                            copy[idx].hsnSac = e.target.value;
                            setInvItems(copy);
                          }}
                          className="w-full py-1 px-2 border dark:border-gray-700 rounded bg-white dark:bg-gray-900"
                        />
                      </div>
                      <div className="sm:col-span-1">
                        <label className="block text-[10px] text-gray-400 mb-0.5">Qty</label>
                        <input
                          type="number"
                          required
                          min="1"
                          value={item.qty}
                          onChange={(e) => {
                            const copy = [...invItems];
                            copy[idx].qty = Number(e.target.value);
                            setInvItems(copy);
                          }}
                          className="w-full py-1 px-2 border dark:border-gray-700 rounded bg-white dark:bg-gray-900"
                        />
                      </div>
                      <div className="sm:col-span-1">
                        <label className="block text-[10px] text-gray-400 mb-0.5">Unit</label>
                        <input
                          type="text"
                          value={item.unit}
                          onChange={(e) => {
                            const copy = [...invItems];
                            copy[idx].unit = e.target.value;
                            setInvItems(copy);
                          }}
                          className="w-full py-1 px-2 border dark:border-gray-700 rounded bg-white dark:bg-gray-900 text-center"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[10px] text-gray-400 mb-0.5">Unit Rate (₹)</label>
                        <input
                          type="number"
                          required
                          value={item.rate}
                          onChange={(e) => {
                            const copy = [...invItems];
                            copy[idx].rate = Number(e.target.value);
                            setInvItems(copy);
                          }}
                          className="w-full py-1 px-2 border dark:border-gray-700 rounded bg-white dark:bg-gray-900 font-mono text-right"
                        />
                      </div>
                      <div className="sm:col-span-1 text-center">
                        <button
                          type="button"
                          disabled={invItems.length === 1}
                          onClick={() => removeInvoiceLine(idx)}
                          className="p-1 text-red-500 hover:bg-red-50 rounded disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t pt-4">
                <button
                  type="button"
                  onClick={() => setIsInvoiceOpen(false)}
                  className="px-4 py-2 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 text-gray-600 dark:text-gray-400 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold shadow"
                >
                  Generate Tax Invoice & Print
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* CREATE QUOTATION MODAL */}
      {isQuotationOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl w-full max-w-4xl p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            
            <div className="flex justify-between items-center mb-6 border-b pb-3">
              <h2 className="text-base font-bold text-gray-900 dark:text-white uppercase tracking-wider">
                Generate Corporate Quotation / Estimate Proposal
              </h2>
              <button onClick={() => setIsQuotationOpen(false)} className="p-1 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 text-gray-500 rounded-full">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitQuotation} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                
                {/* Customer Select */}
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Target Customer</label>
                  <select
                    required
                    value={qCustomerId}
                    onChange={(e) => setQCustomerId(e.target.value)}
                    className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white"
                  >
                    <option value="">-- Select Customer --</option>
                    {db.customers.map(c => (
                      <option key={c.id} value={c.id}>{c.customerName}</option>
                    ))}
                  </select>
                </div>

                {/* Quote Date */}
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Proposal Date</label>
                  <input
                    type="date"
                    required
                    value={qDate}
                    onChange={(e) => setQDate(e.target.value)}
                    className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white"
                  />
                </div>

                {/* Classification */}
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Contract Category</label>
                  <select
                    value={qType}
                    onChange={(e) => setQType(e.target.value as any)}
                    className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white"
                  >
                    <option value="Rental">Hardware Rental Quotation (Per Month)</option>
                    <option value="Material">Material Supply / Retail Sales</option>
                  </select>
                </div>

                {/* Project Details */}
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Project Details</label>
                  <input
                    type="text"
                    required
                    value={qProjectDetails}
                    onChange={(e) => setQProjectDetails(e.target.value)}
                    className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white"
                  />
                </div>

                {/* Rental lock-in */}
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Lock-In Rental Duration (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. Minimum 1 Month, 1 year Locking"
                    value={qRentalDuration}
                    onChange={(e) => setQRentalDuration(e.target.value)}
                    className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white"
                  />
                </div>

                {/* Default tax rate */}
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Applicable GST Slabs</label>
                  <select
                    value={qTaxRate}
                    onChange={(e) => setQTaxRate(Number(e.target.value))}
                    className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white"
                  >
                    <option value={18}>Standard GST 18%</option>
                    <option value={12}>Reduced GST 12%</option>
                    <option value={5}>Minimal GST 5%</option>
                    <option value={0}>Exempted 0%</option>
                  </select>
                </div>

              </div>

              {/* Quotation Itemized block */}
              <div className="border border-gray-100 dark:border-gray-800 rounded-xl p-4 bg-gray-50 dark:bg-gray-800/40">
                <div className="flex justify-between items-center mb-3">
                  <h4 className="font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wide">Proposed Materials & Service Specs</h4>
                  <button
                    type="button"
                    onClick={addQuoteLine}
                    className="px-2.5 py-1 bg-purple-50 dark:bg-purple-950/20 text-purple-600 dark:text-purple-400 font-bold rounded flex items-center gap-1 hover:bg-purple-100 transition"
                  >
                    <Plus className="h-3 w-3" />
                    <span>Add Item</span>
                  </button>
                </div>

                <div className="space-y-3 max-h-[200px] overflow-y-auto pr-1">
                  {qItems.map((item, idx) => (
                    <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end border-b pb-2">
                      <div className="sm:col-span-5">
                        <div className="flex justify-between items-center mb-0.5">
                          <label className="block text-[10px] text-gray-400 font-semibold">
                            Description of Goods / Full Configuration Specs
                          </label>
                          <select
                            onChange={(e) => {
                              const assetId = e.target.value;
                              if (!assetId) return;
                              const selectedAsset = db.assets.find(a => a.id === assetId);
                              if (selectedAsset) {
                                const copy = [...qItems];
                                copy[idx].description = `${selectedAsset.brand} ${selectedAsset.model} [${selectedAsset.processor || ""} / ${selectedAsset.ram || ""} / ${selectedAsset.storage || ""}]`;
                                copy[idx].make = selectedAsset.brand;
                                copy[idx].rate = Number(selectedAsset.rentalPrice || 3000);
                                setQItems(copy);
                              }
                            }}
                            className="text-[9px] bg-purple-50 dark:bg-purple-950/20 text-purple-600 dark:text-purple-400 border-none rounded py-0 px-1 font-semibold max-w-[150px]"
                            value=""
                          >
                            <option value="">-- Quick Select Asset --</option>
                            {db.assets.map(asset => (
                              <option key={asset.id} value={asset.id}>
                                [{asset.acquisitionType === "Rented by us" ? "Sub-Lease" : "Owned"}] {asset.brand} {asset.model} ({asset.serialNumber})
                              </option>
                            ))}
                          </select>
                        </div>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Logitech Headset H340 Stereo Wired Over Ear"
                          value={item.description}
                          onChange={(e) => {
                            const copy = [...qItems];
                            copy[idx].description = e.target.value;
                            setQItems(copy);
                          }}
                          className="w-full py-1 px-2 border dark:border-gray-700 rounded bg-white dark:bg-gray-900"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[10px] text-gray-400 mb-0.5">Make / Brand</label>
                        <input
                          type="text"
                          required
                          value={item.make}
                          onChange={(e) => {
                            const copy = [...qItems];
                            copy[idx].make = e.target.value;
                            setQItems(copy);
                          }}
                          className="w-full py-1 px-2 border dark:border-gray-700 rounded bg-white dark:bg-gray-900"
                        />
                      </div>
                      <div className="sm:col-span-1">
                        <label className="block text-[10px] text-gray-400 mb-0.5">Qty</label>
                        <input
                          type="number"
                          required
                          min="1"
                          value={item.qty}
                          onChange={(e) => {
                            const copy = [...qItems];
                            copy[idx].qty = Number(e.target.value);
                            setQItems(copy);
                          }}
                          className="w-full py-1 px-2 border dark:border-gray-700 rounded bg-white dark:bg-gray-900 text-center"
                        />
                      </div>
                      <div className="sm:col-span-1">
                        <label className="block text-[10px] text-gray-400 mb-0.5">Unit</label>
                        <input
                          type="text"
                          value={item.unit}
                          onChange={(e) => {
                            const copy = [...qItems];
                            copy[idx].unit = e.target.value;
                            setQItems(copy);
                          }}
                          className="w-full py-1 px-2 border dark:border-gray-700 rounded bg-white dark:bg-gray-900 text-center"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[10px] text-gray-400 mb-0.5">Rate / Cost (₹)</label>
                        <input
                          type="number"
                          required
                          value={item.rate}
                          onChange={(e) => {
                            const copy = [...qItems];
                            copy[idx].rate = Number(e.target.value);
                            setQItems(copy);
                          }}
                          className="w-full py-1 px-2 border dark:border-gray-700 rounded bg-white dark:bg-gray-900 font-mono text-right"
                        />
                      </div>
                      <div className="sm:col-span-1 text-center">
                        <button
                          type="button"
                          disabled={qItems.length === 1}
                          onClick={() => removeQuoteLine(idx)}
                          className="p-1 text-red-500 hover:bg-red-50 rounded disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Proposed Custom Terms & Conditions details */}
              <div className="bg-gray-50 dark:bg-gray-800/40 p-4 rounded-xl space-y-3">
                <h4 className="font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wide">Quotation Specific Terms</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] text-gray-400 mb-0.5">Tax Term</label>
                    <input type="text" value={qTermTax} onChange={(e) => setQTermTax(e.target.value)} className="w-full py-1 px-2 border rounded bg-white dark:bg-gray-900" />
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-400 mb-0.5">Payment Term</label>
                    <input type="text" value={qTermPayment} onChange={(e) => setQTermPayment(e.target.value)} className="w-full py-1 px-2 border rounded bg-white dark:bg-gray-900" />
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-400 mb-0.5">Delivery Term</label>
                    <input type="text" value={qTermDelivery} onChange={(e) => setQTermDelivery(e.target.value)} className="w-full py-1 px-2 border rounded bg-white dark:bg-gray-900" />
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-400 mb-0.5">Cancellation Term</label>
                    <input type="text" value={qTermCancellation} onChange={(e) => setQTermCancellation(e.target.value)} className="w-full py-1 px-2 border rounded bg-white dark:bg-gray-900" />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t pt-4">
                <button
                  type="button"
                  onClick={() => setIsQuotationOpen(false)}
                  className="px-4 py-2 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 text-gray-600 dark:text-gray-400 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-semibold shadow"
                >
                  Generate Quotation & Print
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* Interactive Agreement Export Date-Range Modal */}
      {exportModalType && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-[9999] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl w-full max-w-md p-6 shadow-2xl animate-fade-in">
            
            <div className="flex justify-between items-center mb-5 border-b pb-3 border-gray-100 dark:border-gray-800">
              <h3 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                <FileSpreadsheet className="h-4 w-4 text-emerald-500" />
                <span>Export {exportModalType === "invoices" ? "GST Invoices" : "Quotations"} Report</span>
              </h3>
              <button 
                onClick={() => setExportModalType(null)}
                className="p-1.5 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 text-gray-500 hover:text-gray-800 dark:hover:text-white rounded-full transition"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              
              <div className="text-gray-500 dark:text-gray-400 leading-relaxed mb-2">
                Select your export preference for the {exportModalType === "invoices" ? "Tax Invoices" : "Estimates & Quotations"} database snapshot.
              </div>

              {/* Filtering Toggles */}
              <div className="space-y-2">
                <label className="flex items-center gap-3 p-3 border border-gray-100 dark:border-gray-800 rounded-xl bg-gray-50/50 dark:bg-gray-800/30 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/55 transition">
                  <input
                    type="radio"
                    name="exportFilterMode"
                    value="all"
                    checked={exportFilterMode === "all"}
                    onChange={() => setExportFilterMode("all")}
                    className="h-4 w-4 text-emerald-600 focus:ring-emerald-500 border-gray-300"
                  />
                  <div>
                    <span className="block font-bold text-gray-900 dark:text-white">Export All Records</span>
                    <span className="block text-[10px] text-gray-400 mt-0.5">Download entire collection of {exportModalType === "invoices" ? db.invoices.length : db.quotations.length} records.</span>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-3 border border-gray-100 dark:border-gray-800 rounded-xl bg-gray-50/50 dark:bg-gray-800/30 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/55 transition">
                  <input
                    type="radio"
                    name="exportFilterMode"
                    value="custom"
                    checked={exportFilterMode === "custom"}
                    onChange={() => setExportFilterMode("custom")}
                    className="h-4 w-4 text-emerald-600 focus:ring-emerald-500 border-gray-300"
                  />
                  <div>
                    <span className="block font-bold text-gray-900 dark:text-white">Filter by Date Range</span>
                    <span className="block text-[10px] text-gray-400 mt-0.5">Specify start and end dates to filter matching records.</span>
                  </div>
                </label>
              </div>

              {/* Date Fields Grid (only editable/visible in custom mode) */}
              {exportFilterMode === "custom" && (
                <div className="grid grid-cols-2 gap-3 p-4 border border-gray-100 dark:border-gray-800 rounded-xl bg-gray-50/30 dark:bg-gray-800/10 animate-fade-in">
                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">
                      Start Date
                    </label>
                    <input
                      type="date"
                      required
                      value={exportStartDate}
                      onChange={(e) => setExportStartDate(e.target.value)}
                      className="w-full py-1.5 px-2.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">
                      End Date
                    </label>
                    <input
                      type="date"
                      required
                      value={exportEndDate}
                      onChange={(e) => setExportEndDate(e.target.value)}
                      className="w-full py-1.5 px-2.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono text-xs"
                    />
                  </div>
                </div>
              )}

              {/* Bottom Actions */}
              <div className="flex justify-end gap-3 pt-4 border-t border-gray-100 dark:border-gray-800 mt-5">
                <button
                  type="button"
                  onClick={() => setExportModalType(null)}
                  className="px-4 py-2 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-lg font-bold transition"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (exportModalType === "invoices") {
                      handleDownloadGstInvoicesReport(
                        exportFilterMode === "custom" ? exportStartDate : undefined,
                        exportFilterMode === "custom" ? exportEndDate : undefined
                      );
                    } else {
                      handleDownloadQuotationsReport(
                        exportFilterMode === "custom" ? exportStartDate : undefined,
                        exportFilterMode === "custom" ? exportEndDate : undefined
                      );
                    }
                    setExportModalType(null);
                  }}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold shadow transition flex items-center gap-1.5"
                >
                  <Download className="h-4 w-4" />
                  <span>Download Report (CSV)</span>
                </button>
              </div>

            </div>

          </div>
        </div>
      )}

    </div>
  );
}
