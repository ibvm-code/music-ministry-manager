import { AppBar, Toolbar, Typography, Button, Container, Box } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';

function Navbar() {
  return (
    <AppBar position="static" color="primary" elevation={0} sx={{ borderBottom: (theme) => `3px solid ${theme.palette.secondary.main}` }}>
      <Container maxWidth="lg">
        <Toolbar disableGutters>
          <Typography
            variant="h6"
            noWrap
            component={RouterLink}
            to="/"
            sx={{
              mr: 2,
              display: 'flex',
              fontWeight: 700,
              letterSpacing: '.1rem',
              color: 'secondary.main',
              textDecoration: 'none',
              textTransform: 'uppercase',
              flexGrow: 1
            }}
          >
            IBVM Music
          </Typography>
          
          <Box sx={{ display: 'flex' }}>
            <Button component={RouterLink} to="/" sx={{ color: 'white', mx: 1 }}>
              Home
            </Button>
            <Button component={RouterLink} to="/admin" sx={{ color: 'white', mx: 1 }}>
              Admin
            </Button>
            <Button component={RouterLink} to="/login" variant="outlined" color="secondary" sx={{ ml: 2 }}>
              Login
            </Button>
          </Box>
        </Toolbar>
      </Container>
    </AppBar>
  );
}

export default Navbar;
