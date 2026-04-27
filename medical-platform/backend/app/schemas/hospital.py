from datetime import datetime
from decimal import Decimal
from typing import List, Optional
from pydantic import BaseModel, ConfigDict


class HospitalBase(BaseModel):
    name: str
    province: str
    city: str
    address: Optional[str] = None
    level: Optional[str] = None
    type: Optional[str] = None
    is_public: Optional[bool] = True
    phone: Optional[str] = None
    website: Optional[str] = None
    description: Optional[str] = None
    tags: Optional[List[str]] = None
    rating: Optional[Decimal] = None
    beds: Optional[int] = None
    founded: Optional[int] = None


class HospitalCreate(HospitalBase):
    pass


class HospitalOut(HospitalBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
