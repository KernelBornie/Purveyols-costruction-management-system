import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { jsPDF } from 'jspdf';
import {
  Paper, Typography, Box, Card, CardContent, CardActions,
  Button, Alert, CircularProgress, TextField, Dialog, DialogTitle,
  DialogContent, DialogActions, Chip, IconButton
} from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';
import SendIcon from '@mui/icons-material/Send';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import CloudDownloadIcon from '@mui/icons-material/CloudDownload';
import DescriptionIcon from '@mui/icons-material/Description';
import PrintIcon from '@mui/icons-material/Print';
import GavelIcon from '@mui/icons-material/Gavel';
import CloseIcon from '@mui/icons-material/Close';

import api from '../../api/axios';
import BackButton from '../../components/BackButton';
import CompanyHeader from '../../components/CompanyHeader';
import SharePrintUploadDownloadToolbar from '../../components/SharePrintUploadDownloadToolbar';
import { AdvertisedProject, UploadedFile } from '../../types';
import { downloadFile } from '../../utils/fileHandler';

const AdvertisedProjects = () => {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<AdvertisedProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  // New Workflow State
  const [reservedDocs, setReservedDocs] = useState<Record<string, UploadedFile[]>>({});
  const [fetchingTemplateFor, setFetchingTemplateFor] = useState<string | null>(null);
  const [submittingFor, setSubmittingFor] = useState<string | null>(null);
  const [openPreview, setOpenPreview] = useState(false);
  const [previewProject, setPreviewProject] = useState<AdvertisedProject | null>(null);

  // Bid modal
  const [openBid, setOpenBid] = useState(false);
  const [selectedProject, setSelectedProject] = useState<AdvertisedProject | null>(null);
  const [bidAmount, setBidAmount] = useState('');
  const [proposalDetails, setProposalDetails] = useState('');

  const fetchAdvertised = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/api/advertised-projects');
      const loadedProjects: AdvertisedProject[] = res.data || [];
      setProjects(loadedProjects);

      const docsMap: Record<string, UploadedFile[]> = {};
      loadedProjects.forEach(p => {
        if (p.reservedDocuments && p.reservedDocuments.length > 0) {
          docsMap[p.id] = p.reservedDocuments;
        }
      });

      try {
        const bulkRes = await api.get('/api/advertised-projects/reserved-documents');
        if (bulkRes.data && typeof bulkRes.data === 'object') {
          Object.assign(docsMap, bulkRes.data);
        }
      } catch (bulkErr) {
        console.warn('Bulk reserved documents endpoint optional check:', bulkErr);
      }

      setReservedDocs(docsMap);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to fetch advertised projects.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdvertised();
  }, []);

  const handleSyncFeeds = async () => {
    setFetching(true);
    try {
      await api.post('/api/advertised-projects/fetch');
      alert('Sourced and updated project tenders from RSS/news feeds successfully!');
      fetchAdvertised();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to sync project feeds from external portals');
    } finally {
      setFetching(false);
    }
  };

  const handleFetchAndReserveTemplate = async (project: AdvertisedProject) => {
    setFetchingTemplateFor(project.id);
    try {
      const res = await api.post(`/api/advertised-projects/${project.id}/fetch-template`);
      const docs: UploadedFile[] = res.data.documents || [];
      setReservedDocs(prev => ({ ...prev, [project.id]: docs }));
      if (docs.length > 0) {
        alert(`Successfully fetched and reserved ${docs.length} official template document(s) for "${project.title}".`);
      } else {
        alert(`No downloadable template files were detected at the source portal for "${project.title}".`);
      }
    } catch (err: any) {
      alert(err.response?.data?.message || err.message || 'Failed to fetch and reserve template documents.');
    } finally {
      setFetchingTemplateFor(null);
    }
  };

  const handleSubmitToTenderBoard = async (project: AdvertisedProject) => {
    const currentDocs = reservedDocs[project.id] || [];
    if (currentDocs.length === 0) {
      const shouldFetch = window.confirm("Fetch and reserve now before submitting?");
      if (shouldFetch) {
        await handleFetchAndReserveTemplate(project);
      }
    }

    const confirmed = window.confirm(`Submit '${project.title}' to Tenders Board for Director approval?`);
    if (!confirmed) return;

    setSubmittingFor(project.id);
    try {
      const docsToSubmit = reservedDocs[project.id] || [];
      const res = await api.post(`/api/advertised-projects/${project.id}/submit-to-tenders`, {
        reserveTemplate: true,
        attachReservedDocuments: true,
        documents: docsToSubmit
      });

      alert(`Tender submitted successfully! Reference Number: ${res.data.referenceNumber}`);
      await fetchAdvertised();
      navigate('/tenders');
    } catch (err: any) {
      alert(err.response?.data?.message || err.message || 'Failed to submit tender to Tenders Board.');
    } finally {
      setSubmittingFor(null);
    }
  };

  const handleExportAdvertisedPDF = (project: AdvertisedProject) => {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    const primaryColor = [15, 23, 42]; // Slate 900
    const secondaryColor = [14, 165, 233]; // Sky 500
    const lightBg = [248, 250, 252]; // Slate 50
    const borderGray = [226, 232, 240]; // Slate 200
    const textDark = [51, 65, 85]; // Slate 700

    const pageWidth = 210;
    const margin = 15;
    const contentWidth = pageWidth - 2 * margin; // 180mm

    let currentY = 15;

    // --- COMPANY HEADER ---
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
    doc.setLineWidth(0.5);
    doc.roundedRect(margin, currentY, contentWidth, 54, 3, 3, 'FD');

    // Logo graphic (blue block)
    doc.setFillColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
    doc.roundedRect(margin + 8, currentY + 8, 12, 12, 2, 2, 'F');
    doc.setDrawColor(255, 255, 255);
    doc.setLineWidth(0.8);
    doc.line(margin + 11, currentY + 16, margin + 11, currentY + 11);
    doc.line(margin + 14, currentY + 17, margin + 14, currentY + 13);
    doc.line(margin + 17, currentY + 16, margin + 17, currentY + 10);

    // Title PURVEYOLS
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(22);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text('PURVEYOLS', margin + 24, currentY + 14);

    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(115, 125, 140);
    doc.text('BUILDING & CIVIL CONTRACTORS', margin + 24, currentY + 18);

    // Centered address details
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(textDark[0], textDark[1], textDark[2]);
    doc.text('Plot No. 8, Buchi Road - Northmead, P.O. Box NH 87, Lusaka, Zambia', pageWidth / 2, currentY + 26, { align: 'center' });

    // Dividers/details
    doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
    doc.setLineWidth(0.2);
    doc.line(margin + 8, currentY + 31, margin + contentWidth - 8, currentY + 31);

    // Tel / Mobile / Email Info Row
    doc.setFontSize(8);
    doc.setFont('Helvetica', 'bold');
    doc.setTextColor(100, 110, 125);
    doc.text('TEL: ', margin + 12, currentY + 36);
    doc.setFont('Helvetica', 'normal');
    doc.setTextColor(textDark[0], textDark[1], textDark[2]);
    doc.text('+260 211 235354', margin + 21, currentY + 36);

    doc.setFont('Helvetica', 'bold');
    doc.setTextColor(100, 110, 125);
    doc.text('MOBILE: ', margin + 62, currentY + 36);
    doc.setFont('Helvetica', 'normal');
    doc.setTextColor(textDark[0], textDark[1], textDark[2]);
    doc.text('+260 977 393879 / +260 965 393879', margin + 77, currentY + 36);

    doc.setFont('Helvetica', 'bold');
    doc.setTextColor(100, 110, 125);
    doc.text('EMAIL: ', margin + 133, currentY + 36);
    doc.setFont('Helvetica', 'normal');
    doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
    doc.text('purveyols@gmail.com', margin + 146, currentY + 36);

    // Separator line under Header (1.1pt slate-900 underline)
    doc.setDrawColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.setLineWidth(1.1);
    doc.line(margin, currentY + 44, margin + contentWidth, currentY + 44);

    currentY += 56;

    // --- TITLE OF DOSSIER ---
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text('ADVERTISED PROJECT DOSSIER', pageWidth / 2, currentY + 6, { align: 'center' });

    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
    doc.text(`REF: ${project.referenceNumber}`, pageWidth / 2, currentY + 11, { align: 'center' });

    currentY += 18;

    // --- DATA TABLE ---
    const drawRow = (label: string, value: string, isCurrency = false) => {
      doc.setFillColor(lightBg[0], lightBg[1], lightBg[2]);
      doc.rect(margin, currentY, 50, 9, 'F');
      
      doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
      doc.setLineWidth(0.2);
      doc.rect(margin, currentY, contentWidth, 9, 'S');
      doc.line(margin + 50, currentY, margin + 50, currentY + 9);

      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(100, 110, 125);
      doc.text(label.toUpperCase(), margin + 4, currentY + 6);

      doc.setFont('Helvetica', isCurrency ? 'bold' : 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(isCurrency ? 16 : textDark[0], isCurrency ? 124 : textDark[1], isCurrency ? 65 : textDark[2]);
      doc.text(value, margin + 54, currentY + 6);

      currentY += 9;
    };

    drawRow('Title', project.title || 'Untitled');
    drawRow('Issuer Client', project.client || 'N/A');
    drawRow('Estimated Budget', project.budgetRange || 'N/A', true);
    drawRow('Category', project.category || 'N/A');
    drawRow('Closing Date', project.closingDate || 'N/A');
    drawRow('Status', (project.status || 'active').toUpperCase());
    drawRow('Source Portal', project.sourceUrl || 'Official Portal');

    currentY += 8;

    // --- SCOPE & DETAILS ---
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text('PROJECT SCOPE & ADVERTISED DETAILS', margin, currentY);

    doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
    doc.setLineWidth(0.3);
    doc.line(margin, currentY + 2, margin + contentWidth, currentY + 2);
    currentY += 6;

    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(textDark[0], textDark[1], textDark[2]);

    const descriptionText = project.description || 'No detailed scope description provided.';
    const splitDescription = doc.splitTextToSize(descriptionText, contentWidth - 8);
    const boxHeight = (splitDescription.length * 4.5) + 6;
    doc.setFillColor(254, 254, 254);
    doc.roundedRect(margin, currentY, contentWidth, boxHeight, 1.5, 1.5, 'FD');
    doc.text(splitDescription, margin + 4, currentY + 5);
    currentY += boxHeight + 8;

    // --- RESERVED DOCUMENTS INDEX ---
    const docs = reservedDocs[project.id] || project.reservedDocuments || [];
    if (docs.length > 0) {
      if (currentY + 25 > 265) {
        doc.addPage();
        currentY = 15;
      }
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.text('RESERVED TENDER TEMPLATE DOCUMENTS', margin, currentY);

      doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
      doc.setLineWidth(0.3);
      doc.line(margin, currentY + 2, margin + contentWidth, currentY + 2);
      currentY += 6;

      docs.forEach((docItem, index) => {
        if (currentY + 8 > 265) {
          doc.addPage();
          currentY = 15;
        }
        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(textDark[0], textDark[1], textDark[2]);
        doc.text(`[${index + 1}] ${docItem.name}`, margin + 2, currentY);

        doc.setFont('Helvetica', 'bold');
        doc.text(`Size: ${(docItem.size / 1024).toFixed(1)} KB | Source: ${project.sourceUrl || 'Portal Vault'}`, margin + 95, currentY);

        doc.setDrawColor(220, 225, 230);
        doc.setLineWidth(0.1);
        doc.line(margin, currentY + 2.5, margin + contentWidth, currentY + 2.5);
        currentY += 6;
      });
      currentY += 4;
    }

    // Footer at y≈272, oblique 7.5pt centered, fingerprint ADV-<id>
    const footerY = Math.max(currentY + 6, 272);
    doc.setFont('Helvetica', 'oblique');
    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184);
    doc.text('Official digital dossier compiled securely from PURVEYOLS Enterprise Resource Manager.', pageWidth / 2, footerY, { align: 'center' });
    doc.text(`Document Security Fingerprint: ADV-${project.id} | Generated at ${new Date().toLocaleString()}`, pageWidth / 2, footerY + 3.5, { align: 'center' });

    doc.save(`ADVERTISED-${project.referenceNumber}.pdf`);
  };

  const handleOpenBid = (project: AdvertisedProject) => {
    setSelectedProject(project);
    setBidAmount('');
    setProposalDetails('');
    setOpenBid(true);
  };

  const handleSubmitBid = async () => {
    if (!selectedProject) return;
    if (!bidAmount || !proposalDetails) {
      alert('Please fill all fields');
      return;
    }
    try {
      const attached = reservedDocs[selectedProject.id] || [];
      await api.post(`/api/advertised-projects/${selectedProject.id}/bid`, {
        bidAmount: Number(bidAmount),
        proposalDetails,
        attachedDocuments: attached
      });
      alert('Your bid proposal has been submitted successfully!');
      setOpenBid(false);
      navigate('/bids');
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to submit project bid');
    }
  };

  const handleUploadTenders = async (importedData: any[]) => {
    try {
      for (const row of importedData) {
        await api.post('/api/advertised-projects', {
          referenceNumber: row.referenceNumber || `REF-${Math.floor(Math.random() * 9000 + 1000)}`,
          title: row.title,
          client: row.client || 'Government Portal',
          budgetRange: row.budgetRange || 'ZMW 500,000',
          description: row.description || 'General construction tender board listing.',
          closingDate: row.closingDate || '2026-12-31',
          category: row.category || 'Building',
          sourceUrl: row.sourceUrl || ''
        });
      }
      fetchAdvertised();
      alert(`Successfully imported ${importedData.length} advertised tenders.`);
    } catch (err: any) {
      alert(`Import failed: ${err.message}`);
    }
  };

  const handleUpdateTender = async (updatedItem: any) => {
    try {
      await api.put(`/api/advertised-projects/${updatedItem.id}`, updatedItem);
      fetchAdvertised();
    } catch (err: any) {
      alert(`Failed to update tender: ${err.message}`);
    }
  };

  const todayStr = new Date().toISOString().slice(0, 10);
  const filteredProjects = projects.filter(p => {
    const isOngoing = (p.status !== 'closed' && p.status !== 'archived') && (!p.closingDate || p.closingDate >= todayStr);
    if (!isOngoing) return false;
    return (
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      p.client.toLowerCase().includes(search.toLowerCase()) ||
      p.description.toLowerCase().includes(search.toLowerCase())
    );
  });

  return (
    <Paper sx={{ p: 2 }}>
      <CompanyHeader />
      <BackButton />
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, flexWrap: 'wrap' }}>
        <Typography variant="h5">Portal Tenders & Advertised Projects</Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button variant="outlined" startIcon={<RefreshIcon />} onClick={fetchAdvertised}>
            Refresh
          </Button>
          <Button variant="contained" onClick={handleSyncFeeds} disabled={fetching}>
            {fetching ? 'Syncing feeds...' : 'Sync Portal Feeds'}
          </Button>
        </Box>
      </Box>

      <SharePrintUploadDownloadToolbar
        title="Advertised Tenders"
        data={projects}
        onUpload={handleUploadTenders}
        onUpdateItem={handleUpdateTender}
        fields={[
          { key: 'referenceNumber', label: 'Reference Number', type: 'string' },
          { key: 'title', label: 'Title', type: 'string' },
          { key: 'client', label: 'Client', type: 'string' },
          { key: 'budgetRange', label: 'Budget Range', type: 'string' },
          { key: 'description', label: 'Description', type: 'string' },
          { key: 'closingDate', label: 'Closing Date', type: 'string' },
          { key: 'category', label: 'Category', type: 'string' }
        ]}
        customCsvTemplate="referenceNumber,title,client,budgetRange,description,closingDate,category"
      />

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <TextField
        label="Search Tender Board"
        variant="outlined"
        size="small"
        fullWidth
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        sx={{ mb: 3 }}
      />

      {loading ? (
        <CircularProgress />
      ) : filteredProjects.length === 0 ? (
        <Typography align="center" color="textSecondary" sx={{ py: 3 }}>
          No advertised projects found on the portal. Click 'Sync Portal Feeds' to source active listings!
        </Typography>
      ) : (
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 3 }}>
          {filteredProjects.map((p) => {
            const isLive = new Date(p.closingDate) >= new Date() && (p.status === 'active' || p.status === 'open' || !p.status);
            const projectReservedDocs = reservedDocs[p.id] || [];
            const hasReservedDocs = projectReservedDocs.length > 0;
            const isSubmitted = Boolean(p.submittedTenderId);

            return (
              <Box key={p.id}>
                <Card variant="outlined" sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                  <CardContent sx={{ flexGrow: 1 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1, flexWrap: 'wrap', gap: 1 }}>
                      <Typography variant="subtitle2" color="primary">
                        Ref: {p.referenceNumber}
                      </Typography>
                      {/* Top-Right Chips in order: 1. N reserved, 2. Pending Approval, 3. Live/Archived */}
                      <Box sx={{ display: 'flex', gap: 0.8, alignItems: 'center' }}>
                        {hasReservedDocs && (
                          <Chip 
                            icon={<AttachFileIcon sx={{ fontSize: '0.85rem !important', color: '#fff !important' }} />}
                            label={`${projectReservedDocs.length} reserved`}
                            size="small"
                            sx={{ 
                              fontWeight: 'bold', 
                              fontSize: '0.7rem',
                              height: '20px',
                              backgroundColor: '#10b981', 
                              color: '#fff' 
                            }} 
                          />
                        )}
                        {isSubmitted && (
                          <Chip 
                            label="Pending Approval" 
                            size="small" 
                            sx={{ 
                              fontWeight: 'bold', 
                              fontSize: '0.7rem',
                              height: '20px',
                              backgroundColor: '#f59e0b', 
                              color: '#fff' 
                            }} 
                          />
                        )}
                        <Chip 
                          label="Ongoing Active" 
                          size="small" 
                          sx={{ 
                            fontWeight: 'bold', 
                            fontSize: '0.7rem',
                            height: '20px',
                            backgroundColor: '#10b981', 
                            color: '#fff' 
                          }} 
                        />
                      </Box>
                    </Box>
                    <Typography variant="h6" gutterBottom>
                      {p.title}
                    </Typography>
                    <Typography variant="body2" color="textSecondary" gutterBottom>
                      <strong>Issuer Client:</strong> {p.client}
                    </Typography>
                    <Typography variant="body2" color="textSecondary" gutterBottom>
                      <strong>Estimated Budget:</strong> {p.budgetRange || 'N/A'}
                    </Typography>
                    <Typography variant="body2" sx={{ mt: 1, lineClamp: 3, overflow: 'hidden' }}>
                      {p.description}
                    </Typography>
                    <Typography variant="caption" sx={{ display: 'block', mt: 2, fontWeight: 'bold', color: 'success.main' }}>
                      Closing Date: {p.closingDate} (Ongoing / Active)
                    </Typography>
                  </CardContent>

                  {/* Card actions: right-aligned, in order 1. Fetch & Reserve, 2. Docs (N), 3. Print PDF, 4. Submit to Tenders Board, 5. Bid Proposal */}
                  <CardActions sx={{ justifyContent: 'flex-end', p: 2, flexWrap: 'wrap', gap: 1 }}>
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<CloudDownloadIcon />}
                      disabled={fetchingTemplateFor === p.id}
                      onClick={() => handleFetchAndReserveTemplate(p)}
                    >
                      {fetchingTemplateFor === p.id ? 'Reserving...' : 'Fetch & Reserve'}
                    </Button>

                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<DescriptionIcon />}
                      disabled={!hasReservedDocs}
                      onClick={() => {
                        setPreviewProject(p);
                        setOpenPreview(true);
                      }}
                    >
                      Docs ({projectReservedDocs.length})
                    </Button>

                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<PrintIcon />}
                      onClick={() => handleExportAdvertisedPDF(p)}
                    >
                      Print PDF
                    </Button>

                    <Button
                      size="small"
                      variant="contained"
                      color="secondary"
                      startIcon={<GavelIcon />}
                      disabled={submittingFor === p.id || isSubmitted}
                      onClick={() => handleSubmitToTenderBoard(p)}
                    >
                      {isSubmitted ? 'Submitted' : submittingFor === p.id ? 'Submitting...' : 'Submit to Tenders Board'}
                    </Button>

                    <Button 
                      variant="contained" 
                      size="small" 
                      onClick={() => handleOpenBid(p)}
                      disabled={!isLive}
                      color={isLive ? "primary" : "inherit"}
                    >
                      {isLive ? "Bid Proposal" : "Bidding Closed"}
                    </Button>
                  </CardActions>
                </Card>
              </Box>
            );
          })}
        </Box>
      )}

      {/* Reserved Template Documents Preview Dialog */}
      <Dialog open={openPreview} onClose={() => setOpenPreview(false)} fullWidth maxWidth="sm">
        <DialogTitle sx={{ m: 0, p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          Reserved Template Documents
          <IconButton onClick={() => setOpenPreview(false)} size="small" aria-label="close">
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers>
          {previewProject && ((reservedDocs[previewProject.id] || []).length === 0) ? (
            <Typography variant="body2" color="textSecondary">
              No reserved documents found for this project.
            </Typography>
          ) : (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              {previewProject && (reservedDocs[previewProject.id] || []).map((doc, idx) => (
                <Paper key={doc.id || idx} variant="outlined" sx={{ p: 1.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box sx={{ overflow: 'hidden', mr: 1 }}>
                    <Typography variant="subtitle2" noWrap sx={{ fontWeight: 600 }}>
                      {doc.name}
                    </Typography>
                    <Typography variant="caption" color="textSecondary" sx={{ display: 'block' }}>
                      {doc.mimeType} • {(doc.size / 1024).toFixed(1)} KB
                    </Typography>
                  </Box>
                  <Button
                    size="small"
                    variant="outlined"
                    onClick={() => downloadFile(doc.filePath || doc.id, doc.name)}
                  >
                    Download
                  </Button>
                </Paper>
              ))}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          {previewProject && (
            <Button
              startIcon={<PrintIcon />}
              onClick={() => {
                handleExportAdvertisedPDF(previewProject);
              }}
            >
              Print PDF
            </Button>
          )}
          <Button onClick={() => setOpenPreview(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Submit Bid Proposal Modal */}
      <Dialog open={openBid} onClose={() => setOpenBid(false)} fullWidth maxWidth="sm">
        <DialogTitle>Submit Bid Proposal</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
          {selectedProject && (
            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              Project: <strong>{selectedProject.title}</strong>
            </Typography>
          )}
          {selectedProject && ((reservedDocs[selectedProject.id] || []).length > 0) && (
            <Alert severity="info">
              {(reservedDocs[selectedProject.id] || []).length} reserved template document(s) will be attached automatically.
            </Alert>
          )}
          <TextField
            label="Bid Amount (ZMW / USD)"
            type="number"
            fullWidth
            value={bidAmount}
            onChange={(e) => setBidAmount(e.target.value)}
          />
          <TextField
            label="Proposal & Execution Details"
            multiline
            rows={4}
            fullWidth
            placeholder="Outline your timeline, methodologies, key civil engineers assigned, and material estimates..."
            value={proposalDetails}
            onChange={(e) => setProposalDetails(e.target.value)}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenBid(false)}>Cancel</Button>
          <Button variant="contained" startIcon={<SendIcon />} onClick={handleSubmitBid}>
            Submit Bid
          </Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
};

export default AdvertisedProjects;
