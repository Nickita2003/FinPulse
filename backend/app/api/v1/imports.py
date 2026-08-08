from decimal import Decimal

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.models import Transaction, User
from app.db.session import get_db
from app.schemas.import_ import AnalyticsSummary, ImportReportResponse, TransactionResponse
from app.services.import_service import import_transactions

router = APIRouter(prefix="/imports", tags=["imports"])


@router.post("/upload", response_model=ImportReportResponse)
async def upload_statement(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ImportReportResponse:
    if file.filename is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Filename is required")

    file_bytes = await file.read()
    if not file_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Empty file")

    try:
        stats = import_transactions(
            db, current_user.id, file.filename, file_bytes)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    return ImportReportResponse(filename=file.filename, **stats)


transactions_router = APIRouter(prefix="/transactions", tags=["transactions"])


@transactions_router.get("", response_model=list[TransactionResponse])
def list_transactions(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[Transaction]:
    statement = (
        select(Transaction)
        .where(Transaction.user_id == current_user.id)
        .order_by(Transaction.date.desc())
    )
    return list(db.execute(statement).scalars().all())


analytics_router = APIRouter(prefix="/analytics", tags=["analytics"])


@analytics_router.get("/summary", response_model=AnalyticsSummary)
def get_summary(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AnalyticsSummary:
    transactions = db.execute(
        select(Transaction).where(Transaction.user_id == current_user.id)
    ).scalars().all()

    income_total: Decimal = Decimal("0")
    expense_total: Decimal = Decimal("0")
    by_category: dict[str, Decimal] = {}

    for t in transactions:
        if t.amount > 0:
            income_total += t.amount
        else:
            expense_total += t.amount
            by_category[t.category] = by_category.get(
                t.category, Decimal("0")) + abs(t.amount)

    return AnalyticsSummary(
        balance=income_total + expense_total,
        income_total=income_total,
        expense_total=abs(expense_total),
        by_category=by_category,
    )
