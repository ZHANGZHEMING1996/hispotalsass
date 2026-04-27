from sqlalchemy import (
    Column, Integer, String, Text, Boolean, Numeric, DateTime,
    ForeignKey, UniqueConstraint, func,
)
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.orm import relationship

from app.core.database import Base


class Hospital(Base):
    __tablename__ = "hospitals"
    __table_args__ = (UniqueConstraint("name", "city", name="hospitals_name_city_key"),)

    id = Column(Integer, primary_key=True)
    name = Column(String(255), nullable=False)
    province = Column(String(50), nullable=False)
    city = Column(String(50), nullable=False)
    address = Column(String(255))
    level = Column(String(20))
    type = Column(String(50))
    is_public = Column(Boolean, default=True)
    phone = Column(String(50))
    website = Column(String(255))
    description = Column(Text)
    tags = Column(ARRAY(Text))
    rating = Column(Numeric(3, 2))
    beds = Column(Integer)               # 床位数（迁移 002 新增）
    founded = Column(Integer)            # 建院年份（迁移 002 新增）
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now())

    departments = relationship("HospitalDepartment", back_populates="hospital", cascade="all, delete-orphan")
    doctors = relationship("Doctor", back_populates="hospital", cascade="all, delete-orphan")


class HospitalDepartment(Base):
    __tablename__ = "hospital_departments"
    __table_args__ = (UniqueConstraint("hospital_id", "department_id", name="hospital_departments_unique"),)

    id = Column(Integer, primary_key=True)
    hospital_id = Column(Integer, ForeignKey("hospitals.id", ondelete="CASCADE"), nullable=False)
    department_id = Column(Integer, ForeignKey("departments.id", ondelete="CASCADE"), nullable=False)
    is_key = Column(Boolean, default=False)

    hospital = relationship("Hospital", back_populates="departments")
    department = relationship("Department")
