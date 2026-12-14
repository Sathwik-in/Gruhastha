from typing import Optional
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import User, Bill, Expense, Notification
from ..schemas import BillCreate, BillUpdate, BillPayRequest, BillResponse
from ..auth import get_current_user

router = APIRouter(prefix="/bills", tags=["Bills"])

@router.get("", response_model=list[BillResponse])
def get_bills(
    household_id: str,
    status: Optional[str] = None,
    category: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(Bill).filter(Bill.household_id == household_id)
    if status:
        query = query.filter(Bill.status == status)
    if category:
        query = query.filter(Bill.category == category)

    # Sort by due_date ascending
    return query.order_by(Bill.due_date.asc()).all()

@router.post("", response_model=BillResponse)
def create_bill(
    data: BillCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    bill = Bill(
        household_id=data.household_id,
        title=data.title,
        biller_name=data.biller_name,
        category=data.category,
        account_number=data.account_number,
        amount=data.amount,
        due_date=data.due_date,
        status=data.status,
        is_recurring=data.is_recurring,
        frequency=data.frequency,
        autopay_enabled=data.autopay_enabled,
        reminder_days_before=data.reminder_days_before,
        notes=data.notes,
        receipt_url=data.receipt_url
    )
    db.add(bill)
    db.commit()
    db.refresh(bill)
    return bill

@router.put("/{bill_id}", response_model=BillResponse)
def update_bill(
    bill_id: str,
    data: BillUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    bill = db.query(Bill).filter(Bill.id == bill_id).first()
    if not bill:
        raise HTTPException(status_code=404, detail="Bill not found")

    was_paid = bill.status == "paid"
    prev_paid_date = bill.last_paid_date

    for field, val in data.model_dump(exclude_unset=True).items():
        setattr(bill, field, val)

    # If a paid bill is marked unpaid, revert its auto-logged expense so Monthly Outflow updates
    if was_paid and bill.status != "paid":
        q = db.query(Expense).filter(
            Expense.household_id == bill.household_id,
            Expense.title == f"Bill Payment: {bill.title}",
            Expense.amount == bill.amount,
            Expense.type == "expense",
        )
        matched = (
            q.filter(Expense.date == prev_paid_date).order_by(Expense.created_at.desc()).first()
            if prev_paid_date
            else None
        )
        if not matched:
            matched = q.order_by(Expense.created_at.desc()).first()
        if matched:
            db.delete(matched)

    # Auto-delete stale notification for this bill whenever bill is updated
    db.query(Notification).filter(
        Notification.household_id == bill.household_id,
        Notification.link == f"bill:{bill.id}",
    ).delete()

    db.commit()
    db.refresh(bill)
    return bill

@router.post("/{bill_id}/pay", response_model=BillResponse)
def pay_bill(
    bill_id: str,
    req: BillPayRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    bill = db.query(Bill).filter(Bill.id == bill_id).first()
    if not bill:
        raise HTTPException(status_code=404, detail="Bill not found")

    pay_date = req.payment_date or datetime.now().strftime("%Y-%m-%d")
    bill.status = "paid"
    bill.last_paid_date = pay_date

    # Optionally record in expense ledger
    if req.record_expense:
        expense = Expense(
            household_id=bill.household_id,
            user_id=current_user.id,
            title=f"Bill Payment: {bill.title}",
            amount=bill.amount,
            date=pay_date,
            category=bill.category if bill.category in [
                "Utilities", "Society Maintenance", "Healthcare & Medical", "Domestic Staff & Services"
            ] else "Utilities & Bills",
            type="expense",
            payment_method=req.payment_method,
            is_shared=True,
            paid_by=current_user.full_name,
            notes=f"Auto-logged from bill payment ({bill.biller_name}). {req.notes or ''}".strip()
        )
        db.add(expense)

    # Auto-delete notification once bill is paid
    db.query(Notification).filter(
        Notification.household_id == bill.household_id,
        Notification.link == f"bill:{bill.id}",
    ).delete()

    db.commit()
    db.refresh(bill)
    return bill

@router.delete("/{bill_id}")
def delete_bill(
    bill_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    bill = db.query(Bill).filter(Bill.id == bill_id).first()
    if not bill:
        raise HTTPException(status_code=404, detail="Bill not found")
    db.delete(bill)
    db.commit()
    return {"message": "Bill deleted successfully"}
