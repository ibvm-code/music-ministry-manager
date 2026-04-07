import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Typography, Box, Paper, TextField, Button, Table, TableBody, 
  TableCell, TableContainer, TableHead, TableRow, IconButton, Stack,
  Dialog, DialogTitle, DialogContent, DialogActions
} from '@mui/material';
import { UserPlus, ChevronLeft, Pencil, Trash2 } from 'lucide-react';
import api from '../api';

function MusicianPool() {
  const [musicians, setMusicians] = useState<{ id: number; name: string }[]>([]);
  const [newName, setNewName] = useState('');
  
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [musicianToEdit, setMusicianToEdit] = useState<{ id: number, name: string } | null>(null);
  const [editName, setEditName] = useState('');

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [musicianToDelete, setMusicianToDelete] = useState<number | null>(null);

  const navigate = useNavigate();

  const fetchMusicians = () => {
    api.get('/admin/musicians')
      .then(res => setMusicians(res.data))
      .catch(() => navigate('/login'));
  };

  useEffect(() => {
    fetchMusicians();
  }, [navigate]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    try {
      await api.post('/admin/musicians', { name: newName });
      setNewName('');
      fetchMusicians();
    } catch (err) {
      console.error(err);
    }
  };

  const handleEditClick = (m: { id: number, name: string }) => {
    setMusicianToEdit(m);
    setEditName(m.name);
    setEditDialogOpen(true);
  };

  const saveEdit = async () => {
    if (musicianToEdit && editName.trim()) {
      try {
        await api.put(`/admin/musicians/${musicianToEdit.id}`, { name: editName });
        setEditDialogOpen(false);
        fetchMusicians();
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleDeleteClick = (id: number) => {
    setMusicianToDelete(id);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (musicianToDelete) {
      try {
        await api.delete(`/admin/musicians/${musicianToDelete}`);
        setDeleteDialogOpen(false);
        fetchMusicians();
      } catch (err) {
        console.error(err);
      }
    }
  };

  return (
    <Box>
      <Stack direction="row" alignItems="center" spacing={2} sx={{ mb: 4 }}>
        <IconButton onClick={() => navigate('/admin')} color="primary">
          <ChevronLeft />
        </IconButton>
        <Typography variant="h3">Gerenciar Músicos</Typography>
      </Stack>

      <Paper sx={{ p: 4, mb: 4 }}>
        <Typography variant="h6" gutterBottom color="primary">
          Cadastrar Novo Músico no Pool
        </Typography>
        <Box component="form" onSubmit={handleAdd} sx={{ display: 'flex', gap: 2, mt: 2 }}>
          <TextField
            fullWidth
            size="small"
            label="Nome Completo"
            value={newName}
            onChange={e => setNewName(e.target.value)}
            required
          />
          <Button 
            variant="contained" 
            type="submit" 
            startIcon={<UserPlus size={18} />}
          >
            Cadastrar
          </Button>
        </Box>
      </Paper>

      <TableContainer component={Paper}>
        <Table>
          <TableHead sx={{ bgcolor: 'primary.main' }}>
            <TableRow>
              <TableCell sx={{ color: 'white', fontWeight: 700 }}>Nome do Músico</TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 700 }} align="right">Ações</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {musicians.map((m) => (
              <TableRow key={m.id} hover>
                <TableCell sx={{ fontWeight: 600 }}>{m.name}</TableCell>
                <TableCell align="right">
                  <IconButton size="small" color="primary" onClick={() => handleEditClick(m)}>
                    <Pencil size={18} />
                  </IconButton>
                  <IconButton size="small" color="error" onClick={() => handleDeleteClick(m.id)}>
                    <Trash2 size={18} />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
            {musicians.length === 0 && (
              <TableRow>
                <TableCell colSpan={2} align="center" sx={{ py: 3 }}>
                  Nenhum músico cadastrado.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onClose={() => setEditDialogOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle>Editar Músico</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="Nome"
            value={editName}
            onChange={e => setEditName(e.target.value)}
            sx={{ mt: 2 }}
          />
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setEditDialogOpen(false)}>Cancelar</Button>
          <Button onClick={saveEdit} variant="contained" color="primary">Salvar</Button>
        </DialogActions>
      </Dialog>

      {/* Delete Dialog */}
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>Excluir Músico</DialogTitle>
        <DialogContent>
          <Typography>Tem certeza que deseja remover este músico do pool? Isso não afetará cultos já cadastrados.</Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setDeleteDialogOpen(false)}>Cancelar</Button>
          <Button onClick={confirmDelete} variant="contained" color="error">Excluir</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default MusicianPool;
