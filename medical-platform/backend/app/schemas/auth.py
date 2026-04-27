from typing import Optional
from pydantic import BaseModel, EmailStr, ConfigDict


class RegisterReq(BaseModel):
    email: EmailStr
    password: str
    full_name: Optional[str] = None


class LoginReq(BaseModel):
    email: EmailStr
    password: str


class TokenResp(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    email: str
    full_name: Optional[str] = None


class MeResp(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    email: EmailStr
    full_name: Optional[str] = None
    role: str
    is_active: bool
