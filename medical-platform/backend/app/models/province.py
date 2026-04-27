from sqlalchemy import Column, Integer, String, Text, DateTime, CheckConstraint, func

from app.core.database import Base


class Province(Base):
    """省级行政区元数据。

    name 为主键（如 "北京市" / "广西壮族自治区" / "香港特别行政区"），与
    DataV / ECharts 中国地图 GeoJSON 的 feature.name 完全对应。
    """

    __tablename__ = "provinces"
    __table_args__ = (
        CheckConstraint(
            "kind IN ('province','municipality','autonomous','sar')",
            name="provinces_kind_check",
        ),
    )

    name = Column(String(60), primary_key=True)
    short_name = Column(String(20), unique=True, nullable=False)
    kind = Column(String(20), nullable=False)            # province/municipality/autonomous/sar
    blurb = Column(Text)
    top_doctors = Column(Integer, nullable=False, default=0, server_default="0")
    key_departments = Column(Integer, nullable=False, default=0, server_default="0")
    sort_order = Column(Integer, nullable=False, default=0, server_default="0")
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now())
