import React, { useState, useEffect } from 'react';
import {
  Paper, Typography, Box, Table, TableHead, TableRow, TableCell, TableBody,
  Chip, IconButton, Tooltip, Alert, CircularProgress, Button, Tabs, Tab, TextField, Select, MenuItem, InputLabel, FormControl
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import RefreshIcon from '@mui/icons-material/Refresh';
import EditIcon from '@mui/icons-material/Edit';
import BrushIcon from '@mui/icons-material/Brush';
import AddIcon from '@mui/icons-material/Add';
import api from '../../api/axios';
import BackButton from '../../components/BackButton';
import { useNavigate } from 'react-router-dom';
import CompanyHeader from '../../components/CompanyHeader';
import SharePrintUploadDownloadToolbar from '../../components/SharePrintUploadDownloadToolbar';

const DrawingList = ({ onSelectDrawing }: { onSelectDrawing?: (drawing: any) => void }) => {
  const [drawings, setDrawings] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [categoryTab, setCategoryTab] = useState('All');
  const [search, setSearch] = useState('');
  const navigate = useNavigate();

  const savedUser = localStorage.getItem('purveyols_user');
  const currentUser = savedUser ? JSON.parse(savedUser) : null;
  const isTopStaff = currentUser && (currentUser.role === 'director' || currentUser.role === 'admin' || currentUser.role === 'civil-engineer');

  const fetchDrawings = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/api/drawings');
      setDrawings(res.data || []);
      
      const stateRes = await api.get('/api/state');
      if (stateRes.data && stateRes.data.projects) {
        setProjects(stateRes.data.projects);
      }
    } catch (err) {
      setError('Failed to fetch drawing sheets.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDrawings();
  }, []);

  const handleDelete = async (id: string) => {
    if (!isTopStaff) {
      alert('Forbidden: Deletions are restricted to Senior/Top Staff (Director, Admin, Civil Engineer) only.');
      return;
    }
    if (!window.confirm('Delete this drawing blueprint permanently?')) return;
    try {
      await api.delete(`/api/drawings/${id}`);
      fetchDrawings();
    } catch (err) {
      alert('Failed to delete drawing sheet');
    }
  };

  const handleEditDrawing = (drawing: any) => {
    if (onSelectDrawing) {
      onSelectDrawing(drawing);
    } else {
      alert(`Opening Drawing Tool for: ${drawing.title}`);
    }
  };

  const categories = ['All', 'Architectural', 'Structural', 'Electrical', 'Plumbing'];

  const handleUploadDrawings = async (importedData: any[]) => {
    try {
      for (const row of importedData) {
        await api.post('/api/drawings', {
          sheetNumber: row.sheetNumber || `SHT-${Math.floor(Math.random() * 900 + 100)}`,
          title: row.title,
          category: row.category || 'Architectural',
          revisionNumber: row.revisionNumber || 'R0',
          status: row.status || 'under_review',
          projectId: row.projectId || ''
        });
      }
      fetchDrawings();
      alert(`Successfully imported ${importedData.length} drawing sheets.`);
    } catch (err: any) {
      alert(`Import failed: ${err.message}`);
    }
  };

  const handleUpdateDrawingItem = async (updatedItem: any) => {
    try {
      await api.put(`/api/drawings/${updatedItem.id}`, updatedItem);
      fetchDrawings();
    } catch (err: any) {
      alert(`Failed to update drawing: ${err.message}`);
    }
  };

  const filteredDrawings = drawings.filter(d => {
    const matchesCategory = categoryTab === 'All' || d.category === categoryTab;
    
    const term = search.toLowerCase();
    const matchesTitle = (d.title || '').toLowerCase().includes(term);
    const matchesSheet = (d.sheetNumber || '').toLowerCase().includes(term);
    const matchesRev = (d.revisionNumber || '').toLowerCase().includes(term);
    
    // Project association matching
    const proj = projects.find(p => p.id === d.projectId);
    const matchesProject = proj ? (proj.name || '').toLowerCase().includes(term) || (proj.client || '').toLowerCase().includes(term) : false;
    
    return matchesCategory && (matchesTitle || matchesSheet || matchesRev || matchesProject);
  });

  return (
    <Paper sx={{ p: 2 }}>
      <CompanyHeader />
      <BackButton />
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, flexWrap: 'wrap' }}>
        <Typography variant="h5">Drawing Blueprints Directory</Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button variant="outlined" startIcon={<RefreshIcon />} onClick={fetchDrawings}>
            Refresh
          </Button>
        </Box>
      </Box>

      <SharePrintUploadDownloadToolbar
        title="Drawing Blueprints"
        data={drawings}
        onUpload={handleUploadDrawings}
        onUpdateItem={handleUpdateDrawingItem}
        fields={[
          { key: 'sheetNumber', label: 'Sheet Number', type: 'string' },
          { key: 'title', label: 'Title', type: 'string' },
          { key: 'category', label: 'Category', type: 'string' },
          { key: 'revisionNumber', label: 'Revision Number', type: 'string' },
          { key: 'uploadDate', label: 'Upload Date', type: 'string' },
          { key: 'status', label: 'Status', type: 'string' }
        ]}
        customCsvTemplate="sheetNumber,title,category,revisionNumber,status"
      />

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Box sx={{ display: 'flex', gap: 2, mb: 2, flexWrap: 'wrap', alignItems: 'center' }}>
        <TextField
          label="Search by title, rev, or project association"
          variant="outlined"
          size="small"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          sx={{ flexGrow: 1, maxWidth: 350 }}
        />
        <Tabs
          value={categoryTab}
          onChange={(e, val) => setCategoryTab(val)}
          variant="scrollable"
          scrollButtons="auto"
        >
          {categories.map((cat) => (
            <Tab key={cat} label={cat} value={cat} />
          ))}
        </Tabs>
      </Box>

      {loading ? (
        <CircularProgress />
      ) : filteredDrawings.length === 0 ? (
        <Typography align="center" color="textSecondary" sx={{ py: 3 }}>
          No drawing sheets found matching criteria.
        </Typography>
      ) : (
        <Box sx={{ width: '100%', overflowX: 'auto' }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Sheet #</TableCell>
                <TableCell>Title</TableCell>
                <TableCell>Category</TableCell>
                <TableCell>Associated Project</TableCell>
                <TableCell>Revision</TableCell>
                <TableCell>Date Uploaded</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredDrawings.map((d) => {
                const proj = projects.find(p => p.id === d.projectId);
                return (
                  <TableRow key={d.id}>
                    <TableCell style={{ fontWeight: 'bold' }}>{d.sheetNumber}</TableCell>
                    <TableCell>{d.title}</TableCell>
                    <TableCell>
                      <Chip label={d.category} size="small" />
                    </TableCell>
                    <TableCell>
                      {proj ? (
                        <span style={{ fontWeight: 500, color: '#334155' }}>{proj.name}</span>
                      ) : (
                        <span style={{ color: '#94a3b8', fontStyle: 'italic' }}>None</span>
                      )}
                    </TableCell>
                    <TableCell>{d.revisionNumber}</TableCell>
                    <TableCell>{d.uploadDate}</TableCell>
                    <TableCell>
                      {d.status === 'approved_for_construction' ? (
                        <Chip label="Approved" size="small" color="success" />
                      ) : (
                        <Chip label="Under Review" size="small" color="warning" />
                      )}
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                        <Button
                          size="small"
                          variant="contained"
                          color="primary"
                          startIcon={<BrushIcon />}
                          onClick={() => handleEditDrawing(d)}
                          sx={{ textTransform: 'none', borderRadius: '8px', fontSize: '11px', px: 1.5 }}
                        >
                          Launch Canvas
                        </Button>
                        {isTopStaff && (
                          <Tooltip title="Delete">
                            <IconButton size="small" onClick={() => handleDelete(d.id)} color="error">
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                      </Box>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Box>
      )}
    </Paper>
  );
};

export default DrawingList;
