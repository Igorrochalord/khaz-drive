from fastapi import APIRouter, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app.api.deps import DbSession
from app.core.config import settings
from app.core.errors import register_error_handlers
from app.modules.garage.router import catalog_router
from app.modules.garage.router import router as garage_router
from app.modules.users.router import auth_router, me_router

app = FastAPI(
    title=settings.app_name,
    version=settings.version,
    docs_url="/api/docs",
    openapi_url="/api/openapi.json",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
register_error_handlers(app)

api = APIRouter(prefix="/api/v1")


@api.get("/health", tags=["system"])
def health(db: DbSession) -> dict:
    db.execute(text("SELECT 1"))
    return {"status": "ok", "database": "ok"}


@api.get("/version", tags=["system"])
def version() -> dict:
    return {"name": settings.app_name, "version": settings.version}


api.include_router(auth_router)
api.include_router(me_router)
api.include_router(garage_router)
api.include_router(catalog_router)
app.include_router(api)
