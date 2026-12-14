from typing import Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import User, Expense, HouseholdMember
from ..schemas import ExpenseCreate, ExpenseUpdate, ExpenseResponse
from ..auth import get_current_user

router = APIRouter(prefix="/expenses", tags=["Expenses"])

@router.get("", response_model=list[ExpenseResponse])
def get_expenses(
    household_id: str,
    month: Optional[str] = None,
    category: Optional[str] = None,
    payment_method: Optional[str] = None,
    type: Optional[str] = None,
    is_shared: Optional[bool] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(Expense).filter(Expense.household_id == household_id)

    # Privacy filter: A user sees all shared household expenses OR their own personal private records
    query = query.filter((Expense.is_shared == True) | (Expense.user_id == current_user.id))

    if month:
        query = query.filter(Expense.date.like(f"{month}%"))
    if category:
        query = query.filter(Expense.category == category)
    if payment_method:
        query = query.filter(Expense.payment_method == payment_method)
    if type:
        query = query.filter(Expense.type == type)
    if is_shared is not None:
        query = query.filter(Expense.is_shared == is_shared)

    # Order by date descending
    return query.order_by(Expense.date.desc(), Expense.created_at.desc()).all()

@router.post("", response_model=ExpenseResponse)
def create_expense(
    data: ExpenseCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    paid_by_name = data.paid_by or current_user.full_name

    expense = Expense(
        household_id=data.household_id,
        user_id=current_user.id,
        title=data.title,
        amount=data.amount,
        date=data.date,
        category=data.category,
        type=data.type,
        payment_method=data.payment_method,
        is_shared=data.is_shared,
        paid_by=paid_by_name,
        split_details=data.split_details,
        notes=data.notes,
        receipt_url=data.receipt_url
    )
    db.add(expense)
    db.commit()
    db.refresh(expense)
    return expense

@router.put("/{expense_id}", response_model=ExpenseResponse)
def update_expense(
    expense_id: str,
    data: ExpenseUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    expense = db.query(Expense).filter(Expense.id == expense_id).first()
    if not expense:
        raise HTTPException(status_code=404, detail="Expense not found")

    # If expense is private, only owner can edit
    if not expense.is_shared and expense.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Cannot edit private expense of another user")

    for field, val in data.model_dump(exclude_unset=True).items():
        setattr(expense, field, val)

    db.commit()
    db.refresh(expense)
    return expense

@router.delete("/{expense_id}")
def delete_expense(
    expense_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    expense = db.query(Expense).filter(Expense.id == expense_id).first()
    if not expense:
        raise HTTPException(status_code=404, detail="Expense not found")

    if not expense.is_shared and expense.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Cannot delete private expense of another user")

    db.delete(expense)
    db.commit()
    return {"message": "Expense deleted successfully"}

@router.get("/summary")
def get_expenses_summary(
    household_id: str,
    month: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(Expense).filter(
        Expense.household_id == household_id,
        (Expense.is_shared == True) | (Expense.user_id == current_user.id)
    )
    if month:
        query = query.filter(Expense.date.like(f"{month}%"))

    all_items = query.all()
    total_income = sum(e.amount for e in all_items if e.type == "income")
    total_expense = sum(e.amount for e in all_items if e.type == "expense")
    net_savings = total_income - total_expense
    savings_rate = (net_savings / total_income * 100) if total_income > 0 else 0

    return {
        "month": month or "All time",
        "total_income": total_income,
        "total_expense": total_expense,
        "net_savings": net_savings,
        "savings_rate": round(savings_rate, 1),
        "transaction_count": len(all_items)
    }
