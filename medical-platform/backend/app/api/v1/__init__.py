from fastapi import APIRouter
from app.api.v1 import auth, hospitals, doctors, departments, regions, recommend

api_router = APIRouter(prefix="/api/v1")
api_router.include_router(auth.router)
api_router.include_router(hospitals.router)
api_router.include_router(doctors.router)
api_router.include_router(departments.router)
api_router.include_router(regions.router)
api_router.include_router(recommend.router)
