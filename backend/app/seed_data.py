import json
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from .models import (
    User, Household, HouseholdMember, Expense, Bill, Budget,
    Subscription, Asset, Document, Notification
)
from .auth import get_password_hash

def seed_database(db: Session):
    # Check if already seeded
    existing_user = db.query(User).filter(User.email == "sathya@grihastha.in").first()
    if existing_user:
        return

    # 1. Create Default Users
    user1 = User(
        email="sathya@grihastha.in",
        hashed_password=get_password_hash("password123"),
        full_name="Sathya Kumar",
        phone="+91 98765 43210",
        has_completed_onboarding=True,
        avatar_url="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150"
    )
    user2 = User(
        email="priya@grihastha.in",
        hashed_password=get_password_hash("password123"),
        full_name="Priya Kumar",
        phone="+91 98765 43211",
        has_completed_onboarding=True,
        avatar_url="https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150"
    )
    user3 = User(
        email="ramesh@grihastha.in",
        hashed_password=get_password_hash("password123"),
        full_name="Ramesh Kumar",
        phone="+91 98765 43212",
        has_completed_onboarding=True,
        avatar_url="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150"
    )
    db.add_all([user1, user2, user3])
    db.commit()
    db.refresh(user1)
    db.refresh(user2)
    db.refresh(user3)

    # 2. Create Household
    household = Household(
        name="Kumar Family Residence",
        address="Flat 402, Green Glen Layout, Bellandur",
        city="Bengaluru",
        currency="INR",
        timezone="Asia/Kolkata"
    )
    db.add(household)
    db.commit()
    db.refresh(household)

    # 3. Add Household Members
    m1 = HouseholdMember(household_id=household.id, user_id=user1.id, role="admin", relationship_label="Self")
    m2 = HouseholdMember(household_id=household.id, user_id=user2.id, role="member", relationship_label="Spouse")
    m3 = HouseholdMember(household_id=household.id, user_id=user3.id, role="viewer", relationship_label="Parent")
    db.add_all([m1, m2, m3])
    db.commit()

    # 4. Add Expenses & Incomes
    now = datetime.now()
    t_today = now.strftime("%Y-%m-%d")
    t_yesterday = (now - timedelta(days=1)).strftime("%Y-%m-%d")
    t_2d = (now - timedelta(days=2)).strftime("%Y-%m-%d")
    t_4d = (now - timedelta(days=4)).strftime("%Y-%m-%d")
    t_7d = (now - timedelta(days=7)).strftime("%Y-%m-%d")
    t_10d = (now - timedelta(days=10)).strftime("%Y-%m-%d")
    t_15d = (now - timedelta(days=15)).strftime("%Y-%m-%d")
    t_18d = (now - timedelta(days=18)).strftime("%Y-%m-%d")

    expenses_data = [
        # Incomes
        Expense(
            household_id=household.id,
            user_id=user1.id,
            title="Monthly Salary Credit",
            amount=215000.0,
            date=now.strftime("%Y-%m-01"),
            category="Salary & Earnings",
            type="income",
            payment_method="Net Banking",
            is_shared=True,
            paid_by="Sathya Kumar",
            notes="Tech Lead primary compensation"
        ),
        Expense(
            household_id=household.id,
            user_id=user2.id,
            title="Consulting Retainer Income",
            amount=85000.0,
            date=now.strftime("%Y-%m-03"),
            category="Salary & Earnings",
            type="income",
            payment_method="Net Banking",
            is_shared=True,
            paid_by="Priya Kumar",
            notes="Architectural design project retainer"
        ),
        # Expenses
        Expense(
            household_id=household.id,
            user_id=user1.id,
            title="Maid & Cook Monthly Salary",
            amount=14000.0,
            date=now.strftime("%Y-%m-02"),
            category="Domestic Staff & Services",
            type="expense",
            payment_method="UPI",
            is_shared=True,
            paid_by="Sathya Kumar",
            notes="Shanthamma - Cooking, dusting & cleaning"
        ),
        Expense(
            household_id=household.id,
            user_id=user2.id,
            title="Society Maintenance Charges",
            amount=6800.0,
            date=now.strftime("%Y-%m-05"),
            category="Society Maintenance",
            type="expense",
            payment_method="Net Banking",
            is_shared=True,
            paid_by="Priya Kumar",
            notes="Green Glen Apartment Owners Association"
        ),
        Expense(
            household_id=household.id,
            user_id=user1.id,
            title="Nature's Basket Organic Groceries",
            amount=7450.0,
            date=t_yesterday,
            category="Groceries & Essentials",
            type="expense",
            payment_method="Credit Card",
            is_shared=True,
            paid_by="Sathya Kumar",
            notes="Atta, olive oil, dry fruits and exotic vegetables"
        ),
        Expense(
            household_id=household.id,
            user_id=user2.id,
            title="Country Delight Milk & Coconut Water",
            amount=2850.0,
            date=t_4d,
            category="Groceries & Essentials",
            type="expense",
            payment_method="UPI",
            is_shared=True,
            paid_by="Priya Kumar",
            notes="Daily farm-fresh cow milk subscription wallet refill"
        ),
        Expense(
            household_id=household.id,
            user_id=user1.id,
            title="Swiggy Weekend Family Dinner",
            amount=2340.0,
            date=t_2d,
            category="Dining & Food Delivery",
            type="expense",
            payment_method="UPI",
            is_shared=True,
            paid_by="Sathya Kumar",
            notes="Order from Meghana Foods Biryani & Starters"
        ),
        Expense(
            household_id=household.id,
            user_id=user1.id,
            title="HP Petrol Bunk Fuel Refill",
            amount=4500.0,
            date=t_7d,
            category="Fuel & Commute",
            type="expense",
            payment_method="Credit Card",
            is_shared=True,
            paid_by="Sathya Kumar",
            notes="Full tank petrol Creta"
        ),
        Expense(
            household_id=household.id,
            user_id=user2.id,
            title="Apollo Pharmacy Monthly Medicines",
            amount=3150.0,
            date=t_10d,
            category="Healthcare & Medical",
            type="expense",
            payment_method="UPI",
            is_shared=True,
            paid_by="Priya Kumar",
            notes="BP & Calcium supplements for Father"
        ),
        Expense(
            household_id=household.id,
            user_id=user1.id,
            title="Blinkit Quick Morning Essentials",
            amount=890.0,
            date=t_today,
            category="Groceries & Essentials",
            type="expense",
            payment_method="UPI",
            is_shared=True,
            paid_by="Sathya Kumar",
            notes="Bread, eggs, coriander, lemons"
        ),
        Expense(
            household_id=household.id,
            user_id=user1.id,
            title="Mutual Fund SIP - Parag Parikh Flexi Cap",
            amount=25000.0,
            date=now.strftime("%Y-%m-10"),
            category="Savings & Investments",
            type="expense",
            payment_method="Net Banking",
            is_shared=False,
            paid_by="Sathya Kumar",
            notes="Personal monthly equity SIP investment"
        )
    ]
    db.add_all(expenses_data)
    db.commit()

    # 5. Add Bills
    bills_data = [
        Bill(
            household_id=household.id,
            title="BESCOM Electricity Bill",
            biller_name="BESCOM (Bangalore Electricity Supply)",
            category="Electricity",
            account_number="Account ID: 5410982736",
            amount=3240.0,
            due_date=(now + timedelta(days=4)).strftime("%Y-%m-%d"),
            status="due",
            is_recurring=True,
            frequency="monthly",
            autopay_enabled=False,
            notes="Meter read for 380 units. Peak usage due to AC."
        ),
        Bill(
            household_id=household.id,
            title="Indane LPG Cylinder Refill",
            biller_name="Indian Oil - Indane Gas",
            category="Gas / LPG",
            account_number="LPG ID: 31000984512",
            amount=853.0,
            due_date=(now + timedelta(days=8)).strftime("%Y-%m-%d"),
            status="due",
            is_recurring=True,
            frequency="monthly",
            autopay_enabled=False,
            notes="14.2 kg domestic subsidized cylinder"
        ),
        Bill(
            household_id=household.id,
            title="Airtel Xstream Fiber 300 Mbps",
            biller_name="Airtel Broadband",
            category="Internet / Wi-Fi",
            account_number="DSL ID: 08041928374",
            amount=1179.0,
            due_date=(now + timedelta(days=12)).strftime("%Y-%m-%d"),
            status="autopay",
            is_recurring=True,
            frequency="monthly",
            autopay_enabled=True,
            notes="Unlimited 300 Mbps + Disney+ Hotstar included"
        ),
        Bill(
            household_id=household.id,
            title="HDFC Home Loan EMI",
            biller_name="HDFC Bank",
            category="EMI / Loan",
            account_number="Loan A/c: 6720491823",
            amount=42500.0,
            due_date=(now + timedelta(days=14)).strftime("%Y-%m-%d"),
            status="due",
            is_recurring=True,
            frequency="monthly",
            autopay_enabled=True,
            notes="Indiranagar apartment home loan principal + interest"
        ),
        Bill(
            household_id=household.id,
            title="BWSSB Water & Sanitation Bill",
            biller_name="BWSSB Bengaluru",
            category="Water",
            account_number="RR No: B-10492-SE",
            amount=780.0,
            due_date=t_yesterday,
            status="paid",
            last_paid_date=t_yesterday,
            is_recurring=True,
            frequency="monthly",
            autopay_enabled=False,
            notes="Paid via BBPS UPI"
        ),
        Bill(
            household_id=household.id,
            title="Star Health Family Optima Insurance",
            biller_name="Star Health & Allied Insurance",
            category="Insurance",
            account_number="Policy: P/161111/01/2026/004921",
            amount=26500.0,
            due_date=(now + timedelta(days=45)).strftime("%Y-%m-%d"),
            status="due",
            is_recurring=True,
            frequency="annually",
            autopay_enabled=False,
            notes="₹25 Lakhs sum insured comprehensive floater coverage"
        )
    ]
    db.add_all(bills_data)
    db.commit()

    # 6. Add Budgets
    budgets_data = [
        Budget(household_id=household.id, category="Overall", monthly_limit=110000.0, alert_threshold_percent=85),
        Budget(household_id=household.id, category="Groceries & Essentials", monthly_limit=22000.0, alert_threshold_percent=80),
        Budget(household_id=household.id, category="Domestic Staff & Services", monthly_limit=16000.0, alert_threshold_percent=90),
        Budget(household_id=household.id, category="Dining & Food Delivery", monthly_limit=10000.0, alert_threshold_percent=75),
        Budget(household_id=household.id, category="Society Maintenance", monthly_limit=8000.0, alert_threshold_percent=95),
        Budget(household_id=household.id, category="Fuel & Commute", monthly_limit=9000.0, alert_threshold_percent=80),
        Budget(household_id=household.id, category="Healthcare & Medical", monthly_limit=6000.0, alert_threshold_percent=80),
    ]
    db.add_all(budgets_data)
    db.commit()

    # 7. Add Subscriptions
    subs_data = [
        Subscription(
            household_id=household.id,
            name="Netflix Premium 4K",
            category="Entertainment & OTT",
            cost=649.0,
            billing_cycle="monthly",
            renewal_date=(now + timedelta(days=6)).strftime("%Y-%m-%d"),
            status="active",
            payment_method="Credit Card Autopay",
            shared_with_household=True,
            notes="4 simultaneous screens Ultra HD"
        ),
        Subscription(
            household_id=household.id,
            name="Amazon Prime India",
            category="Entertainment & OTT",
            cost=1499.0,
            billing_cycle="annual",
            renewal_date=(now + timedelta(days=80)).strftime("%Y-%m-%d"),
            status="active",
            payment_method="UPI Mandate",
            shared_with_household=True,
            notes="Prime Video, free delivery & Amazon Music"
        ),
        Subscription(
            household_id=household.id,
            name="Spotify Family Plan",
            category="Music & Podcasts",
            cost=179.0,
            billing_cycle="monthly",
            renewal_date=(now + timedelta(days=11)).strftime("%Y-%m-%d"),
            status="active",
            payment_method="UPI Autopay",
            shared_with_household=True,
            notes="Up to 6 accounts for family members living together"
        ),
        Subscription(
            household_id=household.id,
            name="JioCinema Premium",
            category="Entertainment & OTT",
            cost=89.0,
            billing_cycle="monthly",
            renewal_date=(now + timedelta(days=19)).strftime("%Y-%m-%d"),
            status="active",
            payment_method="UPI Autopay",
            shared_with_household=True,
            notes="HBO Max, Warner Bros & Peacock content"
        ),
        Subscription(
            household_id=household.id,
            name="Cult.fit Elite Pass",
            category="Fitness & Health",
            cost=14900.0,
            billing_cycle="annual",
            renewal_date=(now + timedelta(days=140)).strftime("%Y-%m-%d"),
            status="active",
            payment_method="Credit Card",
            shared_with_household=False,
            notes="Unlimited gym & live group workouts in Bellandur center"
        ),
        Subscription(
            household_id=household.id,
            name="The Ken India",
            category="News & Reading",
            cost=3250.0,
            billing_cycle="annual",
            renewal_date=(now + timedelta(days=220)).strftime("%Y-%m-%d"),
            status="active",
            payment_method="Credit Card",
            shared_with_household=True,
            notes="In-depth analytical business journalism"
        )
    ]
    db.add_all(subs_data)
    db.commit()

    # 8. Add Assets
    assets_data = [
        Asset(
            household_id=household.id,
            name="LG 421L Double Door Refrigerator",
            category="Kitchen Appliances",
            brand="LG Electronics",
            model_number="GL-T432APZY",
            serial_number="LG-2023-REF-9021",
            purchase_date="2023-04-15",
            purchase_price=46990.0,
            store="Croma Indiranagar",
            warranty_expiry="2033-04-15",
            extended_warranty=True,
            extended_warranty_expiry="2033-04-15",
            status="working",
            notes="10-year warranty on Smart Inverter Compressor. 1-year comprehensive.",
            service_logs=json.dumps([
                {"date": "2024-05-10", "service_type": "Annual Preventive Maintenance", "technician_or_center": "LG Authorized Care", "cost": 0.0, "notes": "Coils cleaned, thermostat calibrated. Functioning optimal."}
            ])
        ),
        Asset(
            household_id=household.id,
            name="Daikin 1.5 Ton 5-Star Inverter AC (Master Bedroom)",
            category="Climate & AC",
            brand="Daikin",
            model_number="FTKM50U",
            serial_number="DKN-2024-AC-4412",
            purchase_date="2024-03-12",
            purchase_price=44500.0,
            store="Amazon India",
            warranty_expiry="2029-03-12",
            extended_warranty=True,
            status="working",
            notes="5-year PCB warranty, 10-year compressor warranty.",
            service_logs=json.dumps([
                {"date": "2024-10-18", "service_type": "Wet Jet Servicing", "technician_or_center": "Urban Company Certified", "cost": 699.0, "notes": "Deep foam clean of indoor unit and outdoor condenser coils."}
            ])
        ),
        Asset(
            household_id=household.id,
            name="Kent Grand Plus RO + UV Water Purifier",
            category="Kitchen Appliances",
            brand="Kent RO Systems",
            model_number="Kent-GP-2023",
            serial_number="KNT-9081234",
            purchase_date="2023-08-20",
            purchase_price=17500.0,
            store="Reliance Digital",
            warranty_expiry="2024-08-20",
            extended_warranty=True,
            extended_warranty_expiry="2027-08-20",
            status="working",
            notes="Under comprehensive AMC till Aug 2027 with free filter replacements.",
            service_logs=json.dumps([
                {"date": "2024-08-15", "service_type": "Sediment & Carbon Filter Change", "technician_or_center": "Kent Brand Tech - Rajesh", "cost": 0.0, "notes": "TDS level measured at 75 ppm post replacement. Excellent."}
            ])
        ),
        Asset(
            household_id=household.id,
            name="Sony Bravia 55\" 4K Google TV",
            category="Electronics & Gadgets",
            brand="Sony",
            model_number="KD-55X74L",
            serial_number="SNY-2023-BRV-110",
            purchase_date="2023-11-10",
            purchase_price=59990.0,
            store="Vijay Sales",
            warranty_expiry="2026-11-10",
            extended_warranty=False,
            status="working",
            notes="Mounted on living room acoustic panel."
        ),
        Asset(
            household_id=household.id,
            name="Luminous Zelio 1100VA Pure Sine Wave Inverter",
            category="Power & Electrical",
            brand="Luminous",
            model_number="Zelio 1100 + Exide 150Ah",
            serial_number="LUM-ZEL-7890",
            purchase_date="2022-09-05",
            purchase_price=22400.0,
            store="Local Battery Shoppe",
            warranty_expiry="2026-09-05",
            extended_warranty=False,
            status="working",
            notes="Tubular battery distilled water top-up done every 4 months.",
            service_logs=json.dumps([
                {"date": "2024-09-01", "service_type": "Distilled water top up & terminal grease", "technician_or_center": "Self", "cost": 120.0, "notes": "Electrolyte specific gravity healthy in all cells."}
            ])
        ),
        Asset(
            household_id=household.id,
            name="Hyundai Creta SX(O) Petrol",
            category="Automobile & Vehicles",
            brand="Hyundai",
            model_number="Creta SX(O) 1.5L IVT",
            serial_number="KA-01-MJ-4920",
            purchase_date="2022-02-18",
            purchase_price=1680000.0,
            store="Trident Hyundai Bangalore",
            warranty_expiry="2027-02-18",
            extended_warranty=True,
            status="working",
            notes="5-year wonder warranty package with roadside assistance.",
            service_logs=json.dumps([
                {"date": "2024-02-14", "service_type": "Periodic 30,000 KM Service", "technician_or_center": "Trident Hyundai Service Center", "cost": 7850.0, "notes": "Engine oil synthetic change, cabin filter, wheel balancing."}
            ])
        )
    ]
    db.add_all(assets_data)
    db.commit()

    # 9. Add Documents
    docs_data = [
        Document(
            household_id=household.id,
            user_id=user1.id,
            title="Flat 402 Registered Rental Lease Agreement",
            category="Agreements & Leases",
            file_url="/uploads/flat_402_lease_agreement.pdf",
            file_name="flat_402_lease_agreement.pdf",
            file_size=2450000,
            file_type="application/pdf",
            expiry_date="2027-04-30",
            is_shared=True,
            tags="Rent, Landlord, Agreement, Bellandur",
            notes="11 months renewal lease agreement with 5% escalation clause."
        ),
        Document(
            household_id=household.id,
            user_id=user1.id,
            title="Star Health Family Optima Policy Schedule",
            category="Insurance Policies",
            file_url="/uploads/star_health_policy_schedule.pdf",
            file_name="star_health_policy_schedule.pdf",
            file_size=1850000,
            file_type="application/pdf",
            expiry_date=(now + timedelta(days=45)).strftime("%Y-%m-%d"),
            is_shared=True,
            tags="Health, Insurance, Cashless, Hospital",
            notes="TPA card number: 1049281. Pre-existing diseases covered."
        ),
        Document(
            household_id=household.id,
            user_id=user1.id,
            title="Hyundai Creta Comprehensive Insurance & PUC",
            category="Vehicle Records",
            file_url="/uploads/hyundai_creta_insurance_puc.pdf",
            file_name="hyundai_creta_insurance_puc.pdf",
            file_size=1200000,
            file_type="application/pdf",
            expiry_date="2027-02-18",
            is_shared=True,
            tags="Car, Creta, Insurance, Zero-Dep, PUC",
            notes="Tata AIG Zero Depreciation + Engine Protector add-on."
        ),
        Document(
            household_id=household.id,
            user_id=user1.id,
            title="LG Inverter Refrigerator Tax Invoice & Warranty",
            category="Warranty Cards & Invoices",
            file_url="/uploads/lg_fridge_tax_invoice.pdf",
            file_name="lg_fridge_tax_invoice.pdf",
            file_size=890000,
            file_type="application/pdf",
            expiry_date="2033-04-15",
            is_shared=True,
            tags="LG, Croma, Invoice, Warranty, Appliance",
            notes="Keep handy for compressor warranty claims."
        ),
        Document(
            household_id=household.id,
            user_id=user2.id,
            title="BBMP Property Tax Assessment Receipt",
            category="Identity & Tax",
            file_url="/uploads/bbmp_property_tax_receipt.pdf",
            file_name="bbmp_property_tax_receipt.pdf",
            file_size=640000,
            file_type="application/pdf",
            expiry_date="2027-03-31",
            is_shared=True,
            tags="Tax, BBMP, Municipal, Receipt",
            notes="Paid in early bird 5% rebate window."
        )
    ]
    db.add_all(docs_data)
    db.commit()

    # 10. Add Notifications
    notifs_data = [
        Notification(
            household_id=household.id,
            title="BESCOM Electricity Bill Due Soon",
            message="Your electricity bill of ₹3,240 is due on 26 Nov 2026. Avoid late fee penalty.",
            type="bill_due",
            severity="warning",
            link="/bills",
            is_read=False
        ),
        Notification(
            household_id=household.id,
            title="Netflix Subscription Renewal",
            message="Your monthly ₹649 Netflix Premium 4K plan renews automatically in 6 days.",
            type="subscription_renewal",
            severity="info",
            link="/subscriptions",
            is_read=False
        ),
        Notification(
            household_id=household.id,
            title="Kent RO Filter Maintenance",
            message="Periodic TDS check and sediment filter review due in 2 weeks under active AMC.",
            type="warranty_expiry",
            severity="info",
            link="/assets",
            is_read=False
        ),
        Notification(
            household_id=household.id,
            title="Dining & Swiggy Budget Tracking",
            message="You have utilized 68% of your monthly dining budget (₹6,840 / ₹10,000).",
            type="budget_warning",
            severity="info",
            link="/budgets",
            is_read=True
        )
    ]
    db.add_all(notifs_data)
    db.commit()
    print("Database successfully seeded with realistic Indian household data.")
