/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { 
  DeliveryChallan, 
  ReturnableDC, 
  ReplacementDC,
  ReplacementDCItem,
  DatabaseSchema, 
  Customer 
} from "../types";
import { 
  Plus, 
  Printer, 
  X, 
  Truck, 
  RotateCcw, 
  ShieldAlert, 
  Search, 
  FileText, 
  ClipboardCheck,
  Trash2,
  ChevronDown,
  ChevronUp,
  Edit,
  Pencil
} from "lucide-react";

interface DocManagerProps {
  db: DatabaseSchema;
  onAddDC: (dc: Omit<DeliveryChallan, "id">) => void;
  onUpdateDC?: (id: string, updates: Partial<DeliveryChallan>) => void;
  onAddRDC: (rdc: Omit<ReturnableDC, "id">) => void;
  onUpdateRDC: (id: string, updates: Partial<ReturnableDC>) => void;
  onAddReplacement?: (mrdc: Omit<ReplacementDC, "id">) => void;
  onUpdateReplacement?: (id: string, updates: Partial<ReplacementDC>) => void;
  onTriggerPrint: (docType: "dc" | "rdc", docData: any) => void;
  onAddInvoice?: (inv: any) => void;
  initialDCFromQuotation?: any | null;
  onClearInitialDCFromQuotation?: () => void;
  onAddComplaint: (srv: any) => void;
  onAddAsset: (ast: any) => void;
  onUpdateAsset: (id: string, updates: any) => void;
  onDeleteAsset?: (id: string) => void;
}

export default function DocumentManager({ 
  db, 
  onAddDC, 
  onUpdateDC,
  onAddRDC, 
  onUpdateRDC, 
  onAddReplacement,
  onUpdateReplacement,
  onTriggerPrint,
  onAddInvoice,
  initialDCFromQuotation,
  onClearInitialDCFromQuotation,
  onAddComplaint,
  onAddAsset,
  onUpdateAsset,
  onDeleteAsset
}: DocManagerProps) {
  const [activeTab, setActiveTab] = React.useState<"dc" | "rdc" | "vendor_return">("dc");
  const [searchQuery, setSearchQuery] = React.useState("");

  // Modals
  const [isDCOpen, setIsDCOpen] = React.useState(false);
  const [isRDCOpen, setIsRDCOpen] = React.useState(false);

  // Editing state
  const [editingDcId, setEditingDcId] = React.useState<string | null>(null);
  const [editingRdcId, setEditingRdcId] = React.useState<string | null>(null);

  // Form states: DC
  const [dcCustomerId, setDcCustomerId] = React.useState("");
  const [dcDate, setDcDate] = React.useState(new Date().toISOString().split("T")[0]);
  const [dcBuyerPoNo, setDcBuyerPoNo] = React.useState("");
  const [dcBuyerPoDate, setDcBuyerPoDate] = React.useState("");
  const [dcDespatchedThrough, setDcDespatchedThrough] = React.useState("BY HAND");
  const [dcDestination, setDcDestination] = React.useState("CHENNAI");
  const [dcProjectDetails, setDcProjectDetails] = React.useState("Material Supply");
  const [dcRentalDuration, setDcRentalDuration] = React.useState("");
  const [dcPurpose, setDcPurpose] = React.useState<"Rental" | "Sales" | "Service" | "Vendor Return">("Rental");
  const [dcItems, setDcItems] = React.useState<{ description: string; hsnSac: string; qty: number; unit: string; rate?: number; remarks: string; serialNumber: string }[]>([
    { description: "", hsnSac: "84713010", qty: 1, unit: "Nos", rate: 0, remarks: "", serialNumber: "" }
  ]);

  const resetDcForm = () => {
    setEditingDcId(null);
    setDcCustomerId("");
    setDcDate(new Date().toISOString().split("T")[0]);
    setDcBuyerPoNo("");
    setDcBuyerPoDate("");
    setDcDespatchedThrough("BY HAND");
    setDcDestination("CHENNAI");
    setDcProjectDetails("Material Supply");
    setDcRentalDuration("");
    setDcPurpose("Rental");
    setDcItems([{ description: "", hsnSac: "84713010", qty: 1, unit: "Nos", rate: 0, remarks: "", serialNumber: "" }]);
  };

  const handleEditDC = (dc: DeliveryChallan) => {
    setEditingDcId(dc.id);
    setDcCustomerId(dc.customerId);
    setDcDate(dc.dcDate);
    setDcBuyerPoNo(dc.buyerPoNo || "");
    setDcBuyerPoDate(dc.buyerPoDate || "");
    setDcDespatchedThrough(dc.despatchedThrough || "BY HAND");
    setDcDestination(dc.destination || "CHENNAI");
    setDcProjectDetails(dc.projectDetails);
    setDcRentalDuration(dc.rentalDuration || "");
    setDcPurpose(dc.dcPurpose || "Rental");
    
    setDcItems(dc.items.map(item => ({
      description: item.description,
      hsnSac: item.hsnSac,
      qty: item.qty,
      unit: item.unit,
      rate: item.rate,
      remarks: item.remarks || "",
      serialNumber: item.serialNumber || ""
    })));
    setIsDCOpen(true);
  };

  React.useEffect(() => {
    if (initialDCFromQuotation) {
      setDcCustomerId(initialDCFromQuotation.customerId);
      setDcProjectDetails(initialDCFromQuotation.projectDetails);
      setDcRentalDuration(initialDCFromQuotation.rentalDuration || "");
      
      const isRental = initialDCFromQuotation.type === "Rental";
      setDcPurpose(isRental ? "Rental" : "Sales");
      
      const mappedItems = initialDCFromQuotation.items.map((item: any) => ({
        description: item.description,
        hsnSac: isRental ? "997315" : "84713010",
        qty: item.qty,
        unit: item.unit,
        rate: item.rate || 0,
        remarks: item.make || "",
        serialNumber: "" // to be selected in DC
      }));
      
      setDcItems(mappedItems.length > 0 ? mappedItems : [{ description: "", hsnSac: "84713010", qty: 1, unit: "Nos", rate: 0, remarks: "", serialNumber: "" }]);
      setIsDCOpen(true);
      setActiveTab("dc");
      
      if (onClearInitialDCFromQuotation) {
        onClearInitialDCFromQuotation();
      }
    }
  }, [initialDCFromQuotation, onClearInitialDCFromQuotation]);

  // Available unique items in Asset Inventory Registry with status "Available"
  const availableItemNames = React.useMemo(() => {
    return Array.from(
      new Set(
        db.assets
          .filter(a => a.status === "Available")
          .map(a => `${a.brand || ""} ${a.model || ""}`.trim())
          .filter(Boolean)
      )
    ).sort();
  }, [db.assets]);



  const getAvailableItemNamesForDc = React.useMemo(() => {
    if (dcPurpose === "Vendor Return") {
      if (!dcCustomerId) return [];
      const currentEditingDc = editingDcId ? db.dcs.find(d => d.id === editingDcId) : null;
      const currentEditingDcSerials = currentEditingDc ? (currentEditingDc.serialNumbers || []) : [];
      
      return Array.from(
        new Set(
          db.assets
            .filter(a => a.purchaseVendorId === dcCustomerId && (a.status === "Available" || currentEditingDcSerials.includes(a.serialNumber)))
            .map(a => `${a.brand || ""} ${a.model || ""}`.trim())
            .filter(Boolean)
        )
      ).sort();
    }
    
    return availableItemNames;
  }, [db.assets, dcPurpose, dcCustomerId, editingDcId, db.dcs, availableItemNames]);

  // Available serial numbers for a given item name, excluding those selected in other lines of same Delivery Challan
  const getAvailableSerialsForItem = React.useCallback((descriptionName: string, currentItemIdx: number) => {
    if (!descriptionName) return [];
    
    const currentEditingDc = editingDcId ? db.dcs.find(d => d.id === editingDcId) : null;
    const currentEditingDcSerials = currentEditingDc ? (currentEditingDc.serialNumbers || []) : [];

    const sameNameAssets = db.assets.filter(a => {
      const name = `${a.brand || ""} ${a.model || ""}`.trim();
      const vendorMatches = dcPurpose === "Vendor Return" ? a.purchaseVendorId === dcCustomerId : true;
      return name === descriptionName && vendorMatches && (a.status === "Available" || currentEditingDcSerials.includes(a.serialNumber));
    });

    const selectedSerialsInOtherLines = dcItems
      .filter((_, i) => i !== currentItemIdx)
      .map(i => i.serialNumber)
      .filter(Boolean);

    return sameNameAssets.filter(a => !selectedSerialsInOtherLines.includes(a.serialNumber));
  }, [db.assets, dcItems, editingDcId, db.dcs, dcPurpose, dcCustomerId]);

  // Form states: RDC
  const [rdcCustomerId, setRdcCustomerId] = React.useState("");
  const [rdcDate, setRdcDate] = React.useState(new Date().toISOString().split("T")[0]);
  const [rdcComplaintThrough, setRdcComplaintThrough] = React.useState("Phone.");
  const [rdcComplaintDate, setRdcComplaintDate] = React.useState("");
  const [rdcReceivedThrough, setRdcReceivedThrough] = React.useState("BY HAND");
  const [rdcDestination, setRdcDestination] = React.useState("CHENNAI");
  const [rdcProjectDetails, setRdcProjectDetails] = React.useState("Rental Workstation");
  const [rdcSpComputerRemarks, setRdcSpComputerRemarks] = React.useState("");
  const [rdcBuyerPoNo, setRdcBuyerPoNo] = React.useState("");
  const [rdcBuyerPoDate, setRdcBuyerPoDate] = React.useState("");
  const [rdcPurpose, setRdcPurpose] = React.useState<"Rental" | "Sales" | "Service">("Rental");
  const [rdcRentalDuration, setRdcRentalDuration] = React.useState("");
  const [rdcItems, setRdcItems] = React.useState<{ description: string; hsnSac: string; qty: number; unit: string; rate?: number; remarks: string; serialNumber: string }[]>([
    { description: "", hsnSac: "84713010", qty: 1, unit: "Nos", rate: 0, remarks: "Returnable", serialNumber: "" }
  ]);

  const resetRdcForm = () => {
    setEditingRdcId(null);
    setRdcCustomerId("");
    setRdcDate(new Date().toISOString().split("T")[0]);
    setRdcComplaintThrough("Phone.");
    setRdcComplaintDate("");
    setRdcReceivedThrough("BY HAND");
    setRdcDestination("CHENNAI");
    setRdcProjectDetails("Rental Workstation");
    setRdcSpComputerRemarks("");
    setRdcBuyerPoNo("");
    setRdcBuyerPoDate("");
    setRdcPurpose("Rental");
    setRdcRentalDuration("");
    setRdcItems([{ description: "", hsnSac: "84713010", qty: 1, unit: "Nos", rate: 0, remarks: "Returnable", serialNumber: "" }]);
  };

  const handleEditRDC = (rdc: ReturnableDC) => {
    setEditingRdcId(rdc.id);
    setRdcCustomerId(rdc.customerId);
    setRdcDate(rdc.rdcDate);
    setRdcComplaintThrough(rdc.complaintThrough || "Phone.");
    setRdcComplaintDate(rdc.complaintDate || "");
    setRdcReceivedThrough(rdc.receivedThrough || "BY HAND");
    setRdcDestination(rdc.destination || "CHENNAI");
    setRdcProjectDetails(rdc.projectDetails);
    setRdcSpComputerRemarks(rdc.spComputerRemarks || "");
    setRdcBuyerPoNo(rdc.buyerPoNo || "");
    setRdcBuyerPoDate(rdc.buyerPoDate || "");
    setRdcPurpose(rdc.dcPurpose || "Rental");
    setRdcRentalDuration(rdc.rentalDuration || "");
    
    setRdcItems(rdc.items.map(item => ({
      description: item.description,
      hsnSac: item.hsnSac || "84713010",
      qty: item.qty,
      unit: item.unit,
      rate: item.rate,
      remarks: item.remarks || "",
      serialNumber: item.serialNumber || ""
    })));
    setIsRDCOpen(true);
  };

  // Form states: Replacement DC
  const [isReplacementOpen, setIsReplacementOpen] = React.useState(false);
  const [editingReplacementId, setEditingReplacementId] = React.useState<string | null>(null);
  const [replacementCustomerId, setReplacementCustomerId] = React.useState("");
  const [replacementDate, setReplacementDate] = React.useState(new Date().toISOString().split("T")[0]);
  const [replacementDespatchedThrough, setReplacementDespatchedThrough] = React.useState("BY HAND");
  const [replacementDestination, setReplacementDestination] = React.useState("CHENNAI");
  const [replacementProjectDetails, setReplacementProjectDetails] = React.useState("Material Replacement");
  const [replacementItems, setReplacementItems] = React.useState<{
    outwardDescription: string;
    outwardSerialNumber: string;
    inwardDescription: string;
    inwardSerialNumber: string;
    qty: number;
    unit: string;
    rate?: number;
    remarks: string;
    hsnSac: string;
    reasonForReplacement?: "Repair" | "Replace";
  }[]>([
    {
      outwardDescription: "",
      outwardSerialNumber: "",
      inwardDescription: "",
      inwardSerialNumber: "",
      qty: 1,
      unit: "Nos",
      rate: 0,
      remarks: "Replacement",
      hsnSac: "84713010",
      reasonForReplacement: "Replace",
    }
  ]);

  const resetReplacementForm = () => {
    setEditingReplacementId(null);
    setReplacementCustomerId("");
    setReplacementDate(new Date().toISOString().split("T")[0]);
    setReplacementDespatchedThrough("BY HAND");
    setReplacementDestination("CHENNAI");
    setReplacementProjectDetails("Material Replacement");
    setReplacementItems([
      {
        outwardDescription: "",
        outwardSerialNumber: "",
        inwardDescription: "",
        inwardSerialNumber: "",
        qty: 1,
        unit: "Nos",
        rate: 0,
        remarks: "Replacement",
        hsnSac: "84713010",
        reasonForReplacement: "Replace",
      }
    ]);
  };

  const handleEditReplacement = (mrdc: ReplacementDC) => {
    setEditingReplacementId(mrdc.id);
    setReplacementCustomerId(mrdc.customerId);
    setReplacementDate(mrdc.mrdcDate);
    setReplacementDespatchedThrough(mrdc.despatchedThrough || "BY HAND");
    setReplacementDestination(mrdc.destination || "CHENNAI");
    setReplacementProjectDetails(mrdc.projectDetails);
    setReplacementItems(mrdc.items.map(item => ({
      outwardDescription: item.outwardDescription,
      outwardSerialNumber: item.outwardSerialNumber,
      inwardDescription: item.inwardDescription,
      inwardSerialNumber: item.inwardSerialNumber,
      qty: item.qty,
      unit: item.unit,
      rate: item.rate,
      remarks: item.remarks || "Replacement",
      hsnSac: item.hsnSac || "84713010",
      reasonForReplacement: item.reasonForReplacement || "Replace",
    })));
    setIsReplacementOpen(true);
  };

  const replacementRentedItemNames = React.useMemo(() => {
    const cust = db.customers.find(c => c.id === replacementCustomerId);
    return Array.from(
      new Set(
        db.assets
          .filter(a => {
            if (a.status !== "Rented") return false;
            if (!cust) return false;
            return a.currentLocation && a.currentLocation.toLowerCase().includes(cust.customerName.toLowerCase());
          })
          .map(a => `${a.brand || ""} ${a.model || ""}`.trim())
          .filter(Boolean)
      )
    ).sort();
  }, [db.assets, replacementCustomerId, db.customers]);

  const getAvailableSerialsForReplacementOutward = React.useCallback((descriptionName: string, currentItemIdx: number) => {
    if (!descriptionName) return [];
    
    const sameNameAssets = db.assets.filter(a => {
      const name = `${a.brand || ""} ${a.model || ""}`.trim();
      return name === descriptionName && a.status === "Available";
    });

    const selectedSerialsInOtherLines = replacementItems
      .filter((_, i) => i !== currentItemIdx)
      .map(item => item.outwardSerialNumber)
      .filter(Boolean);

    return sameNameAssets.filter(a => !selectedSerialsInOtherLines.includes(a.serialNumber));
  }, [db.assets, replacementItems]);

  const getAvailableSerialsForReplacementInward = React.useCallback((descriptionName: string, currentItemIdx: number) => {
    if (!descriptionName) return [];
    
    const cust = db.customers.find(c => c.id === replacementCustomerId);
    const sameNameAssets = db.assets.filter(a => {
      const name = `${a.brand || ""} ${a.model || ""}`.trim();
      const customerMatches = cust 
        ? a.currentLocation && a.currentLocation.toLowerCase().includes(cust.customerName.toLowerCase())
        : true;
      return name === descriptionName && a.status === "Rented" && customerMatches;
    });

    const selectedSerialsInOtherLines = replacementItems
      .filter((_, i) => i !== currentItemIdx)
      .map(item => item.inwardSerialNumber)
      .filter(Boolean);

    return sameNameAssets.filter(a => !selectedSerialsInOtherLines.includes(a.serialNumber));
  }, [db.assets, replacementItems, replacementCustomerId, db.customers]);

  const handleSubmitReplacement = (e: React.FormEvent) => {
    e.preventDefault();
    const cust = db.customers.find(c => c.id === replacementCustomerId);
    if (!cust) return alert("Select customer");

    const missingOutward = replacementItems.find(item => item.outwardDescription && !item.outwardSerialNumber);
    if (missingOutward) {
      return alert(`Please select a replacement material (outward serial number) for ${missingOutward.outwardDescription}`);
    }

    const missingInward = replacementItems.find(item => item.inwardDescription && !item.inwardSerialNumber);
    if (missingInward) {
      return alert(`Please select an inward serial number for ${missingInward.inwardDescription}`);
    }

    const formattedItems = replacementItems.map((item, idx) => ({
      slNo: idx + 1,
      outwardDescription: item.outwardDescription,
      outwardSerialNumber: item.outwardSerialNumber,
      inwardDescription: item.inwardDescription,
      inwardSerialNumber: item.inwardSerialNumber,
      qty: Number(item.qty),
      unit: item.unit,
      remarks: item.remarks,
      hsnSac: item.hsnSac || "84713010",
      rate: Number(item.rate || 0),
      reasonForReplacement: item.reasonForReplacement || "Replace",
    }));

    const outwardSerials = replacementItems.map(item => item.outwardSerialNumber).filter(Boolean);
    const inwardSerials = replacementItems.map(item => item.inwardSerialNumber).filter(Boolean);

    if (editingReplacementId) {
      if (onUpdateReplacement) {
        onUpdateReplacement(editingReplacementId, {
          mrdcDate: replacementDate,
          customerId: cust.id,
          customerName: cust.customerName,
          billingAddress: cust.billingAddress,
          shippingAddress: cust.shippingAddress,
          contactPerson: cust.contactPerson,
          customerGst: cust.gstin,
          customerEmail: cust.email,
          customerPhone: cust.phone,
          despatchedThrough: replacementDespatchedThrough,
          destination: replacementDestination,
          projectDetails: replacementProjectDetails,
          items: formattedItems,
          outwardSerialNumbers: outwardSerials,
          inwardSerialNumbers: inwardSerials,
          status: "Completed"
        });
      }

      // Update assets: outward -> Rented, inward -> based on reason
      outwardSerials.forEach(sn => {
        const asset = db.assets.find(a => a.serialNumber === sn);
        if (asset) {
          onUpdateAsset(asset.id, {
            status: "Rented",
            currentLocation: `Rented - ${cust.customerName}`
          });
        }
      });

      replacementItems.forEach(item => {
        if (!item.inwardSerialNumber) return;
        const asset = db.assets.find(a => a.serialNumber === item.inwardSerialNumber);
        if (asset) {
          if (item.reasonForReplacement === "Repair") {
            onUpdateAsset(asset.id, {
              status: "Repair",
              currentLocation: "Store - Service Pending"
            });
          } else {
            onUpdateAsset(asset.id, {
              status: "Available",
              currentLocation: "Store - Chennai"
            });
          }
        }
      });

      setIsReplacementOpen(false);
      resetReplacementForm();
    } else {
      if (onAddReplacement) {
        onAddReplacement({
          mrdcNo: "", // server generated
          mrdcDate: replacementDate,
          customerId: cust.id,
          customerName: cust.customerName,
          billingAddress: cust.billingAddress,
          shippingAddress: cust.shippingAddress,
          contactPerson: cust.contactPerson,
          customerGst: cust.gstin,
          customerEmail: cust.email,
          customerPhone: cust.phone,
          despatchedThrough: replacementDespatchedThrough,
          destination: replacementDestination,
          projectDetails: replacementProjectDetails,
          items: formattedItems,
          outwardSerialNumbers: outwardSerials,
          inwardSerialNumbers: inwardSerials,
          status: "Completed"
        });
      }

      // Update assets: outward -> Rented, inward -> based on reason
      outwardSerials.forEach(sn => {
        const asset = db.assets.find(a => a.serialNumber === sn);
        if (asset) {
          onUpdateAsset(asset.id, {
            status: "Rented",
            currentLocation: `Rented - ${cust.customerName}`
          });
        }
      });

      replacementItems.forEach(item => {
        if (!item.inwardSerialNumber) return;
        const asset = db.assets.find(a => a.serialNumber === item.inwardSerialNumber);
        if (asset) {
          if (item.reasonForReplacement === "Repair") {
            onUpdateAsset(asset.id, {
              status: "Repair",
              currentLocation: "Store - Service Pending"
            });
          } else {
            onUpdateAsset(asset.id, {
              status: "Available",
              currentLocation: "Store - Chennai"
            });
          }
        }
      });

      // Proceed inward material to return DC (RDC)
      // Group items by reasonForReplacement ("Repair" vs "Replace")
      const repairInwardItems = replacementItems.filter(item => item.reasonForReplacement === "Repair");
      const replaceInwardItems = replacementItems.filter(item => item.reasonForReplacement !== "Repair");

      if (repairInwardItems.length > 0) {
        const rdcItemsForReturn = repairInwardItems.map((item, idx) => ({
          slNo: idx + 1,
          description: item.inwardDescription,
          hsnSac: item.hsnSac || "84713010",
          qty: Number(item.qty),
          unit: item.unit,
          rate: Number(item.rate || 0),
          issuedQty: Number(item.qty),
          returnedQty: 0,
          pendingQty: Number(item.qty),
          damageQty: 0,
          missingQty: 0,
          remarks: "Returned via Client Material Replacement DC (Repair/Service)",
          serialNumber: item.inwardSerialNumber
        }));

        onAddRDC({
          rdcNo: "", // server-generated
          rdcDate: replacementDate,
          customerId: cust.id,
          customerName: cust.customerName,
          billingAddress: cust.billingAddress,
          shippingAddress: cust.shippingAddress,
          contactPerson: cust.contactPerson,
          customerGst: cust.gstin,
          customerEmail: cust.email,
          customerPhone: cust.phone,
          complaintThrough: "Replacement Module",
          complaintDate: replacementDate,
          receivedThrough: replacementDespatchedThrough,
          destination: replacementDestination,
          projectDetails: "Replacement Inward Return (Repair)",
          items: rdcItemsForReturn,
          serialNumbers: repairInwardItems.map(item => item.inwardSerialNumber).filter(Boolean),
          spComputerRemarks: "Auto-generated return DC from Client Material Replacement (Repair)",
          customerRemarks: "Material replaced by SP computers - Sent for Repair",
          status: "Issued",
          dcPurpose: "Service"
        });
      }

      if (replaceInwardItems.length > 0) {
        const rdcItemsForReturn = replaceInwardItems.map((item, idx) => ({
          slNo: idx + 1,
          description: item.inwardDescription,
          hsnSac: item.hsnSac || "84713010",
          qty: Number(item.qty),
          unit: item.unit,
          rate: Number(item.rate || 0),
          issuedQty: Number(item.qty),
          returnedQty: 0,
          pendingQty: Number(item.qty),
          damageQty: 0,
          missingQty: 0,
          remarks: "Returned via Client Material Replacement DC (Replace/Rental)",
          serialNumber: item.inwardSerialNumber
        }));

        onAddRDC({
          rdcNo: "", // server-generated
          rdcDate: replacementDate,
          customerId: cust.id,
          customerName: cust.customerName,
          billingAddress: cust.billingAddress,
          shippingAddress: cust.shippingAddress,
          contactPerson: cust.contactPerson,
          customerGst: cust.gstin,
          customerEmail: cust.email,
          customerPhone: cust.phone,
          complaintThrough: "Replacement Module",
          complaintDate: replacementDate,
          receivedThrough: replacementDespatchedThrough,
          destination: replacementDestination,
          projectDetails: "Replacement Inward Return (Replace)",
          items: rdcItemsForReturn,
          serialNumbers: replaceInwardItems.map(item => item.inwardSerialNumber).filter(Boolean),
          spComputerRemarks: "Auto-generated return DC from Client Material Replacement (Replace)",
          customerRemarks: "Material replaced by SP computers - Added to Store",
          status: "Issued",
          dcPurpose: "Rental"
        });
      }

      setIsReplacementOpen(false);
      resetReplacementForm();
    }
  };

  const [focusedDcRow, setFocusedDcRow] = React.useState<number | null>(null);
  const [focusedRdcRow, setFocusedRdcRow] = React.useState<number | null>(null);
  const [focusedReplOutRow, setFocusedReplOutRow] = React.useState<number | null>(null);
  const [focusedReplInRow, setFocusedReplInRow] = React.useState<number | null>(null);

  const getAvailableSerialsForRdcItem = React.useCallback((descriptionName: string, currentItemIdx: number) => {
    if (!descriptionName) return [];
    
    const cust = db.customers.find(c => c.id === rdcCustomerId);
    const currentEditingRdc = editingRdcId ? db.rdcs.find(r => r.id === editingRdcId) : null;
    const currentEditingRdcSerials = currentEditingRdc ? (currentEditingRdc.serialNumbers || []) : [];

    const sameNameAssets = db.assets.filter(a => {
      const name = `${a.brand || ""} ${a.model || ""}`.trim();
      const customerMatches = cust 
        ? a.currentLocation && a.currentLocation.toLowerCase().includes(cust.customerName.toLowerCase())
        : true;
      return name === descriptionName && (a.status === "Rented" || currentEditingRdcSerials.includes(a.serialNumber)) && customerMatches;
    });

    const selectedSerialsInOtherLines = rdcItems
      .filter((_, i) => i !== currentItemIdx)
      .map(i => i.serialNumber)
      .filter(Boolean);

    return sameNameAssets.filter(a => !selectedSerialsInOtherLines.includes(a.serialNumber));
  }, [db.assets, rdcItems, rdcCustomerId, db.customers, editingRdcId, db.rdcs]);

  // Unique item names that are currently given for rent (status === "Rented") for the selected customer
  const rentedItemNames = React.useMemo(() => {
    const cust = db.customers.find(c => c.id === rdcCustomerId);
    return Array.from(
      new Set(
        db.assets
          .filter(a => {
            if (a.status !== "Rented") return false;
            if (!cust) return false;
            return a.currentLocation && a.currentLocation.toLowerCase().includes(cust.customerName.toLowerCase());
          })
          .map(a => `${a.brand || ""} ${a.model || ""}`.trim())
          .filter(Boolean)
      )
    ).sort();
  }, [db.assets, rdcCustomerId, db.customers]);

  // Billing Preview details state
  const [billingDetails, setBillingDetails] = React.useState<{
    dc: DeliveryChallan;
    customerObj: any;
    previousActiveItems: any[];
    finalBillingItems: any[];
    returnedSerialsInMonth: string[];
    returnedItems?: any[];
    subTotal: number;
    cgstAmount: number;
    sgstAmount: number;
    grandTotal: number;
  } | null>(null);

  const [expandedRdcId, setExpandedRdcId] = React.useState<string | null>(null);

  const addDcLine = () => {
    setDcItems([...dcItems, { description: "", hsnSac: "84713010", qty: 1, unit: "Nos", rate: 0, remarks: "", serialNumber: "" }]);
  };
  const addRdcLine = () => {
    setRdcItems([...rdcItems, { description: "", hsnSac: "84713010", qty: 1, unit: "Nos", rate: 0, remarks: "Returnable", serialNumber: "" }]);
  };
  const removeRdcLine = (idx: number) => {
    if (rdcItems.length <= 1) return;
    setRdcItems(rdcItems.filter((_, i) => i !== idx));
  };

  const handleSubmitDC = (e: React.FormEvent) => {
    e.preventDefault();
    const isVendorReturn = dcPurpose === "Vendor Return";
    const profile = isVendorReturn
      ? db.vendors.find(v => v.id === dcCustomerId)
      : db.customers.find(c => c.id === dcCustomerId);

    if (!profile) return alert(isVendorReturn ? "Select vendor" : "Select customer");

    const resolvedProfile = {
      id: profile.id,
      name: isVendorReturn ? (profile as any).vendorName : (profile as any).customerName,
      billingAddress: isVendorReturn ? (profile as any).address : (profile as any).billingAddress,
      shippingAddress: isVendorReturn ? (profile as any).address : (profile as any).shippingAddress,
      gstin: profile.gstin || "",
      email: profile.email || "",
      phone: profile.phone || "",
      contactPerson: profile.contactPerson || ""
    };

    const missingSerial = dcItems.find(item => item.description && !item.serialNumber);
    if (missingSerial) {
      return alert(`Please select a serial number for ${missingSerial.description}`);
    }

    const formattedItems = dcItems.map((item, idx) => ({
      slNo: idx + 1,
      description: item.description,
      hsnSac: item.hsnSac,
      qty: Number(item.qty),
      unit: item.unit,
      rate: Number(item.rate || 0),
      remarks: item.remarks,
      serialNumber: item.serialNumber
    }));

    const serialsList = dcItems.map(item => item.serialNumber).filter(Boolean) as string[];

    if (editingDcId) {
      // Find old DC to see if any serial numbers were removed
      const oldDc = db.dcs.find(d => d.id === editingDcId);
      if (oldDc) {
        const oldSerials = oldDc.items.map(it => it.serialNumber).filter(Boolean) as string[];
        const removedSerials = oldSerials.filter(sn => !serialsList.includes(sn));

        // Revert removed assets back to Available
        removedSerials.forEach(sn => {
          const asset = db.assets.find(a => a.serialNumber === sn);
          if (asset) {
            onUpdateAsset(asset.id, {
              status: "Available",
              currentLocation: "Store - Chennai"
            });
          }
        });
      }

      // Update new/retained assets to their correct status/location
      serialsList.forEach(sn => {
        const asset = db.assets.find(a => a.serialNumber === sn);
        if (asset) {
          let newStatus = "Rented";
          let newLoc = `Rented - ${resolvedProfile.name || "Customer"}`;
          if (dcPurpose === "Sales") {
            newStatus = "Sold";
            newLoc = `Sold - ${resolvedProfile.name || "Customer"}`;
          } else if (dcPurpose === "Service") {
            newStatus = "Repair";
            newLoc = `Service - ${resolvedProfile.name || "Customer"}`;
          } else if (dcPurpose === "Vendor Return") {
            newStatus = "Returned to Vendor";
            newLoc = `Vendor Return - ${resolvedProfile.name || "Vendor"}`;
          }
          onUpdateAsset(asset.id, {
            status: newStatus,
            currentLocation: newLoc
          });
        }
      });

      if (onUpdateDC) {
        onUpdateDC(editingDcId, {
          dcDate,
          customerId: resolvedProfile.id,
          customerName: resolvedProfile.name,
          billingAddress: resolvedProfile.billingAddress,
          shippingAddress: resolvedProfile.shippingAddress,
          customerGst: resolvedProfile.gstin,
          customerEmail: resolvedProfile.email,
          customerPhone: resolvedProfile.phone,
          contactPerson: resolvedProfile.contactPerson,
          buyerPoNo: dcBuyerPoNo,
          buyerPoDate: dcBuyerPoDate,
          despatchedThrough: dcDespatchedThrough,
          destination: dcDestination,
          projectDetails: dcProjectDetails,
          rentalDuration: dcRentalDuration,
          dcPurpose: dcPurpose,
          items: formattedItems,
          serialNumbers: serialsList
        });
      }

      setIsDCOpen(false);
      resetDcForm();
    } else {
      onAddDC({
        dcNo: "", // server generated
        dcDate,
        customerId: resolvedProfile.id,
        customerName: resolvedProfile.name,
        billingAddress: resolvedProfile.billingAddress,
        shippingAddress: resolvedProfile.shippingAddress,
        customerGst: resolvedProfile.gstin,
        customerEmail: resolvedProfile.email,
        customerPhone: resolvedProfile.phone,
        contactPerson: resolvedProfile.contactPerson,
        buyerPoNo: dcBuyerPoNo,
        buyerPoDate: dcBuyerPoDate,
        despatchedThrough: dcDespatchedThrough,
        destination: dcDestination,
        projectDetails: dcProjectDetails,
        rentalDuration: dcRentalDuration,
        dcPurpose: dcPurpose,
        items: formattedItems,
        serialNumbers: serialsList
      });

      setIsDCOpen(false);
      resetDcForm();
    }
  };

  const handleSubmitRDC = (e: React.FormEvent) => {
    e.preventDefault();
    const cust = db.customers.find(c => c.id === rdcCustomerId);
    if (!cust) return alert("Select customer");

    const missingSerial = rdcItems.find(item => item.description && !item.serialNumber);
    if (missingSerial) {
      return alert(`Please select a serial number for ${missingSerial.description}`);
    }

    const formattedItems = rdcItems.map((item, idx) => ({
      slNo: idx + 1,
      description: item.description,
      hsnSac: item.hsnSac || "84713010",
      qty: Number(item.qty),
      unit: item.unit,
      rate: Number(item.rate || 0),
      issuedQty: Number(item.qty),
      returnedQty: 0,
      pendingQty: Number(item.qty),
      damageQty: 0,
      missingQty: 0,
      remarks: item.remarks,
      serialNumber: item.serialNumber
    }));

    if (editingRdcId) {
      onUpdateRDC(editingRdcId, {
        rdcDate,
        customerId: cust.id,
        customerName: cust.customerName,
        billingAddress: cust.billingAddress,
        shippingAddress: cust.shippingAddress,
        contactPerson: cust.contactPerson,
        customerGst: cust.gstin,
        customerEmail: cust.email,
        customerPhone: cust.phone,
        complaintThrough: rdcComplaintThrough,
        complaintDate: rdcComplaintDate,
        receivedThrough: rdcReceivedThrough,
        destination: rdcDestination,
        projectDetails: rdcProjectDetails,
        items: formattedItems,
        serialNumbers: rdcItems.map(item => item.serialNumber).filter(Boolean) as string[],
        spComputerRemarks: rdcSpComputerRemarks,
        buyerPoNo: rdcBuyerPoNo,
        buyerPoDate: rdcBuyerPoDate,
        dcPurpose: rdcPurpose,
        rentalDuration: rdcRentalDuration
      });

      setIsRDCOpen(false);
      resetRdcForm();
    } else {
      onAddRDC({
        rdcNo: "", // server
        rdcDate,
        customerId: cust.id,
        customerName: cust.customerName,
        billingAddress: cust.billingAddress,
        shippingAddress: cust.shippingAddress,
        contactPerson: cust.contactPerson,
        customerGst: cust.gstin,
        customerEmail: cust.email,
        customerPhone: cust.phone,
        complaintThrough: rdcComplaintThrough,
        complaintDate: rdcComplaintDate,
        receivedThrough: rdcReceivedThrough,
        destination: rdcDestination,
        projectDetails: rdcProjectDetails,
        items: formattedItems,
        serialNumbers: rdcItems.map(item => item.serialNumber).filter(Boolean) as string[],
        spComputerRemarks: rdcSpComputerRemarks,
        customerRemarks: "",
        status: "Issued",
        buyerPoNo: rdcBuyerPoNo,
        buyerPoDate: rdcBuyerPoDate,
        dcPurpose: rdcPurpose,
        rentalDuration: rdcRentalDuration
      });

      setIsRDCOpen(false);
      resetRdcForm();
    }
  };

  const handleRemoveItemsFromAssets = async (dc: DeliveryChallan) => {
    if (!onDeleteAsset) {
      alert("Error: onDeleteAsset handler is not defined.");
      return;
    }
    
    const associatedAssets = db.assets.filter(a => dc.serialNumbers.includes(a.serialNumber));
    if (associatedAssets.length === 0) {
      alert("No matching assets found in the registry (they might have already been removed).");
      return;
    }

    const confirmMsg = `Are you sure you want to permanently remove these ${associatedAssets.length} asset(s) from the registered assets list?\n\n` + 
      associatedAssets.map(a => `- ${a.brand || ""} ${a.model || ""} (${a.serialNumber})`).join("\n");
    
    if (confirm(confirmMsg)) {
      try {
        for (const asset of associatedAssets) {
          await onDeleteAsset(asset.id);
        }
        alert("Success: Asset(s) removed from assets registry database.");
      } catch (err) {
        console.error(err);
        alert("An error occurred while removing the asset(s).");
      }
    }
  };

  // Close / Return Returnable DC line metrics
  const handleReturnAction = (rdc: ReturnableDC, itemIdx: number, retQty: number, dmgQty: number, misQty: number) => {
    const updatedItems = rdc.items.map((it, idx) => {
      if (idx === itemIdx) {
        const returnedQty = (it.returnedQty || 0) + Number(retQty);
        const damageQty = (it.damageQty || 0) + Number(dmgQty);
        const missingQty = (it.missingQty || 0) + Number(misQty);
        const pendingQty = Math.max(0, it.issuedQty - returnedQty - missingQty);
        return {
          ...it,
          returnedQty,
          damageQty,
          missingQty,
          pendingQty
        };
      }
      return { ...it };
    });

    const isFullyReturned = updatedItems.every(i => i.pendingQty === 0);
    const hasSomeReturns = updatedItems.some(i => i.returnedQty > 0 || i.missingQty > 0);

    onUpdateRDC(rdc.id, {
      items: updatedItems,
      status: isFullyReturned ? "Fully Returned" : hasSomeReturns ? "Partially Returned" : "Issued",
      spComputerRemarks: `Audited return values updated.`
    });

    alert("Audit log: Returnable delivery parameters adjusted!");
  };

  const handleCompleteRdcAction = async (rdc: ReturnableDC) => {
    const isService = rdc.dcPurpose === "Service";
    
    // Loop through RDC items and process them
    for (let idx = 0; idx < rdc.items.length; idx++) {
      const item = rdc.items[idx];
      if (item.pendingQty <= 0) continue;

      if (isService) {
        // Find asset if exists
        const asset = db.assets.find(a => a.serialNumber === item.serialNumber);
        const cust = db.customers.find(c => c.id === rdc.customerId);

        onAddComplaint({
          ticketNo: "", // server generated
          customerId: rdc.customerId,
          customerName: rdc.customerName,
          contactPerson: cust?.contactPerson || rdc.contactPerson || "N/A",
          phone: cust?.phone || "N/A",
          assetId: asset?.assetId || `AST-TEMP-${Date.now()}`,
          serialNumber: item.serialNumber || "",
          category: asset?.category || "Workstation",
          brand: asset?.brand || "HP",
          model: asset?.model || item.description || "Workstation Unit",
          complaintDate: new Date().toISOString().split("T")[0],
          complaintDescription: `Service request from RDC ${rdc.rdcNo} for item: ${item.description}`,
          serviceEngineer: "Anand Selvam",
          status: "Registered",
          warrantyStatus: asset?.warrantyExpiry ? (new Date(asset.warrantyExpiry) > new Date() ? "In Warranty" : "Out of Warranty") : "In Warranty",
          serviceCharges: 0
        });
      } else {
        // Purpose of dispatch is "Rental" (or default)
        const existingAsset = db.assets.find(a => a.serialNumber === item.serialNumber);
        if (existingAsset) {
          onUpdateAsset(existingAsset.id, {
            status: "Available",
            currentLocation: "Store"
          });
        } else {
          onAddAsset({
            assetId: `SPC-AST-${Date.now().toString().slice(-4)}-${idx}`,
            barcode: `SPC-B-${Date.now().toString().slice(-4)}-${idx}`,
            qrCode: `SPC-Q-${Date.now().toString().slice(-4)}-${idx}`,
            category: "Workstation",
            brand: item.description.split(" ")[0] || "HP",
            model: item.description || "Workstation Unit",
            serialNumber: item.serialNumber || "",
            biosSerialNumber: item.serialNumber || "",
            processor: "Intel Core i7/Xeon",
            ram: "16GB",
            storage: "512GB SSD",
            graphics: "Integrated",
            operatingSystem: "Windows 11 Pro",
            purchaseCost: 0,
            sellingPrice: item.rate || 0,
            rentalPrice: item.rate || 0,
            currentLocation: "Store",
            condition: "Good",
            status: "Available",
            remarks: `Imported back from RDC ${rdc.rdcNo}`,
            acquisitionType: "Purchased"
          });
        }
      }
    }

    // Now, mark all items as returned (fully returned)
    const updatedItems = rdc.items.map(it => ({
      ...it,
      returnedQty: it.issuedQty,
      pendingQty: 0
    }));

    onUpdateRDC(rdc.id, {
      items: updatedItems,
      status: "Fully Returned",
      spComputerRemarks: isService 
        ? "Proceeded to Service Lab. Automatic return registered." 
        : "Returned to Asset fleet as Available. Automatic return registered."
    });

    if (isService) {
      alert(`Successfully registered all pending items for Service in Service Item Details and marked RDC ${rdc.rdcNo} as Fully Returned!`);
    } else {
      alert(`Successfully registered all pending items to the Asset fleet as "Available" and marked RDC ${rdc.rdcNo} as Fully Returned!`);
    }
  };

  const handlePrepareAddToBill = (dc: DeliveryChallan) => {
    // 1. Find Customer Details
    const customerObj = db.customers.find(c => c.id === dc.customerId) || {
      billingAddress: dc.billingAddress || "",
      shippingAddress: dc.shippingAddress || "",
      gstin: dc.customerGst || "",
      customerName: dc.customerName
    };

    if (dc.dcPurpose === "Sales") {
      // For Sales, directly compile sales invoice details
      const subTotal = dc.items.reduce((acc, item) => {
        const rate = item.rate || 0;
        return acc + (rate * item.qty);
      }, 0);

      const cgstRate = 9;
      const sgstRate = 9;
      const taxableValue = subTotal;
      const cgstAmount = Math.round((taxableValue * (cgstRate / 100)) * 100) / 100;
      const sgstAmount = Math.round((taxableValue * (sgstRate / 100)) * 100) / 100;
      const rawTotal = taxableValue + cgstAmount + sgstAmount;
      const grandTotal = Math.round(rawTotal);

      setBillingDetails({
        dc,
        customerObj,
        previousActiveItems: [],
        finalBillingItems: dc.items.map((item) => ({
          description: item.description,
          hsnSac: item.hsnSac || "84713010",
          qty: item.qty,
          unit: item.unit,
          rate: item.rate || 0,
          amount: (item.rate || 0) * item.qty,
          serialNumbers: item.serialNumber ? [item.serialNumber] : []
        })),
        returnedSerialsInMonth: [],
        subTotal,
        cgstAmount,
        sgstAmount,
        grandTotal
      });
      return;
    }

    if (dc.dcPurpose === "Rental" || !dc.dcPurpose) {
      // Step A: Check if any serial number is already rented out to another client
      const serialErrors: string[] = [];
      
      dc.items.forEach(item => {
        if (item.serialNumber) {
          const matchingAsset = db.assets.find(a => a.serialNumber === item.serialNumber);
          const biosNo = matchingAsset?.biosSerialNumber || "N/A";
          
          // Check asset: if its status is Rented and location doesn't belong to this customer
          const alreadyRented = db.assets.find(
            a => a.serialNumber === item.serialNumber &&
            a.status === "Rented" &&
            a.currentLocation &&
            !a.currentLocation.toLowerCase().includes(dc.customerName.toLowerCase())
          );
          
          if (alreadyRented) {
            serialErrors.push(
              `Serial: ${item.serialNumber} (BIOS: ${biosNo}) is currently rented to "${alreadyRented.currentLocation}"`
            );
          }
        }
      });

      if (serialErrors.length > 0) {
        alert(`Error: The following asset(s) are already given for rental to other clients:\n\n${serialErrors.join("\n")}`);
        return;
      }

      // Step B: Collect all unique serial numbers for this customer
      const currentSerials = dc.items
        .map(item => item.serialNumber)
        .filter((sn): sn is string => typeof sn === "string" && sn.trim().length > 0);

      const allDispatchedSerials = new Set<string>();
      currentSerials.forEach(sn => allDispatchedSerials.add(sn));

      db.dcs.forEach(prevDc => {
        if (prevDc.customerId === dc.customerId) {
          const isRentalDC = prevDc.dcPurpose === "Rental" || !prevDc.dcPurpose || prevDc.dcPurpose === undefined;
          if (isRentalDC) {
            if (prevDc.items && Array.isArray(prevDc.items)) {
              prevDc.items.forEach(item => {
                if (item.serialNumber && item.serialNumber.trim().length > 0) {
                  allDispatchedSerials.add(item.serialNumber.trim());
                }
              });
            }
            if (prevDc.serialNumbers && Array.isArray(prevDc.serialNumbers)) {
              prevDc.serialNumbers.forEach(sn => {
                if (sn && sn.trim().length > 0) {
                  allDispatchedSerials.add(sn.trim());
                }
              });
            }
          }
        }
      });

      // Step C: For each serial number, calculate the unbilled period and charge
      const previousActiveItems: any[] = [];
      const returnedItemsList: any[] = [];
      const finalBillingItems: any[] = [];
      const returnedSerialsInMonth: string[] = [];

      const getDaysDiff = (start: Date, end: Date) => {
        const s = new Date(start.getFullYear(), start.getMonth(), start.getDate());
        const e = new Date(end.getFullYear(), end.getMonth(), end.getDate());
        return Math.max(1, Math.round((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)) + 1);
      };

      const formatDate = (d: Date) => {
        return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
      };

      allDispatchedSerials.forEach(sn => {
        // Find dispatch date and details
        let dispatchDate: Date | null = null;
        let origDcNo = "";
        let baseRate = 0;
        let description = "";
        let hsnSac = "997315";

        db.dcs.forEach(d => {
          if (d.customerId === dc.customerId && (d.dcPurpose === "Rental" || !d.dcPurpose)) {
            const itemIdx = d.items?.findIndex(i => i.serialNumber === sn);
            const hasSn = d.serialNumbers?.includes(sn) || itemIdx !== -1;
            if (hasSn) {
              const dDate = new Date(d.dcDate);
              if (!dispatchDate || dDate < dispatchDate) {
                dispatchDate = dDate;
                origDcNo = d.dcNo;
                if (itemIdx !== -1 && d.items && d.items[itemIdx]) {
                  baseRate = d.items[itemIdx].rate || 0;
                  description = d.items[itemIdx].description;
                  hsnSac = d.items[itemIdx].hsnSac || "997315";
                }
              }
            }
          }
        });

        const assetObj = db.assets.find(a => a.serialNumber === sn);
        if (!dispatchDate) {
          if (assetObj) {
            baseRate = assetObj.rentalPrice || 0;
            description = `${assetObj.brand || ""} ${assetObj.model || ""}`.trim();
          }
          dispatchDate = new Date(dc.dcDate);
        } else {
          if (!baseRate && assetObj) {
            baseRate = assetObj.rentalPrice || 0;
          }
          if (!description && assetObj) {
            description = `${assetObj.brand || ""} ${assetObj.model || ""}`.trim();
          }
        }
        if (!description) {
          description = `Rental Asset - ${sn}`;
        }

        // Find return date and details
        let returnDate: Date | null = null;
        let returnRdcNo = "";
        db.rdcs.forEach(r => {
          if (r.customerId === dc.customerId) {
            const hasSn = r.serialNumbers?.includes(sn) || r.items?.some(i => i.serialNumber === sn);
            if (hasSn) {
              const rDate = new Date(r.rdcDate);
              if (!returnDate || rDate > returnDate) {
                returnDate = rDate;
                returnRdcNo = r.rdcNo;
              }
            }
          }
        });

        // Find last billed date
        let lastBilledDate: Date | null = null;
        db.invoices.forEach(inv => {
          if (inv.customerId === dc.customerId && inv.type === "Rental") {
            const hasSn = inv.items?.some(item => item.serialNumbers?.includes(sn));
            if (hasSn) {
              const invDate = new Date(inv.invoiceDate);
              if (!lastBilledDate || invDate > lastBilledDate) {
                lastBilledDate = invDate;
              }
            }
          }
        });

        // Calculate unbilled period
        let rentStart = lastBilledDate ? new Date(lastBilledDate.getTime() + 24 * 60 * 60 * 1000) : new Date(dispatchDate);
        rentStart = new Date(rentStart.getFullYear(), rentStart.getMonth(), rentStart.getDate());

        let rentEnd = returnDate ? new Date(returnDate) : new Date(dc.dcDate);
        rentEnd = new Date(rentEnd.getFullYear(), rentEnd.getMonth(), rentEnd.getDate());

        if (rentEnd < rentStart) {
          // Already returned and fully billed
          return;
        }

        // Calculate monthly breakdowns
        const breakdowns: any[] = [];
        let totalCharge = 0;
        let totalDays = 0;

        let current = new Date(rentStart.getFullYear(), rentStart.getMonth(), 1);
        const endLimit = new Date(rentEnd.getFullYear(), rentEnd.getMonth(), 1);

        while (current <= endLimit) {
          const year = current.getFullYear();
          const month = current.getMonth();

          const mStart = new Date(year, month, 1);
          const mEnd = new Date(year, month + 1, 0);

          const overlapStart = rentStart > mStart ? rentStart : mStart;
          const overlapEnd = rentEnd < mEnd ? rentEnd : mEnd;

          if (overlapStart <= overlapEnd) {
            const daysWithClient = getDaysDiff(overlapStart, overlapEnd);
            const totalDaysInMonth = getDaysDiff(mStart, mEnd);
            const isWholeMonth = overlapStart.getDate() === 1 && daysWithClient === totalDaysInMonth;

            let charge = 0;
            if (isWholeMonth) {
              charge = baseRate;
            } else {
              charge = Math.round((baseRate / totalDaysInMonth) * daysWithClient * 100) / 100;
            }

            totalDays += daysWithClient;
            totalCharge += charge;

            const monthName = current.toLocaleString("default", { month: "long", year: "numeric" });
            breakdowns.push({
              monthName,
              daysWithClient,
              totalDaysInMonth,
              isWholeMonth,
              charge,
              unbilledFrom: formatDate(overlapStart),
              unbilledTo: formatDate(overlapEnd)
            });
          }

          current.setMonth(current.getMonth() + 1);
        }

        if (totalCharge <= 0) {
          return;
        }

        const periodText = `${formatDate(rentStart)} to ${formatDate(rentEnd)} (${totalDays} days)`;

        // Classify
        const isReturned = returnDate !== null;
        if (isReturned) {
          returnedSerialsInMonth.push(sn);
          returnedItemsList.push({
            serialNumber: sn,
            description,
            totalCharge,
            totalDays,
            rentStart,
            rentEnd,
            periodText,
            returnRdcNo
          });
        } else {
          const isNewInCurrentDc = currentSerials.includes(sn);
          if (!isNewInCurrentDc) {
            previousActiveItems.push({
              description,
              serialNumber: sn,
              rate: baseRate,
              calculatedCharge: totalCharge,
              totalDays,
              periodText,
              breakdowns
            });
          }
        }

        // Add to compiled final billing items
        finalBillingItems.push({
          description: `${description} (Sl: ${sn})`,
          hsnSac,
          qty: 1,
          unit: "Nos",
          rate: totalCharge, // Exact calculated rate
          serialNumbers: [sn],
          periodText,
          breakdowns
        });
      });

      const subTotal = finalBillingItems.reduce((acc, item) => {
        return acc + item.rate;
      }, 0);

      const cgstRate = 9;
      const sgstRate = 9;
      const taxableValue = subTotal;
      const cgstAmount = Math.round((taxableValue * (cgstRate / 100)) * 100) / 100;
      const sgstAmount = Math.round((taxableValue * (sgstRate / 100)) * 100) / 100;
      const rawTotal = taxableValue + cgstAmount + sgstAmount;
      const grandTotal = Math.round(rawTotal);

      setBillingDetails({
        dc,
        customerObj,
        previousActiveItems,
        finalBillingItems,
        returnedSerialsInMonth,
        returnedItems: returnedItemsList,
        subTotal,
        cgstAmount,
        sgstAmount,
        grandTotal
      });
    }
  };

  const handleConfirmGenerateInvoice = async () => {
    if (!billingDetails) return;
    const { dc, customerObj, finalBillingItems, subTotal, cgstAmount, sgstAmount, grandTotal } = billingDetails;

    const cgstRate = 9;
    const sgstRate = 9;
    const rawTotal = subTotal + cgstAmount + sgstAmount;
    const roundOff = Math.round((grandTotal - rawTotal) * 100) / 100;

    const formattedItemsForInvoice = finalBillingItems.map((item, idx) => ({
      slNo: idx + 1,
      description: item.description,
      hsnSac: item.hsnSac || (dc.dcPurpose === "Sales" ? "84713010" : "997315"),
      qty: item.qty,
      unit: item.unit,
      rate: item.rate,
      amount: item.rate * item.qty,
      serialNumbers: item.serialNumbers || []
    }));

    const newInvoice = {
      invoiceNo: "", // generated by server
      invoiceDate: new Date().toISOString().split("T")[0],
      customerId: dc.customerId,
      customerName: dc.customerName,
      billingAddress: customerObj.billingAddress || dc.billingAddress || "",
      shippingAddress: customerObj.shippingAddress || dc.shippingAddress || "",
      customerGst: customerObj.gstin || dc.customerGst || "",
      buyerPoNo: dc.buyerPoNo || "",
      buyerPoDate: dc.buyerPoDate || "",
      despatchedThrough: dc.despatchedThrough || "BY HAND",
      destination: dc.destination || "CHENNAI",
      projectDetails: dc.projectDetails || (dc.dcPurpose === "Sales" ? "Material Supply" : "Laptop Rental"),
      rentalDuration: dc.rentalDuration || "Minimum 1 Month",
      type: dc.dcPurpose === "Sales" ? "Sales" as const : "Rental" as const,
      items: formattedItemsForInvoice,
      taxableValue: subTotal,
      cgstRate: cgstRate,
      sgstRate: sgstRate,
      igstRate: 0,
      cgstAmount: cgstAmount,
      sgstAmount: sgstAmount,
      igstAmount: 0,
      roundOff: roundOff,
      grandTotal: grandTotal,
      amountInWords: `${grandTotal.toLocaleString("en-IN")} Rupees Only.`,
      status: "Unpaid" as const,
      receivedAmount: 0
    };

    try {
      if (onAddInvoice) {
        await onAddInvoice(newInvoice);
      }
      if (onUpdateDC) {
        await onUpdateDC(dc.id, { billed: true });
      }
      alert(`Success: Invoice generated successfully for ${dc.customerName}!`);
      setBillingDetails(null);
    } catch (err) {
      console.error(err);
      alert("An error occurred while generating the invoice.");
    }
  };

  const standardDcs = db.dcs.filter(dc => dc.dcPurpose !== "Vendor Return");
  const vendorReturnDcs = db.dcs.filter(dc => dc.dcPurpose === "Vendor Return");

  const filteredDC = standardDcs.filter(dc => 
    dc.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    dc.dcNo.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredVendorReturnDC = vendorReturnDcs.filter(dc =>
    dc.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    dc.dcNo.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredRDC = db.rdcs.filter(rdc => 
    rdc.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    rdc.rdcNo.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredReplacements = (db.replacements || []).filter(m => 
    m.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    m.mrdcNo.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">
            Dispatch Challans & Gates Control
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Create standard Delivery Challans (DC) or issue Returnable Challans (RDC) for hardware trials and troubleshooting.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          {activeTab === "dc" && (
            <button
              onClick={() => { resetDcForm(); setIsDCOpen(true); }}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold flex items-center gap-2 shadow"
            >
              <Plus className="h-4 w-4" />
              <span>Raise Delivery Challan</span>
            </button>
          )}
          {activeTab === "rdc" && (
            <button
              onClick={() => { resetRdcForm(); setIsRDCOpen(true); }}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-semibold flex items-center gap-2 shadow"
            >
              <Plus className="h-4 w-4" />
              <span>Raise Client Return DC</span>
            </button>
          )}
          {activeTab === "vendor_return" && (
            <button
              onClick={() => { 
                resetDcForm(); 
                setDcPurpose("Vendor Return");
                setDcProjectDetails("Vendor Return");
                setIsDCOpen(true); 
              }}
              className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-semibold flex items-center gap-2 shadow"
            >
              <Plus className="h-4 w-4" />
              <span>Prepare SPC Vendor Return DC</span>
            </button>
          )}
          {activeTab === "client_replacement_dc" && (
            <button
              onClick={() => { 
                resetReplacementForm();
                setIsReplacementOpen(true); 
              }}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold flex items-center gap-2 shadow"
            >
              <Plus className="h-4 w-4" />
              <span>Prepare Client Material Replacement DC</span>
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b pb-4">
        <div className="bg-gray-100 dark:bg-gray-800 p-1 rounded-lg flex space-x-1 text-xs">
          <button
            onClick={() => setActiveTab("dc")}
            className={`px-4 py-1.5 font-semibold rounded-md transition ${
              activeTab === "dc" 
                ? "bg-emerald-600 dark:bg-emerald-600 text-white shadow-xs" 
                : "text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"
            }`}
          >
            Delivery Challan LOG (DC) ({standardDcs.length})
          </button>
          <button
            onClick={() => setActiveTab("rdc")}
            className={`px-4 py-1.5 font-semibold rounded-md transition ${
              activeTab === "rdc" 
                ? "bg-emerald-600 dark:bg-emerald-600 text-white shadow-xs" 
                : "text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"
            }`}
          >
            Client Return DC LOG (RDC) ({db.rdcs.length})
          </button>
          <button
            onClick={() => setActiveTab("vendor_return")}
            className={`px-4 py-1.5 font-semibold rounded-md transition ${
              activeTab === "vendor_return" 
                ? "bg-emerald-600 dark:bg-emerald-600 text-white shadow-xs" 
                : "text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"
            }`}
          >
            SPC vendor return DC ({vendorReturnDcs.length})
          </button>
          <button
            onClick={() => setActiveTab("client_replacement_dc")}
            className={`px-4 py-1.5 font-semibold rounded-md transition ${
              activeTab === "client_replacement_dc" 
                ? "bg-emerald-600 dark:bg-emerald-600 text-white shadow-xs" 
                : "text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"
            }`}
          >
            Client Material Replacement DC ({ (db.replacements || []).length })
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <input
            type="text"
            placeholder="Search challans..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-1.5 text-xs bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg"
          />
          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-gray-400" />
        </div>
      </div>

      {/* DC LIST TABLE */}
      {activeTab === "dc" && (
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl overflow-hidden shadow-sm">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-gray-50 dark:bg-gray-800 text-gray-500 font-semibold border-b">
                <th className="p-4">Challan No</th>
                <th className="p-4">Date</th>
                <th className="p-4">Customer Name</th>
                <th className="p-4">Project Purpose</th>
                <th className="p-4">Transit Path</th>
                <th className="p-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-gray-700 dark:text-gray-300">
              {filteredDC.map((dc) => (
                <tr key={dc.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/40 transition">
                  <td className="p-4 font-bold font-mono text-gray-900 dark:text-white">
                    {dc.dcNo}
                  </td>
                  <td className="p-4 font-mono">{dc.dcDate}</td>
                  <td className="p-4 font-semibold text-gray-800 dark:text-gray-200">{dc.customerName}</td>
                  <td className="p-4">
                    <span className="block font-medium">{dc.projectDetails}</span>
                    <span className={`inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                      dc.dcPurpose === "Sales"
                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400"
                        : dc.dcPurpose === "Service"
                        ? "bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-400"
                        : "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-400"
                    }`}>
                      {dc.dcPurpose || "Rental"}
                    </span>
                  </td>
                  <td className="p-4">
                    <span className="font-semibold block">{dc.despatchedThrough}</span>
                    <span className="text-[10px] text-gray-400 font-medium block mt-0.5">Dest: {dc.destination}</span>
                  </td>
                  <td className="p-4 text-center">
                    <div className="flex items-center justify-center space-x-2">
                      <button
                        onClick={() => handleEditDC(dc)}
                        className="p-1.5 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400 rounded-md transition"
                        title="Edit Delivery Challan"
                      >
                        <Edit className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => onTriggerPrint("dc", dc)}
                        className="p-1.5 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-md transition"
                        title="Print DC (Excel style)"
                      >
                        <Printer className="h-3.5 w-3.5" />
                      </button>
                      {dc.billed ? (
                        <span className="px-2 py-0.5 bg-green-50 dark:bg-green-950/20 text-green-600 dark:text-green-400 font-bold rounded text-[10px]">
                          Billed
                        </span>
                      ) : (
                        <button
                          onClick={() => handlePrepareAddToBill(dc)}
                          className="px-2.5 py-1 bg-indigo-50 dark:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400 rounded hover:bg-indigo-100 dark:hover:bg-indigo-900/40 font-bold transition text-[10px]"
                        >
                          Add to Bill
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {filteredDC.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-gray-400">
                    No standard delivery challans registered.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* RDC LIST TABLE & TRACKING SYSTEM */}
      {activeTab === "rdc" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl overflow-hidden shadow-sm">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-gray-50 dark:bg-gray-800 text-gray-500 font-semibold border-b">
                  <th className="p-4">RDC No</th>
                  <th className="p-4">Date</th>
                  <th className="p-4">Customer Name</th>
                  <th className="p-4">Project Work</th>
                  <th className="p-4">Return Status</th>
                  <th className="p-4 text-center">Action Parameters</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-gray-700 dark:text-gray-300">
                {filteredRDC.map((rdc) => (
                  <tr key={rdc.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/40 transition">
                    <td className="p-4 font-bold font-mono text-gray-900 dark:text-white">
                      {rdc.rdcNo}
                    </td>
                    <td className="p-4 font-mono">{rdc.rdcDate}</td>
                    <td className="p-4 font-semibold text-gray-800 dark:text-gray-200">{rdc.customerName}</td>
                    <td className="p-4">
                      <div className="font-semibold text-gray-900 dark:text-white">{rdc.projectDetails}</div>
                      <div className="text-[10px] text-gray-400 mt-0.5">
                        Items: {rdc.items.map(item => `${item.description} (${item.serialNumber || "N/A"})`).join(", ")}
                      </div>
                    </td>
                    <td className="p-4">
                      <span className={`px-2.5 py-0.5 text-[10px] font-bold rounded-full ${
                        rdc.status === "Fully Returned" ? "bg-green-100 text-green-700 dark:bg-green-950/30 dark:text-green-400" :
                        rdc.status === "Partially Returned" ? "bg-amber-100 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400" :
                        "bg-red-100 text-red-700 dark:bg-red-950/30 dark:text-red-400"
                      }`}>
                        {rdc.status}
                      </span>
                    </td>
                    <td className="p-4 text-center">
                      <div className="flex items-center justify-center space-x-2">
                        <button
                          onClick={() => handleEditRDC(rdc)}
                          className="p-1.5 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400 rounded-md transition"
                          title="Edit Returnable DC"
                        >
                          <Edit className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => onTriggerPrint("rdc", rdc)}
                          className="p-1.5 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-md transition"
                          title="Print Returnable Challan"
                        >
                          <Printer className="h-3.5 w-3.5" />
                        </button>

                        {rdc.status !== "Fully Returned" ? (
                          rdc.dcPurpose === "Service" ? (
                            <button
                              onClick={() => handleCompleteRdcAction(rdc)}
                              className="px-2.5 py-1 bg-violet-600 hover:bg-violet-700 text-white font-bold rounded text-[10px] shadow-xs transition"
                            >
                              Proceed for Service
                            </button>
                          ) : (
                            <button
                              onClick={() => handleCompleteRdcAction(rdc)}
                              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded text-[10px] shadow-xs transition"
                            >
                              Proceed to Add in Asset
                            </button>
                          )
                        ) : (
                          <span className="text-[10px] text-green-600 dark:text-green-400 font-bold bg-green-50 dark:bg-green-950/20 px-2.5 py-1 rounded-full border border-green-200/50 dark:border-green-900/30">
                            Fully Returned
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredRDC.length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-gray-400">
                      No returnable delivery challans issued.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SPC VENDOR RETURN DC LIST TABLE */}
      {activeTab === "vendor_return" && (
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl overflow-hidden shadow-sm">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-gray-50 dark:bg-gray-800 text-gray-500 font-semibold border-b">
                <th className="p-4">Challan No</th>
                <th className="p-4">Date</th>
                <th className="p-4">Vendor</th>
                <th className="p-4">Project Purpose</th>
                <th className="p-4">Dispatched Items</th>
                <th className="p-4 text-center">Action Parameters</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-gray-700 dark:text-gray-300">
              {filteredVendorReturnDC.map((dc) => {
                const remainingAssetsCount = db.assets.filter(a => dc.serialNumbers.includes(a.serialNumber)).length;
                return (
                  <tr key={dc.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/40 transition">
                    <td className="p-4 font-bold font-mono text-gray-900 dark:text-white">
                      {dc.dcNo}
                    </td>
                    <td className="p-4 font-mono">{dc.dcDate}</td>
                    <td className="p-4 font-semibold text-gray-800 dark:text-gray-200">{dc.customerName}</td>
                    <td className="p-4">
                      <span className="block font-medium">{dc.projectDetails}</span>
                      <span className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-rose-100 text-rose-800 dark:bg-rose-950/40 dark:text-rose-400">
                        {dc.dcPurpose || "Vendor Return"}
                      </span>
                    </td>
                    <td className="p-4 font-medium text-gray-500">
                      <div className="space-y-0.5">
                        {dc.items.map((item, idx) => (
                          <div key={idx} className="flex items-center space-x-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0"></span>
                            <span className="text-gray-800 dark:text-gray-200">{item.description}</span>
                            {item.serialNumber && (
                              <span className="text-[10px] bg-gray-100 dark:bg-gray-800 px-1 py-0.2 rounded font-mono text-gray-600 dark:text-gray-400 font-medium">
                                {item.serialNumber}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </td>
                    <td className="p-4 text-center">
                      <div className="flex items-center justify-center space-x-2">
                        <button
                          onClick={() => handleEditDC(dc)}
                          className="p-1.5 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400 rounded-md transition"
                          title="Edit Vendor Return DC"
                        >
                          <Edit className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => onTriggerPrint("dc", dc)}
                          className="p-1.5 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-md transition"
                          title="Print DC (Excel style)"
                        >
                          <Printer className="h-3.5 w-3.5" />
                        </button>
                        {remainingAssetsCount > 0 ? (
                          <button
                            onClick={() => handleRemoveItemsFromAssets(dc)}
                            className="px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white font-bold rounded text-[10px] shadow-xs transition"
                            title="Remove item from assets"
                          >
                            Remove item from assets
                          </button>
                        ) : (
                          <span className="text-[10px] text-gray-500 font-bold bg-gray-100 dark:bg-gray-800 px-2.5 py-1 rounded-full border border-gray-200 dark:border-gray-700">
                            Removed from Assets
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredVendorReturnDC.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-gray-400">
                    No SPC Vendor Return Delivery Challans generated.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* CLIENT MATERIAL REPLACEMENT DC LIST TABLE */}
      {activeTab === "client_replacement_dc" && (
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl overflow-hidden shadow-sm">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-gray-50 dark:bg-gray-800 text-gray-500 font-semibold border-b">
                <th className="p-4">MRDC No</th>
                <th className="p-4">Date</th>
                <th className="p-4">Client / Customer</th>
                <th className="p-4">Project Purpose</th>
                <th className="p-4">Replacement Flow</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-gray-700 dark:text-gray-300">
              {filteredReplacements.map((mrdc) => {
                return (
                  <tr key={mrdc.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/40 transition">
                    <td className="p-4 font-bold font-mono text-gray-900 dark:text-white">
                      {mrdc.mrdcNo}
                    </td>
                    <td className="p-4 font-mono">{mrdc.mrdcDate}</td>
                    <td className="p-4 font-semibold text-gray-800 dark:text-gray-200">{mrdc.customerName}</td>
                    <td className="p-4 font-medium text-gray-600 dark:text-gray-400">
                      {mrdc.projectDetails || "Material Replacement"}
                    </td>
                    <td className="p-4 text-xs">
                      <div className="space-y-2">
                        {mrdc.items.map((item, idx) => (
                          <div key={idx} className="border-l-2 border-indigo-500 pl-2 space-y-1 py-0.5">
                            <div className="flex items-center space-x-1.5">
                              <span className="text-[10px] uppercase font-bold tracking-wider text-green-600 dark:text-green-400">OUTWARD:</span>
                              <span className="font-semibold text-gray-800 dark:text-gray-100">{item.outwardDescription}</span>
                              <span className="text-[10px] bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 px-1.5 py-0.2 rounded font-mono font-medium">
                                {item.outwardSerialNumber}
                              </span>
                            </div>
                            <div className="flex items-center space-x-1.5">
                              <span className="text-[10px] uppercase font-bold tracking-wider text-rose-600 dark:text-rose-400">INWARD:</span>
                              <span className="font-medium text-gray-700 dark:text-gray-300">{item.inwardDescription}</span>
                              <span className="text-[10px] bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 px-1.5 py-0.2 rounded font-mono font-medium">
                                {item.inwardSerialNumber}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </td>
                    <td className="p-4">
                      <span className="inline-block px-2.5 py-1 rounded-full text-[10px] font-bold uppercase bg-green-100 text-green-800 dark:bg-green-950/40 dark:text-green-400">
                        {mrdc.status}
                      </span>
                    </td>
                    <td className="p-4 text-center">
                      <div className="flex items-center justify-center space-x-2">
                        <button
                          onClick={() => handleEditReplacement(mrdc)}
                          className="p-1.5 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400 rounded-md transition"
                          title="Edit Replacement DC"
                        >
                          <Edit className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredReplacements.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-gray-400">
                    No Client Material Replacement Delivery Challans generated.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* DELIVERY CHALLAN FORM MODAL */}
      {isDCOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl w-full max-w-4xl p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            
            <div className="flex justify-between items-center mb-6 border-b pb-3">
              <h2 className="text-base font-bold text-gray-900 dark:text-white uppercase tracking-wider">
                {editingDcId ? "Edit Delivery Challan (DC)" : "Prepare Official Delivery Challan (DC)"}
              </h2>
              <button onClick={() => { setIsDCOpen(false); resetDcForm(); }} className="p-1 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 text-gray-500 rounded-full">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitDC} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">
                    {dcPurpose === "Vendor Return" ? "Select Vendor" : "Select Customer"}
                  </label>
                  <select
                    required
                    value={dcCustomerId}
                    onChange={(e) => setDcCustomerId(e.target.value)}
                    className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white"
                  >
                    <option value="">{dcPurpose === "Vendor Return" ? "-- Choose Vendor --" : "-- Choose Profile --"}</option>
                    {dcPurpose === "Vendor Return" ? (
                      db.vendors.map(v => (
                        <option key={v.id} value={v.id}>{v.vendorName}</option>
                      ))
                    ) : (
                      db.customers.map(c => (
                        <option key={c.id} value={c.id}>{c.customerName}</option>
                      ))
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Dispatch Date</label>
                  <input
                    type="date"
                    required
                    value={dcDate}
                    onChange={(e) => setDcDate(e.target.value)}
                    className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Buyer's PO Number Reference</label>
                  <input
                    type="text"
                    placeholder="e.g. PO-1274"
                    value={dcBuyerPoNo}
                    onChange={(e) => setDcBuyerPoNo(e.target.value)}
                    className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Transit Carrier (Despatched via)</label>
                  <input
                    type="text"
                    required
                    value={dcDespatchedThrough}
                    onChange={(e) => setDcDespatchedThrough(e.target.value)}
                    className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Destination Location</label>
                  <input
                    type="text"
                    required
                    value={dcDestination}
                    onChange={(e) => setDcDestination(e.target.value)}
                    className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Project Details</label>
                  <input
                    type="text"
                    required
                    value={dcProjectDetails}
                    onChange={(e) => setDcProjectDetails(e.target.value)}
                    className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Purpose of Dispatch</label>
                  {dcPurpose === "Vendor Return" ? (
                    <input
                      type="text"
                      readOnly
                      value="Vendor Return"
                      className="w-full py-2 px-3 bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white font-semibold cursor-not-allowed"
                    />
                  ) : (
                    <select
                      required
                      value={dcPurpose}
                      onChange={(e) => setDcPurpose(e.target.value as "Rental" | "Sales" | "Service")}
                      className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white font-semibold"
                    >
                      <option value="Rental">Rental</option>
                      <option value="Sales">Sales</option>
                      <option value="Service">Service</option>
                    </select>
                  )}
                </div>

                {dcPurpose === "Rental" && (
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">Rental Duration</label>
                    <input
                      type="text"
                      placeholder="e.g. Minimum 1 Month"
                      value={dcRentalDuration}
                      onChange={(e) => setDcRentalDuration(e.target.value)}
                      className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white"
                    />
                  </div>
                )}

              </div>

              {/* Items Panel */}
              <div className="border border-gray-100 dark:border-gray-800 rounded-xl p-4 bg-gray-50 dark:bg-gray-800/40">
                <div className="flex justify-between items-center mb-3">
                  <h4 className="font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wide">Challan Line Items</h4>
                  <button
                    type="button"
                    onClick={addDcLine}
                    className="px-2.5 py-1 bg-blue-50 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400 font-bold rounded flex items-center gap-1 hover:bg-blue-100 transition"
                  >
                    <Plus className="h-3 w-3" />
                    <span>Add Item Line</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {dcItems.map((item, idx) => (
                    <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end border-b pb-2">
                      <div className="sm:col-span-3 relative">
                        <label className="block text-[10px] font-semibold text-gray-500 mb-0.5">Description of Goods</label>
                        {dcPurpose === "Vendor Return" && !dcCustomerId ? (
                          <div className="w-full py-1 px-2 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/30 rounded text-[10px] font-bold text-amber-700 dark:text-amber-400 flex items-center justify-center text-center h-[26px]">
                            Select Vendor first
                          </div>
                        ) : (
                          <>
                            <div className="relative flex items-center">
                              <input
                                type="text"
                                required
                                placeholder="Type or select item..."
                                value={item.description}
                                onFocus={() => setFocusedDcRow(idx)}
                                onBlur={() => {
                                  // Small timeout to allow onMouseDown event of dropdown options to trigger before list disappears
                                  setTimeout(() => setFocusedDcRow(null), 250);
                                }}
                                onChange={(e) => {
                                  const copy = [...dcItems];
                                  copy[idx].description = e.target.value;
                                  copy[idx].serialNumber = ""; // Reset serial when description changes
                                  setDcItems(copy);
                                }}
                                className="w-full py-1 pl-2 pr-7 border dark:border-gray-700 rounded bg-white dark:bg-gray-900 text-gray-900 dark:text-white text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500"
                              />
                              <button
                                type="button"
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                }}
                                onClick={() => {
                                  setFocusedDcRow(focusedDcRow === idx ? null : idx);
                                }}
                                className="absolute right-0 top-0 bottom-0 px-2 flex items-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                              >
                                <ChevronDown className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            {focusedDcRow === idx && (
                              <div className="absolute z-50 left-0 right-0 mt-1 max-h-48 overflow-y-auto bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded shadow-lg">
                                {getAvailableItemNamesForDc
                                  .filter(name => name.toLowerCase().includes((item.description || "").toLowerCase()))
                                  .map(name => (
                                    <button
                                      key={name}
                                      type="button"
                                      onMouseDown={() => {
                                        const copy = [...dcItems];
                                        copy[idx].description = name;
                                        copy[idx].serialNumber = "";
                                        setDcItems(copy);
                                        setFocusedDcRow(null);
                                      }}
                                      className="w-full text-left px-3 py-1.5 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-xs text-gray-700 dark:text-gray-300 transition font-medium"
                                    >
                                      {name}
                                    </button>
                                  ))}
                                {getAvailableItemNamesForDc.filter(name => name.toLowerCase().includes((item.description || "").toLowerCase())).length === 0 && (
                                  <div className="px-3 py-2 text-xs text-gray-400 dark:text-gray-500 italic">
                                    {dcPurpose === "Vendor Return" ? "No matching assets from this vendor..." : "Type any custom item name..."}
                                  </div>
                                )}
                              </div>
                            )}
                          </>
                        )}
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[10px] font-semibold text-gray-500 mb-0.5">Serial Number</label>
                        <select
                          required
                          value={item.serialNumber || ""}
                          onChange={(e) => {
                            const copy = [...dcItems];
                            const selectedSerial = e.target.value;
                            copy[idx].serialNumber = selectedSerial;
                            
                            // Auto-fill the rate based on selected asset & purpose
                            const assetObj = db.assets.find(a => a.serialNumber === selectedSerial);
                            if (assetObj) {
                              const defaultRate = dcPurpose === "Sales" ? (assetObj.sellingPrice || 0) : (assetObj.rentalPrice || 0);
                              copy[idx].rate = defaultRate;
                            }
                            setDcItems(copy);
                          }}
                          disabled={!item.description}
                          className="w-full py-1 px-2 border dark:border-gray-700 rounded bg-white dark:bg-gray-900 text-gray-900 dark:text-white font-mono"
                        >
                          <option value="">-- Select Serial --</option>
                          {getAvailableSerialsForItem(item.description, idx).map(asset => (
                            <option key={asset.serialNumber} value={asset.serialNumber}>
                              {asset.serialNumber}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="sm:col-span-1">
                        <label className="block text-[10px] text-gray-400 mb-0.5">HSN/SAC</label>
                        <input
                          type="text"
                          required
                          value={item.hsnSac}
                          onChange={(e) => {
                            const copy = [...dcItems];
                            copy[idx].hsnSac = e.target.value;
                            setDcItems(copy);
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
                            const copy = [...dcItems];
                            copy[idx].qty = Number(e.target.value);
                            setDcItems(copy);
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
                            const copy = [...dcItems];
                            copy[idx].unit = e.target.value;
                            setDcItems(copy);
                          }}
                          className="w-full py-1 px-2 border dark:border-gray-700 rounded bg-white dark:bg-gray-900 text-center"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[10px] font-semibold text-gray-500 mb-0.5">Rate (Price)</label>
                        <input
                          type="number"
                          required
                          min="0"
                          value={item.rate || 0}
                          onChange={(e) => {
                            const copy = [...dcItems];
                            copy[idx].rate = Number(e.target.value);
                            setDcItems(copy);
                          }}
                          className="w-full py-1 px-2 border dark:border-gray-700 rounded bg-white dark:bg-gray-900 text-right font-semibold"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[10px] text-gray-400 mb-0.5">Item Remarks</label>
                        <input
                          type="text"
                          placeholder="e.g. Serial numbers enclosed"
                          value={item.remarks}
                          onChange={(e) => {
                            const copy = [...dcItems];
                            copy[idx].remarks = e.target.value;
                            setDcItems(copy);
                          }}
                          className="w-full py-1 px-2 border dark:border-gray-700 rounded bg-white dark:bg-gray-900"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t pt-4">
                <button
                  type="button"
                  onClick={() => { setIsDCOpen(false); resetDcForm(); }}
                  className="px-4 py-2 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 text-gray-600 dark:text-gray-400 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold shadow"
                >
                  {editingDcId ? "Save Changes & Print" : "Generate Delivery Challan & Print"}
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* RETURNABLE DC FORM MODAL */}
      {isRDCOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl w-full max-w-4xl p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            
            <div className="flex justify-between items-center mb-6 border-b pb-3">
              <h2 className="text-base font-bold text-gray-900 dark:text-white uppercase tracking-wider">
                {editingRdcId ? "Edit Client Return DC (RDC)" : "Prepare Client Return DC (RDC)"}
              </h2>
              <button onClick={() => { setIsRDCOpen(false); resetRdcForm(); }} className="p-1 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 text-gray-500 rounded-full">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitRDC} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Select Customer</label>
                  <select
                    required
                    value={rdcCustomerId}
                    onChange={(e) => setRdcCustomerId(e.target.value)}
                    className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white"
                  >
                    <option value="">-- Choose Customer --</option>
                    {db.customers.map(c => (
                      <option key={c.id} value={c.id}>{c.customerName}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Issue Date</label>
                  <input
                    type="date"
                    required
                    value={rdcDate}
                    onChange={(e) => setRdcDate(e.target.value)}
                    className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Buyer's PO Number Reference</label>
                  <input
                    type="text"
                    placeholder="e.g. PO-1274"
                    value={rdcBuyerPoNo}
                    onChange={(e) => setRdcBuyerPoNo(e.target.value)}
                    className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Buyer's PO Date</label>
                  <input
                    type="date"
                    value={rdcBuyerPoDate}
                    onChange={(e) => setRdcBuyerPoDate(e.target.value)}
                    className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Transit/Received Carrier (Despatched via)</label>
                  <input
                    type="text"
                    required
                    value={rdcReceivedThrough}
                    onChange={(e) => setRdcReceivedThrough(e.target.value)}
                    className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Destination Location</label>
                  <input
                    type="text"
                    required
                    value={rdcDestination}
                    onChange={(e) => setRdcDestination(e.target.value)}
                    className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Project Details</label>
                  <input
                    type="text"
                    required
                    value={rdcProjectDetails}
                    onChange={(e) => setRdcProjectDetails(e.target.value)}
                    className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Purpose of Dispatch</label>
                  <select
                    required
                    value={rdcPurpose}
                    onChange={(e) => setRdcPurpose(e.target.value as "Rental" | "Service")}
                    className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white font-semibold"
                  >
                    <option value="Rental">Rental</option>
                    <option value="Service">Service</option>
                  </select>
                </div>

                {rdcPurpose === "Rental" && (
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">Rental Duration</label>
                    <input
                      type="text"
                      placeholder="e.g. Minimum 1 Month"
                      value={rdcRentalDuration}
                      onChange={(e) => setRdcRentalDuration(e.target.value)}
                      className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Complaint Logged Through</label>
                  <input
                    type="text"
                    required
                    value={rdcComplaintThrough}
                    onChange={(e) => setRdcComplaintThrough(e.target.value)}
                    className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Complaint Date</label>
                  <input
                    type="date"
                    value={rdcComplaintDate}
                    onChange={(e) => setRdcComplaintDate(e.target.value)}
                    className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white"
                  />
                </div>

              </div>

              {/* Items Panel */}
              <div className="border border-gray-100 dark:border-gray-800 rounded-xl p-4 bg-gray-50 dark:bg-gray-800/40">
                <div className="flex justify-between items-center mb-3">
                  <h4 className="font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wide">Returnable Materials / Machines</h4>
                  <button
                    type="button"
                    onClick={addRdcLine}
                    className="px-2.5 py-1 bg-purple-50 dark:bg-purple-950/20 text-purple-600 dark:text-purple-400 font-bold rounded flex items-center gap-1 hover:bg-purple-100 transition"
                  >
                    <Plus className="h-3 w-3" />
                    <span>Add Returnable Item</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {rdcItems.map((item, idx) => (
                    <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end border-b pb-2">
                      <div className="sm:col-span-3 relative">
                        <label className="block text-[10px] font-semibold text-gray-500 mb-0.5">Description of Goods</label>
                        {!rdcCustomerId ? (
                          <div className="w-full py-1 px-2 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/30 rounded text-[10px] font-bold text-amber-700 dark:text-amber-400 flex items-center justify-center text-center h-[26px]">
                            Select Customer first
                          </div>
                        ) : (
                          <>
                            <div className="relative flex items-center">
                              <input
                                type="text"
                                required
                                placeholder="Type or select item..."
                                value={item.description}
                                onFocus={() => setFocusedRdcRow(idx)}
                                onBlur={() => {
                                  // Small timeout to allow onMouseDown event of dropdown options to trigger before list disappears
                                  setTimeout(() => setFocusedRdcRow(null), 250);
                                }}
                                onChange={(e) => {
                                  const copy = [...rdcItems];
                                  copy[idx].description = e.target.value;
                                  copy[idx].serialNumber = ""; // Reset serial when description changes
                                  setRdcItems(copy);
                                }}
                                className="w-full py-1 pl-2 pr-7 border dark:border-gray-700 rounded bg-white dark:bg-gray-900 text-gray-900 dark:text-white text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500"
                              />
                              <button
                                type="button"
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                }}
                                onClick={() => {
                                  setFocusedRdcRow(focusedRdcRow === idx ? null : idx);
                                }}
                                className="absolute right-0 top-0 bottom-0 px-2 flex items-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                              >
                                <ChevronDown className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            {focusedRdcRow === idx && (
                              <div className="absolute z-50 left-0 right-0 mt-1 max-h-48 overflow-y-auto bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded shadow-lg">
                                {rentedItemNames
                                  .filter(name => name.toLowerCase().includes((item.description || "").toLowerCase()))
                                  .map(name => (
                                    <button
                                      key={name}
                                      type="button"
                                      onMouseDown={() => {
                                        const copy = [...rdcItems];
                                        copy[idx].description = name;
                                        copy[idx].serialNumber = "";
                                        setRdcItems(copy);
                                        setFocusedRdcRow(null);
                                      }}
                                      className="w-full text-left px-3 py-1.5 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-xs text-gray-700 dark:text-gray-300 transition font-medium"
                                    >
                                      {name}
                                    </button>
                                  ))}
                                {rentedItemNames.filter(name => name.toLowerCase().includes((item.description || "").toLowerCase())).length === 0 && (
                                  <div className="px-3 py-2 text-xs text-gray-400 dark:text-gray-500 italic">
                                    Type any custom item name...
                                  </div>
                                )}
                              </div>
                            )}
                          </>
                        )}
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[10px] font-semibold text-gray-500 mb-0.5">Serial Number</label>
                        <select
                          required
                          value={item.serialNumber || ""}
                          onChange={(e) => {
                            const copy = [...rdcItems];
                            const selectedSerial = e.target.value;
                            copy[idx].serialNumber = selectedSerial;
                            
                            // Auto-fill the rate based on selected asset & purpose
                            const assetObj = db.assets.find(a => a.serialNumber === selectedSerial);
                            if (assetObj) {
                              const defaultRate = rdcPurpose === "Sales" ? (assetObj.sellingPrice || 0) : (assetObj.rentalPrice || 0);
                              copy[idx].rate = defaultRate;
                            }
                            setRdcItems(copy);
                          }}
                          disabled={!item.description}
                          className="w-full py-1 px-2 border dark:border-gray-700 rounded bg-white dark:bg-gray-900 text-gray-900 dark:text-white font-mono"
                        >
                          <option value="">-- Select Serial --</option>
                          {getAvailableSerialsForRdcItem(item.description, idx).map(asset => (
                            <option key={asset.serialNumber} value={asset.serialNumber}>
                              {asset.serialNumber}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-1">
                        <label className="block text-[10px] text-gray-400 mb-0.5">HSN/SAC</label>
                        <input
                          type="text"
                          required
                          value={item.hsnSac}
                          onChange={(e) => {
                            const copy = [...rdcItems];
                            copy[idx].hsnSac = e.target.value;
                            setRdcItems(copy);
                          }}
                          className="w-full py-1 px-2 border dark:border-gray-700 rounded bg-white dark:bg-gray-900 text-center"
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
                            const copy = [...rdcItems];
                            copy[idx].qty = Number(e.target.value);
                            setRdcItems(copy);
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
                            const copy = [...rdcItems];
                            copy[idx].unit = e.target.value;
                            setRdcItems(copy);
                          }}
                          className="w-full py-1 px-2 border dark:border-gray-700 rounded bg-white dark:bg-gray-900 text-center"
                        />
                      </div>

                      <div className="sm:col-span-1">
                        <label className="block text-[10px] font-semibold text-gray-500 mb-0.5">Rate (Price)</label>
                        <input
                          type="number"
                          required
                          min="0"
                          value={item.rate || 0}
                          onChange={(e) => {
                            const copy = [...rdcItems];
                            copy[idx].rate = Number(e.target.value);
                            setRdcItems(copy);
                          }}
                          className="w-full py-1 px-2 border dark:border-gray-700 rounded bg-white dark:bg-gray-900 text-right font-semibold"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[10px] text-gray-400 mb-0.5">Remarks</label>
                        <input
                          type="text"
                          placeholder="e.g. Returnable"
                          value={item.remarks}
                          onChange={(e) => {
                            const copy = [...rdcItems];
                            copy[idx].remarks = e.target.value;
                            setRdcItems(copy);
                          }}
                          className="w-full py-1 px-2 border dark:border-gray-700 rounded bg-white dark:bg-gray-900"
                        />
                      </div>

                      <div className="sm:col-span-1 flex justify-center">
                        <button
                          type="button"
                          onClick={() => removeRdcLine(idx)}
                          disabled={rdcItems.length <= 1}
                          className="p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded disabled:opacity-40 disabled:cursor-not-allowed transition"
                          title="Remove item"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">SP COMPUTER Initial Remarks</label>
                <input
                  type="text"
                  placeholder="e.g. Material sent for onsite diagnosis"
                  value={rdcSpComputerRemarks}
                  onChange={(e) => setRdcSpComputerRemarks(e.target.value)}
                  className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-3 border-t pt-4">
                <button
                  type="button"
                  onClick={() => { setIsRDCOpen(false); resetRdcForm(); }}
                  className="px-4 py-2 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 text-gray-600 dark:text-gray-400 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-semibold shadow"
                >
                  {editingRdcId ? "Save Changes & Print" : "Generate Returnable DC & Print"}
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* CLIENT MATERIAL REPLACEMENT DC FORM MODAL */}
      {isReplacementOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl w-full max-w-5xl p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            
            <div className="flex justify-between items-center mb-6 border-b pb-3">
              <h2 className="text-base font-bold text-gray-900 dark:text-white uppercase tracking-wider">
                {editingReplacementId ? "Edit Client Material Replacement DC" : "Prepare Client Material Replacement DC"}
              </h2>
              <button onClick={() => { setIsReplacementOpen(false); resetReplacementForm(); }} className="p-1 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 text-gray-500 rounded-full">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitReplacement} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Select Customer</label>
                  <select
                    required
                    value={replacementCustomerId}
                    onChange={(e) => {
                      setReplacementCustomerId(e.target.value);
                      // Reset item serials when customer changes
                      setReplacementItems(prev => prev.map(item => ({ ...item, inwardSerialNumber: "" })));
                    }}
                    className="w-full p-2 border dark:border-gray-700 rounded bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
                  >
                    <option value="">-- Select Customer --</option>
                    {db.customers.map(c => (
                      <option key={c.id} value={c.id}>{c.customerName}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Date</label>
                  <input
                    type="date"
                    required
                    value={replacementDate}
                    onChange={(e) => setReplacementDate(e.target.value)}
                    className="w-full p-2 border dark:border-gray-700 rounded bg-white dark:bg-gray-900 text-gray-900 dark:text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Project Details / Purpose</label>
                  <input
                    type="text"
                    required
                    value={replacementProjectDetails}
                    onChange={(e) => setReplacementProjectDetails(e.target.value)}
                    className="w-full p-2 border dark:border-gray-700 rounded bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
                    placeholder="e.g. Material Replacement"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Despatched Through</label>
                  <input
                    type="text"
                    value={replacementDespatchedThrough}
                    onChange={(e) => setReplacementDespatchedThrough(e.target.value)}
                    className="w-full p-2 border dark:border-gray-700 rounded bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
                    placeholder="BY HAND, COURIER etc."
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Destination</label>
                  <input
                    type="text"
                    value={replacementDestination}
                    onChange={(e) => setReplacementDestination(e.target.value)}
                    className="w-full p-2 border dark:border-gray-700 rounded bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
                    placeholder="e.g. CHENNAI"
                  />
                </div>

              </div>

              {/* Items Section */}
              <div className="mt-6">
                <h3 className="text-xs font-bold text-gray-800 dark:text-gray-200 uppercase tracking-wider mb-3">
                  Replacement Items (Dual Flow Outward & Inward)
                </h3>

                <div className="border border-gray-200 dark:border-gray-800 rounded-lg overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[800px]">
                    <thead>
                      <tr className="bg-gray-50 dark:bg-gray-800 text-gray-500 font-semibold border-b">
                        <th className="p-2.5 w-12 text-center">SL</th>
                        <th className="p-2.5 w-1/3">Replacement Material (Outward from SP)</th>
                        <th className="p-2.5 w-1/3">Inward Material (Returned from Client)</th>
                        <th className="p-2.5 w-20">Qty</th>
                        <th className="p-2.5 w-24">Unit</th>
                        <th className="p-2.5 text-center w-12">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-gray-700 dark:text-gray-300">
                      {replacementItems.map((item, idx) => {
                        return (
                          <tr key={idx} className="align-top hover:bg-gray-50/30 dark:hover:bg-gray-800/10">
                            <td className="p-2.5 text-center font-bold font-mono text-gray-400">
                              {idx + 1}
                            </td>

                            {/* Outward Section */}
                            <td className="p-2.5 space-y-2">
                              <div>
                                <label className="block text-[10px] uppercase font-bold tracking-wider text-green-600 dark:text-green-400 mb-0.5">Item Model (Outward)</label>
                                <div className="relative">
                                  <input
                                    type="text"
                                    required
                                    value={item.outwardDescription}
                                    onChange={(e) => {
                                      const copy = [...replacementItems];
                                      copy[idx].outwardDescription = e.target.value;
                                      copy[idx].outwardSerialNumber = "";
                                      setReplacementItems(copy);
                                    }}
                                    onFocus={() => setFocusedReplOutRow(idx)}
                                    onBlur={() => setTimeout(() => setFocusedReplOutRow(null), 250)}
                                    placeholder="Type/select available asset..."
                                    className="w-full p-2 border dark:border-gray-700 rounded bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
                                  />
                                  {focusedReplOutRow === idx && (
                                    <div className="absolute z-50 left-0 right-0 mt-1 max-h-40 overflow-y-auto bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded shadow-lg">
                                      {availableItemNames
                                        .filter(name => name.toLowerCase().includes((item.outwardDescription || "").toLowerCase()))
                                        .map(name => (
                                          <button
                                            key={name}
                                            type="button"
                                            onMouseDown={() => {
                                              const copy = [...replacementItems];
                                              copy[idx].outwardDescription = name;
                                              copy[idx].outwardSerialNumber = "";
                                              setReplacementItems(copy);
                                            }}
                                            className="w-full text-left px-3 py-2 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-xs text-gray-700 dark:text-gray-300"
                                          >
                                            {name}
                                          </button>
                                        ))}
                                    </div>
                                  )}
                                </div>
                              </div>

                              <div>
                                <label className="block text-[10px] uppercase font-bold tracking-wider text-green-600 dark:text-green-400 mb-0.5">Serial Number (Outward)</label>
                                <select
                                  required
                                  value={item.outwardSerialNumber}
                                  onChange={(e) => {
                                    const copy = [...replacementItems];
                                    copy[idx].outwardSerialNumber = e.target.value;
                                    setReplacementItems(copy);
                                  }}
                                  className="w-full p-2 border dark:border-gray-700 rounded bg-white dark:bg-gray-900 text-gray-900 dark:text-white font-mono"
                                >
                                  <option value="">-- Select Outward Serial --</option>
                                  {getAvailableSerialsForReplacementOutward(item.outwardDescription, idx).map(ast => (
                                    <option key={ast.id} value={ast.serialNumber}>
                                      {ast.serialNumber} ({ast.ram} ram / {ast.storage} ssd / {ast.processor})
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </td>

                            {/* Inward Section */}
                            <td className="p-2.5 space-y-2">
                              <div>
                                <label className="block text-[10px] uppercase font-bold tracking-wider text-rose-600 dark:text-rose-400 mb-0.5">Item Model (Inward)</label>
                                <div className="relative">
                                  <input
                                    type="text"
                                    required
                                    value={item.inwardDescription}
                                    onChange={(e) => {
                                      const copy = [...replacementItems];
                                      copy[idx].inwardDescription = e.target.value;
                                      copy[idx].inwardSerialNumber = "";
                                      setReplacementItems(copy);
                                    }}
                                    onFocus={() => setFocusedReplInRow(idx)}
                                    onBlur={() => setTimeout(() => setFocusedReplInRow(null), 250)}
                                    placeholder="Type/select rented asset..."
                                    className="w-full p-2 border dark:border-gray-700 rounded bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
                                  />
                                  {focusedReplInRow === idx && (
                                    <div className="absolute z-50 left-0 right-0 mt-1 max-h-40 overflow-y-auto bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded shadow-lg">
                                      {replacementRentedItemNames
                                        .filter(name => name.toLowerCase().includes((item.inwardDescription || "").toLowerCase()))
                                        .map(name => (
                                          <button
                                            key={name}
                                            type="button"
                                            onMouseDown={() => {
                                              const copy = [...replacementItems];
                                              copy[idx].inwardDescription = name;
                                              copy[idx].inwardSerialNumber = "";
                                              setReplacementItems(copy);
                                            }}
                                            className="w-full text-left px-3 py-2 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-xs text-gray-700 dark:text-gray-300"
                                          >
                                            {name}
                                          </button>
                                        ))}
                                    </div>
                                  )}
                                </div>
                              </div>

                              <div>
                                <label className="block text-[10px] uppercase font-bold tracking-wider text-rose-600 dark:text-rose-400 mb-0.5">Serial Number (Inward)</label>
                                <select
                                  required
                                  value={item.inwardSerialNumber}
                                  onChange={(e) => {
                                    const copy = [...replacementItems];
                                    copy[idx].inwardSerialNumber = e.target.value;
                                    setReplacementItems(copy);
                                  }}
                                  className="w-full p-2 border dark:border-gray-700 rounded bg-white dark:bg-gray-900 text-gray-900 dark:text-white font-mono"
                                >
                                  <option value="">-- Select Inward Serial --</option>
                                  {getAvailableSerialsForReplacementInward(item.inwardDescription, idx).map(ast => (
                                    <option key={ast.id} value={ast.serialNumber}>
                                      {ast.serialNumber} (Rented to client)
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <div>
                                <label className="block text-[10px] uppercase font-bold tracking-wider text-rose-600 dark:text-rose-400 mb-0.5">Reason for Replacement</label>
                                <select
                                  value={item.reasonForReplacement || "Replace"}
                                  onChange={(e) => {
                                    const copy = [...replacementItems];
                                    copy[idx].reasonForReplacement = e.target.value as "Repair" | "Replace";
                                    setReplacementItems(copy);
                                  }}
                                  className="w-full p-2 border dark:border-gray-700 rounded bg-white dark:bg-gray-900 text-gray-900 dark:text-white font-semibold"
                                >
                                  <option value="Replace">Replace</option>
                                  <option value="Repair">Repair</option>
                                </select>
                              </div>
                            </td>

                            <td className="p-2.5">
                              <input
                                type="number"
                                required
                                value={item.qty}
                                onChange={(e) => {
                                  const copy = [...replacementItems];
                                  copy[idx].qty = Number(e.target.value);
                                  setReplacementItems(copy);
                                }}
                                className="w-full p-2 border dark:border-gray-700 rounded bg-white dark:bg-gray-900 text-gray-900 dark:text-white text-center font-mono"
                                min={1}
                              />
                            </td>

                            <td className="p-2.5">
                              <input
                                type="text"
                                required
                                value={item.unit}
                                onChange={(e) => {
                                  const copy = [...replacementItems];
                                  copy[idx].unit = e.target.value;
                                  setReplacementItems(copy);
                                }}
                                className="w-full p-2 border dark:border-gray-700 rounded bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
                              />
                            </td>

                            <td className="p-2.5 text-center">
                              {replacementItems.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setReplacementItems(replacementItems.filter((_, i) => i !== idx));
                                  }}
                                  className="p-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-md transition mt-1.5"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="mt-3 flex justify-between items-center">
                  <button
                    type="button"
                    onClick={() => {
                      setReplacementItems([
                        ...replacementItems,
                        {
                          outwardDescription: "",
                          outwardSerialNumber: "",
                          inwardDescription: "",
                          inwardSerialNumber: "",
                          qty: 1,
                          unit: "Nos",
                          rate: 0,
                          remarks: "Replacement",
                          hsnSac: "84713010",
                          reasonForReplacement: "Replace",
                        }
                      ]);
                    }}
                    className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 dark:bg-indigo-950/20 dark:text-indigo-400 rounded text-xs font-bold transition flex items-center gap-1"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Item Line</span>
                  </button>
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t pt-4 mt-6">
                <button
                  type="button"
                  onClick={() => { setIsReplacementOpen(false); resetReplacementForm(); }}
                  className="px-4 py-2 border dark:border-gray-700 text-gray-600 dark:text-gray-400 rounded-lg hover:bg-gray-50/50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold shadow"
                >
                  {editingReplacementId ? "Save Changes" : "Complete Replacement"}
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* BILLING PREVIEW & CONFIRMATION MODAL */}
      {billingDetails && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl w-full max-w-4xl p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            
            <div className="flex justify-between items-center mb-6 border-b pb-3">
              <h2 className="text-base font-bold text-gray-900 dark:text-white uppercase tracking-wider">
                Confirm Bill & Generate Tax Invoice
              </h2>
              <button onClick={() => setBillingDetails(null)} className="p-1 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 text-gray-500 rounded-full">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-6 text-xs text-gray-700 dark:text-gray-300">
              {/* Customer and Purpose Info */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 bg-gray-50 dark:bg-gray-800/40 rounded-xl">
                <div>
                  <span className="block text-gray-400 font-semibold uppercase text-[10px]">Customer</span>
                  <span className="text-sm font-bold text-gray-900 dark:text-white">{billingDetails.dc.customerName}</span>
                </div>
                <div>
                  <span className="block text-gray-400 font-semibold uppercase text-[10px]">Delivery Challan</span>
                  <span className="text-sm font-bold text-gray-900 dark:text-white font-mono">{billingDetails.dc.dcNo}</span>
                </div>
                <div>
                  <span className="block text-gray-400 font-semibold uppercase text-[10px]">Purpose</span>
                  <span className={`inline-block mt-1 px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                    billingDetails.dc.dcPurpose === "Sales"
                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400"
                      : "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-400"
                  }`}>
                    {billingDetails.dc.dcPurpose || "Rental"}
                  </span>
                </div>
                <div>
                  <span className="block text-gray-400 font-semibold uppercase text-[10px]">DC Date</span>
                  <span className="text-sm font-bold text-gray-900 dark:text-white font-mono">{billingDetails.dc.dcDate}</span>
                </div>
              </div>

              {/* Rental Explanation Section */}
              {billingDetails.dc.dcPurpose === "Rental" && (
                <div className="space-y-3">
                  <h3 className="font-bold text-gray-900 dark:text-white border-l-2 border-indigo-500 pl-2">
                    Monthly Rental Fleet Composition & Tenure Verification
                  </h3>
                  <p className="text-gray-500 dark:text-gray-400 leading-relaxed">
                    This billing cycle consolidates all items currently on rent with this client. Below is a breakdown of <strong>previous active items</strong> still in their possession along with the <strong>new items</strong> from the current Delivery Challan, excluding returned assets for this month.
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Previous Active */}
                    <div className="border border-gray-100 dark:border-gray-800 rounded-xl p-4">
                      <span className="block font-bold text-gray-800 dark:text-gray-200 mb-2">Previous Active Assets on Rent ({billingDetails.previousActiveItems.length})</span>
                      {billingDetails.previousActiveItems.length === 0 ? (
                        <span className="text-gray-400 italic block py-2">No prior active assets tracked for this client.</span>
                      ) : (
                        <div className="max-h-36 overflow-y-auto space-y-1 divide-y divide-gray-100 dark:divide-gray-800">
                          {billingDetails.previousActiveItems.map((item, idx) => (
                            <div key={idx} className="py-1.5 flex justify-between">
                              <div>
                                <span className="font-semibold">{item.description}</span>
                                <span className="block text-[10px] text-gray-400 font-mono">Serial: {item.serialNumber}</span>
                                <span className="block text-[9px] text-indigo-500 font-medium">{item.periodText}</span>
                              </div>
                              <div className="text-right">
                                <span className="block font-bold text-gray-950 dark:text-white">₹{item.calculatedCharge.toLocaleString("en-IN")}</span>
                                <span className="block text-[9px] text-gray-400 font-mono">Base: ₹{item.rate}/mo</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Returned */}
                    <div className="border border-gray-100 dark:border-gray-800 rounded-xl p-4">
                      <span className="block font-bold text-gray-800 dark:text-gray-200 mb-2">Assets Returned ({billingDetails.returnedItems?.length || 0})</span>
                      {!billingDetails.returnedItems || billingDetails.returnedItems.length === 0 ? (
                        <span className="text-gray-400 italic block py-2">No returns recorded for this billing cycle.</span>
                      ) : (
                        <div className="max-h-36 overflow-y-auto space-y-1 divide-y divide-gray-100 dark:divide-gray-800">
                          {billingDetails.returnedItems.map((item: any, idx: number) => (
                            <div key={idx} className="py-1.5 flex justify-between text-amber-600 dark:text-amber-400">
                              <div>
                                <span className="font-semibold block text-gray-900 dark:text-white">{item.description}</span>
                                <span className="block text-[10px] text-gray-400 font-mono">Serial: {item.serialNumber}</span>
                                <span className="block text-[9px] font-medium">{item.periodText}</span>
                                {item.returnRdcNo && <span className="block text-[9px] text-gray-400 font-mono">Return DC: {item.returnRdcNo}</span>}
                              </div>
                              <div className="text-right">
                                <span className="block font-bold">₹{item.totalCharge.toLocaleString("en-IN")}</span>
                                <span className="block text-[9px] text-gray-400 uppercase font-bold tracking-wider">Returned</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Compiled Billing Items Table */}
              <div className="space-y-3">
                <h3 className="font-bold text-gray-900 dark:text-white border-l-2 border-indigo-500 pl-2">
                  Compiled Line Items to Bill
                </h3>
                <div className="border border-gray-100 dark:border-gray-800 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-gray-50 dark:bg-gray-800 text-gray-500 font-semibold border-b">
                        <th className="p-3 w-12">Sl No</th>
                        <th className="p-3">Description</th>
                        <th className="p-3">HSN/SAC</th>
                        <th className="p-3 text-right">Qty</th>
                        <th className="p-3">Unit</th>
                        <th className="p-3 text-right">Rate</th>
                        <th className="p-3 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-gray-700 dark:text-gray-300">
                      {billingDetails.finalBillingItems.map((item, idx) => (
                        <tr key={idx} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/40">
                          <td className="p-3">{idx + 1}</td>
                          <td className="p-3">
                            <span className="font-bold text-gray-900 dark:text-white block">{item.description}</span>
                            {item.serialNumbers && item.serialNumbers.length > 0 && (
                              <span className="block text-[10px] text-gray-400 font-mono mt-0.5">
                                Serials: {item.serialNumbers.join(", ")}
                              </span>
                            )}
                            {item.periodText && (
                              <span className="block text-[10px] text-indigo-500 font-semibold mt-0.5">
                                Period: {item.periodText}
                              </span>
                            )}
                            {item.breakdowns && item.breakdowns.length > 0 && (
                              <div className="mt-1.5 space-y-0.5 pl-2 border-l-2 border-indigo-100 dark:border-indigo-950 text-[9px] text-gray-500 dark:text-gray-400">
                                <span className="font-semibold text-gray-600 dark:text-gray-300 block">Calculation Breakdown:</span>
                                {item.breakdowns.map((b: any, bIdx: number) => (
                                  <div key={bIdx}>
                                    • {b.monthName}: {b.daysWithClient} days ({b.unbilledFrom} - {b.unbilledTo}) 
                                    {b.isWholeMonth ? " (Whole Month)" : ` (${b.daysWithClient}/${b.totalDaysInMonth} days)`} → <span className="font-semibold text-gray-800 dark:text-gray-200">₹{b.charge.toLocaleString("en-IN")}</span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </td>
                          <td className="p-3 font-mono">{item.hsnSac}</td>
                          <td className="p-3 text-right font-bold">{item.qty}</td>
                          <td className="p-3">{item.unit || "Nos"}</td>
                          <td className="p-3 text-right font-semibold">₹{(item.rate || 0).toLocaleString("en-IN")}</td>
                          <td className="p-3 text-right font-bold text-indigo-600 dark:text-indigo-400 font-mono">₹{((item.rate || 0) * item.qty).toLocaleString("en-IN")}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Taxation & Grand Total block */}
              <div className="flex justify-end">
                <div className="w-full sm:w-85 space-y-2 p-4 bg-gray-50 dark:bg-gray-800/20 rounded-xl border border-gray-100 dark:border-gray-800">
                  <div className="flex justify-between">
                    <span className="text-gray-400 font-semibold">Sub Total:</span>
                    <span className="font-bold text-gray-900 dark:text-white">₹{billingDetails.subTotal.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400 font-semibold">CGST (9%):</span>
                    <span className="font-bold text-gray-900 dark:text-white">₹{billingDetails.cgstAmount.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400 font-semibold">SGST (9%):</span>
                    <span className="font-bold text-gray-900 dark:text-white">₹{billingDetails.sgstAmount.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="border-t pt-2 flex justify-between text-sm">
                    <span className="text-gray-900 dark:text-white font-bold uppercase">Grand Total:</span>
                    <span className="font-extrabold text-indigo-600 dark:text-indigo-400">₹{billingDetails.grandTotal.toLocaleString("en-IN")}</span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end gap-3 border-t pt-4">
                <button
                  type="button"
                  onClick={() => setBillingDetails(null)}
                  className="px-4 py-2 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 text-gray-600 dark:text-gray-400 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmGenerateInvoice}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold shadow-lg transition"
                >
                  Confirm & Generate Invoice
                </button>
              </div>

            </div>

          </div>
        </div>
      )}

    </div>
  );
}
