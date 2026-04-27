from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.core.security import create_access_token, hash_password, verify_password
from app.models import User
from app.schemas.auth import LoginReq, MeResp, RegisterReq, TokenResp

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=TokenResp, status_code=201)
def register(payload: RegisterReq, db: Session = Depends(get_db)):
    """注册新用户（默认 free 角色）。"""
    if db.query(User).filter(User.email == payload.email).first():
        raise HTTPException(status_code=400, detail="邮箱已注册")

    user = User(
        email=payload.email,
        password_hash=hash_password(payload.password),
        full_name=payload.full_name,
        role="free",
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token(sub=user.email, role=user.role)
    return TokenResp(
        access_token=token,
        role=user.role,
        email=user.email,
        full_name=user.full_name,
    )


@router.post("/login", response_model=TokenResp)
def login(payload: LoginReq, db: Session = Depends(get_db)):
    """邮箱 + 密码登录。"""
    user = db.query(User).filter(User.email == payload.email).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="邮箱或密码错误",
        )
    if not user.is_active:
        raise HTTPException(status_code=403, detail="账号已停用")

    user.last_login_at = datetime.now(timezone.utc)
    db.commit()

    token = create_access_token(sub=user.email, role=user.role)
    return TokenResp(
        access_token=token,
        role=user.role,
        email=user.email,
        full_name=user.full_name,
    )


@router.get("/me", response_model=MeResp)
def me(current: User = Depends(get_current_user)):
    return current
