import React from 'react';
import { CompanyInfo } from '../types';

interface PrintHeaderProps {
  company?: CompanyInfo;
}

export default function PrintHeader({ company }: PrintHeaderProps) {
  let currentCompany = company;
  if (!currentCompany) {
    try {
      const cached = localStorage.getItem('purveyols_cached_state');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed.company) {
          currentCompany = parsed.company;
        }
      }
    } catch (e) {
      console.warn('Could not parse cached state in PrintHeader:', e);
    }
  }

  // Exact fallback to match the requested global print details
  if (!currentCompany || !currentCompany.address.includes('Buchi Road')) {
    currentCompany = {
      name: 'PURVEYOLS',
      address: 'Plot No. 8, Buchi Road - Northmead, P.O. Box NH 87 Lusaka, Zambia',
      phone: '+260 211 235354 | Mobile: +260 977 393879 / +260 977 393879',
      email: 'purveyols@gmail.com',
      website: 'www.purveyols.com',
      logo: '/logo-branding.jpg',
      taxId: 'ZM-TX-10928374'
    };
  }

  return (
    <div id="pil-print-header" className="hidden print:block w-full border-b-2 border-red-800 pb-4 mb-6 print-header">
      <div className="flex justify-between items-center">
        <div className="flex items-center space-x-4">
          <img 
            src="/logo-branding.jpg" 
            alt="PURVEYOLS Logo" 
            className="h-16 w-16 rounded-lg object-contain border border-red-200 p-1 bg-white"
            referrerPolicy="no-referrer"
            onError={(e: any) => {
              // fallback if logo fails to load
              e.target.style.display = 'none';
            }}
          />
          <div>
            <h1 className="text-xl font-extrabold tracking-wider uppercase text-red-600">
              {currentCompany.name || 'PURVEYOLS'}
            </h1>
            <p className="text-xs font-bold tracking-widest uppercase text-red-600">
              Building and Civil Contractors
            </p>
            {currentCompany.taxId && (
              <p className="text-[10px] text-red-500 font-mono mt-0.5">
                TPIN / TAX ID: {currentCompany.taxId}
              </p>
            )}
          </div>
        </div>
        <div className="text-right text-xs text-red-600 space-y-0.5 max-w-sm">
          <p className="font-semibold">{currentCompany.address}</p>
          <p><strong>Tel:</strong> +260 211 235354 | <strong>Mobile:</strong> +260 977 393879 / +260 977 393879</p>
          <p><strong>Email:</strong> {currentCompany.email}</p>
          {currentCompany.website && <p><strong>Web:</strong> {currentCompany.website}</p>}
        </div>
      </div>
    </div>
  );
}