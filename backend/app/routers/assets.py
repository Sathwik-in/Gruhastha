import json
from typing import Optional
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import User, Asset
from ..schemas import AssetCreate, AssetUpdate, AssetResponse, ServiceLogItem
from ..auth import get_current_user

router = APIRouter(prefix="/assets", tags=["Assets & Appliances"])

@router.get("", response_model=list[AssetResponse])
def get_assets(
    household_id: str,
    category: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(Asset).filter(Asset.household_id == household_id)
    if category:
        query = query.filter(Asset.category == category)
    return query.order_by(Asset.created_at.desc()).all()

@router.post("", response_model=AssetResponse)
def create_asset(
    data: AssetCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    asset = Asset(
        household_id=data.household_id,
        name=data.name,
        category=data.category,
        brand=data.brand,
        model_number=data.model_number,
        serial_number=data.serial_number,
        purchase_date=data.purchase_date,
        purchase_price=data.purchase_price,
        store=data.store,
        warranty_expiry=data.warranty_expiry,
        extended_warranty=data.extended_warranty,
        extended_warranty_expiry=data.extended_warranty_expiry,
        invoice_url=data.invoice_url,
        status=data.status,
        service_logs=data.service_logs or "[]",
        notes=data.notes
    )
    db.add(asset)
    db.commit()
    db.refresh(asset)
    return asset

@router.put("/{asset_id}", response_model=AssetResponse)
def update_asset(
    asset_id: str,
    data: AssetUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    asset = db.query(Asset).filter(Asset.id == asset_id).first()
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")

    for field, val in data.model_dump(exclude_unset=True).items():
        setattr(asset, field, val)

    db.commit()
    db.refresh(asset)
    return asset

@router.post("/{asset_id}/service-logs", response_model=AssetResponse)
def add_service_log(
    asset_id: str,
    log_item: ServiceLogItem,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    asset = db.query(Asset).filter(Asset.id == asset_id).first()
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")

    try:
        logs = json.loads(asset.service_logs or "[]")
    except Exception:
        logs = []

    logs.insert(0, log_item.model_dump())
    asset.service_logs = json.dumps(logs)
    db.commit()
    db.refresh(asset)
    return asset

@router.delete("/{asset_id}")
def delete_asset(
    asset_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    asset = db.query(Asset).filter(Asset.id == asset_id).first()
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")
    db.delete(asset)
    db.commit()
    return {"message": "Asset deleted successfully"}

@router.get("/summary")
def get_asset_summary(
    household_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    assets = db.query(Asset).filter(Asset.household_id == household_id).all()
    total_valuation = sum(a.purchase_price or 0 for a in assets)

    today = datetime.now().strftime("%Y-%m-%d")
    ninety_days_later = (datetime.now() + timedelta(days=90)).strftime("%Y-%m-%d")

    warranties_active = 0
    warranties_expiring_soon = 0

    for a in assets:
        effective_warranty = a.extended_warranty_expiry if a.extended_warranty and a.extended_warranty_expiry else a.warranty_expiry
        if effective_warranty:
            if effective_warranty >= today:
                warranties_active += 1
                if effective_warranty <= ninety_days_later:
                    warranties_expiring_soon += 1

    return {
        "total_assets": len(assets),
        "total_valuation": round(total_valuation, 2),
        "warranties_active": warranties_active,
        "warranties_expiring_soon": warranties_expiring_soon
    }
