/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { DatabaseSchema, AssetStatus, AssetCategory } from "../types";
import { 
  Printer, 
  Download, 
  Search, 
  Filter, 
  Plus, 
  Trash2, 
  Edit2, 
  Check, 
  X, 
  RefreshCw,
  Database,
  FileSpreadsheet,
  ChevronLeft,
  ChevronRight,
  Upload,
  AlertCircle,
  FileText,
  Info
} from "lucide-react";
import * as XLSX from "xlsx";

interface AssetReportProps {
  db: DatabaseSchema;
  onBulkAddAssets?: (assets: any[]) => Promise<void>;
  onBulkAddRentedAssets?: (assets: any[]) => Promise<void>;
  onBulkAddReturnedAssets?: (assets: any[]) => Promise<void>;
  rowMarkers: Record<string, "yellow" | "green">;
  setRowMarkers: React.Dispatch<React.SetStateAction<Record<string, "yellow" | "green">>>;
}

interface ReportRow {
  id: string;
  slNo: number;
  purchaseFrom: string;
  clientName: string;
  locationDetails: string; // "Delivery TO" or "Received From"
  date: string;            // "SPC-DC Date" or "SPC-RDC Date"
  docNo: string;           // "SPC-DC No" or "SPC-RDC No"
  make: string;
  model: string;
  biosSerialNo: string;
  configuration: string;
  ramDetails: string;
  purchaseVendorRate: number | string;
  spcRate: number | string;
  commission: number | string;
}

interface PaginationControlsProps {
  currentPage: number;
  setCurrentPage: (page: number) => void;
  pageSize: number | "All";
  setPageSize: (size: number | "All") => void;
  totalCount: number;
}

function PaginationControls({
  currentPage,
  setCurrentPage,
  pageSize,
  setPageSize,
  totalCount,
}: PaginationControlsProps) {
  const totalPages = pageSize === "All" ? 1 : Math.ceil(totalCount / pageSize);
  const startIdx = pageSize === "All" ? 0 : (currentPage - 1) * pageSize;
  const endIdx = pageSize === "All" ? totalCount : Math.min(startIdx + pageSize, totalCount);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-gray-100 dark:border-gray-800 print:hidden">
      <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-450">
        <span>Show in</span>
        <select
          value={pageSize}
          onChange={(e) => {
            const val = e.target.value;
            setPageSize(val === "All" ? "All" : Number(val));
          }}
          className="py-1 px-2 border dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 rounded font-semibold text-xs focus:ring-1 focus:ring-indigo-500 outline-none cursor-pointer"
        >
          <option value={10}>10's</option>
          <option value={25}>25's</option>
          <option value={50}>50's</option>
          <option value="All">All</option>
        </select>
        <span>rows</span>
        {totalCount > 0 && (
          <span className="ml-2 text-[11px] text-gray-400 dark:text-gray-500 font-mono">
            (Showing {startIdx + 1} to {endIdx} of {totalCount} records)
          </span>
        )}
      </div>

      {pageSize !== "All" && totalPages > 1 && (
        <div className="flex items-center gap-1">
          <button
            disabled={currentPage === 1}
            onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
            className="p-1.5 border dark:border-gray-700 rounded bg-white dark:bg-gray-850 text-gray-600 dark:text-gray-400 disabled:opacity-50 hover:bg-gray-50 dark:hover:bg-gray-800 transition flex items-center"
            title="Previous Page"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
            <button
              key={pageNum}
              onClick={() => setCurrentPage(pageNum)}
              className={`px-2.5 py-1 text-xs rounded transition font-bold font-mono ${
                currentPage === pageNum
                  ? "bg-indigo-600 text-white"
                  : "border dark:border-gray-700 bg-white dark:bg-gray-850 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800"
              }`}
            >
              {pageNum}
            </button>
          ))}

          <button
            disabled={currentPage === totalPages}
            onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
            className="p-1.5 border dark:border-gray-700 rounded bg-white dark:bg-gray-850 text-gray-600 dark:text-gray-400 disabled:opacity-50 hover:bg-gray-50 dark:hover:bg-gray-800 transition flex items-center"
            title="Next Page"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

export default function AssetReport({ 
  db, 
  onBulkAddAssets,
  onBulkAddRentedAssets,
  onBulkAddReturnedAssets,
  rowMarkers,
  setRowMarkers
}: AssetReportProps) {
  // Table Rows States
  const [maintainRows, setMaintainRows] = React.useState<ReportRow[]>([]);
  const [returnRows, setReturnRows] = React.useState<ReportRow[]>([]);
  const [activeReportTab, setActiveReportTab] = React.useState<"rented" | "return" | "all">("rented");
  const [importMode, setImportMode] = React.useState<"all" | "rented" | "return">("all");

  // Search & Filter
  const [searchQuery, setSearchQuery] = React.useState("");
  const [selectedFY, setSelectedFY] = React.useState("All");

  // Asset-specific Search & Filters
  const [assetSearchQuery, setAssetSearchQuery] = React.useState("");
  const [assetSearchBy, setAssetSearchBy] = React.useState<"all" | "serialNumber" | "category" | "brandModel" | "currentLocation">("all");
  const [assetLocationFilter, setAssetLocationFilter] = React.useState("All");
  const [assetStatusFilter, setAssetStatusFilter] = React.useState("All");

  // Editing Cell state
  const [editingRowId, setEditingRowId] = React.useState<string | null>(null);
  const [editingTable, setEditingTable] = React.useState<"maintain" | "return" | null>(null);
  const [editFormData, setEditFormData] = React.useState<Partial<ReportRow>>({});

  // Pagination & Page Size States (defaulting to 10 per page)
  const [maintainPage, setMaintainPage] = React.useState(1);
  const [maintainPageSize, setMaintainPageSize] = React.useState<number | "All">(10);

  const [returnPage, setReturnPage] = React.useState(1);
  const [returnPageSize, setReturnPageSize] = React.useState<number | "All">(10);

  const [assetsPage, setAssetsPage] = React.useState(1);
  const [assetsPageSize, setAssetsPageSize] = React.useState<number | "All">(10);

  React.useEffect(() => {
    setAssetsPage(1);
  }, [assetSearchQuery, assetSearchBy, assetLocationFilter, assetStatusFilter, assetsPageSize]);

  // Bulk Excel Import States
  const [showImportModal, setShowImportModal] = React.useState(false);
  const [importFile, setImportFile] = React.useState<File | null>(null);
  const [importData, setImportData] = React.useState<any[]>([]);
  const [importError, setImportError] = React.useState<string | null>(null);
  const [isImporting, setIsImporting] = React.useState(false);
  const [importSuccess, setImportSuccess] = React.useState<string | null>(null);

  const getRowKey = (row: ReportRow) => {
    if (row.biosSerialNo && row.biosSerialNo !== "N/A") {
      return row.biosSerialNo;
    }
    return `${row.docNo || "no-doc"}-${row.slNo || row.id}`;
  };

  const toggleRowMarker = (row: ReportRow, color: "yellow" | "green") => {
    const key = getRowKey(row);
    setRowMarkers((prev) => {
      const current = prev[key];
      if (current === color) {
        const updated = { ...prev };
        delete updated[key];
        return updated;
      } else {
        return { ...prev, [key]: color };
      }
    });
  };

  // Adjust pages when sizes or filters change
  React.useEffect(() => {
    setMaintainPage(1);
  }, [searchQuery, selectedFY, maintainPageSize]);

  React.useEffect(() => {
    setReturnPage(1);
  }, [searchQuery, selectedFY, returnPageSize]);

  React.useEffect(() => {
    setAssetsPage(1);
  }, [searchQuery, selectedFY, assetsPageSize]);

  // Bulk Import Helper Functions
  const downloadTemplate = () => {
    let templateData: any[] = [];
    let fileName = "sp_assets_import_template.xlsx";
    let sheetName = "Template";

    if (importMode === "rented") {
      templateData = [
        {
          "Client Name": "D4 Insight Pvt Ltd",
          "Location Details": "RMZ Phase 2, Chennai, Tamil Nadu",
          "Date": "2026-07-06",
          "Document No": "SPC-DC/26-27/005",
          "Category": "Laptop",
          "Brand": "HP",
          "Model": "EliteBook 840 G5",
          "Serial Number": "5CG84547DQ",
          "BIOS Serial": "5CG84547DQ",
          "Processor": "Intel Core i7 8th Gen",
          "RAM": "8 GB",
          "Storage": "256 GB SSD",
          "Rental Price": 3000,
          "Purchase From": "TL",
          "Purchase Cost": 25000
        }
      ];
      fileName = "sp_rented_assets_import_template.xlsx";
      sheetName = "Rented Template";
    } else if (importMode === "return") {
      templateData = [
        {
          "Client Name": "Hadron Infra Project Pvt Ltd",
          "Location Details": "Store - Chennai",
          "Date": "2026-07-08",
          "Document No": "SPC-RDC/26-27/006",
          "Category": "Laptop",
          "Brand": "HP",
          "Model": "ProBook 440 G11",
          "Serial Number": "1N45370LQ7",
          "BIOS Serial": "1N45370LQ7",
          "Processor": "Intel Core Ultra 5-125U",
          "RAM": "16 GB",
          "Storage": "512 GB SSD",
          "Rental Price": 3800,
          "Purchase From": "vend-1",
          "Purchase Cost": 45000
        }
      ];
      fileName = "sp_returned_assets_import_template.xlsx";
      sheetName = "Return Template";
    } else {
      templateData = [
        {
          "Category": "Laptop",
          "Brand": "HP",
          "Model": "ProBook 440 G11",
          "Serial Number": "1N45370LQ7",
          "BIOS Serial": "5CG84547DQ",
          "Processor": "Intel Core Ultra 5-125U",
          "RAM": "16 GB",
          "Storage": "512 GB SSD",
          "Graphics": "Intel Graphics",
          "Operating System": "Windows 11 Pro",
          "Purchase Cost": 45000,
          "Selling Price": 55000,
          "Rental Price": 2000,
          "Current Location": "Store/Warehouse",
          "Condition": "New",
          "Remarks": "Bulk Purchased",
          "Acquisition Type": "Purchased"
        },
        {
          "Category": "Desktop",
          "Brand": "Dell",
          "Model": "OptiPlex 7090",
          "Serial Number": "DELL88291A",
          "BIOS Serial": "DELL88291A",
          "Processor": "Intel Core i7-10700",
          "RAM": "8 GB",
          "Storage": "1 TB HDD",
          "Graphics": "Integrated",
          "Operating System": "Windows 10 Pro",
          "Purchase Cost": 35000,
          "Selling Price": 40000,
          "Rental Price": 1500,
          "Current Location": "Store/Warehouse",
          "Condition": "Good",
          "Remarks": "Rented in from vendor",
          "Acquisition Type": "Rented by us"
        }
      ];
      fileName = "sp_assets_import_template.xlsx";
      sheetName = "Assets Template";
    }

    const worksheet = XLSX.utils.json_to_sheet(templateData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
    XLSX.writeFile(workbook, fileName);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportFile(file);
    setImportError(null);
    setImportSuccess(null);

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: "binary" });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const data = XLSX.utils.sheet_to_json(ws, { header: 1 });
        
        if (data.length <= 1) {
          setImportError("The uploaded file contains no data rows.");
          return;
        }

        // The first row is headers
        const headers = (data[0] as any[]).map(h => String(h || "").trim().toLowerCase());
        
        // Find indices of columns
        const colIndices = {
          category: headers.findIndex(h => h.includes("category")),
          brand: headers.findIndex(h => h.includes("brand") || h.includes("make") || h === "manufacturer"),
          model: headers.findIndex(h => h.includes("model")),
          serialNumber: headers.findIndex(h => h.includes("serial number") || h.includes("serialno") || h.includes("serial_number") || h === "serial" || h === "sn" || (h.includes("serial") && !h.includes("bios"))),
          biosSerialNumber: headers.findIndex(h => h.includes("bios") || h.includes("bios serial") || h.includes("biosserial")),
          processor: headers.findIndex(h => h.includes("processor") || h.includes("cpu") || h === "specs" || h === "specification"),
          ram: headers.findIndex(h => h.includes("ram") || h.includes("memory")),
          storage: headers.findIndex(h => h.includes("storage") || h.includes("hdd") || h.includes("ssd") || h.includes("disk")),
          graphics: headers.findIndex(h => h.includes("graphics") || h.includes("gpu") || h.includes("vga")),
          operatingSystem: headers.findIndex(h => h.includes("operating system") || h === "os" || h.includes("operating_system") || h.includes("operating")),
          purchaseCost: headers.findIndex(h => h.includes("purchase cost") || h.includes("purchase_cost") || h === "cost" || h.includes("purchase price") || h === "price" || h.includes("buying")),
          sellingPrice: headers.findIndex(h => h.includes("selling price") || h.includes("selling_price") || h.includes("selling")),
          rentalPrice: headers.findIndex(h => h.includes("rental price") || h.includes("rental_price") || h.includes("rental") || h.includes("monthly rent") || h.includes("rent") || h.includes("rate") || h.includes("spc rate")),
          currentLocation: headers.findIndex(h => h.includes("current location") || h.includes("current_location") || h === "location" || h.includes("location details") || h.includes("received through")),
          condition: headers.findIndex(h => h.includes("condition")),
          remarks: headers.findIndex(h => h.includes("remarks") || h.includes("note") || h.includes("comment")),
          acquisitionType: headers.findIndex(h => h.includes("acquisition") || h.includes("type")),
          
          // Extra fields for rented / returned
          clientName: headers.findIndex(h => h.includes("client") || h.includes("customer") || h.includes("client name")),
          date: headers.findIndex(h => h.includes("date")),
          docNo: headers.findIndex(h => h.includes("document") || h.includes("doc no") || h.includes("dc no") || h.includes("rdc no") || h.includes("challan")),
          purchaseFrom: headers.findIndex(h => h.includes("purchase from") || h.includes("vendor") || h.includes("supplier"))
        };

        // Validate key columns (Serial number or BIOS serial number is absolutely crucial for deduplication)
        if (colIndices.serialNumber === -1 && colIndices.biosSerialNumber === -1) {
          setImportError("Could not detect key Serial Number or BIOS Serial column in the header row. Please make sure at least one is present.");
          return;
        }

        const parsedRows: any[] = [];
        const seenSerials = new Set<string>();

        for (let i = 1; i < data.length; i++) {
          const row = data[i] as any[];
          if (!row || row.length === 0 || row.every(cell => cell === null || cell === undefined || String(cell).trim() === "")) {
            continue; // Skip empty rows
          }

          const getValue = (idx: number, fallback: any = "") => {
            if (idx === -1 || idx >= row.length) return fallback;
            const val = row[idx];
            return val !== undefined && val !== null ? String(val).trim() : fallback;
          };

          const getNumberValue = (idx: number, fallback: number = 0) => {
            if (idx === -1 || idx >= row.length) return fallback;
            const val = row[idx];
            if (val === undefined || val === null) return fallback;
            const num = Number(val);
            return isNaN(num) ? fallback : num;
          };

          const rawSerial = getValue(colIndices.serialNumber);
          const rawBios = getValue(colIndices.biosSerialNumber);
          
          const serialLower = rawSerial.toLowerCase();
          const biosLower = rawBios.toLowerCase();
          
          // Deduplication inside spreadsheet
          if ((rawSerial && seenSerials.has(serialLower)) || (rawBios && seenSerials.has(biosLower))) {
            continue; // Neglect the duplicate
          }
          if (rawSerial) seenSerials.add(serialLower);
          if (rawBios) seenSerials.add(biosLower);

          // Auto-infer category or set AssetCategory.LAPTOP
          const catStr = getValue(colIndices.category).toLowerCase();
          let cat = AssetCategory.LAPTOP; // Default
          if (catStr.includes("laptop")) cat = AssetCategory.LAPTOP;
          else if (catStr.includes("desktop")) cat = AssetCategory.DESKTOP;
          else if (catStr.includes("server")) cat = AssetCategory.SERVER;
          else if (catStr.includes("workstation")) cat = AssetCategory.WORKSTATION;
          else if (catStr.includes("printer")) cat = AssetCategory.PRINTER;
          else if (catStr.includes("networking") || catStr.includes("network")) cat = AssetCategory.NETWORKING;
          else if (catStr.includes("monitor") || catStr.includes("screen")) cat = AssetCategory.MONITOR;
          else if (catStr.includes("accessory") || catStr.includes("acc")) cat = AssetCategory.ACCESSORY;

          let acqType: "Purchased" | "Rented by us" = "Purchased";
          const rawAcq = getValue(colIndices.acquisitionType).toLowerCase();
          if (rawAcq.includes("rent") || rawAcq.includes("lease") || rawAcq.includes("sub") || rawAcq.includes("us")) {
            acqType = "Rented by us";
          }

          const rowObj: any = {
            category: cat,
            brand: getValue(colIndices.brand, "Generic"),
            model: getValue(colIndices.model, "Model"),
            serialNumber: rawSerial || `SN-${Math.random().toString(36).substr(2, 9).toUpperCase()}`,
            biosSerialNumber: rawBios || rawSerial || `BIOS-${Math.random().toString(36).substr(2, 9).toUpperCase()}`,
            processor: getValue(colIndices.processor, "Intel Core i5"),
            ram: getValue(colIndices.ram, "16 GB"),
            storage: getValue(colIndices.storage, "512 GB SSD"),
            graphics: getValue(colIndices.graphics, "Integrated"),
            operatingSystem: getValue(colIndices.operatingSystem, "Windows 11 Pro"),
            purchaseCost: getNumberValue(colIndices.purchaseCost, 0),
            sellingPrice: getNumberValue(colIndices.sellingPrice, 0),
            rentalPrice: getNumberValue(colIndices.rentalPrice, 1500),
            currentLocation: getValue(colIndices.currentLocation, importMode === "return" ? "Store - Chennai" : "Client Site"),
            condition: getValue(colIndices.condition, "Good"),
            remarks: getValue(colIndices.remarks, "Bulk Imported"),
            acquisitionType: acqType,
            status: importMode === "return" ? AssetStatus.AVAILABLE : AssetStatus.RENTED,
            
            // Rented / Returned specific fields
            clientName: getValue(colIndices.clientName, importMode === "return" ? "Returned Client" : "On Rent"),
            locationDetails: getValue(colIndices.currentLocation, importMode === "return" ? "Store - Chennai" : "Client Site"),
            date: getValue(colIndices.date, new Date().toISOString().split("T")[0]),
            docNo: getValue(colIndices.docNo, importMode === "return" ? "SYSTEM-RETURN-IMPORT" : "SYSTEM-IMPORT"),
            purchaseFrom: getValue(colIndices.purchaseFrom, "TL")
          };

          parsedRows.push(rowObj);
        }

        if (parsedRows.length === 0) {
          setImportError("No valid records found in the uploaded file.");
        } else {
          setImportData(parsedRows);
        }
      } catch (err: any) {
        setImportError("Failed to parse file: " + err.message);
      }
    };

    reader.readAsBinaryString(file);
  };

  const triggerImport = async () => {
    if (importData.length === 0) return;
    setIsImporting(true);
    setImportError(null);
    try {
      if (importMode === "rented") {
        if (!onBulkAddRentedAssets) throw new Error("Rented asset import function is not passed down correctly");
        await onBulkAddRentedAssets(importData);
      } else if (importMode === "return") {
        if (!onBulkAddReturnedAssets) throw new Error("Returned asset import function is not passed down correctly");
        await onBulkAddReturnedAssets(importData);
      } else {
        if (!onBulkAddAssets) throw new Error("All Assets import function is not passed down correctly");
        await onBulkAddAssets(importData);
      }
      setImportSuccess(`Successfully imported ${importData.length} records!`);
      setImportData([]);
      setImportFile(null);
      setTimeout(() => {
        setShowImportModal(false);
        setImportSuccess(null);
      }, 1500);
    } catch (err: any) {
      setImportError("Import failed: " + (err.message || err));
    } finally {
      setIsImporting(false);
    }
  };

  // Dynamic initialization from Database with intelligent multi-source joining
  const loadLiveRows = () => {
    const addedMaintainSerials = new Set<string>();
    const liveMaint: ReportRow[] = [];
    let mIndex = 1;

    // 1. Load from Delivery Challans (DCs)
    if (db.dcs && Array.isArray(db.dcs)) {
      db.dcs.forEach((dc) => {
        const serials = dc.serialNumbers || [];
        if (serials.length > 0) {
          serials.forEach((sNum) => {
            if (!sNum) return;
            const asset = db.assets?.find(
              (a) => a.serialNumber?.toLowerCase() === sNum.toLowerCase() || a.biosSerialNumber?.toLowerCase() === sNum.toLowerCase()
            );

            // Skip if the asset exists and is no longer marked as Rented (i.e. returned)
            if (asset && asset.status !== AssetStatus.RENTED) return;

            // Resolve vendor name from vendor registry
            let purchaseFrom = "TL";
            if (asset?.purchaseVendorId) {
              const vendor = db.vendors?.find((v) => v.id === asset.purchaseVendorId);
              purchaseFrom = vendor?.vendorName || vendor?.companyName || asset.purchaseVendorId;
            }

            liveMaint.push({
              id: `live-maint-dc-${dc.id}-${sNum}-${mIndex}`,
              slNo: mIndex++,
              purchaseFrom: purchaseFrom,
              clientName: dc.customerName,
              locationDetails: dc.destination || dc.shippingAddress || "Client site",
              date: dc.dcDate,
              docNo: dc.dcNo,
              make: asset?.brand || "DELL",
              model: asset?.model || "Laptop",
              biosSerialNo: asset?.biosSerialNumber || sNum,
              configuration: asset?.processor ? `${asset.processor} / ${asset.ram} / ${asset.storage}` : asset?.remarks || "i5 / 8GB / 256GB SSD",
              ramDetails: asset?.ram || "08 GB Ram",
              purchaseVendorRate: asset?.purchaseCost || 2500,
              spcRate: asset?.rentalPrice || 3000,
              commission: ""
            });
            addedMaintainSerials.add(sNum.toLowerCase());
          });
        } else if (dc.items && Array.isArray(dc.items)) {
          // Fallback if no serials are present but items are in the DC
          dc.items.forEach((item) => {
            liveMaint.push({
              id: `live-maint-dc-item-${dc.id}-${item.slNo}-${mIndex}`,
              slNo: mIndex++,
              purchaseFrom: "TL",
              clientName: dc.customerName,
              locationDetails: dc.destination || dc.shippingAddress || "Client site",
              date: dc.dcDate,
              docNo: dc.dcNo,
              make: "DELL",
              model: item.description,
              biosSerialNo: "N/A",
              configuration: item.description,
              ramDetails: "N/A",
              purchaseVendorRate: 2500,
              spcRate: item.rate || 3000,
              commission: ""
            });
          });
        }
      });
    }

    // 2. Load from Rental Contracts (for active bookings that might not have a DC)
    if (db.rentals && Array.isArray(db.rentals)) {
      db.rentals.forEach((rental) => {
        if (rental.items && Array.isArray(rental.items)) {
          rental.items.forEach((item) => {
            const sNum = item.serialNumber;
            if (!sNum) return;
            // Skip if already added from DC
            if (addedMaintainSerials.has(sNum.toLowerCase())) return;

            const asset = db.assets?.find(
              (a) => a.serialNumber?.toLowerCase() === sNum.toLowerCase() || a.biosSerialNumber?.toLowerCase() === sNum.toLowerCase()
            );

            // Skip if the asset exists and is no longer marked as Rented (i.e. returned)
            if (asset && asset.status !== AssetStatus.RENTED) return;

            // Resolve vendor name
            let purchaseFrom = "TL";
            if (asset?.purchaseVendorId) {
              const vendor = db.vendors?.find((v) => v.id === asset.purchaseVendorId);
              purchaseFrom = vendor?.vendorName || vendor?.companyName || asset.purchaseVendorId;
            }

            liveMaint.push({
              id: `live-maint-rental-${rental.id}-${sNum}-${mIndex}`,
              slNo: mIndex++,
              purchaseFrom: purchaseFrom,
              clientName: rental.customerName,
              locationDetails: rental.projectDetails || "Client Site",
              date: rental.startDate,
              docNo: rental.rentalNo,
              make: asset?.brand || item.brand || "DELL",
              model: asset?.model || item.model || "Laptop",
              biosSerialNo: asset?.biosSerialNumber || item.biosSerialNumber || sNum,
              configuration: asset?.processor ? `${asset.processor} / ${asset.ram} / ${asset.storage}` : item.configuration || "i5 / 8GB / 256GB SSD",
              ramDetails: asset?.ram || "08 GB Ram",
              purchaseVendorRate: asset?.purchaseCost || 2500,
              spcRate: item.rentalRate || asset?.rentalPrice || 3000,
              commission: ""
            });
            addedMaintainSerials.add(sNum.toLowerCase());
          });
        }
      });
    }

    // 3. Fallback: load any Rented asset directly from the Asset Inventory Registry to ensure completeness
    if (db.assets && Array.isArray(db.assets)) {
      db.assets.forEach((asset) => {
        if (asset.status === "Rented") {
          const sNum = asset.serialNumber;
          if (!sNum) return;
          // Skip if already listed in maintain
          if (addedMaintainSerials.has(sNum.toLowerCase())) return;

          // Resolve vendor name
          let purchaseFrom = "TL";
          if (asset.purchaseVendorId) {
            const vendor = db.vendors?.find((v) => v.id === asset.purchaseVendorId);
            purchaseFrom = vendor?.vendorName || vendor?.companyName || asset.purchaseVendorId;
          }

          liveMaint.push({
            id: `live-maint-asset-${asset.id}-${mIndex}`,
            slNo: mIndex++,
            purchaseFrom: purchaseFrom,
            clientName: asset.currentLocation !== "Store - Chennai" ? asset.currentLocation : "On Rent",
            locationDetails: asset.currentLocation,
            date: asset.purchaseDate || new Date().toISOString().split("T")[0],
            docNo: "SYSTEM-REG",
            make: asset.brand || "DELL",
            model: asset.model || "Laptop",
            biosSerialNo: asset.biosSerialNumber || sNum,
            configuration: asset.processor ? `${asset.processor} / ${asset.ram} / ${asset.storage}` : "i5 / 8GB / 256GB SSD",
            ramDetails: asset.ram || "08 GB Ram",
            purchaseVendorRate: asset.purchaseCost || 2500,
            spcRate: asset.rentalPrice || 3000,
            commission: ""
          });
          addedMaintainSerials.add(sNum.toLowerCase());
        }
      });
    }

    // 4. Return details from RDCs
    const liveRet: ReportRow[] = [];
    let rIndex = 11;
    if (db.rdcs && Array.isArray(db.rdcs)) {
      db.rdcs.forEach((rdc) => {
        const serials = rdc.serialNumbers || [];
        if (serials.length > 0) {
          serials.forEach((sNum) => {
            if (!sNum) return;
            const asset = db.assets?.find(
              (a) => a.serialNumber?.toLowerCase() === sNum.toLowerCase() || a.biosSerialNumber?.toLowerCase() === sNum.toLowerCase()
            );

            // Resolve vendor name
            let purchaseFrom = "TL";
            if (asset?.purchaseVendorId) {
              const vendor = db.vendors?.find((v) => v.id === asset.purchaseVendorId);
              purchaseFrom = vendor?.vendorName || vendor?.companyName || asset.purchaseVendorId;
            }

            liveRet.push({
              id: `live-ret-rdc-${rdc.id}-${sNum}-${rIndex}`,
              slNo: rIndex++,
              purchaseFrom: purchaseFrom,
              clientName: rdc.customerName,
              locationDetails: rdc.receivedThrough || "TL",
              date: rdc.rdcDate,
              docNo: rdc.rdcNo,
              make: asset?.brand || "DELL",
              model: asset?.model || "Laptop",
              biosSerialNo: asset?.biosSerialNumber || sNum,
              configuration: asset?.processor ? `${asset.processor} / ${asset.ram} / ${asset.storage}` : asset?.remarks || "i5 / 8GB / 256GB SSD",
              ramDetails: asset?.ram || "08 GB Ram",
              purchaseVendorRate: asset?.purchaseCost || 1600,
              spcRate: asset?.rentalPrice || 3000,
              commission: ""
            });
          });
        } else if (rdc.items && Array.isArray(rdc.items)) {
          rdc.items.forEach((item) => {
            liveRet.push({
              id: `live-ret-rdc-item-${rdc.id}-${item.slNo}-${rIndex}`,
              slNo: rIndex++,
              purchaseFrom: "TL",
              clientName: rdc.customerName,
              locationDetails: rdc.receivedThrough || "TL",
              date: rdc.rdcDate,
              docNo: rdc.rdcNo,
              make: "DELL",
              model: item.description,
              biosSerialNo: "N/A",
              configuration: item.description,
              ramDetails: "N/A",
              purchaseVendorRate: 1600,
              spcRate: 3000,
              commission: ""
            });
          });
        }
      });
    }

    setMaintainRows(liveMaint);
    setReturnRows(liveRet);
  };

  React.useEffect(() => {
    loadLiveRows();
  }, [db]);

  // Financial Year Parser
  const getFYOfDate = (dateStr: string): string => {
    if (!dateStr) return "";
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return "";
    const year = date.getFullYear();
    const month = date.getMonth(); // 0-indexed, 3 = April
    const startYear = month >= 3 ? year : year - 1;
    const endYear = startYear + 1;
    return `${String(startYear).slice(-2)}-${String(endYear).slice(-2)}`;
  };

  // Filter lists
  const filterRows = (rows: ReportRow[]) => {
    return rows.filter((r) => {
      // Search term
      const term = searchQuery.toLowerCase();
      const matchesSearch = 
        r.clientName.toLowerCase().includes(term) ||
        r.docNo.toLowerCase().includes(term) ||
        r.biosSerialNo.toLowerCase().includes(term) ||
        r.model.toLowerCase().includes(term) ||
        r.make.toLowerCase().includes(term) ||
        r.locationDetails.toLowerCase().includes(term) ||
        r.configuration.toLowerCase().includes(term);

      // Financial Year match
      let matchesFY = true;
      if (selectedFY !== "All") {
        const fy = getFYOfDate(r.date) || (r.docNo.includes("25-26") ? "25-26" : r.docNo.includes("26-27") ? "26-27" : "");
        matchesFY = fy === selectedFY;
      }

      return matchesSearch && matchesFY;
    });
  };

  const filteredMaintain = filterRows(maintainRows);
  const filteredReturn = filterRows(returnRows);

  const uniqueLocations = React.useMemo(() => {
    const locs = (db.assets || [])
      .map(a => a.currentLocation)
      .filter((loc): loc is string => !!loc);
    return Array.from(new Set(locs)).sort();
  }, [db.assets]);

  const uniqueStatuses = React.useMemo(() => {
    const stats = (db.assets || [])
      .map(a => a.status)
      .filter((status): status is any => !!status);
    return Array.from(new Set(stats)).sort();
  }, [db.assets]);

  const filteredAssets = (db.assets || []).filter((asset) => {
    // Global search query
    const term = searchQuery.toLowerCase();
    const name = `${asset.brand || ""} ${asset.model || ""}`.trim().toLowerCase();
    const globalMatch = !searchQuery || (
      asset.assetId?.toLowerCase().includes(term) ||
      asset.category?.toLowerCase().includes(term) ||
      name.includes(term) ||
      asset.serialNumber?.toLowerCase().includes(term) ||
      asset.biosSerialNumber?.toLowerCase().includes(term) ||
      asset.processor?.toLowerCase().includes(term) ||
      asset.ram?.toLowerCase().includes(term) ||
      asset.storage?.toLowerCase().includes(term) ||
      asset.condition?.toLowerCase().includes(term) ||
      asset.currentLocation?.toLowerCase().includes(term) ||
      asset.status?.toLowerCase().includes(term)
    );

    if (!globalMatch) return false;

    // Asset tab specific search
    if (assetSearchQuery) {
      const q = assetSearchQuery.toLowerCase();
      if (assetSearchBy === "serialNumber") {
        const matchesSerial = (asset.serialNumber || "").toLowerCase().includes(q) || (asset.biosSerialNumber || "").toLowerCase().includes(q);
        if (!matchesSerial) return false;
      } else if (assetSearchBy === "category") {
        if (!(asset.category || "").toLowerCase().includes(q)) return false;
      } else if (assetSearchBy === "brandModel") {
        if (!name.includes(q)) return false;
      } else if (assetSearchBy === "currentLocation") {
        if (!(asset.currentLocation || "").toLowerCase().includes(q)) return false;
      } else {
        const matchesAll = 
          (asset.serialNumber || "").toLowerCase().includes(q) ||
          (asset.biosSerialNumber || "").toLowerCase().includes(q) ||
          (asset.category || "").toLowerCase().includes(q) ||
          name.includes(q) ||
          (asset.currentLocation || "").toLowerCase().includes(q) ||
          (asset.assetId || "").toLowerCase().includes(q);
        if (!matchesAll) return false;
      }
    }

    // Asset location filter
    if (assetLocationFilter !== "All") {
      if ((asset.currentLocation || "") !== assetLocationFilter) return false;
    }

    // Asset status filter
    if (assetStatusFilter !== "All") {
      if ((asset.status || "") !== assetStatusFilter) return false;
    }

    return true;
  });

  const paginatedMaintain = React.useMemo(() => {
    if (maintainPageSize === "All") return filteredMaintain;
    const start = (maintainPage - 1) * maintainPageSize;
    return filteredMaintain.slice(start, start + maintainPageSize);
  }, [filteredMaintain, maintainPage, maintainPageSize]);

  const paginatedReturn = React.useMemo(() => {
    if (returnPageSize === "All") return filteredReturn;
    const start = (returnPage - 1) * returnPageSize;
    return filteredReturn.slice(start, start + returnPageSize);
  }, [filteredReturn, returnPage, returnPageSize]);

  const paginatedAssets = React.useMemo(() => {
    if (assetsPageSize === "All") return filteredAssets;
    const start = (assetsPage - 1) * assetsPageSize;
    return filteredAssets.slice(start, start + assetsPageSize);
  }, [filteredAssets, assetsPage, assetsPageSize]);

  // Edit Handlers
  const handleStartEdit = (row: ReportRow, table: "maintain" | "return") => {
    setEditingRowId(row.id);
    setEditingTable(table);
    setEditFormData({ ...row });
  };

  const handleSaveEdit = () => {
    if (!editingRowId || !editingTable) return;

    const updateRow = (rows: ReportRow[]) => 
      rows.map((r) => (r.id === editingRowId ? { ...r, ...editFormData } as ReportRow : r));

    if (editingTable === "maintain") {
      setMaintainRows(updateRow(maintainRows));
    } else {
      setReturnRows(updateRow(returnRows));
    }

    setEditingRowId(null);
    setEditingTable(null);
    setEditFormData({});
  };

  const handleCancelEdit = () => {
    setEditingRowId(null);
    setEditingTable(null);
    setEditFormData({});
  };

  const handleDeleteRow = (id: string, table: "maintain" | "return") => {
    if (table === "maintain") {
      setMaintainRows(maintainRows.filter((r) => r.id !== id));
    } else {
      setReturnRows(returnRows.filter((r) => r.id !== id));
    }
  };

  const handleAddRow = (table: "maintain" | "return") => {
    const defaultNewRow: ReportRow = {
      id: `custom-${table}-${Date.now()}`,
      slNo: table === "maintain" ? (maintainRows.length + 1) : (returnRows.length > 0 ? Math.max(...returnRows.map(r => r.slNo)) + 1 : 11),
      purchaseFrom: "TL",
      clientName: "New Client",
      locationDetails: "New Location",
      date: new Date().toISOString().split("T")[0],
      docNo: table === "maintain" ? "SPC-DC/26-27/001" : "SPC-RDC/26-27/001",
      make: "DELL",
      model: "Latitude 5490",
      biosSerialNo: "NEW-BIOS-S",
      configuration: "i5 8th gen / 08 GB Ram / 256 GB SSD",
      ramDetails: "08 GB Ram",
      purchaseVendorRate: 1600,
      spcRate: 3000,
      commission: ""
    };

    if (table === "maintain") {
      setMaintainRows([...maintainRows, defaultNewRow]);
    } else {
      setReturnRows([...returnRows, defaultNewRow]);
    }
  };

  // CSV Exporter
  const exportToCSV = (table: "maintain" | "return" | "assets") => {
    if (table === "assets") {
      const headers = [
        "Sl.No",
        "Asset ID",
        "Category",
        "Brand & Model",
        "Vendor",
        "Serial Number",
        "BIOS Serial",
        "Processor",
        "RAM",
        "Storage",
        "Operating System",
        "Condition",
        "Monthly Rent",
        "Current Location",
        "Status"
      ];
      const csvContent = [
        headers.join(","),
        ...filteredAssets.map((asset, idx) => {
          const v = db.vendors?.find((vendor) => vendor.id === asset.purchaseVendorId);
          const vendorName = v ? (v.vendorName || v.companyName) : "N/A";
          return [
            idx + 1,
            `"${asset.assetId || ""}"`,
            `"${asset.category || ""}"`,
            `"${(asset.brand || "") + " " + (asset.model || "")}"`,
            `"${vendorName}"`,
            `"${asset.serialNumber || ""}"`,
            `"${asset.biosSerialNumber || ""}"`,
            `"${asset.processor || ""}"`,
            `"${asset.ram || ""}"`,
            `"${asset.storage || ""}"`,
            `"${asset.operatingSystem || ""}"`,
            `"${asset.condition || ""}"`,
            asset.rentalPrice || 0,
            `"${asset.currentLocation || "Store"}"`,
            `"${asset.status || ""}"`
          ].join(",");
        })
      ].join("\n");

      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute("download", "fleet_inventory_report.csv");
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return;
    }

    const data = table === "maintain" ? filteredMaintain : filteredReturn;
    const title = table === "maintain" ? "Asset Rented Details" : "Asset Return Details";
    const locHeader = table === "maintain" ? "Delivery TO" : "Received From";
    const docHeader = table === "maintain" ? "SPC-DC No" : "SPC- RDC No";
    const dateHeader = table === "maintain" ? "SPC-DC Date" : "SPC- RDC Date";

    const headers = [
      "Sl.No",
      "Purchase From",
      "Client Name",
      locHeader,
      dateHeader,
      docHeader,
      "Make",
      "Model",
      "Bios Serial No",
      "Configuration",
      "Ram Details",
      "Purchase Vendor Rate",
      "SPC Rate",
      "Commission on rate given"
    ];

    const csvContent = [
      headers.join(","),
      ...data.map((r) => [
        r.slNo,
        `"${r.purchaseFrom}"`,
        `"${r.clientName}"`,
        `"${r.locationDetails}"`,
        r.date,
        r.docNo,
        `"${r.make}"`,
        `"${r.model}"`,
        `"${r.biosSerialNo}"`,
        `"${r.configuration}"`,
        `"${r.ramDetails}"`,
        r.purchaseVendorRate,
        r.spcRate,
        r.commission
      ].join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `${title.toLowerCase().replace(/ /g, "_")}_report.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Format Date for table
  const formatDateStr = (dateStr: string) => {
    if (!dateStr) return "";
    const parts = dateStr.split("-");
    if (parts.length === 3) {
      // yyyy-mm-dd
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return dateStr;
  };

  return (
    <div className="space-y-6">
      
      {/* Header Panel */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-indigo-600" />
            Asset & Fleet Operational Reports
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Highly structured ledger displaying equipment dispatch records, bios configurations, vendor margins, and technical returns.
          </p>
        </div>
      </div>

      {/* Control Filters Toolbar */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-gray-50 dark:bg-gray-900 p-4 rounded-xl border border-gray-200 dark:border-gray-800/60">
        
        {/* Search */}
        <div className="relative md:col-span-2">
          <input
            type="text"
            placeholder="Search report by serial, document No, client, configuration make..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
          />
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
        </div>

        {/* Financial Year Filter */}
        <div className="flex items-center space-x-2">
          <span className="text-xs text-gray-400 flex-shrink-0">Financial Year:</span>
          <select
            value={selectedFY}
            onChange={(e) => setSelectedFY(e.target.value)}
            className="w-full py-1.5 px-3 text-xs bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white"
          >
            <option value="All">All Years</option>
            <option value="25-26">FY 25-26 (Apr 25 - Mar 26)</option>
            <option value="26-27">FY 26-27 (Apr 26 - Mar 27)</option>
          </select>
        </div>

        {/* Quick info metrics */}
        <div className="flex items-center justify-end text-xs font-semibold text-slate-500 dark:text-slate-400">
          Dispatched: {filteredMaintain.length} | Returned: {filteredReturn.length}
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex border-b border-gray-200 dark:border-gray-800 print:hidden mb-4">
        <button
          onClick={() => setActiveReportTab("rented")}
          className={`px-5 py-2.5 text-xs uppercase tracking-wider font-bold border-b-2 transition-all ${
            activeReportTab === "rented"
              ? "border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400"
              : "border-transparent text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300"
          }`}
        >
          Asset Rented Details ({filteredMaintain.length})
        </button>
        <button
          onClick={() => setActiveReportTab("return")}
          className={`px-5 py-2.5 text-xs uppercase tracking-wider font-bold border-b-2 transition-all ${
            activeReportTab === "return"
              ? "border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400"
              : "border-transparent text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300"
          }`}
        >
          Asset Return Details ({filteredReturn.length})
        </button>
        <button
          onClick={() => setActiveReportTab("all")}
          className={`px-5 py-2.5 text-xs uppercase tracking-wider font-bold border-b-2 transition-all ${
            activeReportTab === "all"
              ? "border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400"
              : "border-transparent text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300"
          }`}
        >
          All Registered Assets ({filteredAssets.length})
        </button>
      </div>

      {/* --- TABLE 1: ASSET MAINTAIN DETAILS --- */}
      {activeReportTab === "rented" && (
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-xl p-5 shadow-sm space-y-4 print:hidden">
        <div className="flex justify-between items-center pb-2 border-b border-gray-50 dark:border-gray-800">
          <div>
            <h2 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wider">
              Asset Rented details
            </h2>
            <p className="text-[11px] text-gray-400 mt-0.5">Outward machinery dispatch and configuration logs (SPC-DC)</p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setRowMarkers({});
              }}
              className="p-1.5 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 text-rose-600 dark:text-rose-400 rounded-lg text-xs font-semibold flex items-center gap-1 transition cursor-pointer"
              title="Reset/Clear all highlighted check markers to start the manual verification process again"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Reset Check</span>
            </button>
            <button
              onClick={() => {
                setImportMode("rented");
                setShowImportModal(true);
              }}
              className="p-1.5 bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 text-indigo-600 dark:text-indigo-400 rounded-lg text-xs font-semibold flex items-center gap-1 transition"
              title="Bulk Import Rented Details from Excel/CSV"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Bulk Import</span>
            </button>
            <button
              onClick={() => exportToCSV("maintain")}
              className="p-1.5 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 text-emerald-600 rounded-lg text-xs font-semibold flex items-center gap-1 transition"
              title="Export as CSV"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Widescreen Scrollable Table container */}
        <div className="overflow-x-auto border border-gray-200 dark:border-gray-800 rounded-lg">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-gray-50 dark:bg-gray-800 text-gray-500 uppercase tracking-wider text-[10px] font-bold border-b border-gray-200 dark:border-gray-800">
              <tr>
                <th className="p-3 border-r border-gray-200 dark:border-gray-700 text-center w-12">Sl.No</th>
                <th className="p-3 border-r border-gray-200 dark:border-gray-700 text-center w-24">Check Marker</th>
                <th className="p-3 border-r border-gray-200 dark:border-gray-700">Purchase From</th>
                <th className="p-3 border-r border-gray-200 dark:border-gray-700">Client Name</th>
                <th className="p-3 border-r border-gray-200 dark:border-gray-700">Delivery TO</th>
                <th className="p-3 border-r border-gray-200 dark:border-gray-700 text-center">SPC-DC Date</th>
                <th className="p-3 border-r border-gray-200 dark:border-gray-700">SPC-DC No</th>
                <th className="p-3 border-r border-gray-200 dark:border-gray-700">Make</th>
                <th className="p-3 border-r border-gray-200 dark:border-gray-700">Model</th>
                <th className="p-3 border-r border-gray-200 dark:border-gray-700 font-mono">Bios Serial No</th>
                <th className="p-3 border-r border-gray-200 dark:border-gray-700">Configuration</th>
                <th className="p-3 border-r border-gray-200 dark:border-gray-700">Ram Details</th>
                <th className="p-3 border-r border-gray-200 dark:border-gray-700 text-right font-mono">Purchase Vendor Rate</th>
                <th className="p-3 border-r border-gray-200 dark:border-gray-700 text-right font-mono">SPC Rate</th>
                <th className="p-3 border-r border-gray-200 dark:border-gray-700 text-right font-mono">Commission</th>
                <th className="p-3 text-center print:hidden w-16">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-gray-700 dark:text-gray-300 font-medium">
              {paginatedMaintain.map((row) => {
                const isEditing = editingRowId === row.id && editingTable === "maintain";
                const rowKey = getRowKey(row);
                const marker = rowMarkers[rowKey];
                let rowBgClass = "hover:bg-gray-50/50 dark:hover:bg-gray-800/20";
                if (marker === "yellow") {
                  rowBgClass = "bg-yellow-50 dark:bg-yellow-950/20 text-yellow-900 dark:text-yellow-100 border-yellow-200 dark:border-yellow-900/40 hover:bg-yellow-100/50 dark:hover:bg-yellow-950/30";
                } else if (marker === "green") {
                  rowBgClass = "bg-emerald-50 dark:bg-emerald-950/20 text-emerald-900 dark:text-emerald-100 border-emerald-200 dark:border-emerald-900/40 hover:bg-emerald-100/50 dark:hover:bg-emerald-950/30";
                }
                return (
                  <tr key={row.id} className={`${rowBgClass} transition-colors border-b border-gray-100 dark:border-gray-800`}>
                    <td className="p-2 border-r border-gray-200 dark:border-gray-800 text-center text-gray-400 font-bold">{row.slNo}</td>
                    
                    {/* Check Marker */}
                    <td className="p-2 border-r border-gray-200 dark:border-gray-800 text-center print:hidden">
                      <div className="flex justify-center items-center gap-1.5">
                        <button
                          onClick={() => toggleRowMarker(row, "yellow")}
                          className={`w-5 h-5 rounded-full border flex items-center justify-center transition-all ${
                            marker === "yellow" || marker === "green"
                              ? "bg-amber-400 border-amber-500 scale-110 shadow-sm"
                              : "bg-amber-100 hover:bg-amber-200 border-amber-300 dark:bg-amber-950/40 dark:border-amber-900/60"
                          }`}
                          title="Single Check (Yellow Marker)"
                        >
                          <span className="text-[10px] font-bold text-amber-950 dark:text-amber-100">{(marker === "yellow" || marker === "green") ? "✓" : ""}</span>
                        </button>
                        <button
                          onClick={() => toggleRowMarker(row, "green")}
                          className={`w-5 h-5 rounded-full border flex items-center justify-center transition-all ${
                            marker === "green"
                              ? "bg-emerald-500 border-emerald-600 scale-110 shadow-sm"
                              : "bg-emerald-100 hover:bg-emerald-200 border-emerald-300 dark:bg-emerald-950/40 dark:border-emerald-900/60"
                          }`}
                          title="Double Check (Green Marker)"
                        >
                          <span className="text-[10px] font-bold text-white">{marker === "green" ? "✓" : ""}</span>
                        </button>
                      </div>
                    </td>
                    
                    {/* Purchase From */}
                    <td className="p-2 border-r border-gray-200 dark:border-gray-800">
                      {isEditing ? (
                        <input
                          type="text"
                          className="w-full p-1 bg-white dark:bg-gray-700 border border-indigo-400 rounded text-xs"
                          value={editFormData.purchaseFrom || ""}
                          onChange={(e) => setEditFormData({ ...editFormData, purchaseFrom: e.target.value })}
                        />
                      ) : (
                        row.purchaseFrom
                      )}
                    </td>

                    {/* Client Name */}
                    <td className="p-2 border-r border-gray-200 dark:border-gray-800 truncate max-w-[140px]" title={row.clientName}>
                      {isEditing ? (
                        <input
                          type="text"
                          className="w-full p-1 bg-white dark:bg-gray-700 border border-indigo-400 rounded text-xs"
                          value={editFormData.clientName || ""}
                          onChange={(e) => setEditFormData({ ...editFormData, clientName: e.target.value })}
                        />
                      ) : (
                        row.clientName
                      )}
                    </td>

                    {/* Delivery To */}
                    <td className="p-2 border-r border-gray-200 dark:border-gray-800 truncate max-w-[140px]" title={row.locationDetails}>
                      {isEditing ? (
                        <input
                          type="text"
                          className="w-full p-1 bg-white dark:bg-gray-700 border border-indigo-400 rounded text-xs"
                          value={editFormData.locationDetails || ""}
                          onChange={(e) => setEditFormData({ ...editFormData, locationDetails: e.target.value })}
                        />
                      ) : (
                        row.locationDetails
                      )}
                    </td>

                    {/* Date */}
                    <td className="p-2 border-r border-gray-200 dark:border-gray-800 text-center font-mono whitespace-nowrap">
                      {isEditing ? (
                        <input
                          type="date"
                          className="w-full p-1 bg-white dark:bg-gray-700 border border-indigo-400 rounded text-[11px]"
                          value={editFormData.date || ""}
                          onChange={(e) => setEditFormData({ ...editFormData, date: e.target.value })}
                        />
                      ) : (
                        formatDateStr(row.date)
                      )}
                    </td>

                    {/* Document No */}
                    <td className="p-2 border-r border-gray-200 dark:border-gray-800 font-bold text-gray-900 dark:text-white whitespace-nowrap">
                      {isEditing ? (
                        <input
                          type="text"
                          className="w-full p-1 bg-white dark:bg-gray-700 border border-indigo-400 rounded text-xs font-mono font-bold"
                          value={editFormData.docNo || ""}
                          onChange={(e) => setEditFormData({ ...editFormData, docNo: e.target.value })}
                        />
                      ) : (
                        row.docNo
                      )}
                    </td>

                    {/* Make */}
                    <td className="p-2 border-r border-gray-200 dark:border-gray-800 font-semibold text-indigo-600 dark:text-indigo-400">
                      {isEditing ? (
                        <input
                          type="text"
                          className="w-full p-1 bg-white dark:bg-gray-700 border border-indigo-400 rounded text-xs"
                          value={editFormData.make || ""}
                          onChange={(e) => setEditFormData({ ...editFormData, make: e.target.value })}
                        />
                      ) : (
                        row.make
                      )}
                    </td>

                    {/* Model */}
                    <td className="p-2 border-r border-gray-200 dark:border-gray-800 truncate max-w-[120px]">
                      {isEditing ? (
                        <input
                          type="text"
                          className="w-full p-1 bg-white dark:bg-gray-700 border border-indigo-400 rounded text-xs"
                          value={editFormData.model || ""}
                          onChange={(e) => setEditFormData({ ...editFormData, model: e.target.value })}
                        />
                      ) : (
                        row.model
                      )}
                    </td>

                    {/* Bios Serial No */}
                    <td className="p-2 border-r border-gray-200 dark:border-gray-800 font-mono text-[11px] font-semibold">
                      {isEditing ? (
                        <input
                          type="text"
                          className="w-full p-1 bg-white dark:bg-gray-700 border border-indigo-400 rounded text-xs font-mono"
                          value={editFormData.biosSerialNo || ""}
                          onChange={(e) => setEditFormData({ ...editFormData, biosSerialNo: e.target.value })}
                        />
                      ) : (
                        row.biosSerialNo
                      )}
                    </td>

                    {/* Configuration */}
                    <td className="p-2 border-r border-gray-200 dark:border-gray-800 truncate max-w-[180px]" title={row.configuration}>
                      {isEditing ? (
                        <input
                          type="text"
                          className="w-full p-1 bg-white dark:bg-gray-700 border border-indigo-400 rounded text-xs"
                          value={editFormData.configuration || ""}
                          onChange={(e) => setEditFormData({ ...editFormData, configuration: e.target.value })}
                        />
                      ) : (
                        row.configuration
                      )}
                    </td>

                    {/* Ram Details */}
                    <td className="p-2 border-r border-gray-200 dark:border-gray-800 whitespace-nowrap">
                      {isEditing ? (
                        <input
                          type="text"
                          className="w-full p-1 bg-white dark:bg-gray-700 border border-indigo-400 rounded text-xs"
                          value={editFormData.ramDetails || ""}
                          onChange={(e) => setEditFormData({ ...editFormData, ramDetails: e.target.value })}
                        />
                      ) : (
                        row.ramDetails
                      )}
                    </td>

                    {/* Purchase Vendor Rate */}
                    <td className="p-2 border-r border-gray-200 dark:border-gray-800 text-right font-mono text-gray-900 dark:text-gray-100 font-semibold">
                      {isEditing ? (
                        <input
                          type="text"
                          className="w-full p-1 bg-white dark:bg-gray-700 border border-indigo-400 rounded text-xs text-right font-mono"
                          value={editFormData.purchaseVendorRate || ""}
                          onChange={(e) => setEditFormData({ ...editFormData, purchaseVendorRate: e.target.value })}
                        />
                      ) : (
                        row.purchaseVendorRate ? `₹${Number(row.purchaseVendorRate).toLocaleString("en-IN")}` : ""
                      )}
                    </td>

                    {/* SPC Rate */}
                    <td className="p-2 border-r border-gray-200 dark:border-gray-800 text-right font-mono text-green-600 font-semibold">
                      {isEditing ? (
                        <input
                          type="text"
                          className="w-full p-1 bg-white dark:bg-gray-700 border border-indigo-400 rounded text-xs text-right font-mono"
                          value={editFormData.spcRate || ""}
                          onChange={(e) => setEditFormData({ ...editFormData, spcRate: e.target.value })}
                        />
                      ) : (
                        row.spcRate ? `₹${Number(row.spcRate).toLocaleString("en-IN")}` : ""
                      )}
                    </td>

                    {/* Commission */}
                    <td className="p-2 border-r border-gray-200 dark:border-gray-800 text-right font-mono text-amber-600 font-semibold">
                      {isEditing ? (
                        <input
                          type="text"
                          className="w-full p-1 bg-white dark:bg-gray-700 border border-indigo-400 rounded text-xs text-right font-mono"
                          value={editFormData.commission || ""}
                          onChange={(e) => setEditFormData({ ...editFormData, commission: e.target.value })}
                        />
                      ) : (
                        row.commission !== "" && !isNaN(Number(row.commission)) ? `₹${Number(row.commission).toLocaleString("en-IN")}` : row.commission || ""
                      )}
                    </td>

                    {/* Actions */}
                    <td className="p-2 text-center print:hidden">
                      <div className="flex justify-center items-center gap-1">
                        {isEditing ? (
                          <>
                            <button
                              onClick={handleSaveEdit}
                              className="p-1 bg-green-50 hover:bg-green-100 text-green-600 rounded"
                              title="Save row"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={handleCancelEdit}
                              className="p-1 bg-red-50 hover:bg-red-100 text-red-600 rounded"
                              title="Cancel"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              onClick={() => handleStartEdit(row, "maintain")}
                              className="p-1 text-slate-400 hover:text-indigo-600 hover:bg-slate-100 rounded"
                              title="Edit record"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteRow(row.id, "maintain")}
                              className="p-1 text-slate-400 hover:text-red-600 hover:bg-slate-100 rounded"
                              title="Delete record"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredMaintain.length === 0 && (
                <tr>
                  <td colSpan={16} className="p-8 text-center text-gray-400 font-semibold bg-gray-50/50 dark:bg-slate-900/40">
                    No outward dispatch details found matching search / filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <PaginationControls 
          currentPage={maintainPage}
          setCurrentPage={setMaintainPage}
          pageSize={maintainPageSize}
          setPageSize={setMaintainPageSize}
          totalCount={filteredMaintain.length}
        />
      </div>
      )}

      {/* --- TABLE 2: ASSET RETURN DETAILS --- */}
      {activeReportTab === "return" && (
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-xl p-5 shadow-sm space-y-4 print:hidden">
        <div className="flex justify-between items-center pb-2 border-b border-gray-50 dark:border-gray-800">
          <div>
            <h2 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wider">
              Asset return details
            </h2>
            <p className="text-[11px] text-gray-400 mt-0.5">Inward equipment return logs, technical complaints, and overrides (SPC-RDC)</p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setImportMode("return");
                setShowImportModal(true);
              }}
              className="p-1.5 bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 text-indigo-600 dark:text-indigo-400 rounded-lg text-xs font-semibold flex items-center gap-1 transition"
              title="Bulk Import Return Details from Excel/CSV"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Bulk Import</span>
            </button>
            <button
              onClick={() => exportToCSV("return")}
              className="p-1.5 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 text-emerald-600 rounded-lg text-xs font-semibold flex items-center gap-1 transition"
              title="Export as CSV"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Widescreen Scrollable Table container */}
        <div className="overflow-x-auto border border-gray-200 dark:border-gray-800 rounded-lg">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-gray-50 dark:bg-gray-800 text-gray-500 uppercase tracking-wider text-[10px] font-bold border-b border-gray-200 dark:border-gray-800">
              <tr>
                <th className="p-3 border-r border-gray-200 dark:border-gray-700 text-center w-12">Sl.No</th>
                <th className="p-3 border-r border-gray-200 dark:border-gray-700">Purchase From</th>
                <th className="p-3 border-r border-gray-200 dark:border-gray-700">Client Name</th>
                <th className="p-3 border-r border-gray-200 dark:border-gray-700">Received From</th>
                <th className="p-3 border-r border-gray-200 dark:border-gray-700 text-center">SPC-RDC Date</th>
                <th className="p-3 border-r border-gray-200 dark:border-gray-700">SPC-RDC No</th>
                <th className="p-3 border-r border-gray-200 dark:border-gray-700">Make</th>
                <th className="p-3 border-r border-gray-200 dark:border-gray-700">Model</th>
                <th className="p-3 border-r border-gray-200 dark:border-gray-700 font-mono">Bios Serial No</th>
                <th className="p-3 border-r border-gray-200 dark:border-gray-700">Configuration</th>
                <th className="p-3 border-r border-gray-200 dark:border-gray-700">Ram Details</th>
                <th className="p-3 border-r border-gray-200 dark:border-gray-700 text-right font-mono">Purchase Vendor Rate</th>
                <th className="p-3 border-r border-gray-200 dark:border-gray-700 text-right font-mono">SPC Rate</th>
                <th className="p-3 border-r border-gray-200 dark:border-gray-700 text-right font-mono">Commission</th>
                <th className="p-3 text-center print:hidden w-16">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-gray-700 dark:text-gray-300 font-medium">
              {paginatedReturn.map((row) => {
                const isEditing = editingRowId === row.id && editingTable === "return";
                return (
                  <tr key={row.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/20 transition-colors">
                    <td className="p-2 border-r border-gray-200 dark:border-gray-800 text-center text-gray-400 font-bold">{row.slNo}</td>
                    
                    {/* Purchase From */}
                    <td className="p-2 border-r border-gray-200 dark:border-gray-800">
                      {isEditing ? (
                        <input
                          type="text"
                          className="w-full p-1 bg-white dark:bg-gray-700 border border-indigo-400 rounded text-xs"
                          value={editFormData.purchaseFrom || ""}
                          onChange={(e) => setEditFormData({ ...editFormData, purchaseFrom: e.target.value })}
                        />
                      ) : (
                        row.purchaseFrom
                      )}
                    </td>

                    {/* Client Name */}
                    <td className="p-2 border-r border-gray-200 dark:border-gray-800 truncate max-w-[140px]" title={row.clientName}>
                      {isEditing ? (
                        <input
                          type="text"
                          className="w-full p-1 bg-white dark:bg-gray-700 border border-indigo-400 rounded text-xs"
                          value={editFormData.clientName || ""}
                          onChange={(e) => setEditFormData({ ...editFormData, clientName: e.target.value })}
                        />
                      ) : (
                        row.clientName
                      )}
                    </td>

                    {/* Received From */}
                    <td className="p-2 border-r border-gray-200 dark:border-gray-800 truncate max-w-[140px]" title={row.locationDetails}>
                      {isEditing ? (
                        <input
                          type="text"
                          className="w-full p-1 bg-white dark:bg-gray-700 border border-indigo-400 rounded text-xs"
                          value={editFormData.locationDetails || ""}
                          onChange={(e) => setEditFormData({ ...editFormData, locationDetails: e.target.value })}
                        />
                      ) : (
                        row.locationDetails
                      )}
                    </td>

                    {/* Date */}
                    <td className="p-2 border-r border-gray-200 dark:border-gray-800 text-center font-mono whitespace-nowrap">
                      {isEditing ? (
                        <input
                          type="date"
                          className="w-full p-1 bg-white dark:bg-gray-700 border border-indigo-400 rounded text-[11px]"
                          value={editFormData.date || ""}
                          onChange={(e) => setEditFormData({ ...editFormData, date: e.target.value })}
                        />
                      ) : (
                        formatDateStr(row.date)
                      )}
                    </td>

                    {/* Document No */}
                    <td className="p-2 border-r border-gray-200 dark:border-gray-800 font-bold text-gray-900 dark:text-white whitespace-nowrap">
                      {isEditing ? (
                        <input
                          type="text"
                          className="w-full p-1 bg-white dark:bg-gray-700 border border-indigo-400 rounded text-xs font-mono font-bold"
                          value={editFormData.docNo || ""}
                          onChange={(e) => setEditFormData({ ...editFormData, docNo: e.target.value })}
                        />
                      ) : (
                        row.docNo
                      )}
                    </td>

                    {/* Make */}
                    <td className="p-2 border-r border-gray-200 dark:border-gray-800 font-semibold text-indigo-600 dark:text-indigo-400">
                      {isEditing ? (
                        <input
                          type="text"
                          className="w-full p-1 bg-white dark:bg-gray-700 border border-indigo-400 rounded text-xs"
                          value={editFormData.make || ""}
                          onChange={(e) => setEditFormData({ ...editFormData, make: e.target.value })}
                        />
                      ) : (
                        row.make
                      )}
                    </td>

                    {/* Model */}
                    <td className="p-2 border-r border-gray-200 dark:border-gray-800 truncate max-w-[120px]">
                      {isEditing ? (
                        <input
                          type="text"
                          className="w-full p-1 bg-white dark:bg-gray-700 border border-indigo-400 rounded text-xs"
                          value={editFormData.model || ""}
                          onChange={(e) => setEditFormData({ ...editFormData, model: e.target.value })}
                        />
                      ) : (
                        row.model
                      )}
                    </td>

                    {/* Bios Serial No */}
                    <td className="p-2 border-r border-gray-200 dark:border-gray-800 font-mono text-[11px] font-semibold">
                      {isEditing ? (
                        <input
                          type="text"
                          className="w-full p-1 bg-white dark:bg-gray-700 border border-indigo-400 rounded text-xs font-mono"
                          value={editFormData.biosSerialNo || ""}
                          onChange={(e) => setEditFormData({ ...editFormData, biosSerialNo: e.target.value })}
                        />
                      ) : (
                        row.biosSerialNo
                      )}
                    </td>

                    {/* Configuration */}
                    <td className="p-2 border-r border-gray-200 dark:border-gray-800 truncate max-w-[180px]" title={row.configuration}>
                      {isEditing ? (
                        <textarea
                          className="w-full p-1 bg-white dark:bg-gray-700 border border-indigo-400 rounded text-xs h-10"
                          value={editFormData.configuration || ""}
                          onChange={(e) => setEditFormData({ ...editFormData, configuration: e.target.value })}
                        />
                      ) : (
                        row.configuration
                      )}
                    </td>

                    {/* Ram Details */}
                    <td className="p-2 border-r border-gray-200 dark:border-gray-800 whitespace-nowrap">
                      {isEditing ? (
                        <input
                          type="text"
                          className="w-full p-1 bg-white dark:bg-gray-700 border border-indigo-400 rounded text-xs"
                          value={editFormData.ramDetails || ""}
                          onChange={(e) => setEditFormData({ ...editFormData, ramDetails: e.target.value })}
                        />
                      ) : (
                        row.ramDetails
                      )}
                    </td>

                    {/* Purchase Vendor Rate */}
                    <td className="p-2 border-r border-gray-200 dark:border-gray-800 text-right font-mono text-gray-900 dark:text-gray-100 font-semibold">
                      {isEditing ? (
                        <input
                          type="text"
                          className="w-full p-1 bg-white dark:bg-gray-700 border border-indigo-400 rounded text-xs text-right font-mono"
                          value={editFormData.purchaseVendorRate || ""}
                          onChange={(e) => setEditFormData({ ...editFormData, purchaseVendorRate: e.target.value })}
                        />
                      ) : (
                        row.purchaseVendorRate !== "" && !isNaN(Number(row.purchaseVendorRate)) ? `₹${Number(row.purchaseVendorRate).toLocaleString("en-IN")}` : row.purchaseVendorRate || ""
                      )}
                    </td>

                    {/* SPC Rate */}
                    <td className="p-2 border-r border-gray-200 dark:border-gray-800 text-right font-mono text-green-600 font-semibold">
                      {isEditing ? (
                        <input
                          type="text"
                          className="w-full p-1 bg-white dark:bg-gray-700 border border-indigo-400 rounded text-xs text-right font-mono"
                          value={editFormData.spcRate || ""}
                          onChange={(e) => setEditFormData({ ...editFormData, spcRate: e.target.value })}
                        />
                      ) : (
                        row.spcRate !== "" && !isNaN(Number(row.spcRate)) ? `₹${Number(row.spcRate).toLocaleString("en-IN")}` : row.spcRate || ""
                      )}
                    </td>

                    {/* Commission */}
                    <td className="p-2 border-r border-gray-200 dark:border-gray-800 text-right font-mono text-amber-600 font-semibold">
                      {isEditing ? (
                        <input
                          type="text"
                          className="w-full p-1 bg-white dark:bg-gray-700 border border-indigo-400 rounded text-xs text-right font-mono"
                          value={editFormData.commission || ""}
                          onChange={(e) => setEditFormData({ ...editFormData, commission: e.target.value })}
                        />
                      ) : (
                        row.commission !== "" && !isNaN(Number(row.commission)) ? `₹${Number(row.commission).toLocaleString("en-IN")}` : row.commission || ""
                      )}
                    </td>

                    {/* Actions */}
                    <td className="p-2 text-center print:hidden">
                      <div className="flex justify-center items-center gap-1">
                        {isEditing ? (
                          <>
                            <button
                              onClick={handleSaveEdit}
                              className="p-1 bg-green-50 hover:bg-green-100 text-green-600 rounded"
                              title="Save row"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={handleCancelEdit}
                              className="p-1 bg-red-50 hover:bg-red-100 text-red-600 rounded"
                              title="Cancel"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              onClick={() => handleStartEdit(row, "return")}
                              className="p-1 text-slate-400 hover:text-indigo-600 hover:bg-slate-100 rounded"
                              title="Edit record"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteRow(row.id, "return")}
                              className="p-1 text-slate-400 hover:text-red-600 hover:bg-slate-100 rounded"
                              title="Delete record"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredReturn.length === 0 && (
                <tr>
                  <td colSpan={15} className="p-8 text-center text-gray-400 font-semibold bg-gray-50/50 dark:bg-slate-900/40">
                    No returnable records found matching search / filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <PaginationControls 
          currentPage={returnPage}
          setCurrentPage={setReturnPage}
          pageSize={returnPageSize}
          setPageSize={setReturnPageSize}
          totalCount={filteredReturn.length}
        />
      </div>
      )}

      {/* --- TABLE 3: FLEET INVENTORY REGISTRY --- */}
      {activeReportTab === "all" && (
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-xl p-5 shadow-sm space-y-4 print:hidden">
          <div className="flex justify-between items-center pb-2 border-b border-gray-50 dark:border-gray-800">
            <div>
              <h2 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wider">
                All Registered Assets
              </h2>
            <p className="text-[11px] text-gray-400 mt-0.5">Complete master ledger of all hardware assets in the rental fleet, their specifications, current location, and availability status</p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setImportMode("all");
                setShowImportModal(true);
              }}
              className="p-1.5 bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 text-indigo-600 dark:text-indigo-400 rounded-lg text-xs font-semibold flex items-center gap-1 transition"
              title="Bulk Import Assets from Excel or CSV"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Import Excel/CSV</span>
            </button>
            <button
              onClick={() => exportToCSV("assets")}
              className="p-1.5 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 text-emerald-600 rounded-lg text-xs font-semibold flex items-center gap-1 transition"
              title="Export as CSV"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Advanced Filters & Search Bar */}
        <div className="bg-slate-50 dark:bg-slate-900/60 p-4 rounded-xl border border-slate-200/60 dark:border-slate-800/80 flex flex-wrap gap-4 items-end">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-slate-400 mb-1">
              Search Assets
            </label>
            <div className="relative">
              <input
                type="text"
                placeholder="Type here to search..."
                value={assetSearchQuery}
                onChange={(e) => setAssetSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg text-xs focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
              />
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            </div>
          </div>

          <div className="w-48">
            <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-slate-400 mb-1">
              Search In Field
            </label>
            <select
              value={assetSearchBy}
              onChange={(e) => setAssetSearchBy(e.target.value as any)}
              className="w-full p-1.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg text-xs font-semibold cursor-pointer focus:ring-1 focus:ring-indigo-500 outline-none"
            >
              <option value="all">All Fields</option>
              <option value="serialNumber">Serial Number / BIOS</option>
              <option value="category">Category</option>
              <option value="brandModel">Brand & Model</option>
              <option value="currentLocation">Current Location</option>
            </select>
          </div>

          <div className="w-48">
            <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-slate-400 mb-1">
              Filter by Location
            </label>
            <select
              value={assetLocationFilter}
              onChange={(e) => setAssetLocationFilter(e.target.value)}
              className="w-full p-1.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg text-xs font-semibold cursor-pointer focus:ring-1 focus:ring-indigo-500 outline-none"
            >
              <option value="All">All Locations</option>
              {uniqueLocations.map(loc => (
                <option key={loc} value={loc}>{loc}</option>
              ))}
            </select>
          </div>

          <div className="w-40">
            <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-slate-400 mb-1">
              Filter by Status
            </label>
            <select
              value={assetStatusFilter}
              onChange={(e) => setAssetStatusFilter(e.target.value)}
              className="w-full p-1.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg text-xs font-semibold cursor-pointer focus:ring-1 focus:ring-indigo-500 outline-none"
            >
              <option value="All">All Statuses</option>
              {uniqueStatuses.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>

          {(assetSearchQuery || assetSearchBy !== "all" || assetLocationFilter !== "All" || assetStatusFilter !== "All") && (
            <button
              onClick={() => {
                setAssetSearchQuery("");
                setAssetSearchBy("all");
                setAssetLocationFilter("All");
                setAssetStatusFilter("All");
              }}
              className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-600 dark:text-slate-300 rounded-lg text-xs font-semibold transition border border-slate-200 dark:border-slate-700"
            >
              Reset Filters
            </button>
          )}
        </div>

        {/* Widescreen Scrollable Table container */}
        <div className="overflow-x-auto border border-gray-200 dark:border-gray-800 rounded-lg">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-gray-50 dark:bg-gray-800 text-gray-500 uppercase tracking-wider text-[10px] font-bold border-b border-gray-200 dark:border-gray-800">
              <tr>
                <th className="p-3 border-r border-gray-200 dark:border-gray-700 text-center w-12">SI.No</th>
                <th className="p-3 border-r border-gray-200 dark:border-gray-700">Asset ID</th>
                <th className="p-3 border-r border-gray-200 dark:border-gray-700">Category</th>
                <th className="p-3 border-r border-gray-200 dark:border-gray-700">Brand & Model</th>
                <th className="p-3 border-r border-gray-200 dark:border-gray-700">Vendor</th>
                <th className="p-3 border-r border-gray-200 dark:border-gray-700">Serial Number</th>
                <th className="p-3 border-r border-gray-200 dark:border-gray-700">BIOS Serial</th>
                <th className="p-3 border-r border-gray-200 dark:border-gray-700">Hardware Specs</th>
                <th className="p-3 border-r border-gray-200 dark:border-gray-700">Condition</th>
                <th className="p-3 border-r border-gray-200 dark:border-gray-700 text-right">Monthly Rent</th>
                <th className="p-3 border-r border-gray-200 dark:border-gray-700">Current Location</th>
                <th className="p-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-gray-700 dark:text-gray-300 font-medium">
              {paginatedAssets.map((asset, index) => {
                const globalIndex = (assetsPage - 1) * (assetsPageSize === "All" ? 0 : assetsPageSize) + index + 1;
                return (
                  <tr key={asset.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/20 transition-colors">
                    <td className="p-2 border-r border-gray-200 dark:border-gray-800 text-center text-gray-400 font-bold">
                      {globalIndex}
                    </td>
                  <td className="p-2 border-r border-gray-200 dark:border-gray-800 font-mono font-bold text-gray-600 dark:text-gray-300">
                    {asset.assetId}
                  </td>
                  <td className="p-2 border-r border-gray-200 dark:border-gray-800">
                    {asset.category}
                  </td>
                  <td className="p-2 border-r border-gray-200 dark:border-gray-800 font-semibold text-gray-900 dark:text-white">
                    {asset.brand} {asset.model}
                  </td>
                  <td className="p-2 border-r border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300 font-semibold">
                    {(() => {
                      const v = db.vendors?.find((vendor) => vendor.id === asset.purchaseVendorId);
                      return v ? (v.vendorName || v.companyName) : <span className="text-gray-400 italic font-normal">N/A</span>;
                    })()}
                  </td>
                  <td className="p-2 border-r border-gray-200 dark:border-gray-800 font-mono text-[11px]">
                    {asset.serialNumber}
                  </td>
                  <td className="p-2 border-r border-gray-200 dark:border-gray-800 font-mono text-[11px] text-gray-500">
                    {asset.biosSerialNumber || "N/A"}
                  </td>
                  <td className="p-2 border-r border-gray-200 dark:border-gray-800 text-[11px] text-gray-500 max-w-xs truncate" title={`${asset.processor || ""} / ${asset.ram || ""} / ${asset.storage || ""} / ${asset.operatingSystem || ""}`}>
                    {asset.processor} | {asset.ram} | {asset.storage} | {asset.operatingSystem}
                  </td>
                  <td className="p-2 border-r border-gray-200 dark:border-gray-800">
                    <span className="text-[11px] px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 font-semibold">
                      {asset.condition}
                    </span>
                  </td>
                  <td className="p-2 border-r border-gray-200 dark:border-gray-800 text-right font-mono font-bold text-gray-900 dark:text-white">
                    ₹{asset.rentalPrice.toLocaleString("en-IN")}
                  </td>
                  <td className="p-2 border-r border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-400 max-w-xs truncate" title={asset.currentLocation || "Store"}>
                    {asset.currentLocation || "Store"}
                  </td>
                  <td className="p-2 text-center">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full inline-flex items-center gap-1 ${
                      asset.status === AssetStatus.AVAILABLE ? "bg-green-100 text-green-700 dark:bg-green-950/20 dark:text-green-400" :
                      asset.status === AssetStatus.RENTED ? "bg-blue-100 text-blue-700 dark:bg-blue-950/20 dark:text-blue-400" :
                      asset.status === AssetStatus.REPAIR ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-950/20 dark:text-yellow-400" :
                      asset.status === AssetStatus.RESERVED ? "bg-purple-100 text-purple-700 dark:bg-purple-950/20 dark:text-purple-400" :
                      asset.status === AssetStatus.VENDOR_RETURN ? "bg-orange-100 text-orange-700 dark:bg-orange-950/20 dark:text-orange-400" :
                      "bg-red-100 text-red-700 dark:bg-red-950/20 dark:text-red-400"
                    }`}>
                      <span className="w-1 h-1 rounded-full bg-current" />
                      {asset.status}
                    </span>
                  </td>
                </tr>
                );
              })}
              {filteredAssets.length === 0 && (
                <tr>
                  <td colSpan={12} className="p-8 text-center text-gray-400 font-semibold bg-gray-50/50 dark:bg-slate-900/40">
                    No hardware assets found in fleet inventory matching search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <PaginationControls 
          currentPage={assetsPage}
          setCurrentPage={setAssetsPage}
          pageSize={assetsPageSize}
          setPageSize={setAssetsPageSize}
          totalCount={filteredAssets.length}
        />
      </div>
      )}

      {/* --- PRINT ACTION CARD --- */}
      <div className="bg-slate-900 text-white rounded-xl p-6 flex flex-col md:flex-row justify-between items-center gap-4">
        <div>
          <h3 className="font-bold text-base flex items-center gap-2">
            <Printer className="h-5 w-5 text-indigo-400" />
            Print Landscape PDF
          </h3>
          <p className="text-xs text-slate-300 mt-1 max-w-xl">
            Generates the exact, high-resolution multi-column printable layout requested by the client. It spans across columns styled exactly like the attached design documents.
          </p>
        </div>
        <button
          onClick={() => window.print()}
          className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 transition shadow-sm"
        >
          <Printer className="h-4 w-4" />
          <span>Generate Print View</span>
        </button>
      </div>

      {/* --- PRINTABLE SECTION (hidden on screen, visible on print) --- */}
      <div className="hidden print:block absolute inset-0 bg-white text-black p-4 font-sans text-[10px] leading-tight">
        
        {/* Page 1: Asset Rented Details */}
        <div className="min-h-screen flex flex-col justify-between p-2">
          <div>
            <h1 className="text-center font-bold text-base mb-4 text-gray-900 uppercase">Asset Rented details</h1>
            <table className="w-full text-left border-collapse border border-black">
              <thead>
                <tr className="bg-gray-100 text-[9px] font-bold">
                  <th className="border border-black p-1 text-center font-bold">Sl.No</th>
                  <th className="border border-black p-1 font-bold">Pruchase From</th>
                  <th className="border border-black p-1 font-bold">Client Name</th>
                  <th className="border border-black p-1 font-bold">Delivery TO</th>
                  <th className="border border-black p-1 text-center font-bold">SPC-DC Date</th>
                  <th className="border border-black p-1 font-bold">SPC-DC No</th>
                  <th className="border border-black p-1 font-bold">Make</th>
                  <th className="border border-black p-1 font-bold">Model</th>
                  <th className="border border-black p-1 font-mono font-bold">Bios Serial No</th>
                  <th className="border border-black p-1 font-bold">Configuration</th>
                  <th className="border border-black p-1 font-bold">Ram Details</th>
                  <th className="border border-black p-1 text-right font-mono font-bold">Purchase Vendor Rate</th>
                  <th className="border border-black p-1 text-right font-mono font-bold">SPC Rate</th>
                  <th className="border border-black p-1 text-right font-mono font-bold">Commission on rate given</th>
                </tr>
              </thead>
              <tbody>
                {filteredMaintain.map((row) => {
                  const rowKey = getRowKey(row);
                  const marker = rowMarkers[rowKey];
                  const bgColor = marker === "yellow" ? "#fef08a" : marker === "green" ? "#a7f3d0" : undefined;
                  return (
                    <tr 
                      key={row.id}
                      style={{ backgroundColor: bgColor }}
                      className={marker === "yellow" ? "bg-yellow-100" : marker === "green" ? "bg-emerald-100" : ""}
                    >
                      <td className="border border-black p-1 text-center font-semibold">{row.slNo}</td>
                      <td className="border border-black p-1">{row.purchaseFrom}</td>
                      <td className="border border-black p-1 font-semibold">{row.clientName}</td>
                      <td className="border border-black p-1">{row.locationDetails}</td>
                      <td className="border border-black p-1 text-center font-mono">{formatDateStr(row.date)}</td>
                      <td className="border border-black p-1 font-bold">{row.docNo}</td>
                      <td className="border border-black p-1 font-semibold">{row.make}</td>
                      <td className="border border-black p-1">{row.model}</td>
                      <td className="border border-black p-1 font-mono text-[9px]">{row.biosSerialNo}</td>
                      <td className="border border-black p-1 text-[9px] leading-snug">{row.configuration}</td>
                      <td className="border border-black p-1 whitespace-nowrap">{row.ramDetails}</td>
                      <td className="border border-black p-1 text-right font-mono">{row.purchaseVendorRate ? `${row.purchaseVendorRate}` : ""}</td>
                      <td className="border border-black p-1 text-right font-mono font-semibold">{row.spcRate ? `${row.spcRate}` : ""}</td>
                      <td className="border border-black p-1 text-right font-mono font-semibold text-gray-700">{row.commission}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="text-right text-[8px] text-gray-500 font-mono mt-4">
            SPC Network ERP | Page 1 of 3
          </div>
        </div>

        {/* Page 2: Asset Return Details */}
        <div className="min-h-screen flex flex-col justify-between p-2 mt-8 break-before-page">
          <div>
            <h1 className="text-center font-bold text-base mb-4 text-gray-900 uppercase">Asset return details</h1>
            <table className="w-full text-left border-collapse border border-black">
              <thead>
                <tr className="bg-gray-100 text-[9px] font-bold">
                  <th className="border border-black p-1 text-center font-bold">Sl.No</th>
                  <th className="border border-black p-1 font-bold">Pruchase From</th>
                  <th className="border border-black p-1 font-bold">Client Name</th>
                  <th className="border border-black p-1 font-bold">Received From</th>
                  <th className="border border-black p-1 text-center font-bold">SPC- RDC Date</th>
                  <th className="border border-black p-1 font-bold">SPC- RDC No</th>
                  <th className="border border-black p-1 font-bold">Make</th>
                  <th className="border border-black p-1 font-bold">Model</th>
                  <th className="border border-black p-1 font-mono font-bold">Bios Serial No</th>
                  <th className="border border-black p-1 font-bold">Configuration</th>
                  <th className="border border-black p-1 font-bold">Ram Details</th>
                  <th className="border border-black p-1 text-right font-mono font-bold">Purchase Vendor Rate</th>
                  <th className="border border-black p-1 text-right font-mono font-bold">SPC Rate</th>
                  <th className="border border-black p-1 text-right font-mono font-bold">Commission on rate given</th>
                </tr>
              </thead>
              <tbody>
                {filteredReturn.map((row) => (
                  <tr key={row.id}>
                    <td className="border border-black p-1 text-center font-semibold">{row.slNo}</td>
                    <td className="border border-black p-1">{row.purchaseFrom}</td>
                    <td className="border border-black p-1 font-semibold">{row.clientName}</td>
                    <td className="border border-black p-1">{row.locationDetails}</td>
                    <td className="border border-black p-1 text-center font-mono">{formatDateStr(row.date)}</td>
                    <td className="border border-black p-1 font-bold">{row.docNo}</td>
                    <td className="border border-black p-1 font-semibold">{row.make}</td>
                    <td className="border border-black p-1">{row.model}</td>
                    <td className="border border-black p-1 font-mono text-[9px]">{row.biosSerialNo}</td>
                    <td className="border border-black p-1 text-[9px] leading-snug">{row.configuration}</td>
                    <td className="border border-black p-1 whitespace-nowrap">{row.ramDetails}</td>
                    <td className="border border-black p-1 text-right font-mono">{row.purchaseVendorRate ? `${row.purchaseVendorRate}` : ""}</td>
                    <td className="border border-black p-1 text-right font-mono font-semibold">{row.spcRate ? `${row.spcRate}` : ""}</td>
                    <td className="border border-black p-1 text-right font-mono font-semibold text-gray-700">{row.commission}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="text-right text-[8px] text-gray-500 font-mono mt-4">
            SPC Network ERP | Page 2 of 3
          </div>
        </div>

        {/* Page 3: Fleet Inventory Registry */}
        <div className="min-h-screen flex flex-col justify-between p-2 mt-8 break-before-page">
          <div>
            <h1 className="text-center font-bold text-base mb-4 text-gray-900 uppercase">Fleet Inventory Registry</h1>
            <table className="w-full text-left border-collapse border border-black">
              <thead>
                <tr className="bg-gray-100 text-[9px] font-bold">
                  <th className="border border-black p-1 text-center font-bold">Sl.No</th>
                  <th className="border border-black p-1 font-bold">Asset ID</th>
                  <th className="border border-black p-1 font-bold">Category</th>
                  <th className="border border-black p-1 font-bold">Brand & Model</th>
                  <th className="border border-black p-1 font-bold">Vendor</th>
                  <th className="border border-black p-1 font-bold">Serial Number</th>
                  <th className="border border-black p-1 font-bold">BIOS Serial</th>
                  <th className="border border-black p-1 font-bold">Specs</th>
                  <th className="border border-black p-1 font-bold">Condition</th>
                  <th className="border border-black p-1 text-right font-mono font-bold">Monthly Rent</th>
                  <th className="border border-black p-1 font-bold">Location</th>
                  <th className="border border-black p-1 text-center font-bold">Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredAssets.map((asset, index) => (
                  <tr key={asset.id}>
                    <td className="border border-black p-1 text-center font-semibold">{index + 1}</td>
                    <td className="border border-black p-1 font-mono font-bold">{asset.assetId}</td>
                    <td className="border border-black p-1">{asset.category}</td>
                    <td className="border border-black p-1 font-semibold">{asset.brand} {asset.model}</td>
                    <td className="border border-black p-1 font-semibold">
                      {(() => {
                        const v = db.vendors?.find((vendor) => vendor.id === asset.purchaseVendorId);
                        return v ? (v.vendorName || v.companyName) : "N/A";
                      })()}
                    </td>
                    <td className="border border-black p-1 font-mono text-[9px]">{asset.serialNumber}</td>
                    <td className="border border-black p-1 font-mono text-[9px]">{asset.biosSerialNumber || "N/A"}</td>
                    <td className="border border-black p-1 text-[8px] leading-snug">
                      {asset.processor} | {asset.ram} | {asset.storage}
                    </td>
                    <td className="border border-black p-1 text-center">{asset.condition}</td>
                    <td className="border border-black p-1 text-right font-mono">₹{asset.rentalPrice.toLocaleString("en-IN")}</td>
                    <td className="border border-black p-1 text-[9px]">{asset.currentLocation || "Store"}</td>
                    <td className="border border-black p-1 text-center font-bold text-[9px]">{asset.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="text-right text-[8px] text-gray-500 font-mono mt-4">
            SPC Network ERP | Page 3 of 3
          </div>
        </div>

      </div>

      {/* BULK IMPORT MODAL */}
      {showImportModal && (
        <div id="bulk-import-modal" className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between bg-gray-50 dark:bg-gray-800/40">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-indigo-100 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 rounded-lg">
                  <Upload className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 dark:text-white text-sm uppercase tracking-wider">
                    {importMode === "rented" ? "Bulk Import Asset Rented Details" :
                     importMode === "return" ? "Bulk Import Asset Return Details" :
                     "Bulk Import Master Assets"}
                  </h3>
                  <p className="text-[10px] text-gray-500 dark:text-gray-400">
                    {importMode === "rented" ? "Upload rental details & auto-link outward DCs, customers & statuses" :
                     importMode === "return" ? "Upload return logs & auto-release serials back to available store" :
                     "Import hundreds of hardware assets instantly into master inventory"}
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowImportModal(false);
                  setImportFile(null);
                  setImportData([]);
                  setImportError(null);
                  setImportSuccess(null);
                }}
                className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-5 flex-1">
              {/* Instructions and Download Template */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2 p-4 bg-indigo-50/50 dark:bg-indigo-950/10 border border-indigo-100/30 dark:border-indigo-900/30 rounded-xl space-y-2">
                  <h4 className="text-xs font-semibold text-indigo-900 dark:text-indigo-400 flex items-center gap-1.5">
                    <Info className="h-3.5 w-3.5" />
                    Data Mapping Instructions ({importMode === "rented" ? "Rented Mode" : importMode === "return" ? "Return Mode" : "Inventory Mode"})
                  </h4>
                  <p className="text-[11px] text-indigo-850 dark:text-indigo-300 leading-relaxed font-semibold">
                    We will search and filter duplicates within your uploaded excel file using Serial Number or BIOS Serial. Duplicates will be neglected, leaving only one unique entry.
                  </p>
                  <p className="text-[11px] text-indigo-850 dark:text-indigo-300 leading-relaxed">
                    {importMode === "rented" ? (
                      <span>For Rented Details, please include columns: <strong>Client Name, Location Details, Date, Document No, Category, Brand, Model, Serial Number, BIOS Serial, Processor, RAM, Storage, Rental Price, Purchase From, and Purchase Cost</strong>. We will automatically create the DC, add the client, and mark the asset as Rented!</span>
                    ) : importMode === "return" ? (
                      <span>For Return Details, please include columns: <strong>Client Name, Location Details (Received From), Date, Document No, Category, Brand, Model, Serial Number, BIOS Serial, Processor, RAM, Storage, Rental Price, Purchase From, and Purchase Cost</strong>. We will automatically register the RDC and release the asset to Available status in the store!</span>
                    ) : (
                      <span>For Master Assets, please include columns: <strong>Category, Brand, Model, Serial Number, BIOS Serial, Processor, RAM, Storage, Purchase Cost, and Rental Price</strong>.</span>
                    )}
                  </p>
                  <p className="text-[10px] text-gray-500 dark:text-gray-400">
                    * Allowed Categories: Laptop, Desktop, Server, Workstation, Printer, Networking, Monitor, Accessory.
                  </p>
                </div>

                <div className="p-4 bg-amber-50/50 dark:bg-amber-950/10 border border-amber-100/30 dark:border-amber-900/30 rounded-xl flex flex-col justify-between items-start space-y-2">
                  <div>
                    <h4 className="text-xs font-semibold text-amber-900 dark:text-amber-400 flex items-center gap-1.5">
                      <FileSpreadsheet className="h-3.5 w-3.5" />
                      Template Download
                    </h4>
                    <p className="text-[11px] text-amber-850 dark:text-amber-300 leading-relaxed">
                      Download customized template with example columns for {importMode === "rented" ? "Rent Outward" : importMode === "return" ? "Return Inward" : "Assets List"}.
                    </p>
                  </div>
                  <button
                    onClick={downloadTemplate}
                    className="w-full mt-1 px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 shadow-xs transition"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Download Template</span>
                  </button>
                </div>
              </div>

              {/* Alert Boxes */}
              {importError && (
                <div className="p-3 bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/30 text-rose-700 dark:text-rose-400 rounded-xl flex items-start gap-2 text-xs">
                  <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                  <div>
                    <span className="font-bold">Parsing Error: </span>
                    {importError}
                  </div>
                </div>
              )}

              {importSuccess && (
                <div className="p-3 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/30 text-emerald-700 dark:text-emerald-400 rounded-xl flex items-start gap-2 text-xs">
                  <Check className="h-4 w-4 mt-0.5 flex-shrink-0" />
                  <div>
                    <span className="font-bold">Success! </span>
                    {importSuccess}
                  </div>
                </div>
              )}

              {/* File Upload Stage */}
              <div className="relative border-2 border-dashed border-gray-300 dark:border-gray-700 hover:border-indigo-500 dark:hover:border-indigo-500 rounded-2xl p-8 transition flex flex-col items-center justify-center text-center cursor-pointer group bg-gray-50/30 dark:bg-gray-800/10">
                <input
                  type="file"
                  accept=".xlsx, .xls, .csv"
                  onChange={handleFileUpload}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
                <div className="p-4 bg-white dark:bg-gray-800 rounded-full shadow-md text-gray-400 group-hover:text-indigo-500 group-hover:scale-110 transition duration-150 mb-3">
                  <Upload className="h-6 w-6" />
                </div>
                <p className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                  {importFile ? `Selected: ${importFile.name}` : "Drag and drop your file here, or click to browse"}
                </p>
                <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-1">
                  Supports .xlsx, .xls, and .csv files
                </p>
              </div>

              {/* Parsed Data Preview */}
              {importData.length > 0 && (
                <div className="space-y-2 animate-in fade-in duration-200">
                  <div className="flex justify-between items-center">
                    <h4 className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider">
                      Previewing first {Math.min(5, importData.length)} of {importData.length} rows:
                    </h4>
                    <span className="text-[10px] bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 px-2 py-0.5 rounded font-semibold font-mono">
                      Parsed Successfully
                    </span>
                  </div>

                  <div className="overflow-x-auto border border-gray-200 dark:border-gray-800 rounded-xl">
                    <table className="w-full text-left text-[11px] border-collapse">
                      <thead className="bg-gray-50 dark:bg-gray-800 text-gray-500 uppercase font-bold border-b border-gray-200 dark:border-gray-800 text-[9px] tracking-wider">
                        <tr>
                          <th className="p-2 border-r border-gray-200 dark:border-gray-700 text-center w-10">Sl</th>
                          <th className="p-2 border-r border-gray-200 dark:border-gray-700">Category</th>
                          <th className="p-2 border-r border-gray-200 dark:border-gray-700">Brand & Model</th>
                          <th className="p-2 border-r border-gray-200 dark:border-gray-700">Serial No</th>
                          <th className="p-2 border-r border-gray-200 dark:border-gray-700">Hardware Specs</th>
                          <th className="p-2 border-r border-gray-200 dark:border-gray-700 text-right">Cost</th>
                          <th className="p-2 border-r border-gray-200 dark:border-gray-700 text-right">Rent</th>
                          <th className="p-2">Acquisition</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-gray-700 dark:text-gray-300">
                        {importData.slice(0, 5).map((row, index) => (
                          <tr key={index} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/10">
                            <td className="p-2 border-r border-gray-200 dark:border-gray-850 text-center font-bold text-gray-400">
                              {index + 1}
                            </td>
                            <td className="p-2 border-r border-gray-200 dark:border-gray-850 font-semibold">
                              {row.category}
                            </td>
                            <td className="p-2 border-r border-gray-200 dark:border-gray-850">
                              {row.brand} {row.model}
                            </td>
                            <td className="p-2 border-r border-gray-200 dark:border-gray-850 font-mono text-[10px]">
                              {row.serialNumber}
                            </td>
                            <td className="p-2 border-r border-gray-200 dark:border-gray-850 text-[10px]">
                              {row.processor} | {row.ram} | {row.storage}
                            </td>
                            <td className="p-2 border-r border-gray-200 dark:border-gray-850 text-right font-mono">
                              ₹{row.purchaseCost?.toLocaleString("en-IN")}
                            </td>
                            <td className="p-2 border-r border-gray-200 dark:border-gray-850 text-right font-mono font-bold text-indigo-600 dark:text-indigo-400">
                              ₹{row.rentalPrice?.toLocaleString("en-IN")}
                            </td>
                            <td className="p-2 text-[10px]">
                              <span className={`px-1.5 py-0.5 rounded font-semibold ${
                                row.acquisitionType === "Purchased" 
                                  ? "bg-green-50 dark:bg-green-950/20 text-green-600" 
                                  : "bg-blue-50 dark:bg-blue-950/20 text-blue-600"
                              }`}>
                                {row.acquisitionType}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 bg-gray-50 dark:bg-gray-800/40 border-t border-gray-100 dark:border-gray-800 flex justify-between items-center">
              <span className="text-[10px] text-gray-500 font-medium">
                {importData.length > 0 ? `${importData.length} records ready to import` : "No records loaded yet"}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isImporting}
                  onClick={() => {
                    setShowImportModal(false);
                    setImportFile(null);
                    setImportData([]);
                    setImportError(null);
                    setImportSuccess(null);
                  }}
                  className="px-4 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-xl text-xs font-semibold transition disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isImporting || importData.length === 0}
                  onClick={triggerImport}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-50 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-xs transition"
                >
                  {isImporting ? (
                    <>
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                      <span>Importing...</span>
                    </>
                  ) : (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Confirm & Import ({importData.length} {importMode === "rented" ? "Rented Records" : importMode === "return" ? "Return Records" : "Assets"})</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
