# Music Ministry Manager

A full-stack application to manage worship services, musicians, and repertoires for a music ministry.

## Features

- **Service Management**: Create, update, and delete worship services with date, time, and description.
- **Lineup Planning**: Assign musicians and their respective instruments to each service.
- **Repertoire Management**: 
    - Organize songs for each service with a customizable display order.
    - Integration with Dropbox for sheet music and audio files.
    - **Automatic Audio Downloading**: The backend automatically downloads audio files from Dropbox/external links to local storage for reliable playback.
- **Admin Dashboard**: Secure area for managing services, musicians, and suggestions (instruments, songs).
- **Authentication**: Session-based authentication for administrative tasks.
- **Responsive Frontend**: Built with React and Material UI for a smooth user experience.

## Tech Stack

### Backend
- **Language**: Rust
- **Framework**: [Axum](https://github.com/tokio-rs/axum)
- **Database**: SQLite with [SQLx](https://github.com/launchbadge/sqlx)
- **Sessions**: [tower-sessions](https://github.com/max-f-schwartz/tower-sessions)
- **Authentication**: Bcrypt for password hashing

### Frontend
- **Framework**: React 19 (TypeScript)
- **Build Tool**: Vite
- **UI Library**: Material UI (MUI)
- **Routing**: React Router
- **Icons**: Lucide React / MUI Icons
- **Audio Player**: react-h5-audio-player

## Project Structure

- `src/`: Rust backend source code.
- `frontend/`: React frontend application.
- `migrations/`: SQLx database migrations.
- `storage/audio/`: Local storage for downloaded audio files (managed by the backend).
- `templates/`: Backend templates (if applicable).

## Getting Started

### Prerequisites
- [Rust](https://www.rust-lang.org/tools/install) (latest stable)
- [Node.js](https://nodejs.org/) (v18+) and `npm`
- [SQLx CLI](https://github.com/launchbadge/sqlx#sqlx-cli) (optional, for migrations)

### Environment Setup
1. Create a `.env` file in the root directory:
   ```env
   DATABASE_URL=sqlite:ibvm_music.db
   ```

### Running the Application

#### 1. Build the Frontend
The backend serves the frontend from the `frontend/dist` directory.
```bash
cd frontend
npm install
npm run build
cd ..
```

#### 2. Run the Backend
```bash
cargo run
```
The application will be available at `http://127.0.0.1:3000`.

### Development Mode
To run with hot-reloading for the frontend:
1. Start the backend: `cargo run`
2. Start the frontend dev server:
   ```bash
   cd frontend
   npm run dev
   ```
   The frontend dev server (usually `http://localhost:5173`) is configured to proxy API requests to the backend.

## License
MIT
