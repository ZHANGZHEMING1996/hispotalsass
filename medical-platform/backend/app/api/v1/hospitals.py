from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import or_, func
from sqlalchemy.orm import Session

from app.api.deps import require_admin
from app.core.database import get_db
from app.models import Hospital, HospitalDepartment, Department, User
from app.schemas.common import PageResp
from app.schemas.hospital import HospitalCreate, HospitalOut

router = APIRouter(prefix="/hospitals", tags=["hospitals"])


# ---------- 公开：查询（任何人 / 含登录用户都能查）----------
@router.get("", response_model=PageResp[HospitalOut])
def list_hospitals(
    province: Optional[str] = Query(None, description="省份"),
    city:     Optional[str] = Query(None, description="城市"),
    level:    Optional[str] = Query(None, description="等级，如 三甲"),
    department: Optional[str] = Query(None, description="科室名"),
    keyword:  Optional[str] = Query(None, description="医院名/标签 模糊匹配"),
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    """医院列表（多条件筛选 + 分页）。"""
    q = db.query(Hospital)

    if province:
        q = q.filter(Hospital.province == province)
    if city:
        q = q.filter(Hospital.city == city)
    if level:
        q = q.filter(Hospital.level == level)
    if keyword:
        like = f"%{keyword}%"
        q = q.filter(or_(Hospital.name.ilike(like), Hospital.description.ilike(like)))
    if department:
        q = (q.join(HospitalDepartment, HospitalDepartment.hospital_id == Hospital.id)
              .join(Department, Department.id == HospitalDepartment.department_id)
              .filter(Department.name == department))

    total = q.with_entities(func.count(Hospital.id)).scalar() or 0
    items = (q.order_by(Hospital.rating.desc().nullslast(), Hospital.id.asc())
              .offset((page - 1) * size).limit(size).all())

    return PageResp[HospitalOut](total=total, page=page, size=size, items=items)


@router.get("/{hospital_id}", response_model=HospitalOut)
def get_hospital(hospital_id: int, db: Session = Depends(get_db)):
    h = db.get(Hospital, hospital_id)
    if not h:
        raise HTTPException(status_code=404, detail="hospital not found")
    return h


# ---------- 管理员：写操作 ----------
@router.post("", response_model=HospitalOut, status_code=201)
def create_hospital(
    payload: HospitalCreate,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    h = Hospital(**payload.model_dump())
    db.add(h)
    db.commit()
    db.refresh(h)
    return h


@router.put("/{hospital_id}", response_model=HospitalOut)
def update_hospital(
    hospital_id: int,
    payload: HospitalCreate,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    h = db.get(Hospital, hospital_id)
    if not h:
        raise HTTPException(status_code=404, detail="hospital not found")
    for k, v in payload.model_dump().items():
        setattr(h, k, v)
    db.commit()
    db.refresh(h)
    return h


@router.delete("/{hospital_id}", status_code=204)
def delete_hospital(
    hospital_id: int,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    h = db.get(Hospital, hospital_id)
    if not h:
        raise HTTPException(status_code=404, detail="hospital not found")
    db.delete(h)
    db.commit()
