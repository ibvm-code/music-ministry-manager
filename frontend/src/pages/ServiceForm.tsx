import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { 
  Typography, Box, Paper, TextField, Button, Grid, Stack, 
  IconButton, Autocomplete, Card, CardContent, CircularProgress
} from '@mui/material';
import { Trash2, Plus, Save, ChevronLeft } from 'lucide-react';
import api from '../api';

interface Suggestion {
  musicians: { name: string }[];
  instruments: { name: string }[];
  songs: { title: string; dropbox_link: string; audio_link: string }[];
}

function ServiceForm() {
  const { id } = useParams<{ id: string }>();
  const isEdit = !!id;
  
  const [name, setName] = useState('');
  const [dateTime, setDateTime] = useState('');
  const [description, setDescription] = useState('');
  const [lineup, setLineup] = useState([{ musician: '', instrument: '' }]);
  const [repertoire, setRepertoire] = useState([{ title: '', dropbox: '', audio: '' }]);
  const [suggestions, setSuggestions] = useState<Suggestion | null>(null);
  const [loading, setLoading] = useState(isEdit);
  
  const navigate = useNavigate();

  useEffect(() => {
    // Fetch suggestions
    api.get('/admin/suggestions')
      .then(res => setSuggestions(res.data))
      .catch(() => navigate('/login'));

    // If edit mode, fetch existing data
    if (isEdit) {
      api.get(`/services/${id}`)
        .then(res => {
          const data = res.data;
          setName(data.service.name);
          // Convert from Utc to local ISO for datetime-local input
          const date = new Date(data.service.date_time);
          const localIso = new Date(date.getTime() - (date.getTimezoneOffset() * 60000)).toISOString().slice(0, 16);
          setDateTime(localIso);
          setDescription(data.service.description || '');
          
          if (data.lineup.length > 0) {
            setLineup(data.lineup.map((l: any) => ({ musician: l.musician_name, instrument: l.instrument_name })));
          }
          if (data.repertoire.length > 0) {
            setRepertoire(data.repertoire.map((r: any) => ({ 
              title: r.song_title, 
              dropbox: r.dropbox_link, 
              audio: r.audio_link 
            })));
          }
          setLoading(false);
        })
        .catch(err => {
          console.error(err);
          setLoading(false);
        });
    }
  }, [id, isEdit, navigate]);

  const addLineupRow = () => setLineup([...lineup, { musician: '', instrument: '' }]);
  const removeLineupRow = (index: number) => setLineup(lineup.filter((_, i) => i !== index));
  
  const addRepertoireRow = () => setRepertoire([...repertoire, { title: '', dropbox: '', audio: '' }]);
  const removeRepertoireRow = (index: number) => setRepertoire(repertoire.filter((_, i) => i !== index));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const data = {
      name,
      date_time: dateTime,
      description,
      musicians: lineup.map(l => l.musician),
      instruments: lineup.map(l => l.instrument),
      song_titles: repertoire.map(r => r.title),
      dropbox_links: repertoire.map(r => r.dropbox),
      audio_links: repertoire.map(r => r.audio),
    };
    try {
      if (isEdit) {
        await api.put(`/admin/services/${id}`, data);
      } else {
        await api.post('/admin/services/new', data);
      }
      navigate('/admin');
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) return (
    <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}>
      <CircularProgress color="secondary" />
    </Box>
  );

  return (
    <Box sx={{ pb: 8 }}>
      <Stack direction="row" alignItems="center" spacing={2} sx={{ mb: 4 }}>
        <IconButton onClick={() => navigate('/admin')} color="primary">
          <ChevronLeft />
        </IconButton>
        <Typography variant="h3">{isEdit ? 'Editar Culto' : 'Novo Culto'}</Typography>
      </Stack>

      <form onSubmit={handleSubmit}>
        <Paper sx={{ p: 4, mb: 4 }}>
          <Typography variant="h5" gutterBottom color="primary" sx={{ mb: 3 }}>
            Informações Gerais
          </Typography>
          <Grid container spacing={3}>
            <Box sx={{ flexBasis: { xs: '100%', md: '66.66%' }, flexGrow: 0, p: 1.5 }}>
              <TextField
                fullWidth
                label="Nome do Culto"
                placeholder="Ex: Culto de Celebração"
                value={name}
                onChange={e => setName(e.target.value)}
                required
              />
            </Box>
            <Box sx={{ flexBasis: { xs: '100%', md: '33.33%' }, flexGrow: 0, p: 1.5 }}>
              <TextField
                fullWidth
                label="Data e Hora"
                type="datetime-local"
                value={dateTime}
                onChange={e => setDateTime(e.target.value)}
                required
                InputLabelProps={{ shrink: true }}
              />
            </Box>
            <Box sx={{ flexBasis: '100%', flexGrow: 0, p: 1.5 }}>
              <TextField
                fullWidth
                label="Descrição / Avisos"
                multiline
                rows={3}
                value={description}
                onChange={e => setDescription(e.target.value)}
              />
            </Box>
          </Grid>
        </Paper>

        <Paper sx={{ p: 4, mb: 4 }}>
          <Typography variant="h5" gutterBottom color="primary" sx={{ mb: 3 }}>
            Escala de Músicos
          </Typography>
          <Stack spacing={2}>
            {lineup.map((row, i) => (
              <Grid container spacing={2} key={i} alignItems="center">
                <Box sx={{ flexBasis: { xs: '100%', sm: '45.83%' }, flexGrow: 0, p: 1 }}>
                  <Autocomplete
                    freeSolo
                    options={suggestions?.musicians.map(m => m.name) || []}
                    value={row.musician}
                    onInputChange={(_, val) => {
                      const next = [...lineup];
                      next[i].musician = val;
                      setLineup(next);
                    }}
                    renderInput={(params) => <TextField {...params} label="Músico" fullWidth />}
                  />
                </Box>
                <Box sx={{ flexBasis: { xs: '100%', sm: '45.83%' }, flexGrow: 0, p: 1 }}>
                  <Autocomplete
                    freeSolo
                    options={suggestions?.instruments.map(ins => ins.name) || []}
                    value={row.instrument}
                    onInputChange={(_, val) => {
                      const next = [...lineup];
                      next[i].instrument = val;
                      setLineup(next);
                    }}
                    renderInput={(params) => <TextField {...params} label="Instrumento" fullWidth />}
                  />
                </Box>
                <Box sx={{ flexBasis: { xs: '100%', sm: '8.33%' }, flexGrow: 0, p: 1 }}>
                  <IconButton 
                    color="error" 
                    disabled={lineup.length === 1}
                    onClick={() => removeLineupRow(i)}
                  >
                    <Trash2 size={20} />
                  </IconButton>
                </Box>
              </Grid>
            ))}
          </Stack>
          <Button 
            startIcon={<Plus size={18} />} 
            onClick={addLineupRow} 
            sx={{ mt: 2 }}
            color="secondary"
          >
            Adicionar Músico
          </Button>
        </Paper>

        <Paper sx={{ p: 4, mb: 4 }}>
          <Typography variant="h5" gutterBottom color="primary" sx={{ mb: 3 }}>
            Repertório Musical
          </Typography>
          <Stack spacing={3}>
            {repertoire.map((row, i) => (
              <Card variant="outlined" key={i}>
                <CardContent>
                  <Grid container spacing={2} alignItems="center">
                    <Box sx={{ flexBasis: '91.66%', flexGrow: 0, p: 1 }}>
                      <Autocomplete
                        freeSolo
                        options={suggestions?.songs.map(s => s.title) || []}
                        value={row.title}
                        onInputChange={(_, val) => {
                          const next = [...repertoire];
                          next[i].title = val;
                          setRepertoire(next);
                        }}
                        renderInput={(params) => <TextField {...params} label="Título da Música" fullWidth variant="standard" />}
                      />
                    </Box>
                    <Box sx={{ flexBasis: '8.33%', flexGrow: 0, p: 1, textAlign: 'right' }}>
                      <IconButton 
                        color="error" 
                        disabled={repertoire.length === 1}
                        onClick={() => removeRepertoireRow(i)}
                      >
                        <Trash2 size={20} />
                      </IconButton>
                    </Box>
                    <Box sx={{ flexBasis: { xs: '100%', sm: '50%' }, flexGrow: 0, p: 1 }}>
                      <TextField
                        fullWidth
                        label="Link Dropbox (Cifras)"
                        size="small"
                        value={row.dropbox}
                        onChange={e => {
                          const next = [...repertoire];
                          next[i].dropbox = e.target.value;
                          setRepertoire(next);
                        }}
                      />
                    </Box>
                    <Box sx={{ flexBasis: { xs: '100%', sm: '50%' }, flexGrow: 0, p: 1 }}>
                      <TextField
                        fullWidth
                        label="Link Áudio (Download)"
                        size="small"
                        value={row.audio}
                        onChange={e => {
                          const next = [...repertoire];
                          next[i].audio = e.target.value;
                          setRepertoire(next);
                        }}
                      />
                    </Box>
                  </Grid>
                </CardContent>
              </Card>
            ))}
          </Stack>
          <Button 
            startIcon={<Plus size={18} />} 
            onClick={addRepertoireRow} 
            sx={{ mt: 2 }}
            color="secondary"
          >
            Adicionar Música
          </Button>
        </Paper>

        <Button
          fullWidth
          type="submit"
          variant="contained"
          size="large"
          color="primary"
          startIcon={<Save />}
          sx={{ py: 2, fontSize: '1.1rem' }}
        >
          {isEdit ? 'Salvar Alterações' : 'Salvar Culto Completo'}
        </Button>
      </form>
    </Box>
  );
}

export default ServiceForm;
