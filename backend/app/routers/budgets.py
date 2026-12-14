from typing import Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import User, Budget, Expense
from ..schemas import BudgetCreate, BudgetResponse
from ..auth import get_current_user

router = APIRouter(prefix="/budgets", tags=["Budgets"])

@router.get("", response_model=list[BudgetResponse])
def get_budgets(
    household_id: str,
    month: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    current_month = month or datetime.now().strftime("%Y-%m")
    budgets = db.query(Budget).filter(Budget.household_id == household_id).all()

    # Get all shared expenses for this month to calculate spent amount
    expenses = db.query(Expense).filter(
        Expense.household_id == household_id,
        Expense.type == "expense",
        Expense.date.like(f"{current_month}%"),
        (Expense.is_shared == True) | (Expense.user_id == current_user.id)
    ).all()

    total_spent_overall = sum(e.amount for e in expenses)

    responses = []
    for b in budgets:
        if b.category == "Overall":
            spent = total_spent_overall
        else:
            spent = sum(e.amount for e in expenses if e.category.lower() == b.category.lower())

        utilization = (spent / b.monthly_limit * 100) if b.monthly_limit > 0 else 0

        responses.append(
            BudgetResponse(
                id=b.id,
                household_id=b.household_id,
                category=b.category,
                monthly_limit=b.monthly_limit,
                month=b.month or current_month,
                alert_threshold_percent=b.alert_threshold_percent,
                spent_amount=round(spent, 2),
                utilization_percent=round(utilization, 1),
                created_at=b.created_at
            )
        )

    return responses

@router.post("", response_model=BudgetResponse)
def create_or_update_budget(
    data: BudgetCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Check if a budget already exists for this category in this household
    existing = db.query(Budget).filter(
        Budget.household_id == data.household_id,
        Budget.category == data.category
    ).first()

    if existing:
        existing.monthly_limit = data.monthly_limit
        existing.alert_threshold_percent = data.alert_threshold_percent
        db.commit()
        db.refresh(existing)
        target = existing
    else:
        new_budget = Budget(
            household_id=data.household_id,
            category=data.category,
            monthly_limit=data.monthly_limit,
            alert_threshold_percent=data.alert_threshold_percent
        )
        db.add(new_budget)
        db.commit()
        db.refresh(new_budget)
        target = new_budget

    # Compute spent
    current_month = datetime.now().strftime("%Y-%m")
    if target.category == "Overall":
        expenses = db.query(Expense).filter(
            Expense.household_id == target.household_id,
            Expense.type == "expense",
            Expense.date.like(f"{current_month}%")
        ).all()
        spent = sum(e.amount for e in expenses)
    else:
        expenses = db.query(Expense).filter(
            Expense.household_id == target.household_id,
            Expense.type == "expense",
            Expense.category == target.category,
            Expense.date.like(f"{current_month}%")
        ).all()
        spent = sum(e.amount for e in expenses)

    utilization = (spent / target.monthly_limit * 100) if target.monthly_limit > 0 else 0

    return BudgetResponse(
        id=target.id,
        household_id=target.household_id,
        category=target.category,
        monthly_limit=target.monthly_limit,
        month=current_month,
        alert_threshold_percent=target.alert_threshold_percent,
        spent_amount=round(spent, 2),
        utilization_percent=round(utilization, 1),
        created_at=target.created_at
    )

@router.delete("/{budget_id}")
def delete_budget(
    budget_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    budget = db.query(Budget).filter(Budget.id == budget_id).first()
    if not budget:
        raise HTTPException(status_code=404, detail="Budget not found")
    db.delete(budget)
    db.commit()
    return {"message": "Budget deleted successfully"}
