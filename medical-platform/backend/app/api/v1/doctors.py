from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import or_, func
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models import Doctor, Department, Hospital
from app.schemas.common import PageResp
from app.schemas.doctor import DoctorCreate, DoctorOut

router = APIRouter(prefix="/doctors", tags=["doctors"])


@router.get("", response_model=PageResp[DoctorOut])
def list_doctors(
    hospital_id:   Optional[int] = Query(None),
    department_id: Optional[int] = Query(None),
    department:    Optional[str] = Query(None, description="科室名"),
    title:         Optional[str] = Query(None, description="主任医师 / 副主任医师 ..."),
    province:      Optional[str] = Query(None),
    keyword:       Optional[str] = Query(None, description="姓名 / 擅长 模糊匹配"),
    min_experience: Optional[int] = Query(None, ge=0),
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    q = db.query(Doctor)

    if hospital_id:
        q = q.filter(Doctor.hospital_id == hospital_id)
    if department_id:
        q = q.filter(Doctor.department_id == department_id)
    if department:
        q = q.join(Department, Department.id == Doctor.department_id).filter(Department.name == department)
    if title:
        q = q.filter(Doctor.title == title)
    if province:
        q = q.join(Hospital, Hospital.id == Doctor.hospital_id).filter(Hospital.province == province)
    if min_experience is not None:
        q = q.filter(Doctor.experience_years >= min_experience)
    if keyword:
        like = f"%{keyword}%"
        q = q.filter(or_(Doctor.name.ilike(like), Doctor.specialties.ilike(like)))

    total = q.with_entities(func.count(Doctor.id)).scalar() or 0
    items = (q.order_by(Doctor.rating.desc().nullslast(), Doctor.experience_years.desc().nullslast())
              .offset((page - 1) * size).limit(size).all())

    return PageResp[DoctorOut](total=total, page=page, size=size, items=items)


@router.get("/{doctor_id}", response_model=DoctorOut)
def get_doctor(doctor_id: int, db: Session = Depends(get_db)):
    d = db.get(Doctor, doctor_id)
    if not d:
        raise HTTPException(status_code=404, detail="doctor not found")
    return d


@router.post("", response_model=DoctorOut, status_code=201)
def create_doctor(payload: DoctorCreate, db: Session = Depends(get_db)):
    d = Doctor(**payload.model_dump())
    db.add(d)
    db.commit()
    db.refresh(d)
    return d
