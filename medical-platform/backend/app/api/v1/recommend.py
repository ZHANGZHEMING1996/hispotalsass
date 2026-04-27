"""规则版的 AI 推荐：疾病关键词 + 地域 → 医生排名。
后续可替换为向量检索 / RAG / LLM。"""
from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models import Doctor, Hospital, Department
from app.schemas.doctor import DoctorOut

router = APIRouter(prefix="/recommend", tags=["recommend"])


# 简单的疾病 → 科室关键词映射；MVP 先硬编码，后续接知识库
DISEASE_TO_DEPT = {
    "肿瘤": ["肿瘤科"], "癌": ["肿瘤科"], "肺癌": ["肿瘤科"], "乳腺癌": ["肿瘤科"],
    "心脏": ["心内科", "心外科"], "冠心病": ["心内科"], "心律失常": ["心内科"], "搭桥": ["心外科"],
    "中风": ["神经内科"], "脑梗": ["神经内科"], "头痛": ["神经内科"],
    "骨折": ["骨科"], "关节": ["骨科"],
}


@router.get("/doctors", response_model=List[DoctorOut])
def recommend_doctors(
    disease: str = Query(..., description="疾病关键词，如 '肺癌'"),
    province: Optional[str] = None,
    city: Optional[str] = None,
    limit: int = Query(10, ge=1, le=50),
    db: Session = Depends(get_db),
):
    # 1) 疾病 → 候选科室
    dept_names = []
    for k, v in DISEASE_TO_DEPT.items():
        if k in disease:
            dept_names.extend(v)
    dept_names = list(set(dept_names)) or [disease]

    q = (db.query(Doctor)
            .join(Hospital, Hospital.id == Doctor.hospital_id)
            .outerjoin(Department, Department.id == Doctor.department_id))

    cond = or_(
        Department.name.in_(dept_names),
        Doctor.specialties.ilike(f"%{disease}%"),
    )
    q = q.filter(cond)

    if province:
        q = q.filter(Hospital.province == province)
    if city:
        q = q.filter(Hospital.city == city)

    # 排序：是否核验 → 评分 → 经验 → 主任医师优先
    q = q.order_by(
        Doctor.is_verified.desc(),
        Doctor.rating.desc().nullslast(),
        Doctor.experience_years.desc().nullslast(),
    )
    return q.limit(limit).all()
