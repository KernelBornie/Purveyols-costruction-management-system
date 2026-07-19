import React, { useEffect, useState } from 'react';
import { X, Download, Printer, FileText, AlertCircle, RefreshCw } from 'lucide-react';
import { UploadedFile } from '../types';
import { downloadFile } from '../utils/fileHandler';

interface DocumentViewerProps {
  document: UploadedFile | null;
  onClose: () => void;
}

const DocumentViewer = React.memo(({ document: doc, onClose }: DocumentViewerProps) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rawText, setRawText] = useState<string>('');
  const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
  const [csvData, setCsvData] = useState<any[]>([]);

  useEffect(() => {
    if (!doc) return;

    const isText = doc.mimeType.startsWith('text/') || ['csv', 'txt', 'json'].includes(doc.extension.toLowerCase());
    if (isText) {
      setLoading(true);
      setError(null);
      setRawText('');
      setCsvHeaders([]);
      setCsvData([]);

      fetch(doc.filePath)
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}: Failed to fetch file content`);
          return res.text();
        })
        .then((text) => {
          setRawText(text);

          if (doc.extension.toLowerCase() === 'csv') {
            // Simple parse CSV
            const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
            if (lines.length > 0) {
              const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
              setCsvHeaders(headers);

              const parsedRows = lines.slice(1).map((line) => {
                const cols = line.split(',').map(c => c.trim().replace(/^"|"$/g, ''));
                const rowObj: Record<string, string> = {};
                headers.forEach((h, idx) => {
                  rowObj[h] = cols[idx] !== undefined ? cols[idx] : '';
                });
                return rowObj;
              });
              setCsvData(parsedRows);
            }
          }
          setLoading(false);
        })
        .catch((err) => {
          console.error(err);
          setError(err.message || 'Failed to load file contents.');
          setLoading(false);
        });
    }
  }, [doc]);

  if (!doc) return null;

  const isImage = doc.mimeType.startsWith('image/') || ['png', 'jpg', 'jpeg', 'gif', 'svg'].includes(doc.extension.toLowerCase());
  const isPdf = doc.mimeType === 'application/pdf' || doc.extension.toLowerCase() === 'pdf';
  const isCsv = doc.extension.toLowerCase() === 'csv';
  const isTxt = doc.extension.toLowerCase() === 'txt';
  const isJson = doc.extension.toLowerCase() === 'json';

  const handlePrint = () => {
    if (isImage) {
      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      document.body.appendChild(iframe);
      const iframeDoc = iframe.contentWindow?.document || iframe.contentDocument;
      if (iframeDoc) {
        iframeDoc.open();
        iframeDoc.write(`
          <html>
            <head>
              <title>Print - ${doc.name}</title>
              <style>
                body { margin: 0; display: flex; justify-content: center; align-items: center; height: 100vh; background: #fff; }
                img { max-width: 100%; max-height: 100vh; object-fit: contain; }
                @page { size: auto; margin: 0; }
              </style>
            </head>
            <body>
              <img src="${doc.filePath}">
              <script>
                window.onload = function() {
                  setTimeout(() => {
                    window.print();
                    window.frameElement.remove();
                  }, 500);
                };
              </script>
            </body>
          </html>
        `);
        iframeDoc.close();
      }
    } else if (isPdf) {
      const printWindow = window.open(doc.filePath, '_blank');
      if (printWindow) {
        printWindow.focus();
      } else {
        alert("Pop-up blocked. Please allow pop-ups to print this PDF.");
      }
    } else if (isCsv && csvData.length > 0) {
      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      document.body.appendChild(iframe);
      const iframeDoc = iframe.contentWindow?.document || iframe.contentDocument;
      if (iframeDoc) {
        iframeDoc.open();
        iframeDoc.write(`
          <html>
            <head>
              <title>Print CSV - ${doc.name}</title>
              <style>
                body { padding: 20px; font-family: system-ui, -apple-system, sans-serif; }
                h2 { font-size: 16px; font-weight: bold; margin-bottom: 4px; color: #1e293b; }
                p { font-size: 10px; color: #64748b; margin-bottom: 20px; }
                table { width: 100%; border-collapse: collapse; }
                th, td { border: 1px solid #cbd5e1; padding: 6px 10px; font-size: 11px; text-align: left; }
                th { background-color: #f1f5f9; font-weight: bold; color: #334155; }
                @page { size: portrait; margin: 1.5cm; }
              </style>
            </head>
            <body>
              <h2>${doc.name}</h2>
              <p>Uploaded: ${doc.uploadDate} | Size: ${(doc.size / 1024).toFixed(1)} KB</p>
              <table>
                <thead>
                  <tr>
                    ${csvHeaders.map(h => `<th>${h}</th>`).join('')}
                  </tr>
                </thead>
                <tbody>
                  ${csvData.map(row => `
                    <tr>
                      ${csvHeaders.map(h => `<td>${row[h] !== undefined ? row[h] : ''}</td>`).join('')}
                    </tr>
                  `).join('')}
                </tbody>
              </table>
              <script>
                window.onload = function() {
                  setTimeout(() => {
                    window.print();
                    window.frameElement.remove();
                  }, 500);
                };
              </script>
            </body>
          </html>
        `);
        iframeDoc.close();
      }
    } else {
      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      document.body.appendChild(iframe);
      const iframeDoc = iframe.contentWindow?.document || iframe.contentDocument;
      if (iframeDoc) {
        iframeDoc.open();
        iframeDoc.write(`
          <html>
            <head>
              <title>Print Text - ${doc.name}</title>
              <style>
                body { padding: 30px; font-family: monospace; white-space: pre-wrap; font-size: 12px; color: #1e293b; }
              </style>
            </head>
            <body>
              ${rawText.replace(/</g, '&lt;').replace(/>/g, '&gt;')}
              <script>
                window.onload = function() {
                  setTimeout(() => {
                    window.print();
                    window.frameElement.remove();
                  }, 500);
                };
              </script>
            </body>
          </html>
        `);
        iframeDoc.close();
      }
    }
  };

  return (
    <div id="document-viewer-modal" className="fixed inset-0 bg-slate-950/75 flex items-center justify-center p-4 z-50 backdrop-blur-xs">
      <div className="bg-white rounded-3xl border border-slate-150 shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col h-[85vh] animate-fade-in">
        {/* Header toolbar */}
        <div className="bg-[#0d3b66] p-5 text-white flex justify-between items-center shrink-0">
          <div className="min-w-0 pr-4">
            <h3 className="text-sm font-bold flex items-center gap-2 truncate">
              <FileText className="h-4.5 w-4.5 text-amber-400 shrink-0" />
              <span className="truncate">{doc.name}</span>
            </h3>
            <p className="text-[10px] text-slate-300 mt-0.5 truncate font-mono">
              Ext: {doc.extension.toUpperCase()} | MIME: {doc.mimeType} | Size: {(doc.size / 1024).toFixed(1)} KB | Uploaded: {doc.uploadDate}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handlePrint}
              className="inline-flex items-center space-x-1 bg-white/10 hover:bg-white/20 text-white font-semibold py-1.5 px-3 rounded-lg text-xs cursor-pointer transition-colors border border-white/10"
              title="Print document in original quality"
            >
              <Printer className="h-4 w-4" />
              <span className="hidden sm:inline">Print</span>
            </button>
            <button
              onClick={() => downloadFile(doc.id, doc.name)}
              className="inline-flex items-center space-x-1 bg-sky-500 hover:bg-sky-600 text-slate-900 font-bold py-1.5 px-3 rounded-lg text-xs cursor-pointer transition-colors"
              title="Download file"
            >
              <Download className="h-4 w-4" />
              <span className="hidden sm:inline">Download</span>
            </button>
            <button 
              onClick={onClose}
              className="p-1.5 hover:bg-white/10 rounded-lg text-slate-300 hover:text-white cursor-pointer ml-1"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Content body */}
        <div className="flex-1 bg-slate-50 p-6 overflow-auto min-h-0 flex flex-col justify-center items-center relative">
          {loading ? (
            <div className="flex flex-col items-center gap-3 text-slate-500">
              <RefreshCw className="h-8 w-8 animate-spin text-sky-500" />
              <span className="text-xs font-semibold">Reading original binary stream...</span>
            </div>
          ) : error ? (
            <div className="max-w-md text-center p-6 bg-white border border-rose-100 rounded-2xl shadow-sm space-y-3">
              <AlertCircle className="h-10 w-10 text-rose-500 mx-auto" />
              <h4 className="font-bold text-slate-800 text-sm">Failed to Preview Document</h4>
              <p className="text-xs text-slate-500">{error}</p>
              <button
                onClick={() => downloadFile(doc.id, doc.name)}
                className="inline-flex items-center space-x-1.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2 px-4 rounded-xl text-xs"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download Original Instantly</span>
              </button>
            </div>
          ) : isImage ? (
            <div className="bg-white p-3 border border-slate-150 rounded-2xl shadow-xs max-h-full max-w-full flex justify-center items-center overflow-auto">
              <img 
                src={doc.filePath} 
                alt={doc.name} 
                referrerPolicy="no-referrer"
                className="max-h-[60vh] max-w-full object-contain rounded-lg" 
              />
            </div>
          ) : isPdf ? (
            <iframe 
              src={doc.filePath} 
              className="w-full h-full border border-slate-150 rounded-2xl shadow-xs bg-white" 
              title={doc.name}
            />
          ) : isCsv && csvData.length > 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden w-full h-full flex flex-col">
              <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center shrink-0">
                <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider font-mono">LIVE PRESERVED CSV VIEW</span>
                <span className="text-xs font-bold text-slate-700">{csvData.length} records detected</span>
              </div>
              <div className="flex-1 overflow-auto min-h-0 text-[11px] font-mono">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-slate-500 font-bold border-b border-slate-150 sticky top-0 uppercase tracking-wide">
                      {csvHeaders.map((header, i) => (
                        <th key={i} className="py-2 px-4 whitespace-nowrap bg-slate-50">{header}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {csvData.map((row, rowIdx) => (
                      <tr key={rowIdx} className="hover:bg-slate-50/50 transition-colors">
                        {csvHeaders.map((header, colIdx) => (
                          <td key={colIdx} className="py-2 px-4 whitespace-nowrap">{row[header] !== undefined ? String(row[header]) : ''}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : isTxt || isJson ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-sm w-full h-full flex flex-col overflow-hidden">
              <div className="p-3 border-b border-slate-850 bg-slate-950 flex justify-between items-center shrink-0">
                <span className="text-[10px] text-sky-400 font-extrabold uppercase tracking-wider font-mono">DECODED ASCII STREAM</span>
              </div>
              <pre className="flex-1 overflow-auto min-h-0 p-5 text-[11px] font-mono text-sky-400/90 whitespace-pre leading-relaxed select-text">
                {rawText}
              </pre>
            </div>
          ) : (
            // Formats with no browser-native viewer (Word, Excel, DWG, ZIP, etc.)
            <div className="max-w-md text-center p-8 bg-white border border-slate-150 rounded-2xl shadow-sm space-y-4">
              <div className="h-16 w-16 bg-sky-50 text-sky-600 rounded-2xl flex items-center justify-center mx-auto border border-sky-100">
                <FileText className="h-8 w-8" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm">Pre-Compiled Sandbox Object</h4>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Original pre-compiled raw format <span className="font-mono font-bold text-slate-600 uppercase">.{doc.extension}</span>. 
                  Preserved byte-for-byte with cryptographic file hashing. Download to inspect and edit inside native tools.
                </p>
              </div>
              <div className="bg-slate-50 rounded-xl p-3 text-left space-y-1.5 border border-slate-100 font-mono text-[10px] text-slate-500">
                <div className="flex justify-between">
                  <span>MIME TYPE:</span>
                  <span className="font-semibold text-slate-700">{doc.mimeType}</span>
                </div>
                <div className="flex justify-between">
                  <span>BYTE SIZE:</span>
                  <span className="font-semibold text-slate-700">{(doc.size / 1024).toFixed(2)} KB</span>
                </div>
                <div className="flex justify-between">
                  <span>HASH PATH:</span>
                  <span className="font-semibold text-slate-700 truncate max-w-[200px]">{doc.filePath}</span>
                </div>
              </div>
              <button
                onClick={() => downloadFile(doc.id, doc.name)}
                className="w-full inline-flex items-center justify-center space-x-2 bg-sky-500 hover:bg-sky-600 text-slate-900 font-bold py-2.5 px-4 rounded-xl text-xs uppercase tracking-wider shadow-sm transition-colors cursor-pointer"
              >
                <Download className="h-4 w-4" />
                <span>Download & Inspect File</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
});

DocumentViewer.displayName = 'DocumentViewer';
export default DocumentViewer;
