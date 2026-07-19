import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Paper, Typography, Box, Card, CardContent, CardActions,
  Button, Alert, CircularProgress, TextField, Dialog, DialogTitle, DialogContent, DialogActions, Tooltip, Chip
} from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';
import SendIcon from '@mui/icons-material/Send';
import api from '../../api/axios';
import BackButton from '../../components/BackButton';
import CompanyHeader from '../../components/CompanyHeader';
import SharePrintUploadDownloadToolbar from '../../components/SharePrintUploadDownloadToolbar';

const AdvertisedProjects = () => {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  
  // Bid modal
  const [openBid, setOpenBid] = useState(false);
  const [selectedProject, setSelectedProject] = useState<any | null>(null);
  const [bidAmount, setBidAmount] = useState('');
  const [proposalDetails, setProposalDetails] = useState('');

  const fetchAdvertised = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/api/advertised-projects');
      setProjects(res.data || []);
    } catch (err) {
      setError('Failed to fetch advertised projects.');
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
    } catch (err) {
      alert('Failed to sync project feeds from external portals');
    } finally {
      setFetching(false);
    }
  };

  const handleOpenBid = (project: any) => {
    setSelectedProject(project);
    setBidAmount('');
    setProposalDetails('');
    setOpenBid(true);
  };

  const handleSumitBid = async () => {
    if (!selectedProject) return;
    if (!bidAmount || !proposalDetails) {
      alert('Please fill all fields');
      return;
    }
    try {
      await api.post(`/api/advertised-projects/${selectedProject.id}/bid`, {
        bidAmount: Number(bidAmount),
        proposalDetails
      });
      alert('Your bid proposal has been submitted successfully!');
      setOpenBid(false);
      navigate('/bids');
    } catch (err) {
      alert('Failed to submit project bid');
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
          category: row.category || 'Building'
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

  const filteredProjects = projects.filter(p => 
    p.title.toLowerCase().includes(search.toLowerCase()) ||
    p.client.toLowerCase().includes(search.toLowerCase()) ||
    p.description.toLowerCase().includes(search.toLowerCase())
  );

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
            return (
              <Box key={p.id}>
                <Card variant="outlined" sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                  <CardContent sx={{ flexGrow: 1 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                      <Typography variant="subtitle2" color="primary">
                        Ref: {p.referenceNumber}
                      </Typography>
                      <Chip 
                        label={isLive ? "Live" : "Archived"} 
                        size="small" 
                        sx={{ 
                          fontWeight: 'bold', 
                          fontSize: '0.7rem',
                          height: '20px',
                          backgroundColor: isLive ? '#10b981' : '#64748b', 
                          color: '#fff' 
                        }} 
                      />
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
                    <Typography variant="caption" sx={{ display: 'block', mt: 2, fontWeight: 'bold', color: isLive ? 'success.main' : 'error.main' }}>
                      Closing Date: {p.closingDate} {isLive ? '(Active)' : '(Expired)'}
                    </Typography>
                  </CardContent>
                  <CardActions sx={{ justifyContent: 'flex-end', p: 2 }}>
                    <Button 
                      variant="contained" 
                      size="small" 
                      onClick={() => handleOpenBid(p)}
                      disabled={!isLive}
                      color={isLive ? "primary" : "inherit"}
                    >
                      {isLive ? "Submit Bid Proposal" : "Bidding Closed"}
                    </Button>
                  </CardActions>
                </Card>
              </Box>
            );
          })}
        </Box>
      )}

      <Dialog open={openBid} onClose={() => setOpenBid(false)} fullWidth maxWidth="sm">
        <DialogTitle>Submit Bid Proposal</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
          {selectedProject && (
            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              Project: <strong>{selectedProject.title}</strong>
            </Typography>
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
          <Button variant="contained" startIcon={<SendIcon />} onClick={handleSumitBid}>
            Submit Bid
          </Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
};

export default AdvertisedProjects;
