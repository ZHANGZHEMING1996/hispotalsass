from datetime import datetime
from decimal import Decimal
from typing import List, Optional
from pydantic import BaseModel, ConfigDict


class DoctorBase(BaseModel):
    name: str
    hospital_id: int
    department_id: Optional[int] = None
    title: Optional[str] = None
    gender: Optional[str] = None
    specialties: Optional[str] = None
    specialty_tags: Optional[List[str]] = None
    experience_years: Optional[int] = None
    bio: Optional[str] = None
    avatar_url: Optional[str] = None
    rating: Optional[Decimal] = None
    is_verified: Optional[bool] = False


class DoctorCreate(DoctorBase):
    pass


class DoctorOut(DoctorBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
