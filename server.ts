/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { 
  DatabaseSchema, 
  UserRole, 
  User, 
  CompanySettings, 
  Customer, 
  Vendor, 
  Asset, 
  AssetStatus, 
  AssetCategory,
  RentalBooking, 
  RentalStatus,
  Invoice, 
  Quotation, 
  DeliveryChallan, 
  ReturnableDC, 
  ServiceComplaint, 
  InventoryItem, 
  PurchaseOrder, 
  ActivityLog 
} from "./src/types";

const app = express();
const PORT = 3000;

app.use(express.json());

// Path to JSON DB
const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "db.json");
const BACKUP_DIR = path.join(DATA_DIR, "backups");

// Ensure directories exist
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(BACKUP_DIR)) {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
}

// Helper to calculate financial year based on document date
// Calculated from April 1st of current year to March 31st of next year
function getFinancialYearOfDate(dateStr: string): string {
  if (!dateStr) return "26-27";
  const parts = dateStr.split("-");
  const year = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10);
  if (isNaN(year) || isNaN(month)) return "26-27";
  const startYear = month >= 4 ? year : year - 1;
  const endYear = startYear + 1;
  return `${String(startYear).slice(-2)}-${String(endYear).slice(-2)}`;
}

// Default Seed Data
const DEFAULT_SETTINGS: CompanySettings = {
  companyName: "SP COMPUTER (SP Network)",
  gstin: "33ASTPD3758R1ZX",
  address: "No 56/57, First Floor, Shop No 2, 10th Street, Sowrastra Nagar, Choolaimedu, Chennai - 600094.",
  phone: "9841770681",
  email: "suresh@spcomputer.net",
  website: "www.spcomputer.net",
  bankName: "INDIAN OVERSEAS BANK",
  accountName: "SP COMPUTER",
  accountNo: "130802000010528",
  ifscCode: "IOBA0001308",
  branch: "CHOOLAIMEDU-CHENNAI(1308)",
  invoiceFooter: "#This is a system generated document, No signature required.",
  termsAndConditions: [
    "Goods once sold cannot be taken back or exchanged. Invoice once made cannot be modified or cancelled.",
    "Repairs / Replacement subject to manufacturer policy. Warranty void on product if mishandled / burnt / physically damaged.",
    "The entire responsibility of the products will be of your organization i.e. any Breakage / Theft / Burnt shall be charged extra at actual.",
    "In case of damage and burnt the amount will be informed after inspection of the product.",
    "Also the rental will be payable till the time of clearance of all repaired/lost payments."
  ],
  defaultTaxRate: 18,
  invoicePrefix: "SPC",
  quotationPrefix: "SPC-Q",
  rentalPrefix: "SPC-RNT",
  dcPrefix: "SPC-DC",
  rdcPrefix: "SPC-RDC",
  financialYear: "26-27",
  categories: ["Laptop", "Desktop", "Server", "Workstation", "Printer", "Networking", "Monitor", "Accessory"]
};

const DEFAULT_USERS: User[] = [
  {
    id: "usr-1",
    username: "admin",
    role: UserRole.ADMIN,
    fullName: "Suresh Kumar",
    email: "suresh@spcomputer.net",
    phone: "9841770681",
    status: "Active"
  },
  {
    id: "usr-2",
    username: "accounts",
    role: UserRole.ACCOUNTS,
    fullName: "Ramesh Sharma",
    email: "accounts@spcomputer.net",
    phone: "9812345670",
    status: "Active"
  },
  {
    id: "usr-3",
    username: "sales",
    role: UserRole.SALES,
    fullName: "Vijay Prasad",
    email: "sales@spcomputer.net",
    phone: "9812345671",
    status: "Active"
  },
  {
    id: "usr-4",
    username: "service",
    role: UserRole.SERVICE,
    fullName: "Anand Selvam",
    email: "service@spcomputer.net",
    phone: "9812345672",
    status: "Active"
  }
];

const DEFAULT_CUSTOMERS: Customer[] = [
  {
    id: "cust-1",
    customerCode: "SPC-CUST-101",
    customerName: "D4 Insight Pvt Ltd",
    companyName: "D4 Insight",
    gstin: "33D4INSIGHT123",
    pan: "ABCDE1234F",
    address: "RMZ Phase 2, Chennai",
    shippingAddress: "RMZ Phase 2, Chennai, Tamil Nadu",
    billingAddress: "RMZ Phase 2, Chennai, Tamil Nadu",
    contactPerson: "Mr. Mahendran",
    phone: "9123456780",
    email: "mahendran@d4insight.com",
    paymentTerms: "100% Advance along with PO",
    creditLimit: 500000,
    status: "Active",
    remarks: "Premium rental customer",
    documents: []
  },
  {
    id: "cust-2",
    customerCode: "SPC-CUST-102",
    customerName: "Hadron Infra Project Pvt Ltd",
    companyName: "Hadron Infra",
    gstin: "33HADRON45678",
    pan: "FGHIJ5678K",
    address: "Anna Nagar, Chennai",
    shippingAddress: "Anna Nagar, Chennai, Tamil Nadu",
    billingAddress: "Anna Nagar, Chennai, Tamil Nadu",
    contactPerson: "Mr. Vishnu",
    phone: "9123456781",
    email: "vishnu@hadroninfra.com",
    paymentTerms: "100% Advance from the date of invoice",
    creditLimit: 200000,
    status: "Active",
    remarks: "Regular laptop rentals and supply",
    documents: []
  }
];

const DEFAULT_ASSETS: Asset[] = [
  {
    id: "ast-1",
    assetId: "SPC-AST-0001",
    barcode: "SPC-B-0001",
    qrCode: "SPC-Q-0001",
    category: AssetCategory.LAPTOP,
    brand: "HP",
    model: "ProBook 440 G11",
    serialNumber: "1N45370LQ7",
    biosSerialNumber: "1N45370LQ7",
    processor: "Intel Core Ultra 5-125U",
    ram: "16GB DDR5 - 5600",
    storage: "512GB SSD",
    graphics: "Intel Integrated Graphics",
    operatingSystem: "Windows 11 Pro",
    purchaseVendorId: "vend-1",
    purchaseInvoice: "PO-49214",
    purchaseDate: "2025-06-25",
    purchaseCost: 45000,
    sellingPrice: 58000,
    rentalPrice: 3800,
    currentLocation: "Rented - Hadron Infra",
    condition: "Good",
    warrantyExpiry: "2026-06-25",
    amcInfo: "",
    status: AssetStatus.RENTED,
    remarks: "On rental at Hadron Infra Project",
    acquisitionType: "Purchased"
  },
  {
    id: "ast-2",
    assetId: "SPC-AST-0002",
    barcode: "SPC-B-0002",
    qrCode: "SPC-Q-0002",
    category: AssetCategory.LAPTOP,
    brand: "HP",
    model: "ProBook 440 G11",
    serialNumber: "1N45370LDC",
    biosSerialNumber: "1N45370LDC",
    processor: "Intel Core Ultra 5-125U",
    ram: "16GB DDR5",
    storage: "512GB SSD",
    graphics: "Intel Integrated",
    operatingSystem: "Windows 11 Pro",
    purchaseVendorId: "vend-1",
    purchaseCost: 45000,
    sellingPrice: 58000,
    rentalPrice: 3800,
    currentLocation: "Store - Chennai",
    condition: "Excellent",
    status: AssetStatus.AVAILABLE,
    remarks: "Ready for rental",
    acquisitionType: "Purchased"
  },
  {
    id: "ast-3",
    assetId: "SPC-AST-0003",
    barcode: "SPC-B-0003",
    qrCode: "SPC-Q-0003",
    category: AssetCategory.LAPTOP,
    brand: "HP",
    model: "EliteBook 840 G5",
    serialNumber: "5CG84547DQ",
    biosSerialNumber: "5CG84547DQ",
    processor: "Intel Core i7 8th Gen",
    ram: "8GB DDR4",
    storage: "256GB SSD",
    graphics: "Intel HD",
    operatingSystem: "Windows 11 Pro",
    purchaseVendorId: "vend-2",
    purchaseCost: 25000,
    sellingPrice: 32000,
    rentalPrice: 3000,
    currentLocation: "Rented - D4 Insight",
    condition: "Good",
    status: AssetStatus.RENTED,
    remarks: "On rental at D4 Insight",
    acquisitionType: "Rented by us"
  },
  {
    id: "ast-4",
    assetId: "SPC-AST-0004",
    barcode: "SPC-B-0004",
    qrCode: "SPC-Q-0004",
    category: AssetCategory.WORKSTATION,
    brand: "HP",
    model: "Z2 Tower G11",
    serialNumber: "5CG9208225",
    biosSerialNumber: "5CG9208225",
    processor: "Intel Core Ultra 9 (285K) / 3.70GHz",
    ram: "64GB DDR5 (32GB x 2)",
    storage: "1TB PCIe NVMe SSD",
    graphics: "NVIDIA GeForce RTX 5080 (16GB)",
    operatingSystem: "Windows 11 Pro",
    purchaseVendorId: "vend-1",
    purchaseCost: 150000,
    sellingPrice: 195000,
    rentalPrice: 12000,
    currentLocation: "Store - Repair Shop",
    condition: "Needs diagnosis",
    status: AssetStatus.REPAIR,
    remarks: "Reported blank screen",
    acquisitionType: "Purchased"
  },
  {
    id: "ast-5",
    assetId: "SPC-AST-0005",
    barcode: "SPC-B-0005",
    qrCode: "SPC-Q-0005",
    category: AssetCategory.LAPTOP,
    brand: "Dell",
    model: "Latitude 7440",
    serialNumber: "DELL83247Z",
    biosSerialNumber: "DELL83247Z",
    processor: "Intel Core i7 13th Gen",
    ram: "16GB DDR5",
    storage: "1TB SSD",
    graphics: "Intel Iris Xe",
    operatingSystem: "Windows 11 Pro",
    purchaseVendorId: "vend-2",
    purchaseCost: 0,
    sellingPrice: 0,
    rentalPrice: 4200,
    currentLocation: "Store - Chennai",
    condition: "Like New",
    status: AssetStatus.AVAILABLE,
    remarks: "Sub-leased/Rented from Hadron Systems, ready for hire",
    acquisitionType: "Rented by us"
  }
];

const DEFAULT_VENDORS: Vendor[] = [
  {
    id: "vend-1",
    vendorName: "TL Distributors",
    companyName: "TL Systems",
    gstin: "33TLDIST1234",
    pan: "TLPAN1234E",
    address: "Mount Road, Chennai",
    contactPerson: "Mr. Suresh TL",
    phone: "9841122334",
    email: "sureshtl@tldistributors.com",
    paymentDetails: "Bank Transfer, 30 Days Credit",
    status: "Active"
  },
  {
    id: "vend-2",
    vendorName: "Hadron Systems",
    companyName: "Hadron Dist",
    gstin: "33HADRON9988",
    pan: "HADP1234X",
    address: "T Nagar, Chennai",
    contactPerson: "Mr. Rajesh",
    phone: "9841122335",
    email: "rajesh@hadronsystems.com",
    paymentDetails: "Advance Payment",
    status: "Active"
  }
];

const DEFAULT_INVENTORIES: InventoryItem[] = [
  {
    id: "inv-1",
    name: "DDR5 16GB Laptop RAM",
    sku: "RAM-DDR5-16G",
    category: "Accessory",
    qty: 25,
    unit: "Nos",
    minQty: 5,
    lastUpdated: "2026-07-08"
  },
  {
    id: "inv-2",
    name: "Logitech USB Mouse B100",
    sku: "LOG-MSE-B100",
    category: "Consumable",
    qty: 50,
    unit: "Nos",
    minQty: 10,
    lastUpdated: "2026-07-08"
  }
];

const DEFAULT_DAILY_FOLLOW_UPS = [
  {
    id: "dfu-1",
    date: "2026-07-15",
    clientName: "Sathya SM Media",
    description: "Imac Studio _ Rental",
    qty: 1,
    nos: "Nos",
    rate: "",
    amount: "",
    status: ""
  },
  {
    id: "dfu-2",
    date: "",
    clientName: "Sathya SM Media",
    description: "Seconds Laptop Sales with Graphic Card",
    qty: 1,
    nos: "Nos",
    rate: "",
    amount: "",
    status: ""
  },
  {
    id: "dfu-3",
    date: "",
    clientName: "Raja Ravivarman",
    description: "Rental Laptop",
    qty: 1,
    nos: "Nos",
    rate: "",
    amount: "",
    status: ""
  }
];

const DEFAULT_DB: DatabaseSchema = {
  users: DEFAULT_USERS,
  settings: DEFAULT_SETTINGS,
  customers: DEFAULT_CUSTOMERS,
  vendors: DEFAULT_VENDORS,
  assets: DEFAULT_ASSETS,
  rentals: [],
  invoices: [],
  quotations: [],
  dcs: [],
  rdcs: [],
  replacements: [],
  complaints: [],
  inventory: DEFAULT_INVENTORIES,
  purchaseOrders: [],
  logs: [
    {
      id: "log-1",
      timestamp: new Date().toISOString(),
      username: "System",
      role: UserRole.ADMIN,
      action: "Database Initialized",
      details: "Default SP Network ERP system data seeded successfully"
    }
  ],
  dailyFollowUps: DEFAULT_DAILY_FOLLOW_UPS
};

// Seed sample actual transactions so dashboard works instantly
const seedSampleTransactions = (db: DatabaseSchema) => {
  // Add 1 sample rental booking
  const rnt1: RentalBooking = {
    id: "rnt-1",
    rentalNo: "SPC-RNT/26-27/001",
    customerId: "cust-2",
    customerName: "Hadron Infra Project Pvt Ltd",
    customerGst: "33HADRON45678",
    startDate: "2026-06-01",
    endDate: "2026-12-01",
    status: RentalStatus.ACTIVE,
    items: [
      {
        assetId: "ast-1",
        category: AssetCategory.LAPTOP,
        brand: "HP",
        model: "ProBook 440 G11",
        serialNumber: "1N45370LQ7",
        biosSerialNumber: "1N45370LQ7",
        configuration: "Core Ultra 5-125U / 16GB DDR5 / 512GB SSD",
        rentalRate: 3800
      }
    ],
    securityDeposit: 10000,
    lateFeesRate: 200,
    remarks: "Site delivery at RMZ Phase 2",
    billingFrequency: "Monthly",
    projectDetails: "Laptop Rental"
  };
  
  if (db.rentals.length === 0) {
    db.rentals.push(rnt1);
  }

  // Add sample Delivery Challan
  const dc1: DeliveryChallan = {
    id: "dc-1",
    dcNo: "SPC-DC/26-27/009",
    dcDate: "2026-05-30",
    customerId: "cust-1",
    customerName: "D4 Insight Pvt Ltd",
    billingAddress: "RMZ Phase 2, Chennai",
    shippingAddress: "RMZ Phase 2, Chennai",
    customerGst: "33D4INSIGHT123",
    customerPhone: "9123456780",
    customerEmail: "mahendran@d4insight.com",
    contactPerson: "Mr. Mahendran",
    buyerPoNo: "PO-1274",
    buyerPoDate: "2026-05-27",
    despatchedThrough: "BY HAND",
    destination: "CHENNAI",
    projectDetails: "Material Supply",
    rentalDuration: "Minimum 1 Month",
    items: [
      { slNo: 1, description: "HP ProBook 440 G11 Laptops", hsnSac: "84713010", qty: 5, unit: "Nos" },
      { slNo: 2, description: "Logitech Headset H340 USB", hsnSac: "85176990", qty: 10, unit: "Nos" }
    ],
    serialNumbers: ["1N45370LQ7", "1N45370LDC"]
  };

  if (db.dcs.length === 0) {
    db.dcs.push(dc1);
  }

  // Add sample Returnable Delivery Challan
  const rdc1: ReturnableDC = {
    id: "rdc-1",
    rdcNo: "SPC-RDC/26-27/006",
    rdcDate: "2026-07-06",
    customerId: "cust-2",
    customerName: "Hadron Infra Project Pvt Ltd",
    billingAddress: "Anna Nagar, Chennai",
    shippingAddress: "Anna Nagar, Chennai",
    contactPerson: "Mr. Vishnu",
    complaintThrough: "Phone.",
    complaintDate: "2026-07-05",
    receivedThrough: "BY HAND",
    destination: "CHENNAI",
    projectDetails: "Rental Workstation",
    items: [
      { slNo: 1, description: "HP Z2 Tower G11 Workstation", qty: 1, unit: "Nos", issuedQty: 1, returnedQty: 0, pendingQty: 1, damageQty: 0, missingQty: 0, remarks: "Returnable" }
    ],
    serialNumbers: ["5CG9208225"],
    status: "Issued"
  };

  if (db.rdcs.length === 0) {
    db.rdcs.push(rdc1);
  }

  // Add sample Tax Invoice
  const inv1: Invoice = {
    id: "inv-1",
    invoiceNo: "SPC/26-27/040",
    invoiceDate: "2026-06-29",
    customerId: "cust-1",
    customerName: "D4 Insight Pvt Ltd",
    billingAddress: "RMZ Phase 2, Chennai",
    shippingAddress: "RMZ Phase 2, Chennai",
    customerGst: "33D4INSIGHT123",
    buyerPoNo: "49214",
    buyerPoDate: "2026-06-25",
    despatchedThrough: "BY HAND & COURIER",
    destination: "CHENNAI",
    projectDetails: "Material Supply",
    rentalDuration: "Minimum 1 Month",
    type: "Sales",
    items: [
      {
        slNo: 1,
        description: "HP ProBook 440 G11 / U5-125U / 16GB DDR5 / 512GB SSD / Win 11 Pro 1 Year Warranty\nSl No: 1N45370LQ7 / 1N45370LDC",
        hsnSac: "84713010",
        qty: 5,
        unit: "Nos",
        rate: 100,
        amount: 500.00
      }
    ],
    taxableValue: 500.00,
    cgstRate: 9,
    sgstRate: 9,
    igstRate: 0,
    cgstAmount: 45.00,
    sgstAmount: 45.00,
    igstAmount: 0.00,
    roundOff: 0.00,
    grandTotal: 590.00,
    amountInWords: "Five Hundred Ninety Rupees Only.",
    status: "Unpaid",
    receivedAmount: 0
  };

  const inv2: Invoice = {
    id: "inv-2",
    invoiceNo: "SPC/26-27/054",
    invoiceDate: "2026-06-30",
    customerId: "cust-2",
    customerName: "Hadron Infra Project Pvt Ltd",
    billingAddress: "Anna Nagar, Chennai",
    shippingAddress: "Anna Nagar, Chennai",
    customerGst: "33HADRON45678",
    buyerPoNo: "",
    buyerPoDate: "",
    despatchedThrough: "BY HAND & COURIER",
    destination: "CHENNAI",
    projectDetails: "Laptop Rental",
    rentalDuration: "From 01-06-26 To 30-06-26",
    type: "Rental",
    items: [
      { slNo: 1, description: "HP EliteBook 840 G5 (Sl No: 5CG84547DQ)", hsnSac: "997315", qty: 1, unit: "Nos", rate: 3000, amount: 3000.00 },
      { slNo: 2, description: "HP ProBook 440 G10 (Sl No: 5CD450B55Z / 5CD450B54B)", hsnSac: "997315", qty: 4, unit: "Nos", rate: 4000, amount: 16000.00 },
      { slNo: 3, description: "HP ProBook 440 G8 (Sl No: 5CD238JW05) - From 05-07-26 To 31-07-26", hsnSac: "997315", qty: 1, unit: "Nos", rate: 3187.10, amount: 3187.10 },
      { slNo: 4, description: "HP Probook 440 G10 (Sl No: 5CD450B55Z) - Returned From 01-07-26 To 15-07-26", hsnSac: "997315", qty: 1, unit: "Nos", rate: 1935.48, amount: 1935.48 }
    ],
    taxableValue: 24122.58,
    cgstRate: 9,
    sgstRate: 9,
    igstRate: 0,
    cgstAmount: 2171.03,
    sgstAmount: 2171.03,
    igstAmount: 0.00,
    roundOff: 0.36,
    grandTotal: 28465.00,
    amountInWords: "Twenty Eight Thousand Four Hundred Sixty Five Rupees Only.",
    status: "Paid",
    receivedAmount: 28465.00
  };

  if (db.invoices.length === 0) {
    db.invoices.push(inv1, inv2);
  }

  // Add 1 sample quotation
  const qot1: Quotation = {
    id: "qot-1",
    quotNo: "SPC-Q/26-27/042",
    quotDate: "2026-06-27",
    customerId: "cust-2",
    customerName: "Hadron Infra Project Pvt Ltd",
    billingAddress: "Anna Nagar, Chennai",
    shippingAddress: "Anna Nagar, Chennai",
    contactPerson: "Mr. Vishnu",
    despatchedThrough: "BY HAND / COURIER",
    destination: "CHENNAI",
    projectDetails: "Material Supply",
    type: "Material",
    items: [
      { slNo: 1, description: "Logitech Headset H340 Stereo Wired Over Ear", make: "Logitech", qty: 10, unit: "Nos", rate: 2350, amount: 23500.00 }
    ],
    subTotal: 23500.00,
    taxRate: 18,
    taxAmount: 4230.00,
    grandTotal: 27730.00,
    terms: {
      tax: "Tax inclusive.",
      payment: "100 % Advance along with PO.",
      transportation: "Extra.",
      delivery: "3 Days from the date of receipt of clear Techno Commercial Purchase Order.",
      validity: "3 days from the date of the proposal.",
      cancellation: "No Cancellation once the order has been placed within minimum."
    },
    status: "Approved",
    version: 1
  };

  const qot2: Quotation = {
    id: "qot-2",
    quotNo: "SPC-Q/26-27/044",
    quotDate: "2026-07-06",
    customerId: "cust-1",
    customerName: "D4 Insight Pvt Ltd",
    billingAddress: "RMZ Phase 2, Chennai",
    shippingAddress: "RMZ Phase 2, Chennai",
    contactPerson: "Mr. Mahendran",
    despatchedThrough: "BY HAND / COURIER",
    destination: "CHENNAI",
    projectDetails: "HP Z2 Tower Rental",
    rentalDuration: "Minimum 1 Month",
    type: "Rental",
    items: [
      { slNo: 1, description: "HP Z2 Tower G11 Workstation Intel Core Ultra 9 64GB Ram / NVIDIA RTX 5080 (16GB)", make: "HP", qty: 1, unit: "Nos", rate: 100, amount: 100.00 }
    ],
    subTotal: 100.00,
    taxRate: 18,
    taxAmount: 18.00,
    grandTotal: 118.00,
    terms: {
      tax: "Tax additional applicable as per the saturation.",
      payment: "100 % Advance from the date of invoice.",
      delivery: "1 to 3 working days from the date of PO.",
      rentalDuration: "1 year minimum Locking period",
      software: "IT equipment’s will be supplied without any preloaded software and we are not responsible for any claim.",
      hardwares: "1. The entire responsibility of the products will be of your organization i.e. any Breakage / Theft / Burnt shall be charged extra at actual. 2. Incase of damage and burnt the amount will be inform after inspection of the product.",
      validity: "7 days from the date of the proposal.",
      cancellation: "No Cancellation once the order has been placed within minimum."
    },
    status: "Pending",
    version: 1
  };

  if (db.quotations.length === 0) {
    db.quotations.push(qot1, qot2);
  }

  // Add 1 Service Complaint
  const srv1: ServiceComplaint = {
    id: "srv-1",
    ticketNo: "SPC-SRV-1001",
    customerId: "cust-1",
    customerName: "D4 Insight Pvt Ltd",
    contactPerson: "Mr. Mahendran",
    phone: "9123456780",
    assetId: "ast-4",
    serialNumber: "5CG9208225",
    category: "Workstation",
    brand: "HP",
    model: "Z2 Tower G11",
    complaintDate: "2026-07-06",
    complaintDescription: "Workstation has no display, RAM error beep.",
    serviceEngineer: "Anand Selvam",
    status: "In Progress",
    warrantyStatus: "In Warranty",
    serviceCharges: 0
  };

  if (db.complaints.length === 0) {
    db.complaints.push(srv1);
  }
};

// Helper: Read DB
const readDB = (): DatabaseSchema => {
  if (!fs.existsSync(DB_FILE)) {
    // Write defaults with initial sample transactions
    const initialDb = JSON.parse(JSON.stringify(DEFAULT_DB)) as DatabaseSchema;
    seedSampleTransactions(initialDb);
    fs.writeFileSync(DB_FILE, JSON.stringify(initialDb, null, 2), "utf8");
    return initialDb;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, "utf8");
    const parsed = JSON.parse(raw) as DatabaseSchema;
    if (!parsed.replacements) {
      parsed.replacements = [];
    }
    if (!parsed.dailyFollowUps) {
      parsed.dailyFollowUps = JSON.parse(JSON.stringify(DEFAULT_DAILY_FOLLOW_UPS));
    }
    return parsed;
  } catch (err) {
    console.error("Error reading database. Resetting to defaults.", err);
    return JSON.parse(JSON.stringify(DEFAULT_DB)) as DatabaseSchema;
  }
};

// Helper: Save DB
const saveDB = (db: DatabaseSchema) => {
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf8");
};

// Log helper
const logAction = (username: string, role: UserRole, action: string, details: string) => {
  const db = readDB();
  const log: ActivityLog = {
    id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
    timestamp: new Date().toISOString(),
    username,
    role,
    action,
    details
  };
  db.logs.unshift(log);
  // Cap logs at 1000
  if (db.logs.length > 1000) db.logs.pop();
  saveDB(db);
};

// AUTH ROUTES
app.post("/api/auth/login", (req, res) => {
  const { username, password } = req.body;
  const db = readDB();
  const user = db.users.find(u => u.username.toLowerCase() === username.toLowerCase() && u.status === "Active");
  
  if (!user) {
    return res.status(401).json({ error: "Invalid username or inactive account" });
  }

  // Check custom user-defined password if configured
  if (user.password) {
    if (password !== user.password) {
      return res.status(401).json({ error: "Incorrect password" });
    }
  } else {
    // Fallbacks for default/legacy seeds
    if (user.username === "admin" && password !== "admin123" && password !== "securebase") {
      return res.status(401).json({ error: "Incorrect password" });
    } else if (user.username !== "admin" && password !== "password" && password !== user.username) {
      return res.status(401).json({ error: "Incorrect password" });
    }
  }

  logAction(user.fullName, user.role, "User Logged In", `Logged in successfully from web interface`);
  res.json({ token: `dummy-jwt-token-for-${user.id}`, user });
});

// SYSTEM SETTINGS
app.get("/api/settings", (req, res) => {
  const db = readDB();
  res.json(db.settings);
});

app.post("/api/settings", (req, res) => {
  const { settings, password } = req.body;
  if (password !== "securebase") {
    return res.status(403).json({ error: "Incorrect settings password. Access denied." });
  }

  const db = readDB();
  db.settings = { ...db.settings, ...settings };
  saveDB(db);
  logAction("Admin", UserRole.ADMIN, "Settings Updated", "Company settings, default tax, prefixes updated");
  res.json(db.settings);
});

// MASTER DATA: USERS
app.get("/api/users", (req, res) => {
  const db = readDB();
  res.json(db.users);
});

app.post("/api/users", (req, res) => {
  const db = readDB();
  const newUser = req.body;
  newUser.id = `usr-${Date.now()}`;
  db.users.push(newUser);
  saveDB(db);
  logAction("Admin", UserRole.ADMIN, "User Created", `Created user ${newUser.fullName} (${newUser.role})`);
  res.json(newUser);
});

// MASTER DATA: CUSTOMERS
app.get("/api/customers", (req, res) => {
  const db = readDB();
  res.json(db.customers);
});

app.post("/api/customers", (req, res) => {
  const db = readDB();
  const cust = req.body;
  cust.id = `cust-${Date.now()}`;
  
  // Auto Customer Code
  const count = db.customers.length + 1;
  cust.customerCode = `SPC-CUST-${100 + count}`;
  
  db.customers.push(cust);
  saveDB(db);
  logAction("Admin", UserRole.ADMIN, "Customer Created", `Created customer: ${cust.customerName}`);
  res.json(cust);
});

app.put("/api/customers/:id", (req, res) => {
  const db = readDB();
  const index = db.customers.findIndex(c => c.id === req.params.id);
  if (index !== -1) {
    db.customers[index] = { ...db.customers[index], ...req.body };
    saveDB(db);
    logAction("Admin", UserRole.ADMIN, "Customer Updated", `Updated customer: ${db.customers[index].customerName}`);
    res.json(db.customers[index]);
  } else {
    res.status(404).json({ error: "Customer not found" });
  }
});

// MASTER DATA: VENDORS
app.get("/api/vendors", (req, res) => {
  const db = readDB();
  res.json(db.vendors);
});

app.post("/api/vendors", (req, res) => {
  const db = readDB();
  const vend = req.body;
  vend.id = `vend-${Date.now()}`;
  db.vendors.push(vend);
  saveDB(db);
  logAction("Admin", UserRole.ADMIN, "Vendor Created", `Created vendor: ${vend.vendorName}`);
  res.json(vend);
});

// HEART OF APPLICATION: ASSET LIFECYCLE
app.get("/api/assets", (req, res) => {
  const db = readDB();
  res.json(db.assets);
});

app.post("/api/assets/bulk", (req, res) => {
  const db = readDB();
  const assets = req.body;
  if (!Array.isArray(assets)) {
    return res.status(400).json({ error: "Payload must be an array of assets" });
  }

  const imported: any[] = [];
  assets.forEach((ast, i) => {
    const timestamp = Date.now() + i;
    ast.id = `ast-${timestamp}`;
    
    const count = db.assets.length + 1;
    ast.assetId = ast.assetId || `SPC-AST-${String(count).padStart(4, "0")}`;
    ast.barcode = ast.barcode || `SPC-B-${String(count).padStart(4, "0")}`;
    ast.qrCode = ast.qrCode || `SPC-Q-${String(count).padStart(4, "0")}`;
    ast.status = ast.status || AssetStatus.AVAILABLE;
    
    db.assets.push(ast);
    imported.push(ast);
  });

  saveDB(db);
  logAction("Admin", UserRole.ADMIN, "Bulk Assets Imported", `Imported ${imported.length} assets via Excel/CSV`);
  res.json({ success: true, importedCount: imported.length });
});

app.post("/api/assets/bulk-rented", (req, res) => {
  const db = readDB();
  const rows = req.body;
  if (!Array.isArray(rows)) {
    return res.status(400).json({ error: "Payload must be an array of rented assets" });
  }

  // 1. Filter out duplicates within the uploaded payload itself using Serial / Bios Serial
  const seenSerials = new Set<string>();
  const uniqueRows: any[] = [];
  
  rows.forEach(row => {
    const serial = String(row.serialNumber || "").trim().toLowerCase();
    const biosSerial = String(row.biosSerialNumber || "").trim().toLowerCase();
    
    // We must have at least one valid identifier
    if (!serial && !biosSerial) return; // Skip invalid entries
    
    // If we've seen either serial or biosSerial, neglect/skip this duplicate entry
    if ((serial && seenSerials.has(serial)) || (biosSerial && seenSerials.has(biosSerial))) {
      return; // Neglect the duplicate
    }
    
    if (serial) seenSerials.add(serial);
    if (biosSerial) seenSerials.add(biosSerial);
    uniqueRows.push(row);
  });

  const importedCount = uniqueRows.length;
  
  // 2. Process each unique row and do automatic changes in interlinked modules
  uniqueRows.forEach((row, index) => {
    const serial = String(row.serialNumber || "").trim();
    const biosSerial = String(row.biosSerialNumber || "").trim() || serial;
    const clientName = String(row.clientName || "On Rent").trim();
    const location = String(row.locationDetails || "Client Site").trim();
    const dateStr = String(row.date || new Date().toISOString().split("T")[0]).trim();
    const docNo = String(row.docNo || "SYSTEM-IMPORT").trim();
    const brand = String(row.brand || "DELL").trim();
    const model = String(row.model || "Laptop").trim();
    const category = row.category || AssetCategory.LAPTOP;
    const ram = String(row.ram || "16 GB").trim();
    const processor = String(row.processor || "Intel Core i5").trim();
    const storage = String(row.storage || "512 GB SSD").trim();
    const purchaseCost = Number(row.purchaseCost) || 0;
    const rentalPrice = Number(row.rentalPrice) || 2000;
    const purchaseFrom = String(row.purchaseFrom || "TL").trim();

    // Find if vendor exists, or map it
    let purchaseVendorId = "";
    if (purchaseFrom) {
      const vendor = db.vendors.find(v => 
        (v.vendorName && v.vendorName.toLowerCase() === purchaseFrom.toLowerCase()) || 
        (v.companyName && v.companyName.toLowerCase() === purchaseFrom.toLowerCase())
      );
      if (vendor) {
        purchaseVendorId = vendor.id;
      }
    }

    // Check if the asset already exists in db.assets
    let asset = db.assets.find(a => 
      (serial && a.serialNumber?.toLowerCase() === serial.toLowerCase()) || 
      (biosSerial && a.biosSerialNumber?.toLowerCase() === biosSerial.toLowerCase())
    );

    if (asset) {
      // Update existing asset
      asset.status = AssetStatus.RENTED;
      asset.currentLocation = `Rented - ${clientName}`;
      asset.brand = asset.brand || brand;
      asset.model = asset.model || model;
      asset.category = asset.category || category;
      asset.ram = asset.ram || ram;
      asset.processor = asset.processor || processor;
      asset.storage = asset.storage || storage;
      asset.purchaseCost = asset.purchaseCost || purchaseCost;
      asset.rentalPrice = asset.rentalPrice || rentalPrice;
      if (purchaseVendorId) {
        asset.purchaseVendorId = asset.purchaseVendorId || purchaseVendorId;
      }
    } else {
      // Create new asset
      const count = db.assets.length + 1;
      asset = {
        id: `ast-${Date.now()}-${index}`,
        assetId: `SPC-AST-${String(count).padStart(4, "0")}`,
        barcode: `SPC-B-${String(count).padStart(4, "0")}`,
        qrCode: `SPC-Q-${String(count).padStart(4, "0")}`,
        category,
        brand,
        model,
        serialNumber: serial,
        biosSerialNumber: biosSerial,
        processor,
        ram,
        storage,
        graphics: "Integrated",
        operatingSystem: "Windows 11 Pro",
        purchaseVendorId,
        purchaseDate: dateStr,
        purchaseCost,
        sellingPrice: Math.round(purchaseCost * 1.25),
        rentalPrice,
        currentLocation: `Rented - ${clientName}`,
        condition: "Good",
        status: AssetStatus.RENTED,
        remarks: "Bulk Rented Import",
        acquisitionType: "Purchased"
      };
      db.assets.push(asset);
    }

    // Now, let's link/update Delivery Challans (dcs)
    let dc = db.dcs.find(d => d.dcNo?.toLowerCase() === docNo.toLowerCase());
    if (dc) {
      // Add serial number to DC if not present
      if (!dc.serialNumbers) dc.serialNumbers = [];
      const lowerSerials = dc.serialNumbers.map(s => s.toLowerCase());
      if (serial && !lowerSerials.includes(serial.toLowerCase())) {
        dc.serialNumbers.push(serial);
      }
      // Add item to DC items
      if (!dc.items) dc.items = [];
      const itemExists = dc.items.some(item => 
        item.serialNumber?.toLowerCase() === serial.toLowerCase() || 
        item.description?.toLowerCase().includes(model.toLowerCase())
      );
      if (!itemExists) {
        dc.items.push({
          slNo: dc.items.length + 1,
          description: `${brand} ${model} (${processor} / ${ram} / ${storage})`,
          hsnSac: "8471",
          qty: 1,
          unit: "Nos",
          rate: rentalPrice,
          serialNumber: serial,
          remarks: "Added via Bulk Rented Import"
        });
      }
    } else {
      // Create new DC
      // Auto resolve or find customer
      let customerId = "";
      const customer = db.customers.find(c => c.customerName?.toLowerCase() === clientName.toLowerCase());
      if (customer) {
        customerId = customer.id;
      } else {
        customerId = db.customers[0]?.id || "cust-1";
      }

      dc = {
        id: `dc-${Date.now()}-${index}`,
        dcNo: docNo !== "SYSTEM-IMPORT" ? docNo : `SPC-DC-IMP-${Date.now()}-${index}`,
        dcDate: dateStr,
        customerId,
        customerName: clientName,
        billingAddress: location,
        shippingAddress: location,
        projectDetails: "Bulk imported rentals",
        dcPurpose: "Rental",
        serialNumbers: [serial],
        items: [
          {
            slNo: 1,
            description: `${brand} ${model} (${processor} / ${ram} / ${storage})`,
            hsnSac: "8471",
            qty: 1,
            unit: "Nos",
            rate: rentalPrice,
            serialNumber: serial,
            remarks: "Bulk imported rentals"
          }
        ]
      };
      db.dcs.push(dc);
    }
  });

  saveDB(db);
  logAction("Admin", UserRole.ADMIN, "Bulk Rented Assets Imported", `Imported ${importedCount} rented assets, auto-linked to inventory and DCs.`);
  res.json({ success: true, importedCount });
});

app.post("/api/assets/bulk-returned", (req, res) => {
  const db = readDB();
  const rows = req.body;
  if (!Array.isArray(rows)) {
    return res.status(400).json({ error: "Payload must be an array of return assets" });
  }

  // 1. Filter out duplicates within the uploaded payload itself using Serial / Bios Serial
  const seenSerials = new Set<string>();
  const uniqueRows: any[] = [];
  
  rows.forEach(row => {
    const serial = String(row.serialNumber || "").trim().toLowerCase();
    const biosSerial = String(row.biosSerialNumber || "").trim().toLowerCase();
    
    // We must have at least one valid identifier
    if (!serial && !biosSerial) return;
    
    if ((serial && seenSerials.has(serial)) || (biosSerial && seenSerials.has(biosSerial))) {
      return; // Neglect the duplicate
    }
    
    if (serial) seenSerials.add(serial);
    if (biosSerial) seenSerials.add(biosSerial);
    uniqueRows.push(row);
  });

  const importedCount = uniqueRows.length;
  
  // 2. Process each unique row and do automatic changes in interlinked modules
  uniqueRows.forEach((row, index) => {
    const serial = String(row.serialNumber || "").trim();
    const biosSerial = String(row.biosSerialNumber || "").trim() || serial;
    const clientName = String(row.clientName || "Returned Client").trim();
    const receivedThrough = String(row.locationDetails || "Store - Chennai").trim();
    const dateStr = String(row.date || new Date().toISOString().split("T")[0]).trim();
    const docNo = String(row.docNo || "SYSTEM-RETURN-IMPORT").trim();
    const brand = String(row.brand || "DELL").trim();
    const model = String(row.model || "Laptop").trim();
    const category = row.category || AssetCategory.LAPTOP;
    const ram = String(row.ram || "16 GB").trim();
    const processor = String(row.processor || "Intel Core i5").trim();
    const storage = String(row.storage || "512 GB SSD").trim();
    const purchaseCost = Number(row.purchaseCost) || 0;
    const rentalPrice = Number(row.rentalPrice) || 2000;
    const purchaseFrom = String(row.purchaseFrom || "TL").trim();

    // Check if the asset already exists in db.assets
    let asset = db.assets.find(a => 
      (serial && a.serialNumber?.toLowerCase() === serial.toLowerCase()) || 
      (biosSerial && a.biosSerialNumber?.toLowerCase() === biosSerial.toLowerCase())
    );

    if (asset) {
      // Update existing asset to AVAILABLE and store location
      asset.status = AssetStatus.AVAILABLE;
      asset.currentLocation = "Store - Chennai";
      asset.brand = asset.brand || brand;
      asset.model = asset.model || model;
      asset.category = asset.category || category;
      asset.ram = asset.ram || ram;
      asset.processor = asset.processor || processor;
      asset.storage = asset.storage || storage;
    } else {
      // Create new asset as AVAILABLE (since it's now in the store)
      const count = db.assets.length + 1;
      asset = {
        id: `ast-${Date.now()}-${index}`,
        assetId: `SPC-AST-${String(count).padStart(4, "0")}`,
        barcode: `SPC-B-${String(count).padStart(4, "0")}`,
        qrCode: `SPC-Q-${String(count).padStart(4, "0")}`,
        category,
        brand,
        model,
        serialNumber: serial,
        biosSerialNumber: biosSerial,
        processor,
        ram,
        storage,
        graphics: "Integrated",
        operatingSystem: "Windows 11 Pro",
        purchaseVendorId: "",
        purchaseDate: dateStr,
        purchaseCost,
        sellingPrice: Math.round(purchaseCost * 1.25),
        rentalPrice,
        currentLocation: "Store - Chennai",
        condition: "Good",
        status: AssetStatus.AVAILABLE,
        remarks: "Created via Bulk Return Import",
        acquisitionType: "Purchased"
      };
      db.assets.push(asset);
    }

    // Now, let's link/update Returnable DCs (rdcs)
    let rdc = db.rdcs.find(r => r.rdcNo?.toLowerCase() === docNo.toLowerCase());
    if (rdc) {
      // Add serial number to RDC if not present
      if (!rdc.serialNumbers) rdc.serialNumbers = [];
      const lowerSerials = rdc.serialNumbers.map(s => s.toLowerCase());
      if (serial && !lowerSerials.includes(serial.toLowerCase())) {
        rdc.serialNumbers.push(serial);
      }
      
      // Update status to Fully Returned since we just imported the return detail
      rdc.status = "Fully Returned";

      // Add item to items list
      if (!rdc.items) rdc.items = [];
      const itemExists = rdc.items.some(item => 
        item.serialNumber?.toLowerCase() === serial.toLowerCase() || 
        item.description?.toLowerCase().includes(model.toLowerCase())
      );
      if (!itemExists) {
        rdc.items.push({
          slNo: rdc.items.length + 1,
          description: `${brand} ${model} (${processor} / ${ram} / ${storage})`,
          qty: 1,
          unit: "Nos",
          issuedQty: 1,
          returnedQty: 1,
          pendingQty: 0,
          damageQty: 0,
          missingQty: 0,
          remarks: "Returned via Bulk Import",
          serialNumber: serial
        });
      }
    } else {
      // Create new Returnable DC
      let customerId = "";
      const customer = db.customers.find(c => c.customerName?.toLowerCase() === clientName.toLowerCase());
      if (customer) {
        customerId = customer.id;
      } else {
        customerId = db.customers[0]?.id || "cust-1";
      }

      rdc = {
        id: `rdc-${Date.now()}-${index}`,
        rdcNo: docNo !== "SYSTEM-RETURN-IMPORT" ? docNo : `SPC-RDC-IMP-${Date.now()}-${index}`,
        rdcDate: dateStr,
        customerId,
        customerName: clientName,
        billingAddress: "Store - Chennai",
        shippingAddress: "Store - Chennai",
        projectDetails: "Bulk imported returns",
        receivedThrough,
        status: "Fully Returned",
        serialNumbers: [serial],
        items: [
          {
            slNo: 1,
            description: `${brand} ${model} (${processor} / ${ram} / ${storage})`,
            qty: 1,
            unit: "Nos",
            issuedQty: 1,
            returnedQty: 1,
            pendingQty: 0,
            damageQty: 0,
            missingQty: 0,
            remarks: "Returned via Bulk Import",
            serialNumber: serial
          }
        ]
      };
      db.rdcs.push(rdc);
    }
  });

  saveDB(db);
  logAction("Admin", UserRole.ADMIN, "Bulk Return Assets Imported", `Imported ${importedCount} returned assets, auto-released from client site and marked Available.`);
  res.json({ success: true, importedCount });
});

app.post("/api/assets", (req, res) => {
  const db = readDB();
  const ast = req.body;
  ast.id = `ast-${Date.now()}`;
  
  // Auto Asset Code / Barcodes / QR
  const count = db.assets.length + 1;
  ast.assetId = ast.assetId || `SPC-AST-${String(count).padStart(4, "0")}`;
  ast.barcode = ast.barcode || `SPC-B-${String(count).padStart(4, "0")}`;
  ast.qrCode = ast.qrCode || `SPC-Q-${String(count).padStart(4, "0")}`;
  ast.status = ast.status || AssetStatus.AVAILABLE;
  
  db.assets.push(ast);
  saveDB(db);
  logAction("Admin", UserRole.ADMIN, "Asset Registered", `Registered Asset ${ast.assetId} - ${ast.brand} ${ast.model}`);
  res.json(ast);
});

app.put("/api/assets/:id", (req, res) => {
  const db = readDB();
  const index = db.assets.findIndex(a => a.id === req.params.id);
  if (index !== -1) {
    const oldStatus = db.assets[index].status;
    db.assets[index] = { ...db.assets[index], ...req.body };
    saveDB(db);
    if (oldStatus !== db.assets[index].status) {
      logAction("Store", UserRole.STORE, "Asset Status Modified", `Asset ${db.assets[index].assetId} transitioned from ${oldStatus} to ${db.assets[index].status}`);
    } else {
      logAction("Store", UserRole.STORE, "Asset Updated", `Updated specification/details of ${db.assets[index].assetId}`);
    }
    res.json(db.assets[index]);
  } else {
    res.status(404).json({ error: "Asset not found" });
  }
});

app.delete("/api/assets/:id", (req, res) => {
  const db = readDB();
  const index = db.assets.findIndex(a => a.id === req.params.id);
  if (index !== -1) {
    const asset = db.assets[index];
    db.assets.splice(index, 1);
    saveDB(db);
    logAction("Admin", UserRole.ADMIN, "Asset Deleted", `Removed asset ${asset.assetId} (${asset.brand} ${asset.model})`);
    res.json({ success: true });
  } else {
    res.status(404).json({ error: "Asset not found" });
  }
});

// RENTAL MANAGEMENT
app.get("/api/rentals", (req, res) => {
  const db = readDB();
  res.json(db.rentals);
});

app.post("/api/rentals", (req, res) => {
  const db = readDB();
  const rental = req.body;
  rental.id = `rnt-${Date.now()}`;
  
  // Format Numbering based on calculated financial year of the rental start date
  const rentalDate = rental.startDate || new Date().toISOString().split("T")[0];
  const fy = getFinancialYearOfDate(rentalDate);
  const count = db.rentals.filter(r => {
    const rDate = r.startDate || new Date().toISOString().split("T")[0];
    return getFinancialYearOfDate(rDate) === fy;
  }).length + 1;
  const prefix = db.settings.rentalPrefix || "SPC-RNT";
  rental.rentalNo = `${prefix}/${fy}/${String(count).padStart(3, "0")}`;
  rental.status = RentalStatus.ACTIVE;

  db.rentals.push(rental);

  // Reserve items and transition Asset status to RENTED
  rental.items.forEach((item: any) => {
    const ast = db.assets.find(a => a.id === item.assetId || a.assetId === item.assetId);
    if (ast) {
      ast.status = AssetStatus.RENTED;
      ast.currentLocation = `Rented - ${rental.customerName}`;
    }
  });

  saveDB(db);
  logAction("Rental", UserRole.RENTAL, "Rental Booking Generated", `Created Agreement ${rental.rentalNo} for ${rental.customerName} reserving ${rental.items.length} machine(s)`);
  res.json(rental);
});

app.put("/api/rentals/:id", (req, res) => {
  const db = readDB();
  const index = db.rentals.findIndex(r => r.id === req.params.id);
  if (index !== -1) {
    const oldStatus = db.rentals[index].status;
    const updated = { ...db.rentals[index], ...req.body };
    
    // If completed/cancelled, free assets
    if (updated.status === RentalStatus.COMPLETED || updated.status === RentalStatus.CANCELLED) {
      updated.items.forEach((item: any) => {
        const ast = db.assets.find(a => a.id === item.assetId || a.assetId === item.assetId);
        if (ast) {
          ast.status = AssetStatus.AVAILABLE;
          ast.currentLocation = "Store - Chennai";
        }
      });
    }

    db.rentals[index] = updated;
    saveDB(db);
    logAction("Rental", UserRole.RENTAL, "Rental Updated", `Updated Agreement ${updated.rentalNo} (Status: ${updated.status})`);
    res.json(updated);
  } else {
    res.status(404).json({ error: "Rental not found" });
  }
});

// QUOTATION MODULE
app.get("/api/quotations", (req, res) => {
  const db = readDB();
  res.json(db.quotations);
});

app.post("/api/quotations", (req, res) => {
  const db = readDB();
  const quot = req.body;
  quot.id = `qot-${Date.now()}`;
  
  // Custom Numbering based on calculated financial year of the quotation date
  const qDate = quot.quotDate || new Date().toISOString().split("T")[0];
  const fy = getFinancialYearOfDate(qDate);
  const count = db.quotations.filter(q => {
    const qDateVal = q.quotDate || new Date().toISOString().split("T")[0];
    return getFinancialYearOfDate(qDateVal) === fy;
  }).length + 1;
  const prefix = db.settings.quotationPrefix || "SPC-Q";
  quot.quotNo = `${prefix}/${fy}/${String(count).padStart(3, "0")}`;
  quot.version = 1;
  quot.status = "Pending";

  db.quotations.push(quot);
  saveDB(db);
  logAction("Sales", UserRole.SALES, "Quotation Generated", `Issued quote ${quot.quotNo} to ${quot.customerName}`);
  res.json(quot);
});

app.put("/api/quotations/:id", (req, res) => {
  const db = readDB();
  const index = db.quotations.findIndex(q => q.id === req.params.id);
  if (index !== -1) {
    const updated = { ...db.quotations[index], ...req.body };
    db.quotations[index] = updated;
    saveDB(db);
    logAction("Sales", UserRole.SALES, "Quotation Revised", `Revised Quote ${updated.quotNo} status to ${updated.status}`);
    res.json(updated);
  } else {
    res.status(404).json({ error: "Quotation not found" });
  }
});

// TAX INVOICES (Rental / Sales / Service)
app.get("/api/invoices", (req, res) => {
  const db = readDB();
  res.json(db.invoices);
});

app.post("/api/invoices", (req, res) => {
  const db = readDB();
  const inv = req.body;
  inv.id = `inv-${Date.now()}`;
  
  // Format numbering based on calculated financial year of the invoice date
  const invDate = inv.invoiceDate || new Date().toISOString().split("T")[0];
  const fy = getFinancialYearOfDate(invDate);
  const count = db.invoices.filter(i => {
    const iDate = i.invoiceDate || new Date().toISOString().split("T")[0];
    return getFinancialYearOfDate(iDate) === fy;
  }).length + 1;
  const prefix = db.settings.invoicePrefix || "SPC";
  inv.invoiceNo = `${prefix}/${fy}/${String(count).padStart(3, "0")}`;
  inv.receivedAmount = inv.receivedAmount || 0;

  db.invoices.push(inv);
  saveDB(db);
  logAction("Accounts", UserRole.ACCOUNTS, "Invoice Generated", `Generated tax invoice ${inv.invoiceNo} for ${inv.customerName} - Grand Total Rs. ${inv.grandTotal}`);
  res.json(inv);
});

app.put("/api/invoices/:id", (req, res) => {
  const db = readDB();
  const index = db.invoices.findIndex(i => i.id === req.params.id);
  if (index !== -1) {
    db.invoices[index] = { ...db.invoices[index], ...req.body };
    saveDB(db);
    logAction("Accounts", UserRole.ACCOUNTS, "Invoice Updated", `Updated Invoice ${db.invoices[index].invoiceNo}`);
    res.json(db.invoices[index]);
  } else {
    res.status(404).json({ error: "Invoice not found" });
  }
});

// DELIVERY CHALLAN MODULE (DC)
app.get("/api/dcs", (req, res) => {
  const db = readDB();
  res.json(db.dcs);
});

app.post("/api/dcs", (req, res) => {
  const db = readDB();
  const dc = req.body;
  dc.id = `dc-${Date.now()}`;
  
  // Format numbering based on calculated financial year of the Delivery Challan date
  const dcDate = dc.dcDate || new Date().toISOString().split("T")[0];
  const fy = getFinancialYearOfDate(dcDate);
  const count = db.dcs.filter(d => {
    const dDate = d.dcDate || new Date().toISOString().split("T")[0];
    return getFinancialYearOfDate(dDate) === fy;
  }).length + 1;
  const prefix = db.settings.dcPrefix || "SPC-DC";
  dc.dcNo = `${prefix}/${fy}/${String(count).padStart(3, "0")}`;

  // Update asset status for dispatched items
  const serialsToUpdate = new Set<string>();
  if (dc.items && Array.isArray(dc.items)) {
    dc.items.forEach((item: any) => {
      if (item.serialNumber) {
        serialsToUpdate.add(item.serialNumber);
      }
    });
  }
  if (dc.serialNumbers && Array.isArray(dc.serialNumbers)) {
    dc.serialNumbers.forEach((sn: string) => {
      if (sn) {
        serialsToUpdate.add(sn);
      }
    });
  }

  serialsToUpdate.forEach(sn => {
    const assetIndex = db.assets.findIndex(a => a.serialNumber === sn);
    if (assetIndex !== -1) {
      let newStatus = AssetStatus.RENTED;
      let newLoc = `Rented - ${dc.customerName || "Customer"}`;
      
      if (dc.dcPurpose === "Sales") {
        newStatus = AssetStatus.SOLD;
        newLoc = `Sold - ${dc.customerName || "Customer"}`;
      } else if (dc.dcPurpose === "Service") {
        newStatus = AssetStatus.REPAIR;
        newLoc = `Service - ${dc.customerName || "Customer"}`;
      } else if (dc.dcPurpose === "Vendor Return") {
        newStatus = AssetStatus.VENDOR_RETURN;
        newLoc = `Vendor Return - ${dc.customerName || "Customer"}`;
      }
      
      db.assets[assetIndex].status = newStatus;
      db.assets[assetIndex].currentLocation = newLoc;
      logAction("Store", UserRole.STORE, "Asset Dispatched", `Asset ${db.assets[assetIndex].assetId} (${sn}) status set to ${newStatus} via DC ${dc.dcNo}`);
    }
  });

  db.dcs.push(dc);
  saveDB(db);
  logAction("Store", UserRole.STORE, "Delivery Challan Generated", `Dispatched DC ${dc.dcNo} to ${dc.customerName}`);
  res.json(dc);
});

app.put("/api/dcs/:id", (req, res) => {
  const db = readDB();
  const { id } = req.params;
  const updates = req.body;
  const index = db.dcs.findIndex(d => d.id === id);
  if (index !== -1) {
    db.dcs[index] = { ...db.dcs[index], ...updates };
    saveDB(db);
    logAction("Store", UserRole.STORE, "Delivery Challan Updated", `Updated DC ${db.dcs[index].dcNo}`);
    res.json(db.dcs[index]);
  } else {
    res.status(404).json({ error: "DC not found" });
  }
});

// RETURNABLE DELIVERY CHALLAN MODULE (RDC)
app.get("/api/rdcs", (req, res) => {
  const db = readDB();
  res.json(db.rdcs);
});

app.post("/api/rdcs", (req, res) => {
  const db = readDB();
  const rdc = req.body;
  rdc.id = `rdc-${Date.now()}`;
  
  // Format numbering based on calculated financial year of the Returnable DC date
  const rdcDate = rdc.rdcDate || new Date().toISOString().split("T")[0];
  const fy = getFinancialYearOfDate(rdcDate);
  const count = db.rdcs.filter(r => {
    const rDate = r.rdcDate || new Date().toISOString().split("T")[0];
    return getFinancialYearOfDate(rDate) === fy;
  }).length + 1;
  const prefix = db.settings.rdcPrefix || "SPC-RDC";
  rdc.rdcNo = `${prefix}/${fy}/${String(count).padStart(3, "0")}`;
  rdc.status = "Issued";

  db.rdcs.push(rdc);
  saveDB(db);
  logAction("Store", UserRole.STORE, "Returnable DC Generated", `Issued RDC ${rdc.rdcNo} tracking returnable equipment for ${rdc.customerName}`);
  res.json(rdc);
});

app.put("/api/rdcs/:id", (req, res) => {
  const db = readDB();
  const index = db.rdcs.findIndex(r => r.id === req.params.id);
  if (index !== -1) {
    db.rdcs[index] = { ...db.rdcs[index], ...req.body };
    saveDB(db);
    logAction("Store", UserRole.STORE, "Returnable DC Updated", `Updated RDC ${db.rdcs[index].rdcNo} return status to ${db.rdcs[index].status}`);
    res.json(db.rdcs[index]);
  } else {
    res.status(404).json({ error: "RDC not found" });
  }
});

// CLIENT MATERIAL REPLACEMENT DC MODULE (MRDC)
app.get("/api/replacements", (req, res) => {
  const db = readDB();
  res.json(db.replacements || []);
});

app.post("/api/replacements", (req, res) => {
  const db = readDB();
  if (!db.replacements) db.replacements = [];
  const mrdc = req.body;
  mrdc.id = `mrdc-${Date.now()}`;
  
  const mrdcDate = mrdc.mrdcDate || new Date().toISOString().split("T")[0];
  const fy = getFinancialYearOfDate(mrdcDate);
  const count = db.replacements.filter(r => {
    const rDate = r.mrdcDate || new Date().toISOString().split("T")[0];
    return getFinancialYearOfDate(rDate) === fy;
  }).length + 1;
  const prefix = "SPC-MRDC";
  mrdc.mrdcNo = `${prefix}/${fy}/${String(count).padStart(3, "0")}`;
  mrdc.status = "Completed";

  db.replacements.push(mrdc);
  saveDB(db);
  logAction("Store", UserRole.STORE, "Replacement DC Generated", `Issued Material Replacement DC ${mrdc.mrdcNo} for ${mrdc.customerName}`);
  res.json(mrdc);
});

app.put("/api/replacements/:id", (req, res) => {
  const db = readDB();
  if (!db.replacements) db.replacements = [];
  const index = db.replacements.findIndex(r => r.id === req.params.id);
  if (index !== -1) {
    db.replacements[index] = { ...db.replacements[index], ...req.body };
    saveDB(db);
    logAction("Store", UserRole.STORE, "Replacement DC Updated", `Updated MRDC ${db.replacements[index].mrdcNo}`);
    res.json(db.replacements[index]);
  } else {
    res.status(404).json({ error: "Replacement DC not found" });
  }
});

// SERVICE COMPLAINTS MODULE
app.get("/api/complaints", (req, res) => {
  const db = readDB();
  res.json(db.complaints);
});

app.post("/api/complaints", (req, res) => {
  const db = readDB();
  const srv = req.body;
  srv.id = `srv-${Date.now()}`;
  
  const count = db.complaints.length + 1;
  srv.ticketNo = `SPC-SRV-${1000 + count}`;
  srv.status = "Registered";

  db.complaints.push(srv);

  // Transition asset to Repair if found
  const ast = db.assets.find(a => a.id === srv.assetId || a.serialNumber === srv.serialNumber);
  if (ast) {
    ast.status = AssetStatus.REPAIR;
    ast.currentLocation = "Store - Service Lab";
  }

  saveDB(db);
  logAction("Service", UserRole.SERVICE, "Service Complaint Registered", `Logged Complaint Ticket ${srv.ticketNo} for Serial ${srv.serialNumber}`);
  res.json(srv);
});

app.put("/api/complaints/:id", (req, res) => {
  const db = readDB();
  const index = db.complaints.findIndex(s => s.id === req.params.id);
  if (index !== -1) {
    const updated = { ...db.complaints[index], ...req.body };
    db.complaints[index] = updated;

    // If resolved, move asset back to available (or appropriate status)
    if (updated.status === "Completed") {
      const ast = db.assets.find(a => a.id === updated.assetId || a.serialNumber === updated.serialNumber);
      if (ast && ast.status === AssetStatus.REPAIR) {
        ast.status = AssetStatus.AVAILABLE;
        ast.currentLocation = "Store - Chennai";
        ast.condition = "Repaired / Excellent";
      }
    }

    saveDB(db);
    logAction("Service", UserRole.SERVICE, "Complaint Action Handled", `Updated Service Ticket ${updated.ticketNo} - Status: ${updated.status}`);
    res.json(updated);
  } else {
    res.status(404).json({ error: "Service Complaint not found" });
  }
});

// CONSUMABLES & ACCESSORIES INVENTORY
app.get("/api/inventory", (req, res) => {
  const db = readDB();
  res.json(db.inventory);
});

app.post("/api/inventory", (req, res) => {
  const db = readDB();
  const item = req.body;
  item.id = `inv-${Date.now()}`;
  db.inventory.push(item);
  saveDB(db);
  logAction("Store", UserRole.STORE, "Inventory Added", `Added material ${item.name} to stocks`);
  res.json(item);
});

app.put("/api/inventory/:id", (req, res) => {
  const db = readDB();
  const index = db.inventory.findIndex(i => i.id === req.params.id);
  if (index !== -1) {
    db.inventory[index] = { ...db.inventory[index], ...req.body, lastUpdated: new Date().toISOString().split("T")[0] };
    saveDB(db);
    logAction("Store", UserRole.STORE, "Inventory Adjusted", `Adjusted stock for ${db.inventory[index].name} to qty ${db.inventory[index].qty}`);
    res.json(db.inventory[index]);
  } else {
    res.status(404).json({ error: "Inventory item not found" });
  }
});

// PURCHASE ORDERS
app.get("/api/purchases", (req, res) => {
  const db = readDB();
  res.json(db.purchaseOrders || []);
});

app.post("/api/purchases", (req, res) => {
  const db = readDB();
  const po = req.body;
  po.id = `po-${Date.now()}`;
  const count = (db.purchaseOrders || []).length + 1;
  po.poNo = `SPC-PO-${1000 + count}`;
  if (!db.purchaseOrders) db.purchaseOrders = [];
  db.purchaseOrders.push(po);
  saveDB(db);
  logAction("Store", UserRole.STORE, "Purchase Order Issued", `PO ${po.poNo} issued to vendor ${po.vendorName}`);
  res.json(po);
});

// ACTIVITY LOGS
app.get("/api/logs", (req, res) => {
  const db = readDB();
  res.json(db.logs);
});

// DAILY FOLLOW-UPS
app.get("/api/dailyFollowUps", (req, res) => {
  const db = readDB();
  res.json(db.dailyFollowUps || []);
});

app.post("/api/dailyFollowUps", (req, res) => {
  const db = readDB();
  const dfu = req.body;
  dfu.id = `dfu-${Date.now()}`;
  if (!db.dailyFollowUps) {
    db.dailyFollowUps = [];
  }
  db.dailyFollowUps.push(dfu);
  saveDB(db);
  logAction("Sales", UserRole.SALES, "Follow-up Created", `Added daily follow-up row for ${dfu.clientName || "unnamed client"}`);
  res.json(dfu);
});

app.put("/api/dailyFollowUps/:id", (req, res) => {
  const db = readDB();
  if (!db.dailyFollowUps) {
    db.dailyFollowUps = [];
  }
  const index = db.dailyFollowUps.findIndex(f => f.id === req.params.id);
  if (index !== -1) {
    db.dailyFollowUps[index] = { ...db.dailyFollowUps[index], ...req.body };
    saveDB(db);
    res.json(db.dailyFollowUps[index]);
  } else {
    res.status(404).json({ error: "Follow-up not found" });
  }
});

app.delete("/api/dailyFollowUps/:id", (req, res) => {
  const db = readDB();
  if (!db.dailyFollowUps) {
    db.dailyFollowUps = [];
  }
  const index = db.dailyFollowUps.findIndex(f => f.id === req.params.id);
  if (index !== -1) {
    const deleted = db.dailyFollowUps.splice(index, 1)[0];
    saveDB(db);
    logAction("Sales", UserRole.SALES, "Follow-up Deleted", `Deleted daily follow-up row for ${deleted.clientName || "unnamed client"}`);
    res.json({ success: true });
  } else {
    res.status(404).json({ error: "Follow-up not found" });
  }
});

// MASTER SETTINGS: DATABASE OPERATIONS (BACKUP / WIPE / RESTORE)
app.post("/api/database/backup", (req, res) => {
  const { password } = req.body;
  if (password !== "securebase") {
    return res.status(403).json({ error: "Access Denied" });
  }
  const db = readDB();
  const filename = `backup-${Date.now()}.json`;
  const backupPath = path.join(BACKUP_DIR, filename);
  fs.writeFileSync(backupPath, JSON.stringify(db, null, 2), "utf8");
  
  logAction("Admin", UserRole.ADMIN, "Database Backed Up", `Created physical data snapshot: ${filename}`);
  res.json({ success: true, filename, message: "Backup file saved securely on the server." });
});

app.get("/api/database/backups", (req, res) => {
  const files = fs.readdirSync(BACKUP_DIR).filter(f => f.endsWith(".json"));
  res.json(files);
});

app.post("/api/database/restore", (req, res) => {
  const { password, filename } = req.body;
  if (password !== "securebase") {
    return res.status(403).json({ error: "Access Denied" });
  }
  const backupPath = path.join(BACKUP_DIR, filename);
  if (!fs.existsSync(backupPath)) {
    return res.status(404).json({ error: "Backup file not found" });
  }
  
  try {
    const raw = fs.readFileSync(backupPath, "utf8");
    const parsed = JSON.parse(raw);
    saveDB(parsed);
    logAction("Admin", UserRole.ADMIN, "Database Restored", `Restored snapshot from ${filename}`);
    res.json({ success: true, message: "Database restored successfully." });
  } catch (err) {
    res.status(500).json({ error: "Failed to restore backup format" });
  }
});

app.get("/api/database/download", (req, res) => {
  const { filename } = req.query;
  if (!filename || typeof filename !== "string") {
    return res.status(400).json({ error: "Filename is required" });
  }
  const sanitized = path.basename(filename);
  const backupPath = path.join(BACKUP_DIR, sanitized);
  if (!fs.existsSync(backupPath)) {
    return res.status(404).json({ error: "Backup file not found" });
  }
  res.download(backupPath, sanitized);
});

app.post("/api/database/import", (req, res) => {
  const { password, databaseData } = req.body;
  if (password !== "securebase") {
    return res.status(403).json({ error: "Access Denied" });
  }
  if (!databaseData || typeof databaseData !== "object") {
    return res.status(400).json({ error: "Invalid database data" });
  }
  
  const requiredKeys = ["users", "settings", "customers", "vendors", "assets"];
  for (const key of requiredKeys) {
    if (!databaseData[key]) {
      return res.status(400).json({ error: `Invalid database structure. Missing table: ${key}` });
    }
  }

  saveDB(databaseData);
  logAction("Admin", UserRole.ADMIN, "Database Imported", "Imported a database snapshot uploaded by the user.");
  res.json({ success: true, message: "Database imported and restored successfully." });
});

app.post("/api/database/wipe", (req, res) => {
  const { password, doubleConfirmation, tripleConfirmation } = req.body;
  if (password !== "securebase" || !doubleConfirmation || !tripleConfirmation) {
    return res.status(403).json({ error: "Strict confirmations failed. Wipe rejected." });
  }
  
  // Read current DB to preserve active users and custom prefix/profile configurations
  const currentDb = readDB();

  // Wipe database completely to empty lists for assets, customers, vendors, and transactions
  const formattedDb: DatabaseSchema = {
    users: currentDb.users && currentDb.users.length > 0 ? currentDb.users : DEFAULT_USERS,
    settings: currentDb.settings ? currentDb.settings : DEFAULT_SETTINGS,
    customers: [],
    vendors: [],
    assets: [],
    rentals: [],
    invoices: [],
    quotations: [],
    dcs: [],
    rdcs: [],
    complaints: [],
    inventory: [],
    purchaseOrders: [],
    logs: [
      {
        id: `log-${Date.now()}`,
        timestamp: new Date().toISOString(),
        username: "Admin",
        role: UserRole.ADMIN,
        action: "Database Formatted",
        details: "Database formatted and reset to a completely clean blank state."
      }
    ]
  };

  saveDB(formattedDb);
  res.json({ success: true, message: "Database wiped and formatted to blank successfully." });
});

// Serve frontend SPA in production, let Vite handle in dev
if (process.env.NODE_ENV !== "production") {
  createViteServer({
    server: { middlewareMode: true },
    appType: "spa"
  }).then((vite) => {
    app.use(vite.middlewares);
    
    // Serve HTML index
    app.get("*", (req, res, next) => {
      const htmlPath = path.join(process.cwd(), "index.html");
      if (fs.existsSync(htmlPath)) {
        res.sendFile(htmlPath);
      } else {
        next();
      }
    });
    
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Development Server running on http://localhost:${PORT}`);
    });
  });
} else {
  const distPath = path.join(process.cwd(), "dist");
  app.use(express.static(distPath));
  app.get("*", (req, res) => {
    res.sendFile(path.join(distPath, "index.html"));
  });

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Production Server running on port ${PORT}`);
  });
}
