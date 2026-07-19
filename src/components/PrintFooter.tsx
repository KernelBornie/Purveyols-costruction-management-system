import React, { useEffect, useState } from 'react';

export default function PrintFooter() {
  const [timestamp, setTimestamp] = useState('');

  useEffect(() => {
    // Standard format for print timestamp
    const now = new Date();
    const formatted = now.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });
    setTimestamp(formatted);
  }, []);

  return (
    <div className="print-footer hidden print:flex fixed bottom-0 left-0 right-0 justify-between items-center text-[9px] text-slate-500 border-t border-slate-200 pt-2 bg-white w-full z-50">
      <div className="flex flex-col text-left">
        <span className="font-bold text-slate-700">Purveyols Building and Civil Contractors</span>
        <span className="text-slate-400">Plot No. 8, Buchi Road - Northmead, Lusaka, Zambia | Tel: +260 211 235354</span>
      </div>
      <div className="flex flex-col text-right items-end">
        <span className="print-page-number font-medium"></span>
        <span className="text-slate-400 font-mono">Printed on: {timestamp}</span>
      </div>
    </div>
  );
}
