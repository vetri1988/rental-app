/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum UserRole {
  ADMIN = "Admin",
  ACCOUNTS = "Accounts",
  SALES = "Sales",
  RENTAL = "Rental",
  SERVICE = "Service",
  STORE = "Store",
  READ_ONLY = "Read Only"
}

export interface User {
  id: string;
  username: string;
  password?: string;
  role: UserRole;
  fullName: string;
  email: string;
  phone: string;
  status: "Active" | "Inactive";
}

export interface CompanySettings {
  companyName: string;
  logoUrl?: string;
  gstin: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  bankName: string;
  accountName: string;
  accountNo: string;
  ifscCode: string;
  branch: string;
  invoiceFooter: string;
  termsAndConditions: string[];
  defaultTaxRate: number; // e.g. 18 for 18%
  invoicePrefix: string;
  quotationPrefix: string;
  rentalPrefix: string;
  dcPrefix: string;
  rdcPrefix: string;
  financialYear: string; // e.g. "2026-27"
  categories?: string[];
}

export interface Customer {
  id: string;
  customerCode: string;
  customerName: string;
  companyName: string;
  gstin: string;
  pan: string;
  address: string;
  shippingAddress: string;
  billingAddress: string;
  contactPerson: string;
  phone: string;
  email: string;
  paymentTerms: string;
  creditLimit: number;
  status: "Active" | "Inactive";
  remarks: string;
  documents: { name: string; url: string }[];
}

export interface Vendor {
  id: string;
  vendorName: string;
  companyName: string;
  gstin: string;
  pan: string;
  address: string;
  contactPerson: string;
  phone: string;
  email: string;
  paymentDetails: string;
  status: "Active" | "Inactive";
}

export enum AssetCategory {
  LAPTOP = "Laptop",
  DESKTOP = "Desktop",
  SERVER = "Server",
  WORKSTATION = "Workstation",
  PRINTER = "Printer",
  NETWORKING = "Networking",
  MONITOR = "Monitor",
  ACCESSORY = "Accessory"
}

export enum AssetStatus {
  AVAILABLE = "Available",
  RENTED = "Rented",
  SOLD = "Sold",
  REPAIR = "Repair",
  SCRAP = "Scrap",
  RESERVED = "Reserved",
  VENDOR_RETURN = "Returned to Vendor"
}

export interface Asset {
  id: string;
  assetId: string; // Auto-generated or custom code (e.g. SP-AST-1001)
  barcode: string;
  qrCode: string;
  category: AssetCategory;
  brand: string;
  model: string;
  serialNumber: string;
  biosSerialNumber: string;
  processor: string;
  ram: string;
  storage: string;
  graphics: string;
  operatingSystem: string;
  purchaseVendorId?: string;
  purchaseInvoice?: string;
  purchaseDate?: string;
  purchaseCost: number;
  sellingPrice: number;
  rentalPrice: number;
  currentLocation: string;
  condition: string;
  warrantyExpiry?: string;
  amcInfo?: string;
  status: AssetStatus;
  remarks: string;
  acquisitionType?: "Purchased" | "Rented by us";
}

export enum RentalStatus {
  DRAFT = "Draft",
  ACTIVE = "Active",
  EXTENDED = "Extended",
  COMPLETED = "Completed",
  CANCELLED = "Cancelled"
}

export interface RentalBookingItem {
  assetId: string;
  category: AssetCategory;
  brand: string;
  model: string;
  serialNumber: string;
  biosSerialNumber: string;
  configuration: string;
  rentalRate: number; // monthly rate
}

export interface RentalBooking {
  id: string;
  rentalNo: string; // Auto code (e.g. SPC-RNT/26-27/001)
  customerId: string;
  customerName: string;
  customerGst?: string;
  contactPerson?: string;
  startDate: string;
  endDate: string;
  extensionDate?: string;
  status: RentalStatus;
  items: RentalBookingItem[];
  securityDeposit: number;
  lateFeesRate: number;
  remarks: string;
  billingFrequency: "Monthly" | "One-Time";
  projectDetails: string;
}

export interface InvoiceItem {
  slNo: number;
  description: string;
  hsnSac: string;
  qty: number;
  unit: string; // e.g. "Nos", "Mtr"
  rate: number;
  amount: number;
  serialNumbers?: string[]; // Joined serials
}

export interface Invoice {
  id: string;
  invoiceNo: string; // SPC/26-27/040
  invoiceDate: string;
  customerId: string;
  customerName: string;
  billingAddress: string;
  shippingAddress: string;
  customerGst?: string;
  buyerPoNo?: string;
  buyerPoDate?: string;
  despatchedThrough?: string;
  destination?: string;
  projectDetails: string; // e.g. "Laptop Rental", "Material Supply"
  rentalDuration?: string; // e.g. "From 01-06-26 To 30-06-26" or "Minimum 1 Month"
  type: "Rental" | "Sales" | "Service";
  items: InvoiceItem[];
  taxableValue: number;
  cgstRate: number; // e.g. 9
  sgstRate: number; // e.g. 9
  igstRate: number; // e.g. 18 or 0
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  roundOff: number;
  grandTotal: number;
  amountInWords: string;
  status: "Paid" | "Unpaid" | "Partial";
  receivedAmount: number;
  followUpNotes?: string;
}

export interface QuotationItem {
  slNo: number;
  description: string;
  make: string; // e.g. "Logitech", "HP"
  qty: number;
  unit: string;
  rate: number;
  amount: number;
}

export interface Quotation {
  id: string;
  quotNo: string; // SPC-Q/26-27/042
  quotDate: string;
  customerId: string;
  customerName: string;
  billingAddress: string;
  shippingAddress: string;
  contactPerson?: string;
  despatchedThrough?: string;
  destination?: string;
  projectDetails: string; // e.g. "Material Supply", "HP Z2 Tower Rental"
  rentalDuration?: string; // e.g. "Minimum 1 Month"
  type: "Rental" | "Material";
  items: QuotationItem[];
  subTotal: number;
  taxRate: number; // e.g. 18
  taxAmount: number;
  grandTotal: number;
  terms: {
    tax?: string;
    payment?: string;
    transportation?: string;
    delivery?: string;
    validity?: string;
    software?: string;
    hardwares?: string;
    cancellation?: string;
    poName?: string;
    rentalDuration?: string;
  };
  status: "Pending" | "Approved" | "Expired" | "Revised";
  version: number;
}

export interface DeliveryChallanItem {
  slNo: number;
  description: string;
  hsnSac: string;
  qty: number;
  unit: string;
  rate?: number;
  remarks?: string;
  serialNumber?: string;
}

export interface DeliveryChallan {
  id: string;
  dcNo: string; // SPC-DC/26-27/009
  dcDate: string;
  customerId: string;
  customerName: string;
  billingAddress: string;
  shippingAddress: string;
  customerGst?: string;
  customerEmail?: string;
  customerPhone?: string;
  contactPerson?: string;
  buyerPoNo?: string;
  buyerPoDate?: string;
  despatchedThrough?: string;
  destination?: string;
  projectDetails: string;
  rentalDuration?: string;
  dcPurpose?: "Rental" | "Sales" | "Service" | "Vendor Return";
  billed?: boolean;
  invoiceNo?: string;
  items: DeliveryChallanItem[];
  serialNumbers: string[]; // Serial numbers of assets dispatched
}

export interface ReturnableDCItem {
  slNo: number;
  description: string;
  qty: number;
  unit: string;
  issuedQty: number;
  returnedQty: number;
  pendingQty: number;
  damageQty: number;
  missingQty: number;
  remarks: string;
  hsnSac?: string;
  rate?: number;
  serialNumber?: string;
}

export interface ReturnableDC {
  id: string;
  rdcNo: string; // SPC-RDC/26-27/006
  rdcDate: string;
  customerId: string;
  customerName: string;
  billingAddress: string;
  shippingAddress: string;
  contactPerson?: string;
  complaintThrough?: string; // e.g. "Phone."
  complaintDate?: string;
  receivedThrough?: string; // e.g. "BY HAND"
  destination?: string;
  projectDetails: string;
  items: ReturnableDCItem[];
  serialNumbers: string[]; // Serial numbers of returnable assets
  spComputerRemarks?: string;
  customerRemarks?: string;
  status: "Issued" | "Partially Returned" | "Fully Returned";
  buyerPoNo?: string;
  buyerPoDate?: string;
  dcPurpose?: "Rental" | "Sales" | "Service" | "Vendor Return";
  rentalDuration?: string;
  customerGst?: string;
  customerEmail?: string;
  customerPhone?: string;
}

export interface ReplacementDCItem {
  slNo: number;
  outwardDescription: string;
  outwardSerialNumber: string;
  inwardDescription: string;
  inwardSerialNumber: string;
  qty: number;
  unit: string;
  remarks?: string;
  hsnSac?: string;
  rate?: number;
  reasonForReplacement?: "Repair" | "Replace";
}

export interface ReplacementDC {
  id: string;
  mrdcNo: string; // SPC-MRDC/26-27/001
  mrdcDate: string;
  customerId: string;
  customerName: string;
  billingAddress: string;
  shippingAddress: string;
  contactPerson?: string;
  customerGst?: string;
  customerEmail?: string;
  customerPhone?: string;
  despatchedThrough?: string;
  destination?: string;
  projectDetails: string;
  items: ReplacementDCItem[];
  outwardSerialNumbers: string[];
  inwardSerialNumbers: string[];
  status: "Completed";
}

export interface ServiceComplaint {
  id: string;
  ticketNo: string; // SPC-SRV-1001
  customerId: string;
  customerName: string;
  contactPerson: string;
  phone: string;
  assetId: string;
  serialNumber: string;
  category: string;
  brand: string;
  model: string;
  complaintDate: string;
  complaintDescription: string;
  serviceEngineer: string;
  diagnosis?: string;
  partsChanged?: string;
  serviceCharges: number;
  status: "Registered" | "In Progress" | "Completed" | "Cancelled";
  completionDate?: string;
  warrantyStatus: "In Warranty" | "Out of Warranty" | "AMC";
}

export interface InventoryItem {
  id: string;
  name: string;
  sku: string;
  category: "Consumable" | "Accessory";
  qty: number;
  unit: string;
  minQty: number;
  lastUpdated: string;
}

export interface PurchaseOrder {
  id: string;
  poNo: string; // SPC-PO-1001
  poDate: string;
  vendorId: string;
  vendorName: string;
  items: { description: string; qty: number; rate: number; amount: number }[];
  grandTotal: number;
  status: "Draft" | "Sent" | "Received";
}

export interface DailyFollowUp {
  id: string;
  date: string;
  clientName: string;
  description: string;
  qty: number;
  nos: string;
  rate: number | string;
  amount: number | string;
  status: string;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  username: string;
  role: UserRole;
  action: string;
  details: string;
}

export interface DatabaseSchema {
  users: User[];
  settings: CompanySettings;
  customers: Customer[];
  vendors: Vendor[];
  assets: Asset[];
  rentals: RentalBooking[];
  invoices: Invoice[];
  quotations: Quotation[];
  dcs: DeliveryChallan[];
  rdcs: ReturnableDC[];
  replacements?: ReplacementDC[];
  complaints: ServiceComplaint[];
  inventory: InventoryItem[];
  purchaseOrders: PurchaseOrder[];
  logs: ActivityLog[];
  dailyFollowUps?: DailyFollowUp[];
}
