import React from 'react';
import { Printer } from 'lucide-react';
import PrintHeader from './PrintHeader';

const CompanyHeader = React.memo(() => {
  return (
    <>
      <PrintHeader />
      <div className="company-header no-print w-full mb-6 pb-4 border-b-2 border-[#991b1b]">
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between mb-4">
          <div className="flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left">
            <img 
              src="/logo-branding.jpg" 
              alt="PURVEYOLS Logo" 
              referrerPolicy="no-referrer"
              className="h-[70px] w-[70px] object-contain rounded-lg border border-slate-200 bg-white p-1"
              onError={(e: any) => {
                e.target.style.display = 'none';
              }}
            />
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#991b1b] tracking-wider leading-none">
                PURVEYOLS
              </h1>
              <p className="text-[10px] sm:text-xs font-bold text-[#991b1b] uppercase tracking-widest mt-1">
                Building and Civil Contractors
              </p>
            </div>
          </div>
          
          <div className="text-center md:text-right max-w-full md:max-w-md flex flex-col items-center md:items-end text-slate-800 dark:text-slate-200">
            <p className="text-[11px] font-semibold leading-relaxed">
              Plot No. 8, Buchi Road - Northmead, P.O. Box NH 87 Lusaka, Zambia
            </p>
            <p className="text-[10px] mt-1 leading-relaxed">
              <strong>Tel:</strong> +260 211 235354 | <strong>Mobile:</strong> +260 977 393879 / +260 977 393879
            </p>
            <p className="text-[10px] leading-relaxed">
              <strong>Email:</strong> purveyols@gmail.com
            </p>
            <button
              onClick={() => window.print()}
              className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-750 border border-slate-250 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs rounded-lg cursor-pointer transition-all no-print shadow-xs"
              title="Print this page"
            >
              <Printer className="h-3.5 w-3.5 text-slate-500" />
              Print Page
            </button>
          </div>
        </div>
      </div>
    </>
  );
});

CompanyHeader.displayName = 'CompanyHeader';

export default CompanyHeader;
