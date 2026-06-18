from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.routers import auth, members, events, media, draws, gallery, announcements, settings as settings_router, health

app = FastAPI(title="Family Roots API")

origins = [o.strip() for o in settings.CORS_ORIGINS.split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(auth.router)
app.include_router(members.router)
app.include_router(events.router)
app.include_router(media.router)
app.include_router(draws.router)
app.include_router(gallery.router)
app.include_router(announcements.router)
app.include_router(settings_router.router)
