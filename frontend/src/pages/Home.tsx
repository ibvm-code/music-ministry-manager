import { useState, useEffect } from 'react';
import { Typography, Grid, Card, CardContent, CardActions, Button, Box, CircularProgress } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import api, { type WorshipService } from '../api';

function Home() {
  const [services, setServices] = useState<WorshipService[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/services')
      .then(res => {
        setServices(res.data);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, []);

  if (loading) return (
    <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}>
      <CircularProgress color="secondary" />
    </Box>
  );

  return (
    <Box>
      <Typography variant="h3" gutterBottom sx={{ mb: 4 }}>
        Próximos Cultos
      </Typography>
      
      <Grid container spacing={3}>
        {services.length === 0 ? (
          <Box sx={{ p: 2 }}>
            <Typography variant="body1" color="text.secondary">
              Nenhum culto agendado no momento.
            </Typography>
          </Box>
        ) : (
          services.map(s => (
            <Grid key={s.id} sx={{ flexBasis: { xs: '100%', md: '50%' }, flexGrow: 0, p: 1.5 }}>
              <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                <CardContent sx={{ flexGrow: 1 }}>
                  <Typography gutterBottom variant="h5" component="div" color="primary">
                    {s.name}
                  </Typography>
                  <Typography variant="subtitle1" color="secondary" sx={{ fontWeight: 600, mb: 1 }}>
                    {new Date(s.date_time).toLocaleString('pt-BR', { dateStyle: 'long', timeStyle: 'short' })}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    display: '-webkit-box',
                    WebkitLineClamp: 3,
                    WebkitBoxOrient: 'vertical',
                  }}>
                    {s.description || "Sem descrição adicional."}
                  </Typography>
                </CardContent>
                <CardActions sx={{ p: 2, pt: 0 }}>
                  <Button 
                    size="medium" 
                    variant="contained" 
                    component={RouterLink} 
                    to={`/services/${s.id}`}
                    fullWidth
                  >
                    Ver Detalhes do Culto
                  </Button>
                </CardActions>
              </Card>
            </Grid>
          ))
        )}
      </Grid>
    </Box>
  );
}

export default Home;
