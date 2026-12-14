import os
import shutil
import uuid
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import User, Document
from ..schemas import DocumentResponse
from ..config import settings
from ..auth import get_current_user

router = APIRouter(prefix="/documents", tags=["Document Vault"])

@router.get("", response_model=list[DocumentResponse])
def get_documents(
    household_id: str,
    category: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(Document).filter(
        Document.household_id == household_id,
        (Document.is_shared == True) | (Document.user_id == current_user.id)
    )
    if category:
        query = query.filter(Document.category == category)
    return query.order_by(Document.created_at.desc()).all()

@router.post("/upload", response_model=DocumentResponse)
async def upload_document(
    household_id: str = Form(...),
    title: str = Form(...),
    category: str = Form(...),
    expiry_date: Optional[str] = Form(None),
    is_shared: bool = Form(True),
    tags: Optional[str] = Form(None),
    notes: Optional[str] = Form(None),
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Secure filename generation
    ext = os.path.splitext(file.filename)[1]
    unique_filename = f"{uuid.uuid4().hex[:12]}_{file.filename}"
    file_path = os.path.join(settings.UPLOAD_DIR, unique_filename)

    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    file_size = os.path.getsize(file_path)

    doc = Document(
        household_id=household_id,
        user_id=current_user.id,
        title=title,
        category=category,
        file_url=f"/uploads/{unique_filename}",
        file_name=file.filename,
        file_size=file_size,
        file_type=file.content_type,
        expiry_date=expiry_date,
        is_shared=is_shared,
        tags=tags,
        notes=notes
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)
    return doc

@router.delete("/{doc_id}")
def delete_document(
    doc_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    doc = db.query(Document).filter(Document.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    if not doc.is_shared and doc.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Cannot delete private document of another user")

    # Clean up physical file if present
    file_basename = os.path.basename(doc.file_url)
    physical_path = os.path.join(settings.UPLOAD_DIR, file_basename)
    if os.path.exists(physical_path):
        try:
            os.remove(physical_path)
        except Exception:
            pass

    db.delete(doc)
    db.commit()
    return {"message": "Document deleted successfully"}
