mod models;
mod handlers;

use axum::{
    routing::{get, post, put, delete},
    Router,
};
use sqlx::sqlite::SqlitePoolOptions;
use std::net::SocketAddr;
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt};
use tower_sessions::{SessionManagerLayer, Expiry};
use tower_sessions_sqlx_store::SqliteStore;
use tower_http::{
    services::ServeDir,
    cors::{AllowOrigin, CorsLayer},
    trace::TraceLayer,
};
use axum::http::{header, Method};

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    dotenvy::dotenv().ok();
    
    tracing_subscriber::registry()
        .with(tracing_subscriber::fmt::layer())
        .init();

    let db_url = std::env::var("DATABASE_URL").unwrap_or_else(|_| "sqlite:ibvm_music.db?mode=rwc".to_string());
    
    let pool = SqlitePoolOptions::new()
        .max_connections(5)
        .connect(&db_url)
        .await?;

    sqlx::migrate!("./migrations").run(&pool).await?;

    let session_store = SqliteStore::new(pool.clone());
    session_store.migrate().await?;

    let session_layer = SessionManagerLayer::new(session_store)
        .with_secure(false) // Set to true in production with HTTPS
        .with_expiry(Expiry::OnSessionEnd);

    // CORS configuration
    let cors = CorsLayer::new()
        .allow_methods([Method::GET, Method::POST, Method::PUT, Method::DELETE, Method::OPTIONS])
        .allow_headers([header::CONTENT_TYPE, header::AUTHORIZATION, header::COOKIE])
        .allow_origin(AllowOrigin::mirror_request())
        .allow_credentials(true);

    let api_routes = Router::new()
        .route("/services", get(handlers::list_services))
        .route("/services/:id", get(handlers::service_detail))
        .route("/auth/check", get(handlers::check_auth))
        .route("/login", post(handlers::login_post))
        .route("/logout", post(handlers::logout))
        .route("/admin/dashboard", get(handlers::admin_dashboard))
        .route("/admin/suggestions", get(handlers::admin_data_suggestions))
        .route("/admin/services/new", post(handlers::admin_service_new_post))
        .route("/admin/services/:id", get(handlers::service_detail).put(handlers::admin_service_update).delete(handlers::admin_service_delete))
        .route("/admin/musicians", get(handlers::admin_musician_list).post(handlers::admin_musician_new))
        .route("/admin/musicians/:id", put(handlers::admin_musician_update).delete(handlers::admin_musician_delete))
        .with_state(pool);

    let app = Router::new()
        .nest("/api", api_routes)
        .nest_service("/audio", ServeDir::new("storage/audio"))
        .fallback_service(ServeDir::new("frontend/dist"))
        .layer(session_layer)
        .layer(cors)
        .layer(TraceLayer::new_for_http());

    let addr = SocketAddr::from(([127, 0, 0, 1], 3000));
    println!("Listening on {}", addr);
    
    let listener = tokio::net::TcpListener::bind(addr).await?;
    axum::serve(listener, app).await?;

    Ok(())
}
