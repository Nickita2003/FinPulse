import io

from fastapi.testclient import TestClient
from openpyxl import Workbook


def _make_excel_bytes(rows: list[list[object]]) -> bytes:
    workbook = Workbook()
    sheet = workbook.active
    assert sheet is not None
    for row in rows:
        sheet.append(row)
    buffer = io.BytesIO()
    workbook.save(buffer)
    return buffer.getvalue()


def _register_and_login(client: TestClient, email: str = "import@example.com") -> str:
    client.post(
        "/api/v1/auth/register",
        json={"email": email, "username": "importuser",
              "password": "supersecret1"},
    )
    response = client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": "supersecret1"},
    )
    return str(response.json()["access_token"])


def test_upload_excel_creates_transactions(client: TestClient) -> None:
    token = _register_and_login(client)
    content = _make_excel_bytes(
        [
            ["date", "amount", "description"],
            ["2026-08-01", -1240, "Пятёрочка"],
            ["2026-08-02", -380, "Яндекс Такси"],
            ["2026-08-03", 95000, "Зарплата"],
        ]
    )

    response = client.post(
        "/api/v1/imports/upload",
        files={"file": ("statement.xlsx", content,
                        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")},
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    data = response.json()
    assert data["total_rows"] == 3
    assert data["imported"] == 3
    assert data["skipped_duplicates"] == 0

    tx_response = client.get(
        "/api/v1/transactions",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert tx_response.status_code == 200
    assert len(tx_response.json()) == 3


def test_upload_skips_duplicates(client: TestClient) -> None:
    token = _register_and_login(client, email="dup@example.com")
    content = _make_excel_bytes(
        [
            ["date", "amount", "description"],
            ["2026-08-01", -1240, "Пятёрочка"],
        ]
    )
    headers = {"Authorization": f"Bearer {token}"}
    files = {"file": (
        "s.xlsx", content, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")}

    client.post("/api/v1/imports/upload", files=files, headers=headers)
    second = client.post("/api/v1/imports/upload",
                         files=files, headers=headers)

    assert second.status_code == 200
    assert second.json()["skipped_duplicates"] == 1
    assert second.json()["imported"] == 0


def test_upload_requires_auth(client: TestClient) -> None:
    content = _make_excel_bytes([["date", "amount", "description"]])
    response = client.post(
        "/api/v1/imports/upload",
        files={"file": (
            "s.xlsx", content, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")},
    )
    assert response.status_code in (401, 403)


def test_analytics_summary(client: TestClient) -> None:
    token = _register_and_login(client, email="analytics@example.com")
    content = _make_excel_bytes(
        [
            ["date", "amount", "description"],
            ["2026-08-01", -1000, "Пятёрочка"],
            ["2026-08-02", -500, "Магнит"],
            ["2026-08-03", 50000, "Зарплата"],
        ]
    )
    client.post(
        "/api/v1/imports/upload",
        files={"file": (
            "s.xlsx", content, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")},
        headers={"Authorization": f"Bearer {token}"},
    )

    response = client.get(
        "/api/v1/analytics/summary",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["income_total"] == "50000.00"
    assert data["expense_total"] == "1500.00"
    assert "Продукты" in data["by_category"]
    assert data["by_category"]["Продукты"] == "1500.00"
