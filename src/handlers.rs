use axum::{
    extract::{Path, State},
    http::StatusCode,
    response::{IntoResponse, Response, Json},
};
use axum_extra::extract::Form;
use serde_json::{json, Value};
use sqlx::{SqlitePool, Row};
use tower_sessions::Session;
use crate::models::{
    WorshipService, WorshipServiceDetail, LineupEntry, RepertoireEntry, 
    Musician, Instrument, LoginForm, ServiceForm, MusicianForm, Song
};
use bcrypt::verify;
use futures_util::StreamExt;
use std::path::PathBuf;
use uuid::Uuid;

use reqwest::Url;

// --- Auth Middleware Helper ---
async fn get_user_id(session: &Session) -> Option<i32> {
    session.get::<i32>("user_id").await.ok().flatten()
}

// --- Helpers ---

fn fix_dropbox_link(url: &str) -> String {
    let mut fixed = url.trim().to_string();
    if fixed.contains("dropbox.com") {
        if let Ok(mut u) = Url::parse(&fixed) {
            u.set_host(Some("dl.dropboxusercontent.com")).ok();
            // Convert to owned strings to avoid borrowing from `u`
            let mut query: Vec<(String, String)> = u.query_pairs()
                .filter(|(k, _)| k != "dl" && k != "raw")
                .map(|(k, v)| (k.into_owned(), v.into_owned()))
                .collect();
            query.push(("dl".to_string(), "1".to_string()));
            u.set_query(None);
            for (k, v) in query {
                u.query_pairs_mut().append_pair(&k, &v);
            }
            fixed = u.to_string();
        }
    }
    fixed
}

async fn download_audio(url: &str) -> Option<String> {
    if url.is_empty() { return None; }
    
    let direct_url = fix_dropbox_link(url);
    tracing::info!("Downloading from: {}", direct_url);
    
    let client = reqwest::Client::builder()
        .user_agent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36")
        .build().ok()?;
    
    let res = client.get(&direct_url).send().await.ok()?;
    
    if !res.status().is_success() { 
        tracing::error!("Download failed with status: {}", res.status());
        return None; 
    }

    let content_type = res.headers()
        .get(reqwest::header::CONTENT_TYPE)
        .and_then(|v| v.to_str().ok())
        .unwrap_or("");

    if content_type.contains("text/html") {
        tracing::error!("Downloaded content is HTML, not audio. Check link permissions. URL: {}", direct_url);
        return None;
    }

    let file_id = Uuid::new_v4();
    let extension = if content_type.contains("audio/mpeg") { ".mp3" }
                    else if content_type.contains("audio/wav") { ".wav" }
                    else if content_type.contains("audio/ogg") { ".ogg" }
                    else { ".mp3" };

    let filename = format!("{}{}", file_id, extension);
    let path = PathBuf::from("storage/audio").join(&filename);

    tokio::fs::create_dir_all("storage/audio").await.ok()?;

    let mut file = tokio::fs::File::create(&path).await.ok()?;
    let mut stream = res.bytes_stream();

    while let Some(chunk) = stream.next().await {
        if let Ok(bytes) = chunk {
            tokio::io::copy(&mut &bytes[..], &mut file).await.ok()?;
        }
    }

    tracing::info!("Audio downloaded successfully: {}", filename);
    Some(filename)
}

// --- Handlers ---

pub async fn list_services(State(pool): State<SqlitePool>) -> Json<Value> {
    let services = sqlx::query_as::<_, WorshipService>(
        "SELECT id, date_time, name, description FROM worship_services ORDER BY date_time DESC"
    )
    .fetch_all(&pool).await.unwrap_or_default();
    
    Json(json!(services))
}

pub async fn service_detail(State(pool): State<SqlitePool>, Path(id): Path<i32>) -> Response {
    let service = sqlx::query_as::<_, WorshipService>(
        "SELECT id, date_time, name, description FROM worship_services WHERE id = ?"
    )
    .bind(id).fetch_optional(&pool).await.ok().flatten();

    let service = match service {
        Some(s) => s,
        None => return (StatusCode::NOT_FOUND, Json(json!({"error": "Service not found"}))).into_response(),
    };

    let lineup = sqlx::query(
        "SELECT musician_name, instrument_name FROM service_lineups WHERE service_id = ?"
    )
    .bind(id).fetch_all(&pool).await.unwrap_or_default()
    .into_iter().map(|row| LineupEntry {
        musician_name: row.get("musician_name"),
        instrument_name: row.get("instrument_name"),
    }).collect::<Vec<_>>();

    let repertoire = sqlx::query(
        "SELECT song_title, dropbox_link, audio_link, local_audio_path, display_order FROM service_repertoires WHERE service_id = ? ORDER BY display_order"
    )
    .bind(id).fetch_all(&pool).await.unwrap_or_default()
    .into_iter().map(|row| RepertoireEntry {
        song_title: row.get("song_title"),
        dropbox_link: row.get("dropbox_link"),
        audio_link: row.get("audio_link"),
        local_audio_path: row.get("local_audio_path"),
        display_order: row.get("display_order"),
    }).collect::<Vec<_>>();

    Json(json!({
        "service": service,
        "lineup": lineup,
        "repertoire": repertoire
    })).into_response()
}

pub async fn check_auth(session: Session) -> Response {
    if get_user_id(&session).await.is_some() {
        (StatusCode::OK, Json(json!({"authenticated": true}))).into_response()
    } else {
        (StatusCode::UNAUTHORIZED, Json(json!({"authenticated": false}))).into_response()
    }
}

pub async fn login_post(
    State(pool): State<SqlitePool>,
    session: Session,
    Json(form): Json<LoginForm>,
) -> Response {
    let user = sqlx::query("SELECT id, password_hash FROM users WHERE username = ?")
        .bind(&form.username)
        .fetch_optional(&pool)
        .await
        .ok()
        .flatten();

    if let Some(row) = user {
        let id: i32 = row.get("id");
        let hash: String = row.get("password_hash");
        if verify(&form.password, &hash).unwrap_or(false) {
            session.insert("user_id", id).await.unwrap();
            return (StatusCode::OK, Json(json!({"message": "Login successful"}))).into_response();
        }
    }

    (StatusCode::UNAUTHORIZED, Json(json!({"error": "Invalid username or password"}))).into_response()
}

pub async fn logout(session: Session) -> Json<Value> {
    session.clear().await;
    Json(json!({"message": "Logged out"}))
}

pub async fn admin_dashboard(
    State(pool): State<SqlitePool>,
    session: Session,
) -> Response {
    if get_user_id(&session).await.is_none() {
        return (StatusCode::UNAUTHORIZED, Json(json!({"error": "Unauthorized"}))).into_response();
    }

    let services = sqlx::query_as::<_, WorshipService>(
        "SELECT id, date_time, name, description FROM worship_services ORDER BY date_time DESC"
    )
    .fetch_all(&pool).await.unwrap_or_default();

    Json(json!(services)).into_response()
}

pub async fn admin_data_suggestions(
    State(pool): State<SqlitePool>,
    session: Session,
) -> Response {
    if get_user_id(&session).await.is_none() {
        return (StatusCode::UNAUTHORIZED, Json(json!({"error": "Unauthorized"}))).into_response();
    }

    let musicians = sqlx::query_as::<_, Musician>("SELECT id, name FROM musicians").fetch_all(&pool).await.unwrap_or_default();
    let instruments = sqlx::query_as::<_, Instrument>("SELECT id, name FROM instruments").fetch_all(&pool).await.unwrap_or_default();
    let songs = sqlx::query_as::<_, Song>("SELECT id, title, artist, dropbox_link, audio_link FROM songs").fetch_all(&pool).await.unwrap_or_default();

    Json(json!({
        "musicians": musicians,
        "instruments": instruments,
        "songs": songs
    })).into_response()
}

pub async fn admin_service_new_post(
    State(pool): State<SqlitePool>,
    session: Session,
    Json(form): Json<ServiceForm>,
) -> Response {
    if get_user_id(&session).await.is_none() {
        return (StatusCode::UNAUTHORIZED, Json(json!({"error": "Unauthorized"}))).into_response();
    }

    let mut tx = pool.begin().await.unwrap();

    let res = sqlx::query("INSERT INTO worship_services (name, date_time, description) VALUES (?, ?, ?)")
        .bind(&form.name)
        .bind(&form.date_time)
        .bind(&form.description)
        .execute(&mut *tx)
        .await
        .unwrap();

    let service_id = res.last_insert_rowid();

    // Insert Lineup
    for (m_name, i_name) in form.musicians.iter().zip(form.instruments.iter()) {
        if !m_name.is_empty() && !i_name.is_empty() {
            sqlx::query("INSERT INTO service_lineups (service_id, musician_name, instrument_name) VALUES (?, ?, ?)")
                .bind(service_id)
                .bind(m_name)
                .bind(i_name)
                .execute(&mut *tx)
                .await
                .unwrap();
        }
    }

    // Insert Repertoire
    let rep_count = form.song_titles.len();
    for i in 0..rep_count {
        let title = &form.song_titles[i];
        let d_link = &form.dropbox_links[i];
        let a_link = &form.audio_links[i];
        
        if !title.is_empty() {
            let local_path = download_audio(a_link).await;

            sqlx::query("INSERT INTO service_repertoires (service_id, song_title, dropbox_link, audio_link, local_audio_path, display_order) VALUES (?, ?, ?, ?, ?, ?)")
                .bind(service_id)
                .bind(title)
                .bind(d_link)
                .bind(a_link)
                .bind(local_path)
                .bind((i + 1) as i32)
                .execute(&mut *tx)
                .await
                .unwrap();
        }
    }

    tx.commit().await.unwrap();

    (StatusCode::CREATED, Json(json!({"message": "Service created", "id": service_id}))).into_response()
}

pub async fn admin_musician_list(
    State(pool): State<SqlitePool>,
    session: Session,
) -> Response {
    if get_user_id(&session).await.is_none() {
        return (StatusCode::UNAUTHORIZED, Json(json!({"error": "Unauthorized"}))).into_response();
    }
    let musicians = sqlx::query_as::<_, Musician>("SELECT id, name FROM musicians ORDER BY name")
        .fetch_all(&pool).await.unwrap_or_default();
    Json(json!(musicians)).into_response()
}

pub async fn admin_musician_new(
    State(pool): State<SqlitePool>,
    session: Session,
    Json(form): Json<MusicianForm>,
) -> Response {
    if get_user_id(&session).await.is_none() {
        return (StatusCode::UNAUTHORIZED, Json(json!({"error": "Unauthorized"}))).into_response();
    }
    if !form.name.is_empty() {
        let _ = sqlx::query("INSERT INTO musicians (name) VALUES (?)")
            .bind(&form.name)
            .execute(&pool).await;
        (StatusCode::CREATED, Json(json!({"message": "Musician added"}))).into_response()
    } else {
        (StatusCode::BAD_REQUEST, Json(json!({"error": "Name is required"}))).into_response()
    }
}

pub async fn admin_service_update(
    State(pool): State<SqlitePool>,
    session: Session,
    Path(id): Path<i32>,
    Json(form): Json<ServiceForm>,
) -> Response {
    if get_user_id(&session).await.is_none() {
        return (StatusCode::UNAUTHORIZED, Json(json!({"error": "Unauthorized"}))).into_response();
    }

    let mut tx = pool.begin().await.unwrap();

    sqlx::query("UPDATE worship_services SET name = ?, date_time = ?, description = ? WHERE id = ?")
        .bind(&form.name)
        .bind(&form.date_time)
        .bind(&form.description)
        .bind(id)
        .execute(&mut *tx)
        .await
        .unwrap();

    sqlx::query("DELETE FROM service_lineups WHERE service_id = ?").bind(id).execute(&mut *tx).await.unwrap();
    sqlx::query("DELETE FROM service_repertoires WHERE service_id = ?").bind(id).execute(&mut *tx).await.unwrap();

    for (m_name, i_name) in form.musicians.iter().zip(form.instruments.iter()) {
        if !m_name.is_empty() && !i_name.is_empty() {
            sqlx::query("INSERT INTO service_lineups (service_id, musician_name, instrument_name) VALUES (?, ?, ?)")
                .bind(id)
                .bind(m_name)
                .bind(i_name)
                .execute(&mut *tx)
                .await
                .unwrap();
        }
    }

    let rep_count = form.song_titles.len();
    for i in 0..rep_count {
        let title = &form.song_titles[i];
        let d_link = &form.dropbox_links[i];
        let a_link = &form.audio_links[i];
        
        if !title.is_empty() {
            let local_path = download_audio(a_link).await;

            sqlx::query("INSERT INTO service_repertoires (service_id, song_title, dropbox_link, audio_link, local_audio_path, display_order) VALUES (?, ?, ?, ?, ?, ?)")
                .bind(id)
                .bind(title)
                .bind(d_link)
                .bind(a_link)
                .bind(local_path)
                .bind((i + 1) as i32)
                .execute(&mut *tx)
                .await
                .unwrap();
        }
    }

    tx.commit().await.unwrap();
    (StatusCode::OK, Json(json!({"message": "Service updated"}))).into_response()
}

pub async fn admin_service_delete(
    State(pool): State<SqlitePool>,
    session: Session,
    Path(id): Path<i32>,
) -> Response {
    if get_user_id(&session).await.is_none() {
        return (StatusCode::UNAUTHORIZED, Json(json!({"error": "Unauthorized"}))).into_response();
    }

    let audio_files: Vec<String> = sqlx::query_scalar("SELECT local_audio_path FROM service_repertoires WHERE service_id = ? AND local_audio_path IS NOT NULL")
        .bind(id).fetch_all(&pool).await.unwrap_or_default();

    let mut tx = pool.begin().await.unwrap();
    sqlx::query("DELETE FROM service_lineups WHERE service_id = ?").bind(id).execute(&mut *tx).await.unwrap();
    sqlx::query("DELETE FROM service_repertoires WHERE service_id = ?").bind(id).execute(&mut *tx).await.unwrap();
    sqlx::query("DELETE FROM worship_services WHERE id = ?").bind(id).execute(&mut *tx).await.unwrap();
    tx.commit().await.unwrap();

    for file in audio_files {
        let path = PathBuf::from("storage/audio").join(file);
        let _ = tokio::fs::remove_file(path).await;
    }

    (StatusCode::OK, Json(json!({"message": "Service deleted"}))).into_response()
}

pub async fn admin_musician_update(
    State(pool): State<SqlitePool>,
    session: Session,
    Path(id): Path<i32>,
    Json(form): Json<MusicianForm>,
) -> Response {
    if get_user_id(&session).await.is_none() {
        return (StatusCode::UNAUTHORIZED, Json(json!({"error": "Unauthorized"}))).into_response();
    }
    sqlx::query("UPDATE musicians SET name = ? WHERE id = ?")
        .bind(&form.name)
        .bind(id)
        .execute(&pool).await.unwrap();
    (StatusCode::OK, Json(json!({"message": "Musician updated"}))).into_response()
}

pub async fn admin_musician_delete(
    State(pool): State<SqlitePool>,
    session: Session,
    Path(id): Path<i32>,
) -> Response {
    if get_user_id(&session).await.is_none() {
        return (StatusCode::UNAUTHORIZED, Json(json!({"error": "Unauthorized"}))).into_response();
    }
    sqlx::query("DELETE FROM musicians WHERE id = ?")
        .bind(id)
        .execute(&pool).await.unwrap();
    (StatusCode::OK, Json(json!({"message": "Musician deleted"}))).into_response()
}

#[cfg(test)]
mod tests {
    use super::*;
    use sqlx::sqlite::SqlitePoolOptions;
    use tower_sessions::{Session, MemoryStore};
    use axum::body::Body;
    use http_body_util::BodyExt;
    use std::sync::Arc;

    async fn setup_db() -> SqlitePool {
        let pool = SqlitePoolOptions::new()
            .max_connections(1)
            .connect("sqlite::memory:")
            .await
            .unwrap();

        sqlx::query(
            "CREATE TABLE worship_services (id INTEGER PRIMARY KEY, name TEXT, date_time DATETIME, description TEXT);
             CREATE TABLE service_lineups (id INTEGER PRIMARY KEY, service_id INTEGER, musician_name TEXT, instrument_name TEXT);
             CREATE TABLE service_repertoires (id INTEGER PRIMARY KEY, service_id INTEGER, song_title TEXT, dropbox_link TEXT, audio_link TEXT, local_audio_path TEXT, display_order INTEGER);
             CREATE TABLE users (id INTEGER PRIMARY KEY, username TEXT UNIQUE, password_hash TEXT);
             CREATE TABLE musicians (id INTEGER PRIMARY KEY, name TEXT);
             CREATE TABLE instruments (id INTEGER PRIMARY KEY, name TEXT);
             CREATE TABLE songs (id INTEGER PRIMARY KEY, title TEXT, artist TEXT, dropbox_link TEXT, audio_link TEXT);"
        ).execute(&pool).await.unwrap();

        pool
    }

    #[tokio::test]
    async fn test_list_services() {
        let pool = setup_db().await;
        sqlx::query("INSERT INTO worship_services (name, date_time) VALUES ('Culto', '2026-04-12 10:00:00')")
            .execute(&pool).await.unwrap();

        let res = list_services(State(pool)).await.into_response();
        assert_eq!(res.status(), StatusCode::OK);
        
        let body = res.into_body().collect().await.unwrap().to_bytes();
        let services: Value = serde_json::from_slice(&body).unwrap();
        assert_eq!(services[0]["name"], "Culto");
    }

    #[tokio::test]
    async fn test_service_detail_found() {
        let pool = setup_db().await;
        sqlx::query("INSERT INTO worship_services (id, name, date_time) VALUES (1, 'Culto', '2026-04-12 10:00:00')")
            .execute(&pool).await.unwrap();
        sqlx::query("INSERT INTO service_lineups (service_id, musician_name, instrument_name) VALUES (1, 'Javan', 'Baixo')")
            .execute(&pool).await.unwrap();

        let res = service_detail(State(pool), Path(1)).await.into_response();
        assert_eq!(res.status(), StatusCode::OK);
        
        let body = res.into_body().collect().await.unwrap().to_bytes();
        let detail: Value = serde_json::from_slice(&body).unwrap();
        assert_eq!(detail["service"]["name"], "Culto");
        assert_eq!(detail["lineup"][0]["musician_name"], "Javan");
    }

    #[tokio::test]
    async fn test_admin_musician_new_unauthorized() {
        let pool = setup_db().await;
        let session_store = MemoryStore::default();
        let session = Session::new(None, Arc::new(session_store), None);
        
        let form = Json(MusicianForm { name: "Test".to_string() });
        let res = admin_musician_new(State(pool), session, form).await.into_response();
        assert_eq!(res.status(), StatusCode::UNAUTHORIZED);
    }
}
