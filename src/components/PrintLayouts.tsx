/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { 
  Invoice, 
  DeliveryChallan, 
  ReturnableDC, 
  Quotation, 
  CompanySettings,
  DatabaseSchema
} from "../types";

interface PrintLayoutProps {
  documentType: "invoice" | "dc" | "rdc" | "quotation";
  data: any; // Invoice | DeliveryChallan | ReturnableDC | Quotation
  settings: CompanySettings;
  db?: DatabaseSchema;
  onClose: () => void;
}

export default function PrintLayouts({ documentType, data, settings, db, onClose }: PrintLayoutProps) {
  React.useEffect(() => {
    // Automatically trigger browser print dialog after render
    const timer = setTimeout(() => {
      window.print();
    }, 500);
    return () => clearTimeout(timer);
  }, []);

  if (!data) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-white text-black p-8 font-sans print:p-0 print:absolute print:inset-0">
      {/* Non-printable Action Bar */}
      <div className="mb-6 flex justify-between items-center bg-gray-100 p-4 rounded-lg print:hidden">
        <span className="text-sm font-medium text-gray-700">
          Print Preview Mode. Standard printer settings will render this page perfectly.
        </span>
        <div className="space-x-2">
          <button 
            onClick={() => window.print()} 
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded shadow transition text-sm"
          >
            Print / Save as PDF
          </button>
          <button 
            onClick={onClose} 
            className="px-4 py-2 bg-gray-300 hover:bg-gray-400 text-gray-800 font-medium rounded transition text-sm"
          >
            Close Preview
          </button>
        </div>
      </div>

      {/* Main Printable Container */}
      <div className="max-w-[800px] mx-auto border border-gray-300 p-6 bg-white min-h-[1050px] flex flex-col justify-between print:border-0 print:p-0">
        
        {/* Document Header Section */}
        <div>
          <div className="flex justify-between items-start border-b border-gray-400 pb-4 mb-4">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight text-red-700">
                SP COMPUTER
              </h1>
              <p className="text-[11px] text-gray-600 font-medium max-w-[400px] mt-1">
                {settings.address}
              </p>
              <p className="text-[11px] text-gray-700 mt-0.5">
                <strong>GSTIN :</strong> {settings.gstin} | <strong>Phone :</strong> {settings.phone}
              </p>
              <p className="text-[11px] text-gray-700">
                <strong>Email :</strong> {settings.email}
              </p>
            </div>
            <div className="text-right">
              <span className="text-xs font-semibold px-2 py-1 bg-gray-100 border border-gray-300 rounded uppercase">
                ( ORIGINAL FOR RECIPIENT )
              </span>
              <h2 className="text-xl font-bold mt-3 text-gray-800 tracking-wider">
                {documentType === "invoice" && "TAX INVOICE"}
                {documentType === "dc" && "DELIVERY CHALLAN"}
                {documentType === "rdc" && "RETURNABLE DELIVERY CHALLAN"}
                {documentType === "quotation" && "QUOTATION"}
              </h2>
            </div>
          </div>

          {/* Core metadata blocks */}
          <div className="grid grid-cols-2 border border-gray-400 text-xs mb-4">
            {/* Left Box */}
            <div className="border-r border-gray-400 p-3 space-y-2">
              <div>
                <p className="text-gray-500 font-semibold uppercase text-[10px]">
                  {documentType === "dc" && data.dcPurpose === "Vendor Return" ? "Vendor / Return To" : "Bill To / Buyer"}
                </p>
                <p className="font-bold text-sm text-gray-900 mt-0.5">
                  {data.customerName || data.clientName}
                </p>
                <p className="text-gray-700 leading-relaxed text-[11px] mt-1 whitespace-pre-line">
                  {data.billingAddress || data.address || "Chennai"}
                </p>
                {data.customerGst && (
                  <p className="mt-1">
                    <strong>GSTIN :</strong> {data.customerGst}
                  </p>
                )}
                {data.customerPhone && (
                  <p><strong>Ph :</strong> {data.customerPhone}</p>
                )}
                {data.contactPerson && (
                  <p className="text-gray-600 mt-1">
                    <strong>Kind Attention to :</strong> {data.contactPerson}
                  </p>
                )}
              </div>
            </div>

            {/* Right Box */}
            <div className="p-3 text-[11px] divide-y divide-gray-200">
              {documentType === "invoice" && (
                <>
                  <div className="grid grid-cols-2 pb-1.5">
                    <strong>Invoice No :</strong> <span>{(data as Invoice).invoiceNo}</span>
                  </div>
                  <div className="grid grid-cols-2 py-1.5">
                    <strong>Invoice Date :</strong> <span>{(data as Invoice).invoiceDate}</span>
                  </div>
                  <div className="grid grid-cols-2 py-1.5">
                    <strong>Buyer's PO No :</strong> <span>{(data as Invoice).buyerPoNo || "N/A"}</span>
                  </div>
                  <div className="grid grid-cols-2 py-1.5">
                    <strong>Buyer's PO Date :</strong> <span>{(data as Invoice).buyerPoDate || "N/A"}</span>
                  </div>
                  <div className="grid grid-cols-2 py-1.5">
                    <strong>Despatched through :</strong> <span>{(data as Invoice).despatchedThrough || "BY HAND"}</span>
                  </div>
                  <div className="grid grid-cols-2 pt-1.5">
                    <strong>Destination :</strong> <span>{(data as Invoice).destination || "CHENNAI"}</span>
                  </div>
                </>
              )}

              {documentType === "dc" && (
                <>
                  <div className="grid grid-cols-2 pb-1.5">
                    <strong>DC No :</strong> <span>{(data as DeliveryChallan).dcNo}</span>
                  </div>
                  <div className="grid grid-cols-2 py-1.5">
                    <strong>DC Date :</strong> <span>{(data as DeliveryChallan).dcDate}</span>
                  </div>
                  <div className="grid grid-cols-2 py-1.5">
                    <strong>Buyer's PO No :</strong> <span>{(data as DeliveryChallan).buyerPoNo || "N/A"}</span>
                  </div>
                  <div className="grid grid-cols-2 py-1.5">
                    <strong>Despatched through :</strong> <span>{(data as DeliveryChallan).despatchedThrough || "BY HAND"}</span>
                  </div>
                  <div className="grid grid-cols-2 py-1.5">
                    <strong>Destination :</strong> <span>{(data as DeliveryChallan).destination || "CHENNAI"}</span>
                  </div>
                  <div className="grid grid-cols-2 pt-1.5">
                    <strong>Purpose of Dispatch :</strong> <span className="font-bold text-indigo-600 dark:text-indigo-400">{(data as DeliveryChallan).dcPurpose || "Rental"}</span>
                  </div>
                </>
              )}

              {documentType === "rdc" && (
                <>
                  <div className="grid grid-cols-2 pb-1.5">
                    <strong>RDC No :</strong> <span>{(data as ReturnableDC).rdcNo}</span>
                  </div>
                  <div className="grid grid-cols-2 py-1.5">
                    <strong>RDC Date :</strong> <span>{(data as ReturnableDC).rdcDate}</span>
                  </div>
                  <div className="grid grid-cols-2 py-1.5">
                    <strong>Complaint Through :</strong> <span>{(data as ReturnableDC).complaintThrough || "Phone."}</span>
                  </div>
                  <div className="grid grid-cols-2 py-1.5">
                    <strong>Complaint Date :</strong> <span>{(data as ReturnableDC).complaintDate || "N/A"}</span>
                  </div>
                  <div className="grid grid-cols-2 pt-1.5">
                    <strong>Received through :</strong> <span>{(data as ReturnableDC).receivedThrough || "BY HAND"}</span>
                  </div>
                </>
              )}

              {documentType === "quotation" && (
                <>
                  <div className="grid grid-cols-2 pb-1.5">
                    <strong>Quot No :</strong> <span>{(data as Quotation).quotNo}</span>
                  </div>
                  <div className="grid grid-cols-2 py-1.5">
                    <strong>Quot Date :</strong> <span>{(data as Quotation).quotDate}</span>
                  </div>
                  <div className="grid grid-cols-2 py-1.5">
                    <strong>Despatched through :</strong> <span>{(data as Quotation).despatchedThrough || "BY HAND / COURIER"}</span>
                  </div>
                  <div className="grid grid-cols-2 pt-1.5">
                    <strong>Destination :</strong> <span>{(data as Quotation).destination || "CHENNAI"}</span>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Sub-header: Project Details / Rental Duration */}
          <div className="grid grid-cols-2 border border-gray-400 text-xs bg-gray-50 p-2 mb-4 font-mono">
            <div>
              <strong>Project Details :</strong> {data.projectDetails || "Material Supply"}
            </div>
            <div className="text-right">
              <strong>Rental Duration :</strong> {data.rentalDuration || "Minimum 1 Month"}
            </div>
          </div>

          {/* Main Items Table */}
          <table className="w-full border-collapse border border-gray-400 text-xs text-left mb-4">
            <thead>
              <tr className="bg-gray-100 border-b border-gray-400 text-[11px] font-bold">
                <th className="border border-gray-400 px-2 py-1.5 w-12 text-center">Sl.No</th>
                <th className="border border-gray-400 px-3 py-1.5">Description Of Goods</th>
                {documentType === "quotation" && <th className="border border-gray-400 px-2 py-1.5">Make</th>}
                {documentType !== "rdc" && <th className="border border-gray-400 px-2 py-1.5 text-center">HSN/SAC</th>}
                <th className="border border-gray-400 px-2 py-1.5 text-center w-12">Qty</th>
                <th className="border border-gray-400 px-2 py-1.5 text-center w-14">Units</th>
                {documentType !== "dc" && documentType !== "rdc" && (
                  <>
                    <th className="border border-gray-400 px-2 py-1.5 text-right w-20">Rate</th>
                    <th className="border border-gray-400 px-2 py-1.5 text-right w-24">Amount</th>
                  </>
                )}
                {(documentType === "dc" || documentType === "rdc") && (
                  <th className="border border-gray-400 px-2 py-1.5">Remarks</th>
                )}
              </tr>
            </thead>
            <tbody>
              {data.items?.map((item: any, idx: number) => (
                <tr key={idx} className="border-b border-gray-300 align-top text-[11px]">
                  <td className="border border-gray-400 px-2 py-2 text-center font-semibold">{idx + 1}</td>
                  <td className="border border-gray-400 px-3 py-2 whitespace-pre-line leading-relaxed">
                    <strong>{item.description}</strong>
                    {item.serialNumber && (
                      <div className="text-[10px] text-gray-500 font-mono mt-1">
                        Serial No: {item.serialNumber}
                      </div>
                    )}
                    {item.serialNumber && (() => {
                      const asset = db?.assets?.find(a => a.serialNumber === item.serialNumber);
                      const vendor = asset && db?.vendors?.find(v => v.id === asset.purchaseVendorId);
                      const vendorName = vendor?.vendorName || vendor?.companyName;
                      return vendorName ? (
                        <div className="text-[10px] text-gray-500 font-semibold mt-0.5">
                          Vendor: {vendorName}
                        </div>
                      ) : null;
                    })()}
                    {item.serialNumbers && item.serialNumbers.length > 0 && (
                      <div className="text-[10px] text-gray-500 font-mono mt-1">
                        Sl No: {item.serialNumbers.join(" / ")}
                      </div>
                    )}
                    {item.serialNumbers && item.serialNumbers.length > 0 && (() => {
                      const vendors = item.serialNumbers
                        .map((sn: string) => {
                          const asset = db?.assets?.find(a => a.serialNumber === sn);
                          const vendor = asset && db?.vendors?.find(v => v.id === asset.purchaseVendorId);
                          return vendor?.vendorName || vendor?.companyName;
                        })
                        .filter(Boolean);
                      const uniqueVendors = Array.from(new Set(vendors));
                      return uniqueVendors.length > 0 ? (
                        <div className="text-[10px] text-gray-500 font-semibold mt-0.5">
                          Vendor(s): {uniqueVendors.join(", ")}
                        </div>
                      ) : null;
                    })()}
                  </td>
                  {documentType === "quotation" && (
                    <td className="border border-gray-400 px-2 py-2 text-center">{item.make || "HP"}</td>
                  )}
                  {documentType !== "rdc" && (
                    <td className="border border-gray-400 px-2 py-2 text-center font-mono">{item.hsnSac || "84713010"}</td>
                  )}
                  <td className="border border-gray-400 px-2 py-2 text-center font-semibold">{item.qty}</td>
                  <td className="border border-gray-400 px-2 py-2 text-center">{item.unit || "Nos"}</td>
                  {documentType !== "dc" && documentType !== "rdc" && (
                    <>
                      <td className="border border-gray-400 px-2 py-2 text-right font-mono">
                        {parseFloat(item.rate || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="border border-gray-400 px-2 py-2 text-right font-mono font-semibold">
                        {parseFloat(item.amount || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </>
                  )}
                  {(documentType === "dc" || documentType === "rdc") && (
                    <td className="border border-gray-400 px-2 py-2">
                      {item.remarks || (documentType === "rdc" ? "Returnable" : "Good Condition")}
                    </td>
                  )}
                </tr>
              ))}
              
              {/* Padding rows to maintain standard height */}
              {Array.from({ length: Math.max(0, 5 - (data.items?.length || 0)) }).map((_, idx) => (
                <tr key={`pad-${idx}`} className="h-8 border-b border-gray-300">
                  <td className="border border-gray-400"></td>
                  <td className="border border-gray-400"></td>
                  {documentType === "quotation" && <td className="border border-gray-400"></td>}
                  {documentType !== "rdc" && <td className="border border-gray-400"></td>}
                  <td className="border border-gray-400"></td>
                  <td className="border border-gray-400"></td>
                  {documentType !== "dc" && documentType !== "rdc" && (
                    <>
                      <td className="border border-gray-400"></td>
                      <td className="border border-gray-400"></td>
                    </>
                  )}
                  {(documentType === "dc" || documentType === "rdc") && <td className="border border-gray-400"></td>}
                </tr>
              ))}
            </tbody>
          </table>

          {/* RDC Remarks Block */}
          {documentType === "rdc" && (
            <div className="grid grid-cols-2 border border-gray-400 text-xs mb-4">
              <div className="border-r border-gray-400 p-2">
                <p className="font-semibold bg-gray-100 p-1 mb-1 text-[10px]">SP COMPUTER REMARKS</p>
                <p className="min-h-[40px] text-gray-700 italic">{data.spComputerRemarks || "N/A"}</p>
              </div>
              <div className="p-2">
                <p className="font-semibold bg-gray-100 p-1 mb-1 text-[10px]">CUSTOMER REMARKS</p>
                <p className="min-h-[40px] text-gray-700 italic">{data.customerRemarks || "N/A"}</p>
              </div>
            </div>
          )}

          {/* Calculations Summary block (Only for Invoices & Quotations) */}
          {documentType === "invoice" && (
            <div className="grid grid-cols-2 gap-4 text-xs mb-4">
              <div className="border border-gray-400 p-3 bg-gray-50 flex flex-col justify-between">
                <div>
                  <strong className="block text-[10px] text-gray-500 uppercase">Amount Chargeable (in words) :-</strong>
                  <span className="font-bold text-gray-800 leading-relaxed block mt-1">
                    {data.amountInWords || "Rupees Only."}
                  </span>
                </div>
              </div>

              <div className="border border-gray-400 text-[11px] divide-y divide-gray-300 font-mono">
                <div className="grid grid-cols-2 px-3 py-1.5">
                  <span>Amount</span>
                  <span className="text-right font-bold">
                    {parseFloat(data.taxableValue || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </span>
                </div>
                {data.cgstAmount > 0 && (
                  <div className="grid grid-cols-2 px-3 py-1.5 bg-gray-50">
                    <span>CGST ({data.cgstRate} %)</span>
                    <span className="text-right font-semibold">
                      {parseFloat(data.cgstAmount || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                )}
                {data.sgstAmount > 0 && (
                  <div className="grid grid-cols-2 px-3 py-1.5 bg-gray-50">
                    <span>SGST ({data.sgstRate} %)</span>
                    <span className="text-right font-semibold">
                      {parseFloat(data.sgstAmount || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                )}
                {data.igstAmount > 0 && (
                  <div className="grid grid-cols-2 px-3 py-1.5 bg-gray-50">
                    <span>IGST ({data.igstRate} %)</span>
                    <span className="text-right font-semibold">
                      {parseFloat(data.igstAmount || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                )}
                {data.roundOff !== 0 && (
                  <div className="grid grid-cols-2 px-3 py-1.5">
                    <span>Round Off</span>
                    <span className="text-right">
                      {parseFloat(data.roundOff || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                )}
                <div className="grid grid-cols-2 px-3 py-2 bg-gray-900 text-white text-sm font-bold">
                  <span>Grand Total</span>
                  <span className="text-right">
                    Rs. {parseFloat(data.grandTotal || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            </div>
          )}

          {documentType === "quotation" && (
            <div className="grid grid-cols-2 gap-4 text-xs mb-4">
              <div className="border border-gray-400 p-2 text-[10px]">
                <strong className="text-[11px] block text-gray-800 border-b pb-1 mb-1">Company Bank Details :-</strong>
                <p><strong>Name :</strong> {settings.companyName}</p>
                <p><strong>Bank :</strong> {settings.bankName}</p>
                <p><strong>A/C No :</strong> {settings.accountNo}</p>
                <p><strong>IFSC :</strong> {settings.ifscCode}</p>
                <p><strong>Branch :</strong> {settings.branch}</p>
              </div>

              <div className="border border-gray-400 text-[11px] divide-y divide-gray-300 font-mono">
                <div className="grid grid-cols-2 px-3 py-1.5">
                  <span>Amount</span>
                  <span className="text-right font-bold">
                    {parseFloat(data.subTotal || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="grid grid-cols-2 px-3 py-1.5">
                  <span>Tax ({data.taxRate || 18} %)</span>
                  <span className="text-right font-semibold">
                    {parseFloat(data.taxAmount || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="grid grid-cols-2 px-3 py-2 bg-gray-900 text-white text-sm font-bold">
                  <span>Total Amount</span>
                  <span className="text-right">
                    Rs. {parseFloat(data.grandTotal || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Tax Slabs grid breakdown as shown in Tax Invoice screenshot */}
          {documentType === "invoice" && (
            <table className="w-full border-collapse border border-gray-400 text-[10px] text-center font-mono mb-4">
              <thead>
                <tr className="bg-gray-100">
                  <th className="border border-gray-400 rowspan-2 px-1 py-1" rowSpan={2}>HSN/SAC</th>
                  <th className="border border-gray-400 px-1 py-1" rowSpan={2}>Taxable Value</th>
                  <th className="border border-gray-400 px-1 py-1" colSpan={2}>Central Tax</th>
                  <th className="border border-gray-400 px-1 py-1" colSpan={2}>State Tax</th>
                </tr>
                <tr className="bg-gray-100">
                  <th className="border border-gray-400 px-1 py-0.5">Rate</th>
                  <th className="border border-gray-400 px-1 py-0.5">Amount</th>
                  <th className="border border-gray-400 px-1 py-0.5">Rate</th>
                  <th className="border border-gray-400 px-1 py-0.5">Amount</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border border-gray-400 px-1 py-1">84713010 / 997315</td>
                  <td className="border border-gray-400 px-1 py-1">{parseFloat(data.taxableValue || 0).toFixed(2)}</td>
                  <td className="border border-gray-400 px-1 py-1">{data.cgstRate}%</td>
                  <td className="border border-gray-400 px-1 py-1">{parseFloat(data.cgstAmount || 0).toFixed(2)}</td>
                  <td className="border border-gray-400 px-1 py-1">{data.sgstRate}%</td>
                  <td className="border border-gray-400 px-1 py-1">{parseFloat(data.sgstAmount || 0).toFixed(2)}</td>
                </tr>
                <tr className="bg-gray-50 font-bold">
                  <td className="border border-gray-400 px-1 py-1 text-right">Total Amount</td>
                  <td className="border border-gray-400 px-1 py-1">{parseFloat(data.taxableValue || 0).toFixed(2)}</td>
                  <td className="border border-gray-400 px-1 py-1"></td>
                  <td className="border border-gray-400 px-1 py-1">{parseFloat(data.cgstAmount || 0).toFixed(2)}</td>
                  <td className="border border-gray-400 px-1 py-1"></td>
                  <td className="border border-gray-400 px-1 py-1">{parseFloat(data.sgstAmount || 0).toFixed(2)}</td>
                </tr>
              </tbody>
            </table>
          )}

          {/* Terms & Conditions Section */}
          <div className="border border-gray-400 p-2.5 text-[10px] leading-relaxed mb-4 bg-gray-50">
            <strong className="block text-[11px] mb-1">Terms & Conditions :-</strong>
            {documentType === "quotation" && data.terms ? (
              <ul className="list-disc pl-4 space-y-0.5 text-gray-700">
                {data.terms.tax && <li><strong>Tax :</strong> {data.terms.tax}</li>}
                {data.terms.payment && <li><strong>Payment :</strong> {data.terms.payment}</li>}
                {data.terms.transportation && <li><strong>Transportation:</strong> {data.terms.transportation}</li>}
                {data.terms.delivery && <li><strong>Delivery :</strong> {data.terms.delivery}</li>}
                {data.terms.rentalDuration && <li><strong>Rental Duration :</strong> {data.terms.rentalDuration}</li>}
                {data.terms.software && <li><strong>Software :</strong> {data.terms.software}</li>}
                {data.terms.hardwares && <li><strong>Hardwares :</strong> {data.terms.hardwares}</li>}
                {data.terms.validity && <li><strong>Validity :</strong> {data.terms.validity}</li>}
                {data.terms.cancellation && <li><strong>Cancellation :</strong> {data.terms.cancellation}</li>}
              </ul>
            ) : (
              <ol className="list-decimal pl-4 space-y-0.5 text-gray-700">
                {settings.termsAndConditions.slice(0, documentType === "dc" ? 2 : 5).map((term, idx) => (
                  <li key={idx}>{term}</li>
                ))}
              </ol>
            )}
          </div>
        </div>

        {/* Declaration and Signatory Block */}
        <div className="mt-auto">
          {documentType === "invoice" && (
            <div className="grid grid-cols-2 border border-gray-400 text-xs mb-4">
              <div className="p-2 border-r border-gray-400">
                <strong className="block text-[10px] uppercase text-gray-500">Declaration :-</strong>
                <p className="text-[10px] text-gray-600 mt-1 leading-normal">
                  We declare that this Invoice shows the actual price of the goods described and that all particulars are true and correct.
                </p>
              </div>
              <div className="p-2 text-[10px]">
                <strong className="block text-gray-800 text-[11px]">Company Bank Account Details :-</strong>
                <p className="mt-1"><strong>Company Name :</strong> {settings.companyName}</p>
                <p><strong>Bank Name :</strong> {settings.bankName}</p>
                <p><strong>Account No :</strong> {settings.accountNo}</p>
                <p><strong>IFSC Code :</strong> {settings.ifscCode}</p>
                <p><strong>Branch :</strong> {settings.branch}</p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 border border-gray-400 min-h-[100px] text-xs">
            <div className="p-3 flex flex-col justify-between border-r border-gray-400">
              <span className="font-bold border-b pb-1">Recd. in Good Condition</span>
              <span className="text-gray-500 italic mt-8 text-[11px]">Customer's Signature with seal</span>
            </div>
            <div className="p-3 flex flex-col justify-between text-right">
              <span className="font-bold">For {settings.companyName}</span>
              <div className="my-2 flex justify-end">
                {/* Visual Seal Stamp mimicking the blue authorized signatory seal from PDFs */}
                <div className="w-20 h-20 border-2 border-dashed border-blue-600 rounded-full flex flex-col items-center justify-center text-[8px] text-blue-600 font-bold rotate-12 opacity-80">
                  <span>SP COMPUTER</span>
                  <span className="my-0.5">S. Kumar</span>
                  <span>CHENNAI</span>
                </div>
              </div>
              <span className="font-bold text-gray-800 text-[11px]">Authorized Signatory</span>
            </div>
          </div>

          <div className="flex justify-between items-center text-[10px] text-gray-500 mt-4 border-t pt-2 border-gray-200">
            <span>{settings.invoiceFooter}</span>
            <span>Page 1/1</span>
          </div>
        </div>

      </div>
    </div>
  );
}
