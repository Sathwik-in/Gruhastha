from typing import Optional
from datetime import datetime, timedelta
from collections import defaultdict
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import User, Expense, Bill, Subscription
from ..auth import get_current_user

router = APIRouter(prefix="/analytics", tags=["Analytics & Insights"])

@router.get("/overview")
def get_analytics_overview(
    household_id: str,
    months_count: int = 6,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    expenses = db.query(Expense).filter(
        Expense.household_id == household_id,
        (Expense.is_shared == True) | (Expense.user_id == current_user.id)
    ).all()

    bills = db.query(Bill).filter(Bill.household_id == household_id).all()
    subs = db.query(Subscription).filter(
        Subscription.household_id == household_id,
        Subscription.status == "active"
    ).all()

    # 1. Monthly Cashflow (Past N months)
    monthly_data = defaultdict(lambda: {"income": 0.0, "expense": 0.0})
    for e in expenses:
        m = e.date[:7]  # YYYY-MM
        if e.type == "income":
            monthly_data[m]["income"] += e.amount
        elif e.type == "expense":
            monthly_data[m]["expense"] += e.amount

    sorted_months = sorted(monthly_data.keys())[-months_count:]
    if not sorted_months:
        current_m = datetime.now().strftime("%Y-%m")
        sorted_months = [current_m]

    cashflow_trend = []
    for m in sorted_months:
        inc = monthly_data[m]["income"]
        exp = monthly_data[m]["expense"]
        cashflow_trend.append({
            "month": m,
            "income": round(inc, 2),
            "expense": round(exp, 2),
            "savings": round(inc - exp, 2)
        })

    # 2. Category Breakdown (Current month or latest available month)
    now = datetime.now()
    curr_month = now.strftime("%Y-%m")
    prev_month_dt = (now.replace(day=1) - timedelta(days=1))
    prev_month = prev_month_dt.strftime("%Y-%m")

    current_month_expenses = [e for e in expenses if e.type == "expense" and e.date.startswith(curr_month)]
    if not current_month_expenses and sorted_months:
        latest_m = sorted_months[-1]
        current_month_expenses = [e for e in expenses if e.type == "expense" and e.date.startswith(latest_m)]
        prev_month_expenses = [e for e in expenses if e.type == "expense" and len(sorted_months) > 1 and e.date.startswith(sorted_months[-2])]
    else:
        prev_month_expenses = [e for e in expenses if e.type == "expense" and e.date.startswith(prev_month)]

    cat_totals = defaultdict(float)
    for e in current_month_expenses:
        cat_totals[e.category] += e.amount

    prev_cat_totals = defaultdict(float)
    for e in prev_month_expenses:
        prev_cat_totals[e.category] += e.amount

    total_expense_sum = sum(cat_totals.values())
    category_breakdown = []
    for cat, val in sorted(cat_totals.items(), key=lambda x: x[1], reverse=True):
        pct = (val / total_expense_sum * 100) if total_expense_sum > 0 else 0
        prev_val = prev_cat_totals.get(cat, 0.0)
        mom_change = round(((val - prev_val) / prev_val * 100), 1) if prev_val > 0 else None
        category_breakdown.append({
            "name": cat,
            "amount": round(val, 2),
            "percentage": round(pct, 1),
            "previous_amount": round(prev_val, 2),
            "mom_change_percent": mom_change,
        })

    # 3. Payment Method Distribution
    pm_totals = defaultdict(float)
    for e in current_month_expenses:
        pm_totals[e.payment_method] += e.amount

    payment_method_breakdown = [
        {"name": pm, "amount": round(val, 2)}
        for pm, val in sorted(pm_totals.items(), key=lambda x: x[1], reverse=True)
    ]

    # 4. Commitments vs Discretionary
    fixed_categories = {
        "Society Maintenance", "Domestic Staff & Services", "Utilities & Bills",
        "Utilities", "EMI / Loan", "Rent", "Insurance"
    }
    fixed_spend = sum(e.amount for e in current_month_expenses if e.category in fixed_categories)
    discretionary_spend = total_expense_sum - fixed_spend

    commitments_analysis = {
        "fixed_commitments": round(fixed_spend, 2),
        "discretionary_spending": round(max(0, discretionary_spend), 2),
        "fixed_ratio": round((fixed_spend / total_expense_sum * 100) if total_expense_sum > 0 else 0, 1)
    }

    # 5. Key Highlights & Month-over-Month
    curr_income = sum(e.amount for e in expenses if e.type == "income" and e.date.startswith(curr_month))
    curr_exp = sum(e.amount for e in current_month_expenses)
    prev_income = sum(e.amount for e in expenses if e.type == "income" and e.date.startswith(prev_month))
    prev_exp = sum(e.amount for e in prev_month_expenses)

    exp_mom_pct = round(((curr_exp - prev_exp) / prev_exp * 100), 1) if prev_exp > 0 else None
    inc_mom_pct = round(((curr_income - prev_income) / prev_income * 100), 1) if prev_income > 0 else None

    curr_savings_rate = round(((curr_income - curr_exp) / curr_income * 100) if curr_income > 0 else 0, 1)
    prev_savings_rate = round(((prev_income - prev_exp) / prev_income * 100) if prev_income > 0 else 0, 1) if prev_income > 0 else None

    day_of_month = now.day
    daily_burn_rate = round(curr_exp / day_of_month, 2) if day_of_month > 0 else 0

    # 6. Recurring Expense Analysis
    monthly_sub_cost = 0.0
    annual_sub_cost = 0.0
    sub_name_counts = defaultdict(int)
    for s in subs:
        sub_name_counts[s.name.strip().lower()] += 1
        if s.billing_cycle == "monthly":
            monthly_sub_cost += s.cost
            annual_sub_cost += s.cost * 12
        elif s.billing_cycle == "quarterly":
            monthly_sub_cost += s.cost / 3.0
            annual_sub_cost += s.cost * 4
        elif s.billing_cycle == "annual":
            monthly_sub_cost += s.cost / 12.0
            annual_sub_cost += s.cost

    recurring_bills = [b for b in bills if b.is_recurring]
    monthly_recurring_bills = 0.0
    annual_recurring_bills = 0.0
    for b in recurring_bills:
        if b.frequency == "monthly":
            monthly_recurring_bills += b.amount
            annual_recurring_bills += b.amount * 12
        elif b.frequency == "bi-monthly":
            monthly_recurring_bills += b.amount / 2.0
            annual_recurring_bills += b.amount * 6
        elif b.frequency == "quarterly":
            monthly_recurring_bills += b.amount / 3.0
            annual_recurring_bills += b.amount * 4
        elif b.frequency == "annually":
            monthly_recurring_bills += b.amount / 12.0
            annual_recurring_bills += b.amount
        else:
            monthly_recurring_bills += b.amount
            annual_recurring_bills += b.amount * 12

    recurring_analysis = {
        "active_subscriptions_count": len(subs),
        "monthly_subscriptions_total": round(monthly_sub_cost, 2),
        "monthly_recurring_bills_total": round(monthly_recurring_bills, 2),
        "total_monthly_recurring": round(monthly_sub_cost + monthly_recurring_bills, 2),
        "projected_annual_recurring": round(annual_sub_cost + annual_recurring_bills, 2),
    }

    # 7. Financial Forecast (based strictly on historical averages + scheduled bills/subs)
    hist_incomes = [m["income"] for m in cashflow_trend if m["income"] > 0]
    hist_expenses = [m["expense"] for m in cashflow_trend if m["expense"] > 0]
    avg_hist_income = (sum(hist_incomes) / len(hist_incomes)) if hist_incomes else curr_income
    avg_hist_expense = (sum(hist_expenses) / len(hist_expenses)) if hist_expenses else curr_exp

    unpaid_bills = [b for b in bills if b.status in ["due", "overdue"]]
    upcoming_7d_bills = []
    today_str = now.strftime("%Y-%m-%d")
    in_7d_str = (now + timedelta(days=7)).strftime("%Y-%m-%d")
    for b in unpaid_bills:
        if b.due_date and today_str <= b.due_date <= in_7d_str:
            upcoming_7d_bills.append(b)

    upcoming_obligations_total = sum(b.amount for b in unpaid_bills)
    predicted_recurring = monthly_sub_cost + monthly_recurring_bills
    estimated_upcoming_expense = max(avg_hist_expense, predicted_recurring)
    expected_monthly_savings = round(avg_hist_income - estimated_upcoming_expense, 2)

    forecast = {
        "estimated_monthly_expenses": round(estimated_upcoming_expense, 2),
        "predicted_recurring_payments": round(predicted_recurring, 2),
        "expected_monthly_savings": expected_monthly_savings,
        "upcoming_obligations_total": round(upcoming_obligations_total, 2),
        "upcoming_7d_count": len(upcoming_7d_bills),
        "upcoming_7d_total": round(sum(b.amount for b in upcoming_7d_bills), 2),
    }

    # 8. Data-Driven Spending Insights (never fabricated)
    spending_insights = []
    if exp_mom_pct is not None and abs(exp_mom_pct) >= 1:
        direction = "increased" if exp_mom_pct > 0 else "decreased"
        spending_insights.append({
            "type": "warning" if exp_mom_pct > 10 else "info",
            "title": f"Monthly spending {direction} by {abs(exp_mom_pct)}%",
            "detail": f"Current spending is {curr_exp:,.0f} compared to {prev_exp:,.0f} in the previous cycle."
        })

    for cat in category_breakdown[:3]:
        if cat["mom_change_percent"] is not None and cat["mom_change_percent"] >= 15:
            spending_insights.append({
                "type": "warning",
                "title": f"{cat['name']} is up {cat['mom_change_percent']}%",
                "detail": f"Spent {cat['amount']:,.0f} vs {cat['previous_amount']:,.0f} previously."
            })

    if upcoming_7d_bills:
        total_7d = sum(b.amount for b in upcoming_7d_bills)
        names = ", ".join(b.biller_name for b in upcoming_7d_bills[:3])
        spending_insights.append({
            "type": "amber",
            "title": f"{len(upcoming_7d_bills)} payment(s) due within 7 days",
            "detail": f"Upcoming obligations totaling {total_7d:,.0f} ({names})."
        })

    duplicate_subs = [name for name, cnt in sub_name_counts.items() if cnt > 1]
    if duplicate_subs:
        spending_insights.append({
            "type": "warning",
            "title": "Potential duplicate recurring subscription",
            "detail": f"Multiple active entries found for: {', '.join(s.title() for s in duplicate_subs)}."
        })

    if prev_savings_rate is not None and curr_income > 0:
        diff_sr = round(curr_savings_rate - prev_savings_rate, 1)
        if abs(diff_sr) >= 2:
            spending_insights.append({
                "type": "positive" if diff_sr > 0 else "warning",
                "title": f"Savings rate {'improved' if diff_sr > 0 else 'dipped'} by {abs(diff_sr)} pts",
                "detail": f"Current savings rate is {curr_savings_rate}% (previously {prev_savings_rate}%)."
            })

    return {
        "cashflow_trend": cashflow_trend,
        "category_breakdown": category_breakdown,
        "payment_method_breakdown": payment_method_breakdown,
        "commitments_analysis": commitments_analysis,
        "month_over_month": {
            "income_change_percent": inc_mom_pct,
            "expense_change_percent": exp_mom_pct,
            "previous_income": round(prev_income, 2),
            "previous_expense": round(prev_exp, 2),
        },
        "forecast": forecast,
        "recurring_analysis": recurring_analysis,
        "spending_insights": spending_insights,
        "key_metrics": {
            "current_month_income": round(curr_income, 2),
            "current_month_expense": round(curr_exp, 2),
            "net_savings": round(curr_income - curr_exp, 2),
            "savings_rate_percent": curr_savings_rate,
            "daily_burn_rate": daily_burn_rate,
            "active_subscriptions_count": len(subs),
            "unpaid_bills_count": len(unpaid_bills),
            "outstanding_bills_total": round(upcoming_obligations_total, 2),
        }
    }
