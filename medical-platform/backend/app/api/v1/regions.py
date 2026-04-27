from fastapi import APIRouter, Depends
from sqlalchemy import distinct
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models import Region

router = APIRouter(prefix="/regions", tags=["regions"])


@router.get("/provinces")
def list_provinces(db: Session = Depends(get_db)):
    rows = db.query(distinct(Region.province)).order_by(Region.province).all()
    return [r[0] for r in rows]


@router.get("/cities")
def list_cities(province: str, db: Session = Depends(get_db)):
    rows = (db.query(Region.city)
              .filter(Region.province == province)
              .order_by(Region.city).all())
    return [r[0] for r in rows]
