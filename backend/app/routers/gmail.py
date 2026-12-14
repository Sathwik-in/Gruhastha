import re
import base64
from datetime import datetime, timedelta
from typing import Optional
from urllib.parse import urlencode
import httpx
import jwt
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import HTMLResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session

from ..database import get_db
from ..config import settings
from ..crypto import encrypt_secret, decrypt_secret
from ..models import User, HouseholdMember, GmailConnection, DetectedEmailBill, Bill, Expense
from ..auth import get_current_user

router = APIRouter(prefix="/gmail", tags=["Gmail Integration"])

GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth"
GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"
GOOGLE_REVOKE_URL = "https://oauth2.googleapis.com/revoke"
GMAIL_API_BASE = "https://gmail.googleapis.com/gmail/v1/users/me"
GMAIL_READONLY_SCOPE = "https://www.googleapis.com/auth/gmail.readonly"


class OAuthConfigRequest(BaseModel):
    client_id: str
    client_secret: str


class ApproveDetectedBillRequest(BaseModel):
    provider_name: str
    amount: float
    due_date: Optional[str] = None
    payment_date: Optional[str] = None
    transaction_ref: Optional[str] = None
    category: str = "Utilities & Bills"
    record_type: str = "bill"  # bill or expense
    autopay_enabled: bool = False
    notes: Optional[str] = None


def _get_user_household_id(user: User, db: Session) -> str:
    mem = db.query(HouseholdMember).filter(HouseholdMember.user_id == user.id).first()
    if mem:
        return mem.household_id
    raise HTTPException(status_code=404, detail="No household found for user")


def _get_or_create_connection(user: User, household_id: str, db: Session) -> GmailConnection:
    conn = db.query(GmailConnection).filter(
        GmailConnection.user_id == user.id,
        GmailConnection.household_id == household_id
    ).first()
    if not conn:
        conn = GmailConnection(
            user_id=user.id,
            household_id=household_id,
            scopes=GMAIL_READONLY_SCOPE,
            is_connected=False,
            last_sync_status="never",
        )
        db.add(conn)
        db.commit()
        db.refresh(conn)
    return conn


def _resolve_oauth_creds(conn: GmailConnection) -> tuple[str, str]:
    client_id = decrypt_secret(conn.encrypted_client_id or "") or settings.GOOGLE_CLIENT_ID
    client_secret = decrypt_secret(conn.encrypted_client_secret or "") or settings.GOOGLE_CLIENT_SECRET
    return client_id.strip(), client_secret.strip()


@router.get("/status")
def get_gmail_status(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    household_id = _get_user_household_id(current_user, db)
    conn = _get_or_create_connection(current_user, household_id, db)
    client_id, client_secret = _resolve_oauth_creds(conn)
    pending_count = db.query(DetectedEmailBill).filter(
        DetectedEmailBill.household_id == household_id,
        DetectedEmailBill.status == "pending"
    ).count()
    return {
        "is_connected": bool(conn.is_connected),
        "gmail_email": conn.gmail_email,
        "scopes": conn.scopes,
        "oauth_configured": bool(client_id and client_secret),
        "redirect_uri": settings.GOOGLE_REDIRECT_URI,
        "last_sync_at": conn.last_sync_at.isoformat() if conn.last_sync_at else None,
        "last_sync_status": conn.last_sync_status,
        "last_sync_error": conn.last_sync_error,
        "pending_review_count": pending_count,
    }


@router.post("/config")
def save_oauth_config(
    req: OAuthConfigRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if not req.client_id.strip() or not req.client_secret.strip():
        raise HTTPException(status_code=400, detail="Client ID and Client Secret are required")
    household_id = _get_user_household_id(current_user, db)
    conn = _get_or_create_connection(current_user, household_id, db)
    conn.encrypted_client_id = encrypt_secret(req.client_id.strip())
    conn.encrypted_client_secret = encrypt_secret(req.client_secret.strip())
    conn.updated_at = datetime.utcnow()
    db.commit()
    return {"message": "OAuth credentials saved securely."}


@router.get("/auth-url")
def get_gmail_auth_url(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    household_id = _get_user_household_id(current_user, db)
    conn = _get_or_create_connection(current_user, household_id, db)
    client_id, client_secret = _resolve_oauth_creds(conn)
    if not client_id or not client_secret:
        raise HTTPException(
            status_code=400,
            detail="Google OAuth Client ID and Client Secret are not configured. Configure them in Settings > Integrations."
        )

    state_payload = {
        "user_id": current_user.id,
        "household_id": household_id,
        "exp": datetime.utcnow() + timedelta(minutes=15),
    }
    state = jwt.encode(state_payload, settings.SECRET_KEY, algorithm=settings.ALGORITHM)

    params = {
        "client_id": client_id,
        "redirect_uri": settings.GOOGLE_REDIRECT_URI,
        "response_type": "code",
        "scope": GMAIL_READONLY_SCOPE,
        "access_type": "offline",
        "prompt": "consent",
        "include_granted_scopes": "true",
        "state": state,
    }
    return {"auth_url": f"{GOOGLE_AUTH_URL}?{urlencode(params)}"}


@router.get("/callback", response_class=HTMLResponse)
async def gmail_oauth_callback(
    code: Optional[str] = Query(None),
    state: Optional[str] = Query(None),
    error: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    if error:
        return HTMLResponse(
            f"<html><body style='background:#09090b;color:#fff;font-family:sans-serif;padding:40px;text-align:center;'>"
            f"<h3>Gmail Connection Cancelled</h3><p>{error}</p>"
            f"<script>window.opener && window.opener.postMessage({{type:'gmail-oauth',success:false}}, '*'); setTimeout(()=>window.close(), 1500);</script>"
            f"</body></html>"
        )
    if not code or not state:
        raise HTTPException(status_code=400, detail="Missing authorization code or state")

    try:
        payload = jwt.decode(state, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        user_id = payload["user_id"]
        household_id = payload["household_id"]
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid or expired OAuth state")

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    conn = _get_or_create_connection(user, household_id, db)
    client_id, client_secret = _resolve_oauth_creds(conn)

    async with httpx.AsyncClient(timeout=20.0) as client:
        token_resp = await client.post(
            GOOGLE_TOKEN_URL,
            data={
                "code": code,
                "client_id": client_id,
                "client_secret": client_secret,
                "redirect_uri": settings.GOOGLE_REDIRECT_URI,
                "grant_type": "authorization_code",
            },
        )
        if token_resp.status_code != 200:
            return HTMLResponse(
                f"<html><body style='background:#09090b;color:#fff;font-family:sans-serif;padding:40px;text-align:center;'>"
                f"<h3>Connection Failed</h3><p>{token_resp.text}</p></body></html>",
                status_code=400,
            )
        tokens = token_resp.json()
        access_token = tokens.get("access_token", "")
        refresh_token = tokens.get("refresh_token", "")
        expires_in = int(tokens.get("expires_in", 3600))

        profile_resp = await client.get(
            f"{GMAIL_API_BASE}/profile",
            headers={"Authorization": f"Bearer {access_token}"}
        )
        gmail_email = profile_resp.json().get("emailAddress") if profile_resp.status_code == 200 else None

    conn.encrypted_access_token = encrypt_secret(access_token)
    if refresh_token:
        conn.encrypted_refresh_token = encrypt_secret(refresh_token)
    conn.token_expiry = datetime.utcnow() + timedelta(seconds=expires_in)
    conn.gmail_email = gmail_email
    conn.is_connected = True
    conn.last_sync_status = "ready"
    conn.last_sync_error = None
    conn.updated_at = datetime.utcnow()
    db.commit()

    return HTMLResponse(
        "<html><body style='background:#09090b;color:#fff;font-family:-apple-system,sans-serif;padding:48px;text-align:center;'>"
        "<h2 style='margin-bottom:8px;'>Gmail Connected</h2>"
        "<p style='color:#a1a1aa;font-size:14px;'>Read-only access authorized. You can close this window.</p>"
        "<script>if(window.opener){window.opener.postMessage({type:'gmail-oauth',success:true}, '*');} setTimeout(()=>window.close(), 1200);</script>"
        "</body></html>"
    )


async def _ensure_valid_access_token(conn: GmailConnection, db: Session) -> str:
    access_token = decrypt_secret(conn.encrypted_access_token or "")
    refresh_token = decrypt_secret(conn.encrypted_refresh_token or "")
    if conn.token_expiry and datetime.utcnow() < conn.token_expiry - timedelta(minutes=2) and access_token:
        return access_token

    if not refresh_token:
        raise HTTPException(status_code=401, detail="Gmail session expired. Please reconnect Gmail.")

    client_id, client_secret = _resolve_oauth_creds(conn)
    async with httpx.AsyncClient(timeout=20.0) as client:
        resp = await client.post(
            GOOGLE_TOKEN_URL,
            data={
                "client_id": client_id,
                "client_secret": client_secret,
                "refresh_token": refresh_token,
                "grant_type": "refresh_token",
            },
        )
        if resp.status_code != 200:
            conn.is_connected = False
            conn.last_sync_status = "error"
            conn.last_sync_error = "OAuth token refresh failed"
            db.commit()
            raise HTTPException(status_code=401, detail="Gmail token refresh failed. Please reconnect.")
        data = resp.json()
        new_access = data.get("access_token", "")
        expires_in = int(data.get("expires_in", 3600))
        conn.encrypted_access_token = encrypt_secret(new_access)
        conn.token_expiry = datetime.utcnow() + timedelta(seconds=expires_in)
        conn.updated_at = datetime.utcnow()
        db.commit()
        return new_access


def _extract_plain_text(payload: dict) -> tuple[str, Optional[str], Optional[str]]:
    text_parts = []
    attachment_name = None
    attachment_id = None

    def walk(part: dict):
        nonlocal attachment_name, attachment_id
        mime = part.get("mimeType", "")
        filename = part.get("filename")
        body = part.get("body", {})
        if filename and body.get("attachmentId") and not attachment_name:
            attachment_name = filename
            attachment_id = body.get("attachmentId")
        if mime == "text/plain" and body.get("data"):
            try:
                decoded = base64.urlsafe_b64decode(body["data"] + "==").decode("utf-8", errors="ignore")
                text_parts.append(decoded)
            except Exception:
                pass
        for sub in part.get("parts", []):
            walk(sub)

    walk(payload)
    return "\n".join(text_parts), attachment_name, attachment_id


def _parse_financial_email(subject: str, sender: str, body_text: str, snippet: str) -> Optional[dict]:
    combined = f"{subject}\n{snippet}\n{body_text}"
    lower = combined.lower()

    # Privacy safeguard: exclude medical records & personal health emails
    if any(med in lower for med in ["diagnostic", "lab report", "prescription", "pathology", "medical bill", "hospital discharge"]):
        return None

    # Determine category
    category = "Utilities & Bills"
    if any(k in lower for k in ["electricity", "bescom", "tata power", "adani electricity", "mseb", "power bill", "kwh"]):
        category = "Electricity"
    elif any(k in lower for k in ["water bill", "bwssb", "jal board", "water supply"]):
        category = "Water"
    elif any(k in lower for k in ["broadband", "fiber", "airtel", "jiofiber", "act fibernet", "wi-fi", "wifi"]):
        category = "Internet / Wi-Fi"
    elif any(k in lower for k in ["lpg", "indane", "bharatgas", "hp gas", "cylinder"]):
        category = "Gas / LPG"
    elif any(k in lower for k in ["insurance", "premium", "lic", "hdfc ergo", "icici lombard", "policy"]):
        category = "Insurance"
    elif any(k in lower for k in ["emi", "loan", "instalment", "installment", "mortgage"]):
        category = "EMI / Loan"
    elif any(k in lower for k in ["subscription", "netflix", "spotify", "amazon prime", "youtube", "apple", "renewal"]):
        category = "Subscriptions"

    # Extract amount in INR
    amount_match = re.search(r"(?:₹|rs\.?|inr)\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)", combined, re.IGNORECASE)
    amount = None
    if amount_match:
        try:
            amount = float(amount_match.group(1).replace(",", ""))
        except ValueError:
            amount = None

    # Extract due date or payment date (YYYY-MM-DD or DD-MM-YYYY or DD Mon YYYY)
    due_date = None
    date_match = re.search(r"(?:due\s*(?:date|on|by)?[:\s-]*)(\d{4}-\d{2}-\d{2}|\d{2}[/-]\d{2}[/-]\d{4}|\d{1,2}\s+[A-Za-z]{3,9}\s+\d{4})", combined, re.IGNORECASE)
    if date_match:
        raw_d = date_match.group(1).strip()
        for fmt in ("%Y-%m-%d", "%d-%m-%Y", "%d/%m/%Y", "%d %b %Y", "%d %B %Y"):
            try:
                due_date = datetime.strptime(raw_d, fmt).strftime("%Y-%m-%d")
                break
            except ValueError:
                continue

    # Extract transaction reference
    ref_match = re.search(r"(?:utr|ref(?:erence)?(?:\s*(?:id|no|number))?|txn(?:\s*id)?|order\s*id)[:\s#-]*([A-Z0-9-]{6,24})", combined, re.IGNORECASE)
    transaction_ref = ref_match.group(1) if ref_match else None

    # Record type
    record_type = "bill"
    if any(k in lower for k in ["payment received", "payment successful", "paid successfully", "thank you for your payment", "debited"]):
        record_type = "payment_confirmation"
    elif category == "Subscriptions":
        record_type = "subscription"

    # Clean provider name from sender
    provider = sender.split("<")[0].strip().strip('"') or sender
    if "@" in provider:
        provider = provider.split("@")[0].replace(".", " ").title()

    return {
        "provider_name": provider[:80],
        "amount": amount,
        "due_date": due_date,
        "payment_date": datetime.now().strftime("%Y-%m-%d") if record_type == "payment_confirmation" else None,
        "transaction_ref": transaction_ref,
        "category": category,
        "record_type": record_type,
    }


@router.post("/sync")
async def sync_gmail_bills(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    household_id = _get_user_household_id(current_user, db)
    conn = _get_or_create_connection(current_user, household_id, db)
    if not conn.is_connected:
        raise HTTPException(status_code=400, detail="Gmail is not connected")

    access_token = await _ensure_valid_access_token(conn, db)

    query = (
        "(electricity OR water OR broadband OR fiber OR lpg OR cylinder OR insurance OR "
        "emi OR subscription OR invoice OR receipt OR \"bill due\" OR \"payment confirmation\") "
        "-category:promotions -category:social"
    )

    newly_detected = 0
    try:
        async with httpx.AsyncClient(timeout=25.0) as client:
            list_resp = await client.get(
                f"{GMAIL_API_BASE}/messages",
                params={"q": query, "maxResults": 25},
                headers={"Authorization": f"Bearer {access_token}"}
            )
            if list_resp.status_code != 200:
                raise HTTPException(status_code=502, detail=f"Gmail API error: {list_resp.text}")

            messages = list_resp.json().get("messages", [])
            for msg_stub in messages:
                msg_id = msg_stub.get("id")
                if not msg_id:
                    continue

                # Duplicate prevention
                exists = db.query(DetectedEmailBill).filter(
                    DetectedEmailBill.household_id == household_id,
                    DetectedEmailBill.gmail_message_id == msg_id
                ).first()
                if exists:
                    continue

                msg_resp = await client.get(
                    f"{GMAIL_API_BASE}/messages/{msg_id}",
                    params={"format": "full"},
                    headers={"Authorization": f"Bearer {access_token}"}
                )
                if msg_resp.status_code != 200:
                    continue

                msg_data = msg_resp.json()
                headers = {h["name"].lower(): h["value"] for h in msg_data.get("payload", {}).get("headers", [])}
                subject = headers.get("subject", "(No Subject)")
                sender = headers.get("from", "Unknown Sender")
                received_at = headers.get("date", "")
                snippet = msg_data.get("snippet", "")
                body_text, att_name, att_id = _extract_plain_text(msg_data.get("payload", {}))

                parsed = _parse_financial_email(subject, sender, body_text, snippet)
                if not parsed:
                    continue

                detected = DetectedEmailBill(
                    user_id=current_user.id,
                    household_id=household_id,
                    gmail_message_id=msg_id,
                    subject=subject[:200],
                    sender=sender[:150],
                    received_at=received_at[:80],
                    provider_name=parsed["provider_name"],
                    amount=parsed["amount"],
                    due_date=parsed["due_date"],
                    payment_date=parsed["payment_date"],
                    transaction_ref=parsed["transaction_ref"],
                    category=parsed["category"],
                    record_type=parsed["record_type"],
                    attachment_name=att_name,
                    attachment_id=att_id,
                    raw_snippet=snippet[:400],
                    status="pending",
                )
                db.add(detected)
                newly_detected += 1

        conn.last_sync_at = datetime.utcnow()
        conn.last_sync_status = "success"
        conn.last_sync_error = None
        db.commit()
    except HTTPException:
        raise
    except Exception as exc:
        conn.last_sync_at = datetime.utcnow()
        conn.last_sync_status = "error"
        conn.last_sync_error = str(exc)
        db.commit()
        raise HTTPException(status_code=500, detail=f"Gmail sync failed: {exc}")

    return {"newly_detected": newly_detected, "status": "success"}


@router.get("/detected")
def list_detected_bills(
    status: Optional[str] = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    household_id = _get_user_household_id(current_user, db)
    q = db.query(DetectedEmailBill).filter(DetectedEmailBill.household_id == household_id)
    if status:
        q = q.filter(DetectedEmailBill.status == status)
    items = q.order_by(DetectedEmailBill.created_at.desc()).all()
    return [
        {
            "id": d.id,
            "gmail_message_id": d.gmail_message_id,
            "subject": d.subject,
            "sender": d.sender,
            "received_at": d.received_at,
            "provider_name": d.provider_name,
            "amount": d.amount,
            "due_date": d.due_date,
            "payment_date": d.payment_date,
            "transaction_ref": d.transaction_ref,
            "category": d.category,
            "record_type": d.record_type,
            "attachment_name": d.attachment_name,
            "raw_snippet": d.raw_snippet,
            "status": d.status,
            "created_at": d.created_at.isoformat() if d.created_at else None,
        }
        for d in items
    ]


@router.post("/detected/{detected_id}/approve")
def approve_detected_bill(
    detected_id: str,
    req: ApproveDetectedBillRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    household_id = _get_user_household_id(current_user, db)
    item = db.query(DetectedEmailBill).filter(
        DetectedEmailBill.id == detected_id,
        DetectedEmailBill.household_id == household_id
    ).first()
    if not item:
        raise HTTPException(status_code=404, detail="Detected record not found")

    if req.record_type == "expense":
        exp = Expense(
            household_id=household_id,
            user_id=current_user.id,
            title=req.provider_name,
            amount=req.amount,
            date=req.payment_date or datetime.now().strftime("%Y-%m-%d"),
            category=req.category,
            type="expense",
            payment_method="UPI",
            is_shared=True,
            notes=req.notes or f"Imported from Gmail ({req.transaction_ref or item.subject})",
        )
        db.add(exp)
    else:
        bill = Bill(
            household_id=household_id,
            title=f"{req.provider_name} Bill",
            biller_name=req.provider_name,
            category=req.category,
            account_number=req.transaction_ref,
            amount=req.amount,
            due_date=req.due_date or datetime.now().strftime("%Y-%m-%d"),
            status="autopay" if req.autopay_enabled else ("paid" if item.record_type == "payment_confirmation" else "due"),
            is_recurring=True,
            frequency="monthly",
            autopay_enabled=req.autopay_enabled,
            last_paid_date=req.payment_date if item.record_type == "payment_confirmation" else None,
            notes=req.notes or f"Detected from Gmail: {item.subject}",
        )
        db.add(bill)

    item.status = "approved"
    db.commit()
    return {"message": "Record verified and added."}


@router.post("/detected/{detected_id}/ignore")
def ignore_detected_bill(
    detected_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    household_id = _get_user_household_id(current_user, db)
    item = db.query(DetectedEmailBill).filter(
        DetectedEmailBill.id == detected_id,
        DetectedEmailBill.household_id == household_id
    ).first()
    if not item:
        raise HTTPException(status_code=404, detail="Detected record not found")
    item.status = "ignored"
    db.commit()
    return {"message": "Detected email ignored."}


@router.post("/disconnect")
async def disconnect_gmail(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    household_id = _get_user_household_id(current_user, db)
    conn = _get_or_create_connection(current_user, household_id, db)

    token = decrypt_secret(conn.encrypted_refresh_token or "") or decrypt_secret(conn.encrypted_access_token or "")
    if token:
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                await client.post(GOOGLE_REVOKE_URL, params={"token": token})
        except Exception:
            pass

    conn.encrypted_access_token = None
    conn.encrypted_refresh_token = None
    conn.token_expiry = None
    conn.gmail_email = None
    conn.is_connected = False
    conn.last_sync_status = "never"
    conn.last_sync_error = None
    conn.updated_at = datetime.utcnow()
    db.commit()
    return {"message": "Gmail disconnected and access revoked."}
