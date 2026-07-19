// src/components/ReferenceMaterialModal.tsx
import React, { useState, useMemo } from 'react';
import {
  X, Search, ZoomIn, ZoomOut, Maximize2, Sparkles, BookOpen,
  Layers, Check, Eye, HelpCircle, FileText, ChevronRight
} from 'lucide-react';
import {
  Dialog, DialogTitle, DialogContent, TextField, Box, Tabs, Tab,
  IconButton, Button, Card, CardContent, Typography, Grid, Chip, Tooltip,
  Alert
} from '@mui/material';

export interface ReferenceDiagram {
  id: string;
  title: string;
  page: number;
  category: string;
  tags: string[];
  src: string;
  description: string;
  value?: number; // Potential depth, thickness, or constant
  unit?: string;
}

// Generate the list of 76 page-by-page diagrams from the public directory
const generateCivilEstimatesIndex = (): ReferenceDiagram[] => {
  const list: ReferenceDiagram[] = [];
  
  // Specific mapped sheets with rich details for major pages
  const specificPages: Record<number, Partial<ReferenceDiagram>> = {
    4: {
      title: "General Takeoff & Measurement Rules",
      category: "General Rules",
      tags: ["takeoff", "measurement", "general", "standards"],
      description: "Fundamental rules for technical civil measurements, including standard units of measurement (SABS 1200) and measurement tolerances for brickwork, excavation, and structural concrete takeoff."
    },
    6: {
      title: "Earthworks & Bulk Excavation Standards",
      category: "Earthworks",
      tags: ["excavation", "earthworks", "soil", "grading", "foundation"],
      description: "Standard methods for classifying excavations (soft, intermediate, hard rock) and bulking/compaction factors for common Zambian soil conditions."
    },
    7: {
      title: "Trench Excavation & Soil Constants",
      category: "Earthworks",
      tags: ["trench", "soil", "excavation", "foundation"],
      description: "Trench width standards for strip footings, slope angle guidelines for safety battering, and volume multipliers for various clay and loam mixtures."
    },
    8: {
      title: "Foundation Footings & Concrete Thickness",
      category: "Concrete",
      tags: ["concrete", "footing", "foundation", "slab", "c15", "mix"],
      value: 0.225,
      unit: "m",
      description: "ZABS standard footing dimensions for load-bearing single-skin and double-skin walls. Includes cement bag calculation tables for C15 mass concrete."
    },
    9: {
      title: "Surface Bed Slab & Sub-Base Standards",
      category: "Concrete",
      tags: ["slab", "sub-base", "concrete", "surface bed", "c20"],
      value: 0.150,
      unit: "m",
      description: "Typical industrial and domestic surface bed slab specifications. Recommended sub-base stone grading and minimum slab thicknesses for standard load cases."
    },
    10: {
      title: "Reinforcement Steel (BRC Mesh) Specifications",
      category: "Concrete",
      tags: ["mesh", "brc", "ref", "reinforcement", "steel", "slab"],
      description: "Welded steel wire fabric (BRC fabric mesh Ref 245, Ref 395, Ref 617) specification charts. Detail drawings for concrete cover and overlapping guidelines."
    },
    11: {
      title: "Steel Rebar Diameters & Weight Tables",
      category: "Concrete",
      tags: ["rebar", "steel", "weight", "sabs 920", "diameter"],
      description: "Comprehensive rebar diameter (Y8 to Y40) cross-reference tables yielding unit weight in kg/m matching SABS 920 and British Standard Grade 500 requirements."
    },
    12: {
      title: "Brickwork Material Quantities Index",
      category: "Masonry",
      tags: ["brickwork", "blockwork", "bricks", "quantities", "zabs"],
      description: "Masonry standard showing quantities of 100mm, 150mm, and 200mm solid and hollow concrete blocks required per square meter, factoring standard 10mm mortar joints."
    },
    13: {
      title: "Damp Proof Course (DPC) & Membrane Details",
      category: "Masonry",
      tags: ["dpc", "membrane", "dampness", "brickwork", "waterproof"],
      description: "Damp-proof course specifications for plinth wall levels. Detail drawings of flashing, vertical DPC at door frames, and heavy-duty polythene membranes."
    },
    14: {
      title: "Mortar Consumption Rates & Ratios Table",
      category: "Masonry",
      tags: ["mortar", "cement", "sand", "ratios", "mix"],
      value: 0.010,
      unit: "m",
      description: "Cement bag and sand volume consumption rates per cubic meter of wet mortar. Standard mix designs (1:3, 1:4, 1:5, 1:6) for load-bearing vs partition walling."
    },
    15: {
      title: "External Boundary Wall Detail Drawings",
      category: "Masonry",
      tags: ["boundary", "pillar", "wall", "masonry", "blockwork"],
      description: "Structural design details for free-standing boundary walls with reinforced brick columns. Spacing limits, wind loading constraints, and foundation beam reinforcement."
    },
    16: {
      title: "Wall Plaster & Render Specification Diagrams",
      category: "Plaster & Screed",
      tags: ["plaster", "render", "wall", "mix", "thickness"],
      value: 0.015,
      unit: "m",
      description: "Zambian standard single-coat and double-coat plastering instructions for internal and external brick faces. Maximum aggregate sizing and wetting protocols."
    },
    17: {
      title: "Floor Screed & Granolithic Finishes",
      category: "Plaster & Screed",
      tags: ["screed", "floor", "granolithic", "finish", "cement"],
      value: 0.030,
      unit: "m",
      description: "Material composition and thickness requirements for floor screeds and hard-wearing granolithic floor renders. Includes guidelines for dynamic expansion joint locations."
    },
    18: {
      title: "Roofing Timber Truss Takeoff Standards",
      category: "Roofing & Timber",
      tags: ["roofing", "truss", "timber", "pitch", "rafter", "purlin"],
      description: "SABS standard timber truss sizes (38x114, 50x76, 50x152) and spacing guidelines. Overlapping rules for galvanized corrugated steel roof sheeting."
    },
    19: {
      title: "Drainage Channels & Open V-Drain Sections",
      category: "Drainage",
      tags: ["drainage", "v-drain", "trench", "concrete", "stormwater"],
      description: "Typical precast and cast-in-situ concrete drainage channels. Cross-sectional area equations and discharge capacities based on slope gradient."
    },
    20: {
      title: "Culvert & Drainage Pipe Standard Drawings",
      category: "Drainage",
      tags: ["culvert", "pipe", "invert", "drainage", "road"],
      value: 600,
      unit: "mm",
      description: "Standard road-crossing portal and circular concrete pipe culvert details. Bedding class requirements (A, B, C cradles) under differing traffic wheel load cases."
    },
    23: {
      title: "Roadwork Base Course & Gravel Slabs",
      category: "Road Works",
      tags: ["road", "base course", "gravel", "subgrade", "compaction"],
      value: 0.150,
      unit: "m",
      description: "Flexible pavement specifications including subgrade preparation, G4/G5 gravel base courses, and mandatory density tests (95% Mod AASHTO)."
    },
    24: {
      title: "Asphalt Surfacing & Prime Coat Rates",
      category: "Road Works",
      tags: ["asphalt", "primer", "tar", "road", "hot mix"],
      description: "Hot mix asphalt surfacing rates, prime coat application thresholds (1.0 L/m²), and binder spray temperature specifications."
    },
    25: {
      title: "Concrete Mix Designs & Dry Density Tables",
      category: "Concrete",
      tags: ["concrete", "mix", "density", "cement", "strength", "c25", "c30"],
      description: "Volumetric ratios mapped to target compressive strengths (10MPa to 40MPa). Detailed gravel/stone proportions and slump limits for casting."
    },
    26: {
      title: "Masonry Bricklaying Daily Productivity Output",
      category: "Masonry",
      tags: ["productivity", "labour", "output", "bricklaying", "bricklayer"],
      description: "Estimated output rates in square meters per day for skilled bricklayers under various working heights and block types in Southern African regions."
    },
    27: {
      title: "Plastering Daily Performance Norms",
      category: "Plaster & Screed",
      tags: ["plastering", "productivity", "labour", "performance"],
      description: "Standard daily target square meters for internal wall plastering, ceiling skimming, and external cement dashing per labor team."
    },
    28: {
      title: "Painting Surface Prep & Material Coverage",
      category: "Painting",
      tags: ["painting", "coverage", "paint", "undercoat", "emulsion"],
      description: "Typical coverage rates for primer, undercoats, PVA acrylic, and gloss enamel paints on brick, concrete, drywall, and wooden panels."
    },
    35: {
      title: "Septic Tank Structural Cross-Section",
      category: "Drainage",
      tags: ["septic", "tank", "sewage", "structural", "reinforced"],
      description: "Dual-chamber domestic brick and concrete septic tank detailed design. Volume requirements per occupant, inlet/outlet baffle details, and access slabs."
    },
    36: {
      title: "Soakaway Trench & French Drain Layouts",
      category: "Drainage",
      tags: ["soakaway", "drain", "trench", "percolation", "soil"],
      description: "Infiltration soakaway layouts using stone boulders and geotextile wraps. Formula to calculate length based on soil percolation speeds."
    },
    37: {
      title: "Elevated Water Tank Tower Steel Frame Design",
      category: "Structural Steel",
      tags: ["tank", "tower", "steel", "angle iron", "wind load", "structure"],
      description: "Welded angle iron structural details for 5,000L and 10,000L JoJo water tanks. Member sizes, cross-bracing spacing, and anchor bolt footings."
    },
    40: {
      title: "Interlocking Paving & Sand Blinding Details",
      category: "Road Works",
      tags: ["paving", "interlocking", "sand", "blinding", "driveway"],
      value: 0.080,
      unit: "m",
      description: "Installation standards for 60mm domestic and 80mm heavy-industrial interlocking concrete paving blocks. Grade course preparation and joints sanding."
    }
  };

  // Generate complete sequence 4 to 79
  const pageNumbers = [4];
  for (let p = 6; p <= 79; p++) {
    pageNumbers.push(p);
  }

  pageNumbers.forEach(p => {
    const formattedPage = String(p).padStart(3, '0');
    const specific = specificPages[p];
    
    list.push({
      id: `civil-est-p${p}`,
      title: specific?.title || `Zambian Civil Estimates Page ${p}`,
      page: p,
      category: specific?.category || "General Standards",
      tags: specific?.tags || ["civil", "estimates", "zambian standard", "drawing"],
      src: `/civil estimates/CIVIL_ESTIMATE_2[1].pdf-image-${formattedPage}.png`,
      description: specific?.description || `Detailed schematic diagram and estimating quantities reference table extracted from Zambian Civil Estimates manual, page ${p}. Offers SABS/ZABS conforming metrology data for quantity surveying takeoff calculations.`,
      value: specific?.value,
      unit: specific?.unit
    });
  });

  // Add the public/images constants as well
  list.push(
    {
      id: 'mortar-table',
      title: 'ZABS C30 Mortar Mix Consumption Rates',
      page: 0,
      category: 'Masonry',
      tags: ['mortar', 'brickwork', 'cement', 'sand', 'mix ratios', 'zabs'],
      src: '/images/mortar-table.png',
      description: 'Official mortar consumption rate metrics. Yields cement pockets and sand tonnage per cubic meter of masonry work based on mortar joint thickness.',
      value: 0.010,
      unit: 'm'
    },
    {
      id: 'plaster-12mm',
      title: '12mm Internal Wall Plaster Specification',
      page: 0,
      category: 'Plaster & Screed',
      tags: ['plaster', 'render', 'internal', '12mm', 'zabs', 'sabs'],
      src: '/images/plaster-12mm.png',
      description: 'ZABS specification for smooth internal wall finishes. Detailing aggregate sand screening and layer application thickness of exactly 12mm.',
      value: 0.012,
      unit: 'm'
    },
    {
      id: 'plaster-15mm',
      title: '15mm External Single-Coat Render',
      page: 0,
      category: 'Plaster & Screed',
      tags: ['plaster', 'render', 'external', '15mm', 'rough', 'weatherproofing'],
      src: '/images/plaster-15mm.png',
      description: 'Specification diagram for weathering external walls. Establishes a robust 15mm single render barrier with specialized damp block additives.',
      value: 0.015,
      unit: 'm'
    },
    {
      id: 'plaster-20mm',
      title: '20mm Heavy-Duty Floor Screed / Multi-Coat Render',
      page: 0,
      category: 'Plaster & Screed',
      tags: ['screed', 'heavy duty', 'render', '20mm', 'multi-coat', 'foundation'],
      src: '/images/plaster-20mm.png',
      description: 'High-strength render layer for damp-proof structures, moisture defense plinths, and robust level screeds. Features maximum structural aggregate sizing.',
      value: 0.020,
      unit: 'm'
    }
  );

  return list;
};

export const REFERENCE_DIAGRAMS_INDEX = generateCivilEstimatesIndex();

interface ReferenceMaterialModalProps {
  open: boolean;
  onClose: () => void;
  onApplyParameter?: (value: number, name: string) => void;
  currentValue?: number;
  initialDiagramId?: string | null;
}

export default function ReferenceMaterialModal({
  open,
  onClose,
  onApplyParameter,
  currentValue,
  initialDiagramId
}: ReferenceMaterialModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [selectedDiagram, setSelectedDiagram] = useState<ReferenceDiagram | null>(REFERENCE_DIAGRAMS_INDEX[1]); // Default to first earthworks sheet
  const [zoomLevel, setZoomLevel] = useState(1);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  // Update selected diagram if parent specifies initialDiagramId
  React.useEffect(() => {
    if (initialDiagramId) {
      const found = REFERENCE_DIAGRAMS_INDEX.find(d => d.id === initialDiagramId);
      if (found) {
        setSelectedDiagram(found);
        setZoomLevel(1);
        setDragOffset({ x: 0, y: 0 });
        
        // Also ensure active category filter matches if the preselected item is not visible under current filter
        if (activeCategory !== 'All' && found.category !== activeCategory) {
          setActiveCategory('All');
        }
      }
    }
  }, [initialDiagramId, open]);

  const categories = useMemo(() => {
    const cats = new Set<string>();
    REFERENCE_DIAGRAMS_INDEX.forEach(d => cats.add(d.category));
    return ['All', ...Array.from(cats)].sort();
  }, []);

  const filteredDiagrams = useMemo(() => {
    return REFERENCE_DIAGRAMS_INDEX.filter(d => {
      const q = searchQuery.toLowerCase();
      const matchesSearch = 
        d.title.toLowerCase().includes(q) ||
        d.description.toLowerCase().includes(q) ||
        d.category.toLowerCase().includes(q) ||
        d.tags.some(t => t.toLowerCase().includes(q)) ||
        `page ${d.page}`.includes(q);
      
      const matchesCategory = activeCategory === 'All' || d.category === activeCategory;
      return matchesSearch && matchesCategory;
    });
  }, [searchQuery, activeCategory]);

  const handleDiagramClick = (diagram: ReferenceDiagram) => {
    setSelectedDiagram(diagram);
    setZoomLevel(1);
    setDragOffset({ x: 0, y: 0 });
  };

  const handleZoomIn = () => setZoomLevel(prev => Math.min(prev + 0.25, 3));
  const handleZoomOut = () => setZoomLevel(prev => Math.max(prev - 0.25, 1));
  const handleResetZoom = () => {
    setZoomLevel(1);
    setDragOffset({ x: 0, y: 0 });
  };

  // Drag pan controls for zoomed images
  const handleMouseDown = (e: React.MouseEvent) => {
    if (zoomLevel === 1) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX - dragOffset.x, y: e.clientY - dragOffset.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setDragOffset({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y
    });
  };

  const handleMouseUp = () => setIsDragging(false);

  const handleApply = (diagram: ReferenceDiagram) => {
    if (onApplyParameter && diagram.value !== undefined) {
      onApplyParameter(diagram.value, diagram.title);
      onClose();
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="lg"
      fullWidth
      slotProps={{
        paper: {
          className: 'animate-modal-fade-in'
        } as any
      }}
      sx={{ '& .MuiDialog-paper': { height: '85vh', borderRadius: '16px' } }}
    >
      <DialogTitle sx={{ p: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #e2e8f0', bgcolor: '#f8fafc' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <BookOpen className="h-6 w-6 text-blue-600" />
          <Box>
            <Typography variant="subtitle1" sx={{ fontWeight: '800', color: '#0f172a' }}>
              ZABS / SABS Civil Estimating Standards & Metrology Diagrams
            </Typography>
            <Typography variant="caption" color="textSecondary" sx={{ display: 'block' }}>
              Takeoff parameters & construction specifications index (76 dynamic manual pages + standard details)
            </Typography>
          </Box>
        </Box>
        <IconButton onClick={onClose} size="small" sx={{ border: '1px solid #e2e8f0' }}>
          <X className="h-4 w-4" />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ p: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        {/* Search & Category Tabs */}
        <Box sx={{ p: 2, bg: '#ffffff', borderBottom: '1px solid #e2e8f0', display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 2, alignItems: 'center' }}>
          <TextField
            variant="outlined"
            size="small"
            placeholder="Search mix designs, brickwork, excavation, page numbers..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            slotProps={{
              input: {
                startAdornment: <Search className="h-4 w-4 text-slate-400 mr-2" />
              }
            } as any}
            sx={{ width: { xs: 'full', md: '350px' } }}
          />

          <Tabs
            value={activeCategory}
            onChange={(e, v) => setActiveCategory(v)}
            variant="scrollable"
            scrollButtons="auto"
            textColor="primary"
            indicatorColor="primary"
            sx={{ flex: 1, minHeight: '36px', '& .MuiTab-root': { minHeight: '36px', py: 1, textTransform: 'none', fontWeight: 'bold', fontSize: '0.75rem' } }}
          >
            {categories.map(cat => (
              <Tab key={cat} value={cat} label={cat === 'All' ? 'All Diagrams' : cat} />
            ))}
          </Tabs>
        </Box>

        {/* Master-Detail Split Screen */}
        <Box sx={{ flex: 1, display: 'flex', minHeight: 0 }}>
          {/* Left: Searchable Master List */}
          <Box sx={{ width: '35%', borderRight: '1px solid #e2e8f0', overflowY: 'auto', p: 2, bgcolor: '#f8fafc' }}>
            <Typography variant="caption" sx={{ fontWeight: '800', color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '1.5px', display: 'block', mb: 1 }}>
              Matching Drawings ({filteredDiagrams.length})
            </Typography>

            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              {filteredDiagrams.length > 0 ? (
                filteredDiagrams.map(diagram => {
                  const isSelected = selectedDiagram?.id === diagram.id;
                  return (
                    <Card
                      id={`diagram-card-${diagram.id}`}
                      key={diagram.id}
                      onClick={() => handleDiagramClick(diagram)}
                      variant="outlined"
                      sx={{
                        p: 1.5,
                        cursor: 'pointer',
                        borderColor: isSelected ? 'primary.main' : '#e2e8f0',
                        bgcolor: isSelected ? 'blue.50/30' : '#ffffff',
                        transition: 'all 0.2s',
                        '&:hover': { borderColor: 'primary.main', bgcolor: '#fdfdfd' }
                      }}
                    >
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                        <Chip
                          label={diagram.category}
                          size="small"
                          sx={{ fontSize: '0.6rem', height: '18px', fontWeight: '800', bgcolor: '#eff6ff', color: '#1e40af' }}
                        />
                        {diagram.page > 0 && (
                          <Typography variant="caption" sx={{ fontWeight: 'bold', color: 'text.secondary' }}>
                            Page {diagram.page}
                          </Typography>
                        )}
                      </Box>
                      <Typography variant="subtitle2" sx={{ fontWeight: 'bold', fontSize: '0.75rem', color: '#1e293b', lineHeight: 1.3 }}>
                        {diagram.title}
                      </Typography>
                      <Typography variant="caption" color="textSecondary" sx={{ mt: 0.5, display: 'block', lineClamp: 2, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {diagram.description}
                      </Typography>
                    </Card>
                  );
                })
              ) : (
                <Box sx={{ py: 6, textAlign: 'center' }}>
                  <BookOpen className="h-8 w-8 text-slate-300 mx-auto mb-2" />
                  <Typography variant="caption" color="textSecondary" sx={{ display: 'block' }}>
                    No standard diagrams match your query.
                  </Typography>
                </Box>
              )}
            </Box>
          </Box>

          {/* Right: Detailed Viewer with Interactive Preview & Scaling */}
          <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', bgcolor: '#0f172a' }}>
            {selectedDiagram ? (
              <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                {/* Metrology & Specifications Summary Info Bar */}
                <Box sx={{ bg: 'rgba(15, 23, 42, 0.95)', p: 2, borderBottom: '1px solid rgba(255,255,255,0.1)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box>
                    <Typography variant="subtitle2" sx={{ color: '#ffffff', fontWeight: 'bold' }}>
                      {selectedDiagram.title}
                    </Typography>
                    <Typography variant="caption" sx={{ color: '#94a3b8', display: 'block', mt: 0.5 }}>
                      {selectedDiagram.description}
                    </Typography>
                  </Box>

                  {/* Quick Action Button to Import Parameters */}
                  {selectedDiagram.value !== undefined && (
                    <Button
                      variant="contained"
                      color="success"
                      size="small"
                      startIcon={<Check className="h-3 w-3" />}
                      onClick={() => handleApply(selectedDiagram)}
                      sx={{ textTransform: 'none', fontWeight: 'bold', shrink: 0 }}
                    >
                      Apply {selectedDiagram.value} {selectedDiagram.unit}
                    </Button>
                  )}
                </Box>

                {/* Main Zoomable & Pannable Canvas area */}
                <Box
                  sx={{
                    flex: 1,
                    position: 'relative',
                    overflow: 'hidden',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: zoomLevel > 1 ? (isDragging ? 'grabbing' : 'grab') : 'default'
                  }}
                  onMouseDown={handleMouseDown}
                  onMouseMove={handleMouseMove}
                  onMouseUp={handleMouseUp}
                  onMouseLeave={handleMouseUp}
                >
                  <Box
                    sx={{
                      transition: isDragging ? 'none' : 'transform 0.15s ease-out',
                      transform: `scale(${zoomLevel}) translate(${dragOffset.x / zoomLevel}px, ${dragOffset.y / zoomLevel}px)`,
                      transformOrigin: 'center center',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: '100%',
                      height: '100%'
                    }}
                  >
                    <img
                      src={selectedDiagram.src}
                      alt={selectedDiagram.title}
                      referrerPolicy="no-referrer"
                      style={{
                        maxWidth: '90%',
                        maxHeight: '90%',
                        objectFit: 'contain',
                        pointerEvents: zoomLevel > 1 ? 'none' : 'auto',
                        borderRadius: '8px',
                        backgroundColor: '#ffffff',
                        boxShadow: '0 10px 25px -5px rgba(0,0,0,0.4)'
                      }}
                      onError={(e: any) => {
                        // Fallback image in case diagram path is not found (useful for development)
                        e.target.src = "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?q=80&w=600&auto=format&fit=crop";
                      }}
                    />
                  </Box>

                  {/* Floating Canvas Zoom Controls */}
                  <Box sx={{ position: 'absolute', bottom: 16, right: 16, display: 'flex', gap: 1, bgcolor: 'rgba(15,23,42,0.85)', backdropFilter: 'blur(4px)', p: 0.5, borderRadius: '8px', border: '1px solid rgba(255,255,255,0.1)' }}>
                    <IconButton size="small" onClick={handleZoomIn} sx={{ color: '#ffffff' }} title="Zoom In">
                      <ZoomIn className="h-4 w-4" />
                    </IconButton>
                    <IconButton size="small" onClick={handleZoomOut} sx={{ color: '#ffffff' }} title="Zoom Out">
                      <ZoomOut className="h-4 w-4" />
                    </IconButton>
                    <IconButton size="small" onClick={handleResetZoom} sx={{ color: '#ffffff' }} title="Reset Zoom">
                      <Maximize2 className="h-4 w-4" />
                    </IconButton>
                  </Box>
                </Box>
              </Box>
            ) : (
              <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2, p: 4, color: '#94a3b8' }}>
                <BookOpen className="h-12 w-12 text-slate-600 animate-pulse" />
                <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                  No Sheet Selected
                </Typography>
                <Typography variant="caption" align="center" sx={{ maxWidth: '280px' }}>
                  Select a reference page or blueprint drawing from the master list on the left to start metrological evaluation.
                </Typography>
              </Box>
            )}
          </Box>
        </Box>
      </DialogContent>
    </Dialog>
  );
}
