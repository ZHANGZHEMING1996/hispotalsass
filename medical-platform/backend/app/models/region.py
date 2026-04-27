from sqlalchemy import Column, Integer, String, UniqueConstraint
from app.core.database import Base


class Region(Base):
    __tablename__ = "regions"
    __table_args__ = (UniqueConstraint("province", "city", name="regions_province_city_key"),)

    id = Column(Integer, primary_key=True)
    province = Column(String(50), nullable=False)
    city = Column(String(50), nullable=False)
    code = Column(String(20), unique=True)
