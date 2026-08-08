import os
from collections.abc import Generator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

# ВАЖНО: устанавливаем переменные ДО импортов из app
_TEST_DB_PATH = Path("test_finpulse.db")
if _TEST_DB_PATH.exists():
    _TEST_DB_PATH.unlink()

os.environ["FINPULSE_DATABASE_URL"] = f"sqlite:///{_TEST_DB_PATH.resolve()}"
os.environ["FINPULSE_JWT_SECRET"] = "test-secret-key-for-tests-must-be-at-least-32-bytes-long"

# Теперь можно импортировать из app
from app.db.base import Base  # noqa: E402
from app.db.models import User  # noqa: E402, F401 — чтобы модель зарегистрировалась
from app.db.session import get_db  # noqa: E402
from app.main import app  # noqa: E402

TEST_DATABASE_URL = os.environ["FINPULSE_DATABASE_URL"]
engine = create_engine(TEST_DATABASE_URL, connect_args={
                       "check_same_thread": False})
TestingSessionLocal = sessionmaker(
    bind=engine, class_=Session, autoflush=False)


@pytest.fixture(autouse=True)
def setup_database() -> Generator[None, None, None]:
    """Создаёт таблицы перед каждым тестом и удаляет после."""
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


@pytest.fixture()
def client() -> Generator[TestClient, None, None]:
    """TestClient с подменённой БД."""
    def override_get_db() -> Generator[Session, None, None]:
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    try:
        with TestClient(app) as test_client:
            yield test_client
    finally:
        app.dependency_overrides.clear()
