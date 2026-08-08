from fastapi.testclient import TestClient

USER_PAYLOAD = {
    "email": "nikita@example.com",
    "username": "nikita",
    "password": "supersecret1",
}


def test_register_returns_201(client: TestClient) -> None:
    response = client.post("/api/v1/auth/register", json=USER_PAYLOAD)
    assert response.status_code == 201
    assert response.json()["username"] == "nikita"


def test_register_duplicate_returns_409(client: TestClient) -> None:
    client.post("/api/v1/auth/register", json=USER_PAYLOAD)
    response = client.post("/api/v1/auth/register", json=USER_PAYLOAD)
    assert response.status_code == 409


def test_login_returns_token(client: TestClient) -> None:
    client.post("/api/v1/auth/register", json=USER_PAYLOAD)
    response = client.post(
        "/api/v1/auth/login",
        json={"email": USER_PAYLOAD["email"],
              "password": USER_PAYLOAD["password"]},
    )
    assert response.status_code == 200
    assert "access_token" in response.json()


def test_login_with_wrong_password_returns_401(client: TestClient) -> None:
    client.post("/api/v1/auth/register", json=USER_PAYLOAD)
    response = client.post(
        "/api/v1/auth/login",
        json={"email": USER_PAYLOAD["email"], "password": "wrongpassword"},
    )
    assert response.status_code == 401


def test_me_requires_token(client: TestClient) -> None:
    response = client.get("/api/v1/auth/me")
    assert response.status_code in (401, 403)


def test_me_with_token_returns_user(client: TestClient) -> None:
    client.post("/api/v1/auth/register", json=USER_PAYLOAD)
    login = client.post(
        "/api/v1/auth/login",
        json={"email": USER_PAYLOAD["email"],
              "password": USER_PAYLOAD["password"]},
    )
    token = login.json()["access_token"]

    response = client.get(
        "/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"}
    )
    assert response.status_code == 200
    assert response.json()["email"] == USER_PAYLOAD["email"]
