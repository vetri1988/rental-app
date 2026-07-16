/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { Customer, DatabaseSchema } from "../types";
import { 
  Plus, 
  Search, 
  User, 
  Briefcase, 
  MapPin, 
  FileText, 
  Activity, 
  Mail, 
  Phone, 
  TrendingUp,
  Bookmark,
  Trash2,
  X
} from "lucide-react";

interface CustomerProps {
  db: DatabaseSchema;
  onAddCustomer: (customer: Omit<Customer, "id">) => void;
  onUpdateCustomer: (id: string, updates: Partial<Customer>) => void;
  onDeleteCustomer: (id: string) => void;
}

export default function CustomerManager({ db, onAddCustomer, onUpdateCustomer, onDeleteCustomer }: CustomerProps) {
  const [searchVal, setSearchVal] = React.useState("");
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [selectedCustForHistory, setSelectedCustForHistory] = React.useState<Customer | null>(null);

  // Edit State
  const [editingCustomer, setEditingCustomer] = React.useState<Customer | null>(null);

  // Form Fields
  const [customerName, setCustomerName] = React.useState("");
  const [companyName, setCompanyName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [gstin, setGstin] = React.useState("");
  const [billingAddress, setBillingAddress] = React.useState("");
  const [shippingAddress, setShippingAddress] = React.useState("");
  const [contactPerson, setContactPerson] = React.useState("");
  const [creditLimit, setCreditLimit] = React.useState(50000);

  const resetForm = () => {
    setCustomerName("");
    setCompanyName("");
    setEmail("");
    setPhone("");
    setGstin("");
    setBillingAddress("");
    setShippingAddress("");
    setContactPerson("");
    setCreditLimit(50000);
    setEditingCustomer(null);
  };

  const handleEdit = (cust: Customer) => {
    setEditingCustomer(cust);
    setCustomerName(cust.customerName);
    setCompanyName(cust.companyName);
    setEmail(cust.email);
    setPhone(cust.phone);
    setGstin(cust.gstin || "");
    setBillingAddress(cust.billingAddress);
    setShippingAddress(cust.shippingAddress || "");
    setContactPerson(cust.contactPerson);
    setCreditLimit(cust.creditLimit || 50000);
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const payload = {
      customerCode: "",
      customerName,
      companyName,
      email,
      phone,
      gstin,
      pan: "",
      address: billingAddress,
      billingAddress,
      shippingAddress: shippingAddress || billingAddress,
      contactPerson,
      paymentTerms: "Net 30",
      creditLimit: Number(creditLimit),
      status: "Active" as const,
      remarks: "Registered via dashboard",
      documents: []
    };

    if (editingCustomer) {
      onUpdateCustomer(editingCustomer.id, payload);
    } else {
      onAddCustomer(payload);
    }

    setIsModalOpen(false);
    resetForm();
  };

  const handleDelete = (id: string) => {
    if (window.confirm("Are you sure you want to delete this customer record?")) {
      onDeleteCustomer(id);
    }
  };

  const filteredCustomers = db.customers.filter(c => 
    c.customerName.toLowerCase().includes(searchVal.toLowerCase()) ||
    c.companyName.toLowerCase().includes(searchVal.toLowerCase()) ||
    c.phone.includes(searchVal)
  );

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">
            Corporate Customer Master Registry
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Register and manage customer profiles, GSTIN parameters, credit limits, and historical activity ledgers.
          </p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setIsModalOpen(true);
          }}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold flex items-center gap-2 shadow"
        >
          <Plus className="h-4 w-4" />
          <span>Add New Customer</span>
        </button>
      </div>

      {/* Filters Search bar */}
      <div className="relative max-w-md">
        <input
          type="text"
          placeholder="Search by name, company, phone number..."
          value={searchVal}
          onChange={(e) => setSearchVal(e.target.value)}
          className="w-full pl-9 pr-4 py-2 text-xs bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg"
        />
        <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-gray-400" />
      </div>

      {/* Grid of customers cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Customer Listing Cards */}
        <div className="md:col-span-2 space-y-3">
          {filteredCustomers.map((cust) => (
            <div 
              key={cust.id} 
              className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-4 shadow-xs flex flex-col justify-between hover:border-gray-200 dark:hover:border-gray-700 transition"
            >
              <div className="flex justify-between items-start">
                <div className="flex items-center space-x-3">
                  <div className="w-9 h-9 bg-blue-50 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400 rounded-full flex items-center justify-center font-bold">
                    {cust.customerName.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800 dark:text-gray-200">{cust.customerName}</h3>
                    <p className="text-[10px] text-gray-400 font-medium">{cust.companyName}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-1.5">
                  <button
                    onClick={() => setSelectedCustForHistory(cust)}
                    className="px-2.5 py-1 bg-gray-50 hover:bg-gray-100 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 rounded text-[10px] font-bold"
                  >
                    Ledger Log
                  </button>
                  <button
                    onClick={() => handleEdit(cust)}
                    className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400 rounded text-[10px] font-bold"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(cust.id)}
                    className="p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-gray-100 dark:border-gray-800 text-[11px] text-gray-600 dark:text-gray-400">
                <div className="flex items-center space-x-1.5">
                  <Phone className="h-3 w-3 text-gray-400" />
                  <span>{cust.phone}</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <Mail className="h-3 w-3 text-gray-400" />
                  <span className="truncate">{cust.email}</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <Bookmark className="h-3 w-3 text-gray-400" />
                  <span className="font-mono">GSTIN: {cust.gstin || "N/A"}</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <TrendingUp className="h-3 w-3 text-gray-400" />
                  <span>Limit: ₹{cust.creditLimit?.toLocaleString("en-IN") || "50,000"}</span>
                </div>
              </div>
            </div>
          ))}

          {filteredCustomers.length === 0 && (
            <p className="text-center text-gray-400 py-12 italic">No customer accounts exist on this criteria.</p>
          )}
        </div>

        {/* Dynamic Activity Ledger History Side Panel */}
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-5 h-fit space-y-4 shadow-sm">
          <div className="border-b pb-2">
            <h3 className="font-bold text-gray-800 dark:text-gray-200 flex items-center justify-between">
              <span>Client Ledger Audit Logs</span>
              <Activity className="h-4 w-4 text-blue-500" />
            </h3>
            <p className="text-[10px] text-gray-400 mt-0.5">
              {selectedCustForHistory ? `Detailed transactions for ${selectedCustForHistory.customerName}` : "Select a ledger log on the left to pull transactions."}
            </p>
          </div>

          {selectedCustForHistory ? (
            <div className="space-y-4 max-h-[360px] overflow-y-auto text-[11px]">
              
              {/* Rentals list for selected customer */}
              <div>
                <h4 className="font-bold text-gray-400 uppercase tracking-widest text-[9px] mb-2">Booked Fleet Contracts</h4>
                <div className="space-y-1.5">
                  {db.rentals.filter(r => r.customerId === selectedCustForHistory.id).map(r => (
                    <div key={r.id} className="p-2 bg-gray-50 dark:bg-gray-800/40 rounded border">
                      <div className="flex justify-between font-bold">
                        <span>{r.rentalNo}</span>
                        <span className="text-blue-500 font-mono">₹{r.items.reduce((sum, i) => sum + i.rentalRate, 0)}/mo</span>
                      </div>
                      <p className="text-[10px] text-gray-400 mt-0.5">{r.startDate} to {r.endDate}</p>
                    </div>
                  ))}
                  {db.rentals.filter(r => r.customerId === selectedCustForHistory.id).length === 0 && (
                    <p className="text-gray-400 italic text-[10px]">No rentals recorded.</p>
                  )}
                </div>
              </div>

              {/* Invoices list */}
              <div>
                <h4 className="font-bold text-gray-400 uppercase tracking-widest text-[9px] mb-2">Raised Tax Bills</h4>
                <div className="space-y-1.5">
                  {db.invoices.filter(i => i.customerId === selectedCustForHistory.id).map(i => (
                    <div key={i.id} className="p-2 bg-gray-50 dark:bg-gray-800/40 rounded border">
                      <div className="flex justify-between font-bold">
                        <span>{i.invoiceNo}</span>
                        <span>₹{i.grandTotal.toLocaleString("en-IN")}</span>
                      </div>
                      <div className="flex justify-between text-[10px] text-gray-400 mt-1">
                        <span>Date: {i.invoiceDate}</span>
                        <span className={i.status === "Paid" ? "text-green-600 font-bold" : "text-red-500 font-bold"}>{i.status}</span>
                      </div>
                    </div>
                  ))}
                  {db.invoices.filter(i => i.customerId === selectedCustForHistory.id).length === 0 && (
                    <p className="text-gray-400 italic text-[10px]">No invoices raised.</p>
                  )}
                </div>
              </div>

            </div>
          ) : (
            <div className="text-center py-12 text-gray-400 italic">
              Click "Ledger Log" on a customer card to load real-time database transactions.
            </div>
          )}
        </div>

      </div>

      {/* CREATE / EDIT CUSTOMER MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl w-full max-w-xl p-6 shadow-2xl">
            
            <div className="flex justify-between items-center mb-5 border-b pb-3">
              <h2 className="text-base font-bold text-gray-900 dark:text-white uppercase tracking-wider">
                {editingCustomer ? "Amend Customer Specifications" : "Register New Client Profile"}
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="p-1 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 text-gray-500 rounded-full">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                <div>
                  <label className="block text-gray-400 mb-1">Customer Full Name / Representative</label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border rounded-lg text-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-gray-400 mb-1">Registered Company Name</label>
                  <input
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border rounded-lg text-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-gray-400 mb-1">Email ID</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-gray-400 mb-1">Phone Number</label>
                  <input
                    type="text"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-gray-400 mb-1">GSTIN (15 character registration)</label>
                  <input
                    type="text"
                    maxLength={15}
                    value={gstin}
                    onChange={(e) => setGstin(e.target.value.toUpperCase())}
                    className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border rounded-lg font-mono text-gray-900 dark:text-white"
                    placeholder="e.g. 33AASCS1234F1Z3"
                  />
                </div>

                <div>
                  <label className="block text-gray-400 mb-1">Primary Contact Person</label>
                  <input
                    type="text"
                    required
                    value={contactPerson}
                    onChange={(e) => setContactPerson(e.target.value)}
                    className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border rounded-lg"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-gray-400 mb-1">Billing Address</label>
                  <input
                    type="text"
                    required
                    value={billingAddress}
                    onChange={(e) => setBillingAddress(e.target.value)}
                    className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border rounded-lg"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-gray-400 mb-1">Shipping Address (Leave blank if same)</label>
                  <input
                    type="text"
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-gray-400 mb-1">Allocated Credit Limit (₹)</label>
                  <input
                    type="number"
                    value={creditLimit}
                    onChange={(e) => setCreditLimit(Number(e.target.value))}
                    className="w-full py-2 px-3 bg-gray-50 dark:bg-gray-800 border rounded-lg font-mono"
                  />
                </div>

              </div>

              <div className="flex justify-end gap-3 border-t pt-4">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 text-gray-600 dark:text-gray-400 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold shadow"
                >
                  Save Customer Record
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
}
