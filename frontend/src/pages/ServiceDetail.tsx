import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { 
  Typography, Box, Paper, Grid, List, ListItem, ListItemText, 
  ListItemIcon, Divider, Button, Chip, CircularProgress, Container
} from '@mui/material';
import { Music, Calendar, Info, Users, ExternalLink } from 'lucide-react';
import AudioPlayer from 'react-h5-audio-player';
import 'react-h5-audio-player/lib/styles.css';
import api, { type WorshipServiceDetail } from '../api';

function fixDropboxLink(url: string) {
  if (!url) return "";
  let fixed = url.trim();
  if (fixed.includes("dropbox.com")) {
    try {
      let u = new URL(fixed);
      u.searchParams.set("raw", "1");
      u.searchParams.delete("dl");
      u.hostname = "dl.dropboxusercontent.com";
      fixed = u.toString();
    } catch (e) {
      console.error("Erro ao processar URL:", e);
    }
  }
  return fixed;
}

function ServiceDetail() {
  const { id } = useParams<{ id: string }>();
  const [detail, setDetail] = useState<WorshipServiceDetail | null>(null);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);

  useEffect(() => {
    api.get(`/services/${id}`)
      .then(res => setDetail(res.data))
      .catch(err => console.error(err));
  }, [id]);

  if (!detail) return (
    <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}>
      <CircularProgress color="secondary" />
    </Box>
  );

  const validTracks = detail.repertoire
    .map(t => {
      const audioUrl = t.local_audio_path 
        ? `${window.location.origin}/audio/${t.local_audio_path}` 
        : fixDropboxLink(t.audio_link);
      
      const isFolder = audioUrl.includes("/scl/fo/") || audioUrl.includes("/sh/");
      return { ...t, audio_link: isFolder ? "" : audioUrl };
    })
    .filter(t => t.audio_link && t.audio_link !== "");

  const handleNext = () => {
    if (currentTrackIndex < validTracks.length - 1) {
      setCurrentTrackIndex(currentTrackIndex + 1);
    }
  };

  const handlePrev = () => {
    if (currentTrackIndex > 0) {
      setCurrentTrackIndex(currentTrackIndex - 1);
    }
  };

  return (
    <Box sx={{ pb: 10 }}>
      <Paper elevation={0} sx={{ p: 4, bgcolor: 'primary.main', color: 'white', mb: 4, borderRadius: 2 }}>
        <Typography variant="h3" component="h1" gutterBottom sx={{ color: 'secondary.main' }}>
          {detail.service.name}
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
          <Calendar size={18} color="#c5a059" />
          <Typography variant="h6">
            {new Date(detail.service.date_time).toLocaleString('pt-BR', { dateStyle: 'full', timeStyle: 'short' })}
          </Typography>
        </Box>
        {detail.service.description && (
          <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1, mt: 2, opacity: 0.9 }}>
            <Info style={{ marginTop: 4 }} size={18} />
            <Typography variant="body1">{detail.service.description}</Typography>
          </Box>
        )}
      </Paper>

      <Grid container spacing={4}>
        <Box sx={{ flexBasis: { xs: '100%', md: '41.66%' }, flexGrow: 0, p: 2 }}>
          <Typography variant="h5" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1, color: 'primary.main' }}>
            <Users size={24} /> Escala de Músicos
          </Typography>
          <Paper variant="outlined">
            <List disablePadding>
              {detail.lineup.map((l, i) => (
                <Box key={i}>
                  <ListItem sx={{ py: 1.5 }}>
                    <ListItemText 
                      primary={l.musician_name} 
                      secondary={l.instrument_name}
                      primaryTypographyProps={{ fontWeight: 600 }}
                      secondaryTypographyProps={{ color: 'secondary.main', fontWeight: 500 }}
                    />
                  </ListItem>
                  {i < detail.lineup.length - 1 && <Divider />}
                </Box>
              ))}
              {detail.lineup.length === 0 && <ListItem><ListItemText primary="Ninguém escalado ainda." /></ListItem>}
            </List>
          </Paper>
        </Box>

        <Box sx={{ flexBasis: { xs: '100%', md: '58.33%' }, flexGrow: 0, p: 2 }}>
          <Typography variant="h5" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1, color: 'primary.main' }}>
            <Music size={24} /> Repertório Musical
          </Typography>
          <Paper variant="outlined">
            <List disablePadding>
              {detail.repertoire.map((r, i) => (
                <Box key={i}>
                  <ListItem 
                    sx={{ py: 2 }}
                    secondaryAction={
                      <Button 
                        size="small" 
                        variant="outlined" 
                        color="secondary" 
                        href={r.dropbox_link} 
                        target="_blank"
                        startIcon={<ExternalLink size={14} />}
                      >
                        Cifras
                      </Button>
                    }
                  >
                    <ListItemIcon>
                      <Chip label={r.display_order} color="secondary" size="small" sx={{ fontWeight: 700 }} />
                    </ListItemIcon>
                    <ListItemText 
                      primary={r.song_title} 
                      primaryTypographyProps={{ fontWeight: 600 }}
                    />
                  </ListItem>
                  {i < detail.repertoire.length - 1 && <Divider />}
                </Box>
              ))}
              {detail.repertoire.length === 0 && <ListItem><ListItemText primary="Nenhuma música no repertório." /></ListItem>}
            </List>
          </Paper>
        </Box>
      </Grid>

      {validTracks.length > 0 && (
        <Paper 
          elevation={10} 
          sx={{ 
            position: 'fixed', 
            bottom: 0, 
            left: 0, 
            right: 0, 
            zIndex: 1100, 
            borderRadius: 0,
            borderTop: '4px solid',
            borderColor: 'secondary.main'
          }}
        >
          <Container maxWidth="md" sx={{ py: 2 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
              <Typography variant="subtitle2" color="primary" sx={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1 }}>
                <Music size={16} /> TOCANDO AGORA
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {validTracks[currentTrackIndex].song_title}
              </Typography>
            </Box>
            <AudioPlayer
              autoPlay={false}
              src={validTracks[currentTrackIndex].audio_link}
              showSkipControls={true}
              showJumpControls={false}
              onClickNext={handleNext}
              onClickPrevious={handlePrev}
              onEnded={handleNext}
              customAdditionalControls={[]}
              style={{ boxShadow: 'none' }}
              onError={(e) => {
                const target = e.target as HTMLAudioElement;
                console.error("Erro no player de áudio:", {
                  code: target.error?.code,
                  message: target.error?.message,
                  src: target.src
                });
              }}
            />
          </Container>
        </Paper>
      )}
    </Box>
  );
}

export default ServiceDetail;
