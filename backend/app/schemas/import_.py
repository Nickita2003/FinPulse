from datetime import date
from decimal import Decimal

from pydantic import BaseModel, Field


class TransactionResponse(BaseModel):
    id: int
    date: date
    amount: Decimal
    description: str
    category: str

    model_config = {"from_attributes": True}


class ImportReportResponse(BaseModel):
    filename: str
    total_rows: int = Field(ge=0)
    imported: int = Field(ge=0)
    skipped_duplicates: int = Field(ge=0)
    skipped_errors: int = Field(ge=0)


class AnalyticsSummary(BaseModel):
    balance: Decimal
    income_total: Decimal
    expense_total: Decimal
    by_category: dict[str, Decimal]
