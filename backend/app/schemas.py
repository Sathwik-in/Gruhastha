from typing import Optional, List, Any
from datetime import datetime
from pydantic import BaseModel

# Auth & User
class UserBase(BaseModel):
    email: str
    full_name: str
    phone: Optional[str] = None
    avatar_url: Optional[str] = None

class UserCreate(UserBase):
    password: str
    household_name: Optional[str] = None
    city: Optional[str] = "Bengaluru"

class UserLogin(BaseModel):
    email: str
    password: str

class UserResponse(UserBase):
    id: str
    has_completed_onboarding: bool = False
    created_at: datetime

    class Config:
        from_attributes = True

class UserUpdateRequest(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None
    avatar_url: Optional[str] = None

class ChangePasswordRequest(BaseModel):
    old_password: str
    new_password: str

class ForgotPasswordRequest(BaseModel):
    email: str
    new_password: str

class OnboardingCompleteRequest(BaseModel):
    household_name: Optional[str] = None
    currency: str = "INR"
    timezone: str = "Asia/Kolkata"
    selected_bill_categories: List[str] = []
    monthly_tracking_enabled: bool = True
    bill_reminders_enabled: bool = True
    autopay_tracking_enabled: bool = True

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


# Household
class HouseholdBase(BaseModel):
    name: str
    address: Optional[str] = None
    city: Optional[str] = "Bengaluru"
    currency: Optional[str] = "INR"
    timezone: Optional[str] = "Asia/Kolkata"

class HouseholdCreate(HouseholdBase):
    pass

class MemberResponse(BaseModel):
    id: str
    user_id: str
    role: str
    relationship_label: Optional[str] = None
    full_name: str
    email: str
    avatar_url: Optional[str] = None
    joined_at: datetime

class HouseholdResponse(HouseholdBase):
    id: str
    preferences_json: Optional[str] = "{}"
    created_at: datetime
    members: List[MemberResponse] = []

    class Config:
        from_attributes = True

class HouseholdSettingsUpdate(BaseModel):
    name: Optional[str] = None
    currency: Optional[str] = None
    timezone: Optional[str] = None
    preferences: Optional[dict] = None

class InviteMemberRequest(BaseModel):
    email: str
    role: str = "member"
    relationship_label: Optional[str] = "Member"


# Expense
class ExpenseBase(BaseModel):
    title: str
    amount: float
    date: str
    category: str
    type: str = "expense"
    payment_method: str = "UPI"
    is_shared: bool = True
    paid_by: Optional[str] = None
    split_details: Optional[str] = None
    notes: Optional[str] = None
    receipt_url: Optional[str] = None

class ExpenseCreate(ExpenseBase):
    household_id: str

class ExpenseUpdate(BaseModel):
    title: Optional[str] = None
    amount: Optional[float] = None
    date: Optional[str] = None
    category: Optional[str] = None
    type: Optional[str] = None
    payment_method: Optional[str] = None
    is_shared: Optional[bool] = None
    paid_by: Optional[str] = None
    split_details: Optional[str] = None
    notes: Optional[str] = None
    receipt_url: Optional[str] = None

class ExpenseResponse(ExpenseBase):
    id: str
    household_id: str
    user_id: str
    created_at: datetime

    class Config:
        from_attributes = True


# Bill
class BillBase(BaseModel):
    title: str
    biller_name: str
    category: str
    account_number: Optional[str] = None
    amount: float
    due_date: str
    status: str = "due"
    is_recurring: bool = True
    frequency: str = "monthly"
    autopay_enabled: bool = False
    last_paid_date: Optional[str] = None
    reminder_days_before: int = 3
    notes: Optional[str] = None
    receipt_url: Optional[str] = None

class BillCreate(BillBase):
    household_id: str

class BillUpdate(BaseModel):
    title: Optional[str] = None
    biller_name: Optional[str] = None
    category: Optional[str] = None
    account_number: Optional[str] = None
    amount: Optional[float] = None
    due_date: Optional[str] = None
    status: Optional[str] = None
    is_recurring: Optional[bool] = None
    frequency: Optional[str] = None
    autopay_enabled: Optional[bool] = None
    last_paid_date: Optional[str] = None
    reminder_days_before: Optional[int] = None
    notes: Optional[str] = None
    receipt_url: Optional[str] = None

class BillPayRequest(BaseModel):
    payment_method: str = "UPI"
    payment_date: Optional[str] = None
    record_expense: bool = True
    notes: Optional[str] = None

class BillResponse(BillBase):
    id: str
    household_id: str
    created_at: datetime

    class Config:
        from_attributes = True


# Budget
class BudgetBase(BaseModel):
    category: str
    monthly_limit: float
    month: Optional[str] = None
    alert_threshold_percent: int = 80

class BudgetCreate(BudgetBase):
    household_id: str

class BudgetResponse(BudgetBase):
    id: str
    household_id: str
    spent_amount: float = 0.0
    utilization_percent: float = 0.0
    created_at: datetime

    class Config:
        from_attributes = True


# Subscription
class SubscriptionBase(BaseModel):
    name: str
    category: str = "Entertainment & OTT"
    cost: float
    billing_cycle: str = "monthly"
    renewal_date: str
    status: str = "active"
    payment_method: str = "UPI Autopay"
    shared_with_household: bool = True
    reminder_days: int = 3
    notes: Optional[str] = None

class SubscriptionCreate(SubscriptionBase):
    household_id: str

class SubscriptionUpdate(BaseModel):
    name: Optional[str] = None
    category: Optional[str] = None
    cost: Optional[float] = None
    billing_cycle: Optional[str] = None
    renewal_date: Optional[str] = None
    status: Optional[str] = None
    payment_method: Optional[str] = None
    shared_with_household: Optional[bool] = None
    reminder_days: Optional[int] = None
    notes: Optional[str] = None

class SubscriptionResponse(SubscriptionBase):
    id: str
    household_id: str
    created_at: datetime

    class Config:
        from_attributes = True


# Asset
class ServiceLogItem(BaseModel):
    date: str
    service_type: str
    technician_or_center: Optional[str] = None
    cost: Optional[float] = 0.0
    notes: Optional[str] = None

class AssetBase(BaseModel):
    name: str
    category: str
    brand: str
    model_number: Optional[str] = None
    serial_number: Optional[str] = None
    purchase_date: Optional[str] = None
    purchase_price: Optional[float] = None
    store: Optional[str] = None
    warranty_expiry: Optional[str] = None
    extended_warranty: bool = False
    extended_warranty_expiry: Optional[str] = None
    invoice_url: Optional[str] = None
    status: str = "working"
    service_logs: Optional[str] = "[]"
    notes: Optional[str] = None

class AssetCreate(AssetBase):
    household_id: str

class AssetUpdate(BaseModel):
    name: Optional[str] = None
    category: Optional[str] = None
    brand: Optional[str] = None
    model_number: Optional[str] = None
    serial_number: Optional[str] = None
    purchase_date: Optional[str] = None
    purchase_price: Optional[float] = None
    store: Optional[str] = None
    warranty_expiry: Optional[str] = None
    extended_warranty: Optional[bool] = None
    extended_warranty_expiry: Optional[str] = None
    invoice_url: Optional[str] = None
    status: Optional[str] = None
    service_logs: Optional[str] = None
    notes: Optional[str] = None

class AssetResponse(AssetBase):
    id: str
    household_id: str
    created_at: datetime

    class Config:
        from_attributes = True


# Document
class DocumentBase(BaseModel):
    title: str
    category: str
    file_url: str
    file_name: str
    file_size: int = 0
    file_type: Optional[str] = None
    expiry_date: Optional[str] = None
    is_shared: bool = True
    tags: Optional[str] = None
    notes: Optional[str] = None

class DocumentCreate(DocumentBase):
    household_id: str

class DocumentResponse(DocumentBase):
    id: str
    household_id: str
    user_id: str
    created_at: datetime

    class Config:
        from_attributes = True


# Notification
class NotificationResponse(BaseModel):
    id: str
    household_id: str
    user_id: Optional[str] = None
    title: str
    message: str
    type: str
    severity: str
    link: Optional[str] = None
    is_read: bool
    created_at: datetime

    class Config:
        from_attributes = True
