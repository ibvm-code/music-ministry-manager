use serde::{Serialize, Deserialize};
use sqlx::FromRow;
use chrono::{DateTime, Utc};

#[derive(Debug, FromRow, Serialize, Deserialize, Clone)]
pub struct Instrument {
    pub id: i32,
    pub name: String,
}

#[derive(Debug, FromRow, Serialize, Deserialize, Clone)]
pub struct Musician {
    pub id: i32,
    pub name: String,
}

#[derive(Debug, FromRow, Serialize, Deserialize, Clone)]
pub struct Song {
    pub id: i32,
    pub title: String,
    pub artist: String,
    pub dropbox_link: String,
    pub audio_link: String,
}

#[derive(Debug, FromRow, Serialize, Deserialize, Clone)]
pub struct WorshipService {
    pub id: i32,
    pub date_time: DateTime<Utc>,
    pub name: String,
    pub description: Option<String>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct LineupEntry {
    pub musician_name: String,
    pub instrument_name: String,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct RepertoireEntry {
    pub song_title: String,
    pub dropbox_link: String,
    pub audio_link: String,
    pub local_audio_path: Option<String>,
    pub display_order: i32,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct WorshipServiceDetail {
    pub service: WorshipService,
    pub lineup: Vec<LineupEntry>,
    pub repertoire: Vec<RepertoireEntry>,
}

#[derive(Debug, FromRow, Serialize, Deserialize, Clone)]
pub struct User {
    pub id: i32,
    pub username: String,
    pub password_hash: String,
}

#[derive(Deserialize)]
pub struct LoginForm {
    pub username: String,
    pub password: String,
}

#[derive(Deserialize, Debug, Default, PartialEq)]
pub struct ServiceForm {
    pub name: String,
    pub date_time: String,
    pub description: Option<String>,
    #[serde(default)]
    pub musicians: Vec<String>,
    #[serde(default)]
    pub instruments: Vec<String>,
    #[serde(default)]
    pub song_titles: Vec<String>,
    #[serde(default)]
    pub dropbox_links: Vec<String>,
    #[serde(default)]
    pub audio_links: Vec<String>,
}

#[derive(Deserialize)]
pub struct MusicianForm {
    pub name: String,
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_html_form;

    #[test]
    fn test_service_form_deserialization_complete() {
        let input = "name=Culto&date_time=2026-04-12T10%3A00&description=P%C3%A1scoa&musicians=Javan&instruments=Baixo&song_titles=Song1&dropbox_links=link1&audio_links=audio1";
        let form: ServiceForm = serde_html_form::from_str(input).unwrap();
        
        assert_eq!(form.name, "Culto");
        assert_eq!(form.musicians, vec!["Javan"]);
        assert_eq!(form.instruments, vec!["Baixo"]);
    }

    #[test]
    fn test_service_form_deserialization_partial() {
        // Missing musicians, instruments, songs - should default to empty Vecs
        let input = "name=Culto&date_time=2026-04-12T10%3A00";
        let form: ServiceForm = serde_html_form::from_str(input).unwrap();
        
        assert_eq!(form.name, "Culto");
        assert!(form.musicians.is_empty());
        assert!(form.instruments.is_empty());
        assert!(form.song_titles.is_empty());
    }
}
