from datetime import datetime
from typing import List, Optional, Literal
from pydantic import BaseModel, ConfigDict, Field


ProvinceKind = Literal["province", "municipality", "autonomous", "sar"]


class ProvinceBase(BaseModel):
    name: str = Field(..., max_length=60, description="省级全称：北京市/广西壮族自治区/...")
    short_name: str = Field(..., max_length=20, description="简称：北京/广西/...")
    kind: ProvinceKind
    blurb: Optional[str] = None
    top_doctors: int = 0
    key_departments: int = 0
    sort_order: int = 0


class ProvinceCreate(ProvinceBase):
    pass


class ProvinceUpdate(BaseModel):
    """部分更新（PATCH）。`name` 是主键，禁止改。"""
    short_name: Optional[str] = None
    kind: Optional[ProvinceKind] = None
    blurb: Optional[str] = None
    top_doctors: Optional[int] = None
    key_departments: Optional[int] = None
    sort_order: Optional[int] = None


class ProvinceOut(ProvinceBase):
    model_config = ConfigDict(from_attributes=True)
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class ProvinceWithStats(ProvinceOut):
    """列表 / 地图首页：附带 三甲数量 / 总医院数 / 平均评分（来自 v_province_stats 视图）。"""
    tier3_count: int = 0
    hospital_count: int = 0
    avg_rating: Optional[float] = None


class ProvinceHospitals(BaseModel):
    """省份详情接口的返回壳：省级元数据 + 医院列表（已附带 stats）。"""
    province: ProvinceWithStats
    hospitals: List["HospitalOut"]


# 避免循环引用：放在文件末尾延迟绑定
from app.schemas.hospital import HospitalOut  # noqa: E402

ProvinceHospitals.model_rebuild()
