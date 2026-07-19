import React, { useState } from 'react';
import { Search, X, Check, BookOpen, Layers, Info, ArrowRight } from 'lucide-react';

interface ReferenceMaterial {
  id: string;
  title: string;
  category: string;
  src: string;
  description: string;
  value: number; // thickness/depth in meters
  specText: string;
}

const REFERENCE_MATERIALS: ReferenceMaterial[] = [
  {
    id: 'plaster-12mm',
    title: '12mm Wall Plaster Specification',
    category: 'Plaster / Finish',
    src: '/images/plaster-12mm.png',
    description: 'Standard 12mm internal plaster finish for masonry walls. Often applied on smooth concrete brickwork for a pristine base layer.',
    value: 0.012,
    specText: 'SABS/ZABS standard single-coat internal plaster'
  },
  {
    id: 'plaster-15mm',
    title: '15mm Wall Plaster Specification',
    category: 'Plaster / Finish',
    src: '/images/plaster-15mm.png',
    description: 'Standard 15mm external plaster finish or single coat internal render on rough brickwork to smooth out surface imperfections.',
    value: 0.015,
    specText: 'SABS/ZABS standard single-coat external/rough plaster'
  },
  {
    id: 'plaster-20mm',
    title: '20mm Heavy Duty Render',
    category: 'Plaster / Heavy Render',
    src: '/images/plaster-20mm.png',
    description: 'Standard 20mm thick multi-coat render or flooring screeds for high-exposure damp areas or robust structural protection.',
    value: 0.020,
    specText: 'SABS/ZABS standard multi-coat heavy duty render'
  },
  {
    id: 'mortar-table',
    title: 'Mortar Mix & Consumption Ratios Table',
    category: 'Masonry / Brickwork',
    src: '/images/mortar-table.png',
    description: 'Reference table detailing cement and sand consumption rates per cubic meter of mortar, bricklaying, and joint pointing.',
    value: 0.010, // Default joint mortar thickness
    specText: 'ZABS C30 mortar specification table'
  }
];

interface ReferenceMaterialBrowserProps {
  isOpen: boolean;
  onClose: () => void;
  onApplySlabDepth: (depth: number) => void;
  currentDepth: number;
}

export default function ReferenceMaterialBrowser({
  isOpen,
  onClose,
  onApplySlabDepth,
  currentDepth
}: ReferenceMaterialBrowserProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedItem, setSelectedItem] = useState<ReferenceMaterial | null>(null);

  if (!isOpen) return null;

  const categories = ['All', ...Array.from(new Set(REFERENCE_MATERIALS.map(m => m.category)))];

  const filteredMaterials = REFERENCE_MATERIALS.filter(m => {
    const matchesSearch = m.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.specText.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesCategory = selectedCategory === 'All' || m.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  const handleApply = (item: ReferenceMaterial) => {
    onApplySlabDepth(item.value);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-55 animate-fade-in no-print" style={{ zIndex: 9999 }}>
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-4xl max-h-[85vh] overflow-hidden flex flex-col shadow-2xl">
        {/* Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/40">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-5 w-5 text-blue-500" />
            <div className="text-left">
              <h3 className="text-white font-bold text-sm">Reference Material Browser</h3>
              <p className="text-[11px] text-slate-400">Search and import standard metrology diagrams and parameters for real-time CAD takeoff estimation</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white rounded-lg transition-all cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Filter & Search Bar */}
        <div className="p-4 bg-slate-950/20 border-b border-slate-800/60 flex flex-col sm:flex-row gap-3 items-center">
          <div className="relative w-full sm:flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input 
              type="text"
              placeholder="Search specifications, drawings, and descriptions..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-950/50 text-white pl-9 pr-4 py-2 text-xs rounded-xl border border-slate-800 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all placeholder:text-slate-500"
            />
          </div>
          <div className="flex gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 text-[10px] font-bold rounded-lg uppercase tracking-wider transition-all whitespace-nowrap cursor-pointer ${
                  selectedCategory === cat 
                    ? 'bg-blue-600 text-white' 
                    : 'bg-slate-800 hover:bg-slate-750 text-slate-400 hover:text-slate-200 border border-slate-850'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 md:grid-cols-12 gap-5 bg-slate-900/40">
          {/* List section */}
          <div className="md:col-span-5 space-y-3 max-h-[50vh] md:max-h-[55vh] overflow-y-auto pr-1">
            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest block px-1 text-left">
              Available Standards ({filteredMaterials.length})
            </span>
            {filteredMaterials.length > 0 ? (
              filteredMaterials.map(item => {
                const isCurrent = currentDepth === item.value;
                const isSelected = selectedItem?.id === item.id;
                return (
                  <div
                    key={item.id}
                    onClick={() => setSelectedItem(item)}
                    className={`p-3.5 rounded-xl border cursor-pointer text-left transition-all group ${
                      isSelected 
                        ? 'bg-blue-950/20 border-blue-600/60 shadow-lg shadow-blue-950/10' 
                        : 'bg-slate-950/30 border-slate-850 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1 min-w-0">
                        <span className="text-[8px] bg-slate-800 text-slate-400 font-extrabold uppercase tracking-widest px-1.5 py-0.5 rounded">
                          {item.category}
                        </span>
                        <h4 className="text-xs font-bold text-slate-200 group-hover:text-white transition-colors truncate">
                          {item.title}
                        </h4>
                      </div>
                      {isCurrent && (
                        <span className="text-[8px] bg-emerald-500/15 text-emerald-400 font-extrabold px-1.5 py-0.5 rounded-full shrink-0">
                          Active
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-400 line-clamp-2 mt-2 leading-relaxed">
                      {item.description}
                    </p>
                    <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-slate-800/40">
                      <span className="text-[9px] text-slate-500 font-mono">
                        Import Standard: <strong className="text-blue-400 font-extrabold">{item.value * 1000}mm</strong>
                      </span>
                      <span className="text-[9px] text-blue-500 group-hover:translate-x-0.5 transition-transform flex items-center gap-0.5 font-bold">
                        View Details <ArrowRight className="h-2.5 w-2.5" />
                      </span>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-12 bg-slate-950/10 border border-dashed border-slate-850 rounded-xl">
                <Info className="h-6 w-6 text-slate-500 mx-auto mb-2" />
                <p className="text-xs text-slate-400">No matching specification found.</p>
                <p className="text-[10px] text-slate-500 mt-1">Try refining your search keywords or selecting another category.</p>
              </div>
            )}
          </div>

          {/* Details / Preview section */}
          <div className="md:col-span-7 flex flex-col h-full min-h-[300px] md:min-h-0">
            {selectedItem ? (
              <div className="flex-1 bg-slate-950/30 border border-slate-850 rounded-2xl p-4 flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  {/* Category & Title */}
                  <div className="flex items-start justify-between border-b border-slate-800/60 pb-3">
                    <div className="text-left space-y-1">
                      <span className="text-[8px] bg-blue-500/10 text-blue-400 font-black uppercase tracking-widest px-2 py-0.5 rounded-md">
                        {selectedItem.category}
                      </span>
                      <h3 className="text-sm font-bold text-white mt-1">
                        {selectedItem.title}
                      </h3>
                      <p className="text-[9px] text-slate-400 font-mono italic">
                        {selectedItem.specText}
                      </p>
                    </div>
                  </div>

                  {/* Diagram / Image Rendering */}
                  <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 flex items-center justify-center min-h-[140px] max-h-[220px] overflow-hidden group relative">
                    <img
                      src={selectedItem.src}
                      alt={selectedItem.title}
                      className="max-w-full max-h-[200px] object-contain rounded-lg transition-transform group-hover:scale-[1.02] duration-300"
                      referrerPolicy="no-referrer"
                    />
                  </div>

                  {/* Details Description */}
                  <div className="space-y-1.5 bg-slate-950/40 p-3 rounded-xl border border-slate-850/60 text-[10px] leading-relaxed text-left">
                    <span className="text-[8px] text-slate-500 font-black uppercase tracking-widest block">Metrology Description</span>
                    <p className="text-slate-300 font-sans">{selectedItem.description}</p>
                  </div>
                </div>

                {/* Apply Panel */}
                <div className="pt-3 border-t border-slate-800/60 flex items-center justify-between gap-3">
                  <div className="text-left space-y-0.5">
                    <span className="text-[8px] text-slate-500 uppercase tracking-widest font-black block">Standard Depth Parameter</span>
                    <p className="text-xs font-black text-white font-mono">
                      {selectedItem.value * 1000} mm <span className="text-[10px] text-slate-400 font-normal">({selectedItem.value}m)</span>
                    </p>
                  </div>
                  <button
                    onClick={() => handleApply(selectedItem)}
                    className="bg-blue-600 hover:bg-blue-500 text-white font-bold py-2 px-5 rounded-xl text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-lg active:scale-95 shrink-0"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Apply Standard Parameter
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex-1 bg-slate-950/20 border border-dashed border-slate-850 rounded-2xl p-8 flex flex-col items-center justify-center text-center space-y-2.5">
                <Layers className="h-8 w-8 text-slate-600 animate-pulse" />
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">No Material Selected</h4>
                <p className="text-[10px] text-slate-500 max-w-[240px] leading-relaxed">
                  Select a standard specification drawing from the list on the left to inspect detailed diagrams and apply parameters directly.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
