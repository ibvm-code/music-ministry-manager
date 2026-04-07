import { useState, useEffect } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { 
  Typography, Box, Button, Paper, Table, TableBody, TableCell, 
  TableContainer, TableHead, TableRow, IconButton, Stack, Chip,
  Dialog, DialogTitle, DialogContent, DialogContentText, DialogActions
} from '@mui/material';
import { PlusCircle, Users, LogOut, Eye, Pencil, Trash2 } from 'lucide-react';
import api, { type WorshipService } from '../api';

function AdminDashboard() {
  const [services, setServices] = useState<WorshipService[]>([]);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [serviceToDelete, setServiceToDelete] = useState<number | null>(null);
  const navigate = useNavigate();

  const fetchServices = () => {
    api.get('/admin/dashboard')
      .then(res => setServices(res.data))
      .catch(() => navigate('/login'));
  };

  useEffect(() => {
    fetchServices();
  }, [navigate]);

  const handleLogout = async () => {
    await api.post('/logout');
    navigate('/login');
  };

  const handleDeleteClick = (id: number) => {
    setServiceToDelete(id);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (serviceToDelete) {
      try {
        await api.delete(`/admin/services/${serviceToDelete}`);
        setDeleteDialogOpen(false);
        fetchServices();
      } catch (err) {
        console.error(err);
      }
    }
  };

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 4 }}>
        <Typography variant="h3">Painel Administrativo</Typography>
        <Stack direction="row" spacing={2}>
          <Button 
            variant="outlined" 
            color="primary" 
            startIcon={<Users size={18} />}
            component={RouterLink}
            to="/admin/musicians"
          >
            Músicos
          </Button>
          <Button 
            variant="contained" 
            color="secondary" 
            startIcon={<PlusCircle size={18} />}
            component={RouterLink}
            to="/admin/services/new"
          >
            Novo Culto
          </Button>
          <IconButton color="error" onClick={handleLogout} title="Sair">
            <LogOut size={20} />
          </IconButton>
        </Stack>
      </Stack>

      <TableContainer component={Paper} elevation={2}>
        <Table sx={{ minWidth: 650 }}>
          <TableHead sx={{ bgcolor: 'primary.main' }}>
            <TableRow>
              <TableCell sx={{ color: 'white', fontWeight: 700 }}>Nome do Culto</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700 }}>Data e Hora</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700 }}>Status</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700 }} align="right">Ações</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {services.map((s) => (
              <TableRow key={s.id} hover>
                <TableCell component="th" scope="row" sx={{ fontWeight: 600 }}>
                  {s.name}
                </TableCell>
                <TableCell>
                  {new Date(s.date_time).toLocaleString('pt-BR')}
                </TableCell>
                <TableCell>
                  {new Date(s.date_time) > new Date() ? (
                    <Chip label="Agendado" color="success" size="small" variant="outlined" />
                  ) : (
                    <Chip label="Realizado" color="default" size="small" variant="outlined" />
                  )}
                </TableCell>
                <TableCell align="right">
                  <Stack direction="row" spacing={1} justifyContent="flex-end">
                    <IconButton 
                      size="small" 
                      color="primary" 
                      component={RouterLink}
                      to={`/admin/services/edit/${s.id}`}
                      title="Editar"
                    >
                      <Pencil size={18} />
                    </IconButton>
                    <IconButton 
                      size="small" 
                      color="error" 
                      onClick={() => handleDeleteClick(s.id)}
                      title="Excluir"
                    >
                      <Trash2 size={18} />
                    </IconButton>
                    <Button 
                      size="small" 
                      variant="text" 
                      startIcon={<Eye size={16} />}
                      component={RouterLink}
                      to={`/services/${s.id}`}
                    >
                      Ver Público
                    </Button>
                  </Stack>
                </TableCell>
              </TableRow>
            ))}
            {services.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} align="center" sx={{ py: 3 }}>
                  Nenhum culto cadastrado.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>Confirmar Exclusão</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Tem certeza que deseja excluir este culto? Esta ação não pode ser desfeita e removerá todos os dados de escala e repertório associados.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setDeleteDialogOpen(false)}>Cancelar</Button>
          <Button onClick={confirmDelete} color="error" variant="contained">Excluir</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default AdminDashboard;
