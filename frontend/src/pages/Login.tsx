import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Box, Card, CardContent, Typography, TextField, Button, Alert, Container 
} from '@mui/material';
import api from '../api';

function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/login', { username, password });
      navigate('/admin');
    } catch (err: any) {
      setError('Usuário ou senha inválidos.');
    }
  };

  return (
    <Container maxWidth="sm">
      <Box sx={{ mt: 8, mb: 4 }}>
        <Card elevation={4}>
          <CardContent sx={{ p: 4 }}>
            <Typography variant="h4" align="center" gutterBottom color="primary">
              Acesso Restrito
            </Typography>
            <Typography variant="body2" align="center" sx={{ mb: 4, color: 'text.secondary' }}>
              IBVM Music Ministry - Backoffice
            </Typography>

            {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

            <form onSubmit={handleLogin}>
              <TextField
                fullWidth
                label="Usuário"
                variant="outlined"
                margin="normal"
                value={username}
                onChange={e => setUsername(e.target.value)}
                required
              />
              <TextField
                fullWidth
                label="Senha"
                type="password"
                variant="outlined"
                margin="normal"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
              />
              <Button
                fullWidth
                variant="contained"
                size="large"
                type="submit"
                sx={{ mt: 4, py: 1.5 }}
              >
                Entrar no Painel
              </Button>
            </form>
          </CardContent>
        </Card>
      </Box>
    </Container>
  );
}

export default Login;
