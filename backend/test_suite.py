import sys
import json
from app.database import SessionLocal, Base, engine
from app.seed_data import seed_database
from app.models import User, Household, Expense, Bill, Budget, Subscription, Asset, Document, Notification
from app.routers import (
    auth, households, expenses, bills, budgets, subscriptions, assets, documents, analytics, notifications
)

def run():
    print("Initializing test database session...", flush=True)
    auth.wipe_database()
    db = SessionLocal()
    seed_database(db)

    # 1. Test Users
    users = auth.get_all_users(db)
    print(f"[✓] 1. Users ({len(users)}): {[u.full_name for u in users]}", flush=True)
    assert len(users) >= 3, "Missing seed users"
    sathya = users[0]

    # 2. Test Household
    hh = households.get_current_household(current_user=sathya, db=db)
    print(f"[✓] 2. Current Household: {hh.name} ({hh.city}), currency={hh.currency}, members={len(hh.members)}", flush=True)
    assert hh.city == "Bengaluru"
    hh_id = hh.id

    # 3. Test Expenses
    exp_list = expenses.get_expenses(household_id=hh_id, current_user=sathya, db=db)
    print(f"[✓] 3. Expenses count: {len(exp_list)}. Latest: {exp_list[0].title} (₹{exp_list[0].amount})", flush=True)
    assert len(exp_list) >= 5

    # 4. Test Expenses Summary
    summary = expenses.get_expenses_summary(household_id=hh_id, current_user=sathya, db=db)
    print(f"[✓] 4. Expense summary: Inflow=₹{summary['total_income']}, Outflow=₹{summary['total_expense']}, Savings Rate={summary['savings_rate']}%", flush=True)
    assert summary['total_income'] > 0

    # 5. Test Bills
    bill_list = bills.get_bills(household_id=hh_id, current_user=sathya, db=db)
    print(f"[✓] 5. Bills count: {len(bill_list)}. First: {bill_list[0].title} (₹{bill_list[0].amount})", flush=True)
    assert len(bill_list) >= 5

    # 6. Test Budgets
    budget_list = budgets.get_budgets(household_id=hh_id, current_user=sathya, db=db)
    print(f"[✓] 6. Budgets count: {len(budget_list)}. Overall limit: ₹{budget_list[0].monthly_limit}, Spent: ₹{budget_list[0].spent_amount} ({budget_list[0].utilization_percent}%)", flush=True)
    assert len(budget_list) >= 4

    # 7. Test Subscriptions
    sub_list = subscriptions.get_subscriptions(household_id=hh_id, current_user=sathya, db=db)
    sub_stats = subscriptions.get_subscription_stats(household_id=hh_id, current_user=sathya, db=db)
    print(f"[✓] 7. Subscriptions count: {len(sub_list)}. Monthly normalized spend: ₹{sub_stats['monthly_spend_normalized']}", flush=True)
    assert len(sub_list) >= 4

    # 8. Test Assets & Warranties
    asset_list = assets.get_assets(household_id=hh_id, current_user=sathya, db=db)
    asset_summary = assets.get_asset_summary(household_id=hh_id, current_user=sathya, db=db)
    print(f"[✓] 8. Assets count: {len(asset_list)}. Valuation: ₹{asset_summary['total_valuation']}, Active warranties: {asset_summary['warranties_active']}", flush=True)
    assert len(asset_list) >= 4

    # 9. Test Document Vault
    doc_list = documents.get_documents(household_id=hh_id, current_user=sathya, db=db)
    print(f"[✓] 9. Documents vault count: {len(doc_list)}. First doc: {doc_list[0].title}", flush=True)
    assert len(doc_list) >= 4

    # 10. Test Notifications
    notif_list = notifications.get_notifications(household_id=hh_id, current_user=sathya, db=db)
    print(f"[✓] 10. Notifications count: {len(notif_list)}. Unread: {len([n for n in notif_list if not n.is_read])}", flush=True)
    assert len(notif_list) >= 3

    # 11. Test Analytics Engine
    analytics_data = analytics.get_analytics_overview(household_id=hh_id, months_count=6, current_user=sathya, db=db)
    print(f"[✓] 11. Analytics metrics: {analytics_data['key_metrics']}", flush=True)
    print(f"    Categories in breakdown: {[c['name'] for c in analytics_data['category_breakdown']]}", flush=True)
    print(f"    Payment methods: {[p['name'] for p in analytics_data['payment_method_breakdown']]}", flush=True)
    print(f"    Commitments: {analytics_data['commitments_analysis']}", flush=True)
    assert analytics_data['key_metrics']['current_month_income'] > 0

    # 12. Test Reset Clean & Interactive Setup Wizard
    print("[✓] 12. Testing Household Setup Wizard...", flush=True)
    wizard_payload = {
        "name": "Arun Sharma Residence",
        "city": "Bengaluru",
        "address": "Indiranagar 100ft Rd",
        "wipe_sample_data": True,
        "members": [{"name": "Pooja Sharma", "relationship": "Spouse", "role": "member"}],
        "incomes": [{"title": "Software Lead Salary", "amount": 180000.0, "payment_method": "Net Banking"}],
        "bills": [{"title": "BESCOM Electricity", "biller_name": "BESCOM", "category": "Electricity", "amount": 2500.0, "due_date": "2026-12-05"}],
        "budgets": [{"category": "Groceries & Essentials", "monthly_limit": 25000.0}],
        "subscriptions": [{"name": "Netflix", "category": "Entertainment & OTT", "cost": 649.0, "billing_cycle": "monthly"}],
        "assets": [{"name": "LG Smart Refrigerator", "category": "Kitchen Appliances", "brand": "LG"}]
    }
    wizard_res = households.setup_household_wizard(household_id=hh_id, data=wizard_payload, current_user=sathya, db=db)
    assert wizard_res.name == "Arun Sharma Residence"
    print(f"    Setup wizard succeeded: Household '{wizard_res.name}' with {len(wizard_res.members)} members", flush=True)
    
    # Verify records populated
    new_exps = expenses.get_expenses(household_id=hh_id, current_user=sathya, db=db)
    assert len(new_exps) == 1 and new_exps[0].title == "Software Lead Salary"
    new_bills = bills.get_bills(household_id=hh_id, current_user=sathya, db=db)
    assert len(new_bills) == 1 and new_bills[0].title == "BESCOM Electricity"
    print(f"    Verified custom data: Inflow={new_exps[0].amount}, Bill={new_bills[0].title}", flush=True)

    # Re-seed demo data so Kumar family residence remains available if desired
    auth.wipe_database()
    db = SessionLocal()
    seed_database(db)

    db.close()
    print("\n========================================================", flush=True)
    print(" ALL 12 BACKEND MODULE TESTS COMPLETED SUCCESSFULLY! ", flush=True)
    print("========================================================", flush=True)

if __name__ == "__main__":
    run()
