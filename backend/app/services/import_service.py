import csv
import hashlib
import io
from datetime import date, datetime
from decimal import Decimal, InvalidOperation
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models import Transaction


def _make_fingerprint(user_id: int, tx_date: date, amount: Decimal, description: str) -> str:
    raw = f"{user_id}|{tx_date.isoformat()}|{amount}|{description.strip().lower()}"
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


def _parse_excel(file_bytes: bytes) -> list[dict[str, str]]:
    try:
        from openpyxl import load_workbook
    except ImportError as exc:
        raise RuntimeError("openpyxl is required to parse xlsx") from exc

    workbook = load_workbook(filename=io.BytesIO(
        file_bytes), read_only=True, data_only=True)
    sheet = workbook.active
    if sheet is None:
        return []

    rows = list(sheet.iter_rows(values_only=True))
    if not rows:
        return []

    headers = [str(cell).strip().lower()
               if cell is not None else "" for cell in rows[0]]
    result: list[dict[str, str]] = []
    for row in rows[1:]:
        result.append({headers[i]: str(row[i]) if row[i]
                      is not None else "" for i in range(len(headers))})
    return result


def _parse_csv(file_bytes: bytes) -> list[dict[str, str]]:
    text = file_bytes.decode("utf-8-sig")
    reader = csv.DictReader(io.StringIO(text))
    return [{(k or "").strip().lower(): (v or "").strip() for k, v in row.items()} for row in reader]


def _normalize_amount(raw: str) -> Decimal:
    cleaned = raw.replace(" ", "").replace(
        "₽", "").replace("р.", "").replace(",", ".")
    if "(" in cleaned and ")" in cleaned:
        cleaned = "-" + cleaned.replace("(", "").replace(")", "")
    return Decimal(cleaned)


def _parse_date(raw: str) -> date:
    for fmt in ("%Y-%m-%d", "%d.%m.%Y", "%d/%m/%Y", "%m/%d/%Y", "%Y/%m/%d"):
        try:
            return datetime.strptime(raw.strip(), fmt).date()
        except ValueError:
            continue
    raise ValueError(f"Cannot parse date: {raw}")


def _detect_category(description: str) -> str:
    desc = description.strip().lower()
    rules: list[tuple[list[str], str]] = [
        (["пятёрочка", "пятерочка", "магнит", "дикси", "вкусвилл",
         "перекрёсток", "перекресток", "лента"], "Продукты"),
        (["яндекс такси", "яндекс.такси", "ситимобил", "uber", "такси"], "Транспорт"),
        (["ozon", "wildberries", "wb market",
         "aliexpress", "яндекс маркет"], "Покупки"),
        (["мтс", "билайн", "мегафон", "теле2", "yota"], "Связь"),
        (["кинопоиск", "нетфликс", "spotify", "яндекс плюс"], "Развлечения"),
        (["зарплата", "аванс", "премия"], "Доход"),
    ]
    for keywords, category in rules:
        if any(k in desc for k in keywords):
            return category
    return "Прочее"


def parse_file(filename: str, file_bytes: bytes) -> list[dict[str, str]]:
    suffix = Path(filename).suffix.lower()
    if suffix in (".xlsx", ".xls"):
        return _parse_excel(file_bytes)
    if suffix == ".csv":
        return _parse_csv(file_bytes)
    raise ValueError(f"Unsupported file type: {suffix}")


def import_transactions(
    db: Session, user_id: int, filename: str, file_bytes: bytes
) -> dict[str, int]:
    rows = parse_file(filename, file_bytes)
    imported = 0
    skipped_duplicates = 0
    skipped_errors = 0

    for row in rows:
        try:
            tx_date = _parse_date(row.get("date", "") or row.get("дата", ""))
            amount = _normalize_amount(
                row.get("amount", "") or row.get("сумма", ""))
            description = (row.get("description", "") or row.get(
                "описание", "")).strip() or "Без описания"
        except (ValueError, InvalidOperation, KeyError):
            skipped_errors += 1
            continue

        fingerprint = _make_fingerprint(user_id, tx_date, amount, description)

        existing = db.execute(
            select(Transaction).where(
                Transaction.user_id == user_id,
                Transaction.fingerprint == fingerprint,
            )
        ).scalar_one_or_none()

        if existing is not None:
            skipped_duplicates += 1
            continue

        category = _detect_category(description)

        db.add(
            Transaction(
                user_id=user_id,
                date=tx_date,
                amount=amount,
                description=description,
                category=category,
                fingerprint=fingerprint,
            )
        )
        imported += 1

    db.commit()

    return {
        "total_rows": len(rows),
        "imported": imported,
        "skipped_duplicates": skipped_duplicates,
        "skipped_errors": skipped_errors,
    }
