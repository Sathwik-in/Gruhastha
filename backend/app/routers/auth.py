from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
import json
from ..database import get_db
from ..models import User, Household, HouseholdMember
from ..schemas import (
    UserCreate, UserLogin, UserResponse, TokenResponse,
    UserUpdateRequest, OnboardingCompleteRequest,
    ChangePasswordRequest, ForgotPasswordRequest
)
from ..auth import verify_password, get_password_hash, create_access_token, get_current_user

router = APIRouter(prefix="/auth", tags=["Auth"])

@router.post("/register", response_model=TokenResponse)
def register(user_in: UserCreate, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == user_in.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="User with this email already exists")

    new_user = User(
        email=user_in.email,
        hashed_password=get_password_hash(user_in.password),
        full_name=user_in.full_name,
        phone=user_in.phone,
        avatar_url=user_in.avatar_url
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    # Automatically create a default household for the new user
    hh_name = user_in.household_name or f"{new_user.full_name.split()[0]}'s Household"
    household = Household(
        name=hh_name,
        city=user_in.city or "Bengaluru",
        currency="INR",
        timezone="Asia/Kolkata"
    )
    db.add(household)
    db.commit()
    db.refresh(household)

    membership = HouseholdMember(
        household_id=household.id,
        user_id=new_user.id,
        role="admin",
        relationship_label="Self"
    )
    db.add(membership)
    db.commit()

    token = create_access_token({"sub": new_user.id})
    return TokenResponse(access_token=token, user=new_user)

@router.post("/login", response_model=TokenResponse)
def login(login_data: UserLogin, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == login_data.email).first()
    if not user or not verify_password(login_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    token = create_access_token({"sub": user.id})
    return TokenResponse(access_token=token, user=user)

@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user

@router.put("/me", response_model=UserResponse)
def update_me(
    req: UserUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if req.full_name is not None and req.full_name.strip():
        current_user.full_name = req.full_name.strip()
    if req.phone is not None:
        current_user.phone = req.phone.strip() or None
    if req.avatar_url is not None:
        current_user.avatar_url = req.avatar_url.strip() or None
    db.commit()
    db.refresh(current_user)
    return current_user

@router.post("/change-password")
def change_password(
    req: ChangePasswordRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if not verify_password(req.old_password, current_user.hashed_password):
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    if len(req.new_password) < 6:
        raise HTTPException(status_code=400, detail="New password must be at least 6 characters")
    current_user.hashed_password = get_password_hash(req.new_password)
    db.commit()
    return {"message": "Password updated successfully"}

@router.post("/forgot-password")
def forgot_password(
    req: ForgotPasswordRequest,
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.email == req.email.strip()).first()
    if not user:
        raise HTTPException(status_code=404, detail="No account found with that email")
    if len(req.new_password) < 6:
        raise HTTPException(status_code=400, detail="New password must be at least 6 characters")
    user.hashed_password = get_password_hash(req.new_password)
    db.commit()
    return {"message": "Password reset successfully. You can now sign in."}

@router.post("/complete-onboarding", response_model=UserResponse)
def complete_onboarding(
    req: OnboardingCompleteRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    membership = db.query(HouseholdMember).filter(HouseholdMember.user_id == current_user.id).first()
    if membership and membership.household:
        hh = membership.household
        if req.household_name and req.household_name.strip():
            hh.name = req.household_name.strip()
        if req.currency:
            hh.currency = req.currency
        if req.timezone:
            hh.timezone = req.timezone
        prefs = {
            "selected_bill_categories": req.selected_bill_categories,
            "monthly_tracking_enabled": req.monthly_tracking_enabled,
            "bill_reminders_enabled": req.bill_reminders_enabled,
            "autopay_tracking_enabled": req.autopay_tracking_enabled,
        }
        hh.preferences_json = json.dumps(prefs)

    current_user.has_completed_onboarding = True
    db.commit()
    db.refresh(current_user)
    return current_user

@router.get("/users", response_model=list[UserResponse])
def get_all_users(db: Session = Depends(get_db)):
    """Convenience endpoint to switch between seeded family accounts in demo mode"""
    return db.query(User).all()

@router.post("/switch-user/{user_id}", response_model=TokenResponse)
def switch_user(user_id: str, db: Session = Depends(get_db)):
    """Switch active profile for seamless demonstration of family roles"""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    token = create_access_token({"sub": user.id})
    return TokenResponse(access_token=token, user=user)

@router.post("/wipe-database")
def wipe_database():
    """Wipes all data completely so the visitor starts 100% fresh from scratch"""
    from ..database import Base, engine
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    return {"message": "Database completely wiped. Clean slate ready for fresh registration."}

@router.post("/seed-demo")
def seed_demo(db: Session = Depends(get_db)):
    """Re-populates realistic Indian household demo data (Kumar family)"""
    from ..seed_data import seed_database
    seed_database(db)
    return {"message": "Demo data populated successfully."}
