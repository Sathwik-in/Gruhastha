from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
import json
from ..database import get_db
from ..models import (
    User, Household, HouseholdMember, Expense, Bill,
    Budget, Subscription, Asset, Document
)
from ..schemas import (
    HouseholdCreate, HouseholdResponse, InviteMemberRequest,
    MemberResponse, HouseholdSettingsUpdate
)
from ..auth import get_current_user

router = APIRouter(prefix="/households", tags=["Households"])

def get_household_response(household: Household, db: Session) -> HouseholdResponse:
    members = db.query(HouseholdMember).filter(HouseholdMember.household_id == household.id).all()
    member_responses = []
    for m in members:
        u = db.query(User).filter(User.id == m.user_id).first()
        if u:
            member_responses.append(
                MemberResponse(
                    id=m.id,
                    user_id=u.id,
                    role=m.role,
                    relationship_label=m.relationship_label,
                    full_name=u.full_name,
                    email=u.email,
                    avatar_url=u.avatar_url,
                    joined_at=m.joined_at
                )
            )
    return HouseholdResponse(
        id=household.id,
        name=household.name,
        address=household.address,
        city=household.city,
        currency=household.currency,
        timezone=household.timezone,
        preferences_json=household.preferences_json or "{}",
        created_at=household.created_at,
        members=member_responses
    )

@router.put("/{household_id}/settings", response_model=HouseholdResponse)
def update_household_settings(
    household_id: str,
    req: HouseholdSettingsUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    hh = db.query(Household).filter(Household.id == household_id).first()
    if not hh:
        raise HTTPException(status_code=404, detail="Household not found")
    if req.name is not None and req.name.strip():
        hh.name = req.name.strip()
    if req.currency is not None:
        hh.currency = req.currency
    if req.timezone is not None:
        hh.timezone = req.timezone
    if req.preferences is not None:
        try:
            existing = json.loads(hh.preferences_json or "{}")
        except Exception:
            existing = {}
        existing.update(req.preferences)
        hh.preferences_json = json.dumps(existing)
    db.commit()
    db.refresh(hh)
    return get_household_response(hh, db)

@router.get("/{household_id}/export")
def export_household_data(
    household_id: str,
    save_to_downloads: bool = False,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    hh = db.query(Household).filter(Household.id == household_id).first()
    if not hh:
        raise HTTPException(status_code=404, detail="Household not found")
    expenses = db.query(Expense).filter(Expense.household_id == household_id).all()
    bills = db.query(Bill).filter(Bill.household_id == household_id).all()
    budgets = db.query(Budget).filter(Budget.household_id == household_id).all()
    subs = db.query(Subscription).filter(Subscription.household_id == household_id).all()
    assets = db.query(Asset).filter(Asset.household_id == household_id).all()
    docs = db.query(Document).filter(Document.household_id == household_id).all()
    payload = {
        "household": {"id": hh.id, "name": hh.name, "currency": hh.currency, "timezone": hh.timezone},
        "expenses": [{"title": e.title, "amount": e.amount, "date": e.date, "category": e.category, "type": e.type, "payment_method": e.payment_method} for e in expenses],
        "bills": [{"title": b.title, "biller_name": b.biller_name, "category": b.category, "amount": b.amount, "due_date": b.due_date, "status": b.status} for b in bills],
        "budgets": [{"category": bg.category, "monthly_limit": bg.monthly_limit} for bg in budgets],
        "subscriptions": [{"name": s.name, "cost": s.cost, "billing_cycle": s.billing_cycle, "renewal_date": s.renewal_date, "status": s.status} for s in subs],
        "assets": [{"name": a.name, "category": a.category, "brand": a.brand, "warranty_expiry": a.warranty_expiry} for a in assets],
        "documents": [{"title": d.title, "category": d.category, "file_name": d.file_name, "expiry_date": d.expiry_date} for d in docs],
    }
    if save_to_downloads:
        import os
        from datetime import datetime
        downloads_dir = os.path.join(os.path.expanduser("~"), "Downloads")
        os.makedirs(downloads_dir, exist_ok=True)
        filename = f"gruhastha-export-{datetime.now().strftime('%Y-%m-%d_%H%M%S')}.json"
        saved_path = os.path.join(downloads_dir, filename)
        with open(saved_path, "w", encoding="utf-8") as f:
            json.dump(payload, f, indent=2)
        payload["saved_path"] = saved_path
    return payload

@router.get("/current", response_model=HouseholdResponse)
def get_current_household(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    membership = db.query(HouseholdMember).filter(HouseholdMember.user_id == current_user.id).first()
    if not membership:
        household = db.query(Household).first()
        if not household:
            raise HTTPException(status_code=404, detail="No household found")
        return get_household_response(household, db)
    return get_household_response(membership.household, db)

@router.get("", response_model=list[HouseholdResponse])
def get_user_households(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    memberships = db.query(HouseholdMember).filter(HouseholdMember.user_id == current_user.id).all()
    if not memberships:
        all_households = db.query(Household).all()
        return [get_household_response(h, db) for h in all_households]
    return [get_household_response(m.household, db) for m in memberships]

@router.post("", response_model=HouseholdResponse)
def create_household(data: HouseholdCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    household = Household(
        name=data.name,
        address=data.address,
        city=data.city or "Bengaluru",
        currency=data.currency or "INR",
        timezone=data.timezone or "Asia/Kolkata"
    )
    db.add(household)
    db.commit()
    db.refresh(household)

    membership = HouseholdMember(
        household_id=household.id,
        user_id=current_user.id,
        role="admin",
        relationship_label="Self"
    )
    db.add(membership)
    db.commit()

    return get_household_response(household, db)

@router.post("/{household_id}/invite", response_model=MemberResponse)
def invite_member(
    household_id: str,
    req: InviteMemberRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Verify current user is admin
    cur_mem = db.query(HouseholdMember).filter(
        HouseholdMember.household_id == household_id,
        HouseholdMember.user_id == current_user.id
    ).first()
    if cur_mem and cur_mem.role != "admin":
        raise HTTPException(status_code=403, detail="Only household admins can invite members")

    target_user = db.query(User).filter(User.email == req.email).first()
    if not target_user:
        # Create user placeholder with password123
        from ..auth import get_password_hash
        name_part = req.email.split("@")[0].capitalize()
        target_user = User(
            email=req.email,
            hashed_password=get_password_hash("password123"),
            full_name=name_part,
            avatar_url=f"https://api.dicebear.com/7.x/avataaars/svg?seed={name_part}"
        )
        db.add(target_user)
        db.commit()
        db.refresh(target_user)

    existing_mem = db.query(HouseholdMember).filter(
        HouseholdMember.household_id == household_id,
        HouseholdMember.user_id == target_user.id
    ).first()
    if existing_mem:
        raise HTTPException(status_code=400, detail="User is already a member of this household")

    new_mem = HouseholdMember(
        household_id=household_id,
        user_id=target_user.id,
        role=req.role,
        relationship_label=req.relationship_label or "Family Member"
    )
    db.add(new_mem)
    db.commit()
    db.refresh(new_mem)

    return MemberResponse(
        id=new_mem.id,
        user_id=target_user.id,
        role=new_mem.role,
        relationship_label=new_mem.relationship_label,
        full_name=target_user.full_name,
        email=target_user.email,
        avatar_url=target_user.avatar_url,
        joined_at=new_mem.joined_at
    )

@router.delete("/{household_id}/members/{member_id}")
def remove_member(
    household_id: str,
    member_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    mem = db.query(HouseholdMember).filter(
        HouseholdMember.household_id == household_id,
        HouseholdMember.id == member_id
    ).first()
    if not mem:
        raise HTTPException(status_code=404, detail="Member not found")
    db.delete(mem)
    db.commit()
    return {"message": "Member removed successfully"}

@router.post("/{household_id}/reset-clean")
def reset_clean_household(
    household_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Clears all sample transactions, bills, budgets, subscriptions, assets, documents from the household."""
    from ..models import Expense, Bill, Budget, Subscription, Asset, Document, Notification, AssetServiceLog
    
    # Verify membership
    mem = db.query(HouseholdMember).filter(
        HouseholdMember.household_id == household_id,
        HouseholdMember.user_id == current_user.id
    ).first()
    if not mem:
        raise HTTPException(status_code=403, detail="Not a member of this household")

    # Delete records belonging to this household
    assets = db.query(Asset).filter(Asset.household_id == household_id).all()
    for a in assets:
        db.query(AssetServiceLog).filter(AssetServiceLog.asset_id == a.id).delete()
    db.query(Asset).filter(Asset.household_id == household_id).delete()
    db.query(Expense).filter(Expense.household_id == household_id).delete()
    db.query(Bill).filter(Bill.household_id == household_id).delete()
    db.query(Budget).filter(Budget.household_id == household_id).delete()
    db.query(Subscription).filter(Subscription.household_id == household_id).delete()
    db.query(Document).filter(Document.household_id == household_id).delete()
    db.query(Notification).filter(Notification.household_id == household_id).delete()
    
    # Add a fresh notification
    welcome_notif = Notification(
        household_id=household_id,
        title="Household Reset Complete",
        message="All sample records have been cleared. You now have a clean slate to fill in your personal household details.",
        type="info",
        severity="info"
    )
    db.add(welcome_notif)
    db.commit()
    return {"message": "Household cleared successfully. Ready for personal data entry."}

@router.post("/{household_id}/setup-wizard")
def setup_household_wizard(
    household_id: str,
    data: dict,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Populates the household with user-specified custom details from the interactive setup wizard."""
    from ..models import Expense, Bill, Budget, Subscription, Asset, Notification
    from ..auth import get_password_hash
    from datetime import datetime

    household = db.query(Household).filter(Household.id == household_id).first()
    if not household:
        raise HTTPException(status_code=404, detail="Household not found")

    # 1. Update Household Details
    if "name" in data and data["name"]:
        household.name = data["name"]
    if "city" in data and data["city"]:
        household.city = data["city"]
    if "address" in data and data["address"]:
        household.address = data["address"]
    db.commit()

    # Clear previous sample data if requested or by default on wizard completion
    if data.get("wipe_sample_data", True):
        db.query(Expense).filter(Expense.household_id == household_id).delete()
        db.query(Bill).filter(Bill.household_id == household_id).delete()
        db.query(Budget).filter(Budget.household_id == household_id).delete()
        db.query(Subscription).filter(Subscription.household_id == household_id).delete()
        db.query(Asset).filter(Asset.household_id == household_id).delete()
        db.query(Notification).filter(Notification.household_id == household_id).delete()

    # 2. Add Family Members
    members_list = data.get("members", [])
    for m in members_list:
        m_name = m.get("name", "").strip()
        m_email = m.get("email", "").strip() or f"{m_name.lower().replace(' ', '')}@family.grihastha.in"
        m_role = m.get("role", "member")
        m_rel = m.get("relationship", "Family Member")
        
        # Check if user exists
        existing_u = db.query(User).filter(User.email == m_email).first()
        if not existing_u:
            existing_u = User(
                email=m_email,
                hashed_password=get_password_hash("password123"),
                full_name=m_name or "Family Member",
                avatar_url=f"https://api.dicebear.com/7.x/avataaars/svg?seed={m_name or 'Member'}"
            )
            db.add(existing_u)
            db.commit()
            db.refresh(existing_u)
        
        # Check if already a member
        mem_exists = db.query(HouseholdMember).filter(
            HouseholdMember.household_id == household_id,
            HouseholdMember.user_id == existing_u.id
        ).first()
        if not mem_exists:
            new_mem = HouseholdMember(
                household_id=household_id,
                user_id=existing_u.id,
                role=m_role,
                relationship_label=m_rel
            )
            db.add(new_mem)

    # 3. Add Incomes (as income type expenses)
    incomes_list = data.get("incomes", [])
    today_str = datetime.now().strftime("%Y-%m-%d")
    for inc in incomes_list:
        amount = float(inc.get("amount", 0))
        if amount > 0:
            exp = Expense(
                household_id=household_id,
                user_id=current_user.id,
                title=inc.get("title", "Monthly Salary"),
                amount=amount,
                date=inc.get("date", today_str),
                category="Salary & Earnings",
                type="income",
                payment_method=inc.get("payment_method", "Net Banking"),
                is_shared=True,
                paid_by=inc.get("recipient", current_user.full_name),
                notes=inc.get("notes", "Primary household income")
            )
            db.add(exp)

    # 4. Add Bills
    bills_list = data.get("bills", [])
    for b in bills_list:
        b_amount = float(b.get("amount", 0))
        if b_amount > 0 and b.get("title"):
            new_bill = Bill(
                household_id=household_id,
                title=b.get("title"),
                biller_name=b.get("biller_name", b.get("title")),
                category=b.get("category", "Electricity"),
                account_number=b.get("account_number", ""),
                amount=b_amount,
                due_date=b.get("due_date", today_str),
                status=b.get("status", "due"),
                frequency=b.get("frequency", "monthly"),
                autopay_enabled=b.get("autopay_enabled", False),
                notes=b.get("notes", "")
            )
            db.add(new_bill)

    # 5. Add Budgets
    budgets_list = data.get("budgets", [])
    for bg in budgets_list:
        bg_limit = float(bg.get("monthly_limit", 0))
        if bg_limit > 0 and bg.get("category"):
            new_budget = Budget(
                household_id=household_id,
                category=bg.get("category"),
                monthly_limit=bg_limit,
                alert_threshold_percent=bg.get("alert_threshold_percent", 80)
            )
            db.add(new_budget)

    # 6. Add Subscriptions
    subs_list = data.get("subscriptions", [])
    for s in subs_list:
        s_cost = float(s.get("cost", 0))
        if s_cost > 0 and s.get("name"):
            new_sub = Subscription(
                household_id=household_id,
                name=s.get("name"),
                category=s.get("category", "Entertainment & OTT"),
                cost=s_cost,
                billing_cycle=s.get("billing_cycle", "monthly"),
                renewal_date=s.get("renewal_date", today_str),
                payment_method=s.get("payment_method", "UPI Autopay"),
                status="active"
            )
            db.add(new_sub)

    # 7. Add Assets
    assets_list = data.get("assets", [])
    for a in assets_list:
        if a.get("name"):
            new_asset = Asset(
                household_id=household_id,
                name=a.get("name"),
                category=a.get("category", "Living Room & Home"),
                brand=a.get("brand", "Generic"),
                model_number=a.get("model_number", ""),
                purchase_date=a.get("purchase_date", today_str),
                purchase_price=float(a.get("purchase_price", 0)) if a.get("purchase_price") else None,
                warranty_expiry=a.get("warranty_expiry", None),
                status="working"
            )
            db.add(new_asset)

    # Welcome Notification
    welcome_notif = Notification(
        household_id=household_id,
        title="Welcome to your new Household!",
        message=f"Setup complete for {household.name}. Your personal finances, bills, and family dashboard are live.",
        type="info",
        severity="info"
    )
    db.add(welcome_notif)

    db.commit()
    return get_household_response(household, db)
