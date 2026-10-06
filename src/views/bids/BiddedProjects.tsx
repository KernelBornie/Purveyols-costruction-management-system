import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Paper, Typography, Box, Table, TableHead, TableRow, TableCell, TableBody,
  Chip, IconButton, Tooltip, Alert, CircularProgress, Button, Dialog, DialogTitle, DialogContent, DialogActions, TextField
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import RefreshIcon from '@mui/icons-material/Refresh';
import EditIcon from '@mui/icons-material/Edit';
import LaunchIcon from '@mui/icons-material/Launch';
import LibraryBooksIcon from '@mui/icons-material/LibraryBooks';
import api from '../../api/axios';
import BackButton from '../../components/BackButton';
import CompanyHeader from '../../components/CompanyHeader';
import SharePrintUploadDownloadToolbar from '../../components/SharePrintUploadDownloadToolbar';
import { Tender } from '../../types';

const BiddedProjects = () => {
  const navigate = useNavigate();
  const [bids, setBids] = useState<any[]>([]);
  const [tenders, setTenders] = useState<Tender[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Edit dialog
  const [openEdit, setOpenEdit] = useState(false);
  const [selectedBid, setSelectedBid] = useState<any | null>(null);
  const [editAmount, setEditAmount] = useState('');
  const [editDetails, setEditDetails] = useState('');

  const fetchBids = async () => {
    setLoading(true);
    setError(null);
    try {
      const [res, stateRes] = await Promise.all([
        api.get('/api/bids'),
        api.get('/api/state')
      ]);
      setBids(res.data || []);
      setTenders(stateRes.data?.tenders || []);
    } catch (err) {
      setError('Failed to fetch bidded projects history.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBids();
  }, []);

  const handleOpenEdit = (bid: any) => {
    setSelectedBid(bid);
    setEditAmount(bid.bidAmount.toString());
    setEditDetails(bid.proposalDetails);
    setOpenEdit(true);
  };

  const handleUpdateBid = async () => {
    if (!selectedBid) return;
    try {
      await api.put(`/api/bids/${selectedBid.id}`, {
        bidAmount: Number(editAmount),
        proposalDetails: editDetails
      });
      alert('Bid revised and re-locked successfully.');
      setOpenEdit(false);
      fetchBids();
    } catch (err) {
      alert('Failed to update bid');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Withraw and delete this bid proposal permanently?')) return;
    try {
      await api.delete(`/api/bids/${id}`);
      fetchBids();
    } catch (err) {
      alert('Failed to withdraw bid');
    }
  };

  const handleConvertToProject = async (id: string) => {
    if (!window.confirm('Promote this winning bid to a fully active, budgeted Project Charter?')) return;
    try {
      await api.post(`/api/bids/${id}/convert-to-project`);
      alert('Winning bid promoted to a live active project successfully!');
      navigate('/projects');
    } catch (err) {
      alert('Failed to convert bid to active project');
    }
  };

  const handleConvertToTender = async (id: string) => {
    if (!window.confirm('Forward this bid records as an active internal Tender Board filing?')) return;
    try {
      await api.post(`/api/bids/${id}/convert-to-tender`);
      alert('Bid forwarded to internal Tenders board successfully!');
      navigate('/tenders');
    } catch (err) {
      alert('Failed to forward bid to tenders board');
    }
  };

  const handleUploadBids = async (importedData: any[]) => {
    try {
      for (const row of importedData) {
        await api.post('/api/bids', {
          advertisedProjectTitle: row.advertisedProjectTitle,
          bidAmount: Number(row.bidAmount) || 100000,
          proposalDetails: row.proposalDetails || 'Standard construction bid proposal.',
          submissionDate: row.submissionDate || new Date().toISOString().slice(0, 10),
          status: row.status || 'submitted'
        });
      }
      fetchBids();
      alert(`Successfully imported ${importedData.length} bids.`);
    } catch (err: any) {
      alert(`Import failed: ${err.message}`);
    }
  };

  const handleUpdateBidItem = async (updatedItem: any) => {
    try {
      await api.put(`/api/bids/${updatedItem.id}`, {
        bidAmount: Number(updatedItem.bidAmount),
        proposalDetails: updatedItem.proposalDetails,
        status: updatedItem.status
      });
      fetchBids();
    } catch (err: any) {
      alert(`Failed to update bid: ${err.message}`);
    }
  };

  return (
    <Paper sx={{ p: 2 }}>
      <CompanyHeader />
      <BackButton />
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, flexWrap: 'wrap' }}>
        <Typography variant="h5">Company Bids Ledger & History</Typography>
        <Button variant="outlined" startIcon={<RefreshIcon />} onClick={fetchBids}>
          Refresh
        </Button>
      </Box>

      <SharePrintUploadDownloadToolbar
        title="Bids Ledger"
        data={bids}
        onUpload={handleUploadBids}
        onUpdateItem={handleUpdateBidItem}
        fields={[
          { key: 'advertisedProjectTitle', label: 'Tender Title', type: 'string' },
          { key: 'bidAmount', label: 'Bid Amount', type: 'number' },
          { key: 'submissionDate', label: 'Submission Date', type: 'string' },
          { key: 'proposalDetails', label: 'Proposal Details', type: 'string' },
          { key: 'status', label: 'Status', type: 'string' }
        ]}
        customCsvTemplate="advertisedProjectTitle,bidAmount,submissionDate,proposalDetails,status"
      />

      <Box sx={{ mb: 2 }}>
        <div className="p-3 bg-sky-50/60 border border-sky-200 rounded-xl text-[11px] text-slate-600 leading-relaxed">
          Tender status reflects <strong>internal company approval</strong>.
          Bid status reflects the <strong>advertised client's response</strong>.
          A tender can be approved internally while its bid is still pending with the client.
        </div>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {loading ? (
        <CircularProgress />
      ) : bids.length === 0 ? (
        <Typography align="center" color="textSecondary" sx={{ py: 3 }}>
          No submitted bids found. Submit proposals through the "Portal Tenders" interface!
        </Typography>
      ) : (
        <Box sx={{ width: '100%', overflowX: 'auto' }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Project Tender Title</TableCell>
                <TableCell>Bid Value</TableCell>
                <TableCell>Submitted Date</TableCell>
                <TableCell>Linked Tender</TableCell>
                <TableCell>Proposal Summary</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {bids.map((b) => {
                const linkedTender = tenders.find(t => Boolean(t.sourceAdvertisedProjectId && t.sourceAdvertisedProjectId === b.advertisedProjectId));

                return (
                  <TableRow key={b.id}>
                    <TableCell style={{ fontWeight: 'bold' }}>
                      <div>{b.advertisedProjectTitle}</div>
                      {linkedTender && (
                        <div className="md:hidden mt-1">
                          <Chip
                            label={linkedTender.referenceNumber}
                            size="small"
                            clickable
                            onClick={() => navigate('/tenders')}
                            className={
                              linkedTender.status === 'pending_approval'
                                ? 'bg-amber-100 text-amber-700 border border-amber-300 animate-pulse font-bold'
                                : linkedTender.status === 'approved'
                                ? 'bg-emerald-100 text-emerald-700 border border-emerald-300 font-bold'
                                : 'bg-slate-100 text-slate-700 border border-slate-300'
                            }
                            sx={{ cursor: 'pointer', fontWeight: 600, fontSize: '0.7rem', height: 20 }}
                          />
                        </div>
                      )}
                    </TableCell>
                    <TableCell style={{ fontWeight: '600' }}>ZK {Number(b.bidAmount).toLocaleString()}</TableCell>
                    <TableCell>{b.submissionDate}</TableCell>
                    <TableCell>
                      {linkedTender ? (
                        <Chip
                          label={linkedTender.referenceNumber}
                          size="small"
                          clickable
                          onClick={() => navigate('/tenders')}
                          className={
                            linkedTender.status === 'pending_approval' || linkedTender.status === 'pending'
                              ? 'bg-amber-100 text-amber-700 border border-amber-300 animate-pulse font-bold'
                              : linkedTender.status === 'approved'
                              ? 'bg-emerald-100 text-emerald-700 border border-emerald-300 font-bold'
                              : 'bg-slate-100 text-slate-700 border border-slate-300'
                          }
                          sx={{ cursor: 'pointer', fontWeight: 600, fontSize: '0.75rem' }}
                        />
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell style={{ maxWidth: 300, textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                      {b.proposalDetails}
                    </TableCell>
                    <TableCell>
                      {b.status === 'won' && <Chip label="Won" size="small" color="success" />}
                      {b.status === 'lost' && <Chip label="Lost" size="small" color="error" />}
                      {b.status === 'submitted' && <Chip label="Submitted" size="small" color="info" />}
                      {b.status === 'pending' && <Chip label="Pending Review" size="small" color="warning" />}
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', gap: 0.5 }}>
                        <Tooltip title="Edit Bid Proposal">
                          <IconButton size="small" onClick={() => handleOpenEdit(b)} color="primary">
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        {b.status === 'won' && (
                          <>
                            <Tooltip title="Initialize Live Project">
                              <IconButton size="small" onClick={() => handleConvertToProject(b.id)} color="success">
                                <LaunchIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Filing as Approved Tender">
                              <IconButton size="small" onClick={() => handleConvertToTender(b.id)} color="secondary">
                                <LibraryBooksIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </>
                        )}
                        <Tooltip title="Withdraw Bid">
                          <IconButton size="small" onClick={() => handleDelete(b.id)} color="error">
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Box>
      )}

      <Dialog open={openEdit} onClose={() => setOpenEdit(false)} fullWidth maxWidth="sm">
        <DialogTitle>Revise Bid Proposal</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
          <TextField
            label="Bid Amount (ZMW)"
            type="number"
            fullWidth
            value={editAmount}
            onChange={(e) => setEditAmount(e.target.value)}
          />
          <TextField
            label="Proposal & Execution Details"
            multiline
            rows={4}
            fullWidth
            value={editDetails}
            onChange={(e) => setEditDetails(e.target.value)}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenEdit(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleUpdateBid}>Save Changes</Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
};

export default BiddedProjects;
