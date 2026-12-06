from fastapi import APIRouter

from app.api.v1 import admin, auth, projects, public, student

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(public.router)
api_router.include_router(projects.router)
api_router.include_router(student.router)
api_router.include_router(admin.router)
