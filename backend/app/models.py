import uuid
from datetime import datetime
from sqlalchemy import (
    Column, String, Float, Boolean, Integer, DateTime, ForeignKey, Text
)
from sqlalchemy.orm import relationship
from .database import Base

def generate_uuid():
    return str(uuid.uuid4())

class User(Base):
    __tablename__ = "users"

    id = Column(String, primary_key=True, default=generate_uuid)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    full_name = Column(String, nullable=False)
    phone = Column(String, nullable=True)
    avatar_url = Column(String, nullable=True)
    has_completed_onboarding = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    household_memberships = relationship("HouseholdMember", back_populates="user", cascade="all, delete-orphan")
    expenses_logged = relationship("Expense", back_populates="user")
    documents_uploaded = relationship("Document", back_populates="user")


class Household(Base):
    __tablename__ = "households"

    id = Column(String, primary_key=True, default=generate_uuid)
    name = Column(String, nullable=False)
    address = Column(String, nullable=True)
    city = Column(String, default="Bengaluru")
    currency = Column(String, default="INR")
    timezone = Column(String, default="Asia/Kolkata")
    preferences_json = Column(Text, default="{}")
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    members = relationship("HouseholdMember", back_populates="household", cascade="all, delete-orphan")
    expenses = relationship("Expense", back_populates="household", cascade="all, delete-orphan")
    bills = relationship("Bill", back_populates="household", cascade="all, delete-orphan")
    budgets = relationship("Budget", back_populates="household", cascade="all, delete-orphan")
    subscriptions = relationship("Subscription", back_populates="household", cascade="all, delete-orphan")
    assets = relationship("Asset", back_populates="household", cascade="all, delete-orphan")
    documents = relationship("Document", back_populates="household", cascade="all, delete-orphan")
    notifications = relationship("Notification", back_populates="household", cascade="all, delete-orphan")


class HouseholdMember(Base):
    __tablename__ = "household_members"

    id = Column(String, primary_key=True, default=generate_uuid)
    household_id = Column(String, ForeignKey("households.id"), nullable=False)
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    role = Column(String, default="member")  # admin, member, viewer
    relationship_label = Column(String, nullable=True)  # Self, Spouse, Parent, Child, Roommate
    joined_at = Column(DateTime, default=datetime.utcnow)

    household = relationship("Household", back_populates="members")
    user = relationship("User", back_populates="household_memberships")


class Expense(Base):
    __tablename__ = "expenses"

    id = Column(String, primary_key=True, default=generate_uuid)
    household_id = Column(String, ForeignKey("households.id"), nullable=False)
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    title = Column(String, nullable=False)
    amount = Column(Float, nullable=False)
    date = Column(String, nullable=False)  # YYYY-MM-DD
    category = Column(String, nullable=False)
    type = Column(String, default="expense")  # expense, income, transfer
    payment_method = Column(String, default="UPI")  # UPI, Credit Card, Net Banking, Cash, Debit Card
    is_shared = Column(Boolean, default=True)  # True = visible to household; False = personal
    paid_by = Column(String, nullable=True)  # Name of member who paid
    split_details = Column(Text, nullable=True)  # JSON string for splits
    notes = Column(Text, nullable=True)
    receipt_url = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    household = relationship("Household", back_populates="expenses")
    user = relationship("User", back_populates="expenses_logged")


class Bill(Base):
    __tablename__ = "bills"

    id = Column(String, primary_key=True, default=generate_uuid)
    household_id = Column(String, ForeignKey("households.id"), nullable=False)
    title = Column(String, nullable=False)
    biller_name = Column(String, nullable=False)
    category = Column(String, nullable=False)  # Electricity, Water, Gas / LPG, Internet, Mobile, Rent, Insurance, EMI
    account_number = Column(String, nullable=True)  # Consumer ID / Policy No
    amount = Column(Float, nullable=False)
    due_date = Column(String, nullable=False)  # YYYY-MM-DD
    status = Column(String, default="due")  # due, paid, overdue, autopay
    is_recurring = Column(Boolean, default=True)
    frequency = Column(String, default="monthly")  # monthly, bi-monthly, quarterly, annually
    autopay_enabled = Column(Boolean, default=False)
    last_paid_date = Column(String, nullable=True)
    reminder_days_before = Column(Integer, default=3)
    notes = Column(Text, nullable=True)
    receipt_url = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    household = relationship("Household", back_populates="bills")


class Budget(Base):
    __tablename__ = "budgets"

    id = Column(String, primary_key=True, default=generate_uuid)
    household_id = Column(String, ForeignKey("households.id"), nullable=False)
    category = Column(String, nullable=False)  # Overall, or specific category
    monthly_limit = Column(Float, nullable=False)
    month = Column(String, nullable=True)  # e.g., '2026-11' or null for global template
    alert_threshold_percent = Column(Integer, default=80)
    created_at = Column(DateTime, default=datetime.utcnow)

    household = relationship("Household", back_populates="budgets")


class Subscription(Base):
    __tablename__ = "subscriptions"

    id = Column(String, primary_key=True, default=generate_uuid)
    household_id = Column(String, ForeignKey("households.id"), nullable=False)
    name = Column(String, nullable=False)
    category = Column(String, default="Entertainment & OTT")
    cost = Column(Float, nullable=False)
    billing_cycle = Column(String, default="monthly")  # monthly, quarterly, annual
    renewal_date = Column(String, nullable=False)  # YYYY-MM-DD
    status = Column(String, default="active")  # active, paused, cancelled
    payment_method = Column(String, default="UPI Autopay")
    shared_with_household = Column(Boolean, default=True)
    reminder_days = Column(Integer, default=3)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    household = relationship("Household", back_populates="subscriptions")


class Asset(Base):
    __tablename__ = "assets"

    id = Column(String, primary_key=True, default=generate_uuid)
    household_id = Column(String, ForeignKey("households.id"), nullable=False)
    name = Column(String, nullable=False)
    category = Column(String, nullable=False)  # Kitchen, Living Room, Climate, Power, Electronics, Vehicle
    brand = Column(String, nullable=False)
    model_number = Column(String, nullable=True)
    serial_number = Column(String, nullable=True)
    purchase_date = Column(String, nullable=True)  # YYYY-MM-DD
    purchase_price = Column(Float, nullable=True)
    store = Column(String, nullable=True)
    warranty_expiry = Column(String, nullable=True)  # YYYY-MM-DD
    extended_warranty = Column(Boolean, default=False)
    extended_warranty_expiry = Column(String, nullable=True)
    invoice_url = Column(String, nullable=True)
    status = Column(String, default="working")  # working, needs_repair, under_service, retired
    service_logs = Column(Text, default="[]")  # JSON string array of maintenance events
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    household = relationship("Household", back_populates="assets")


class Document(Base):
    __tablename__ = "documents"

    id = Column(String, primary_key=True, default=generate_uuid)
    household_id = Column(String, ForeignKey("households.id"), nullable=False)
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    title = Column(String, nullable=False)
    category = Column(String, nullable=False)  # Agreements, Insurance, Vehicle, Warranty, Identity, Medical, Tax
    file_url = Column(String, nullable=False)
    file_name = Column(String, nullable=False)
    file_size = Column(Integer, default=0)
    file_type = Column(String, nullable=True)
    expiry_date = Column(String, nullable=True)  # YYYY-MM-DD
    is_shared = Column(Boolean, default=True)
    tags = Column(String, nullable=True)  # comma-separated
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    household = relationship("Household", back_populates="documents")
    user = relationship("User", back_populates="documents_uploaded")


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(String, primary_key=True, default=generate_uuid)
    household_id = Column(String, ForeignKey("households.id"), nullable=False)
    user_id = Column(String, ForeignKey("users.id"), nullable=True)
    title = Column(String, nullable=False)
    message = Column(String, nullable=False)
    type = Column(String, default="bill_due")  # bill_due, subscription_renewal, warranty_expiry, budget_warning
    severity = Column(String, default="info")  # info, warning, danger, success
    link = Column(String, nullable=True)
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    household = relationship("Household", back_populates="notifications")


class GmailConnection(Base):
    __tablename__ = "gmail_connections"

    id = Column(String, primary_key=True, default=generate_uuid)
    user_id = Column(String, ForeignKey("users.id"), nullable=False, index=True)
    household_id = Column(String, ForeignKey("households.id"), nullable=False)
    gmail_email = Column(String, nullable=True)
    encrypted_client_id = Column(Text, nullable=True)
    encrypted_client_secret = Column(Text, nullable=True)
    encrypted_access_token = Column(Text, nullable=True)
    encrypted_refresh_token = Column(Text, nullable=True)
    token_expiry = Column(DateTime, nullable=True)
    scopes = Column(String, default="https://www.googleapis.com/auth/gmail.readonly")
    is_connected = Column(Boolean, default=False)
    last_sync_at = Column(DateTime, nullable=True)
    last_sync_status = Column(String, default="never")  # never, success, error
    last_sync_error = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow)


class DetectedEmailBill(Base):
    __tablename__ = "detected_email_bills"

    id = Column(String, primary_key=True, default=generate_uuid)
    user_id = Column(String, ForeignKey("users.id"), nullable=False, index=True)
    household_id = Column(String, ForeignKey("households.id"), nullable=False)
    gmail_message_id = Column(String, nullable=False, index=True)
    subject = Column(String, nullable=False)
    sender = Column(String, nullable=False)
    received_at = Column(String, nullable=True)
    provider_name = Column(String, nullable=False)
    amount = Column(Float, nullable=True)
    due_date = Column(String, nullable=True)
    payment_date = Column(String, nullable=True)
    transaction_ref = Column(String, nullable=True)
    category = Column(String, default="Utilities & Bills")
    record_type = Column(String, default="bill")  # bill, payment_confirmation, subscription
    attachment_name = Column(String, nullable=True)
    attachment_id = Column(String, nullable=True)
    raw_snippet = Column(Text, nullable=True)
    status = Column(String, default="pending")  # pending, approved, ignored
    created_at = Column(DateTime, default=datetime.utcnow)
