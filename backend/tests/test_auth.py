from tests.conftest import register


def test_register_login_me(client):
    headers = register(client, "Igor@Example.com")
    me = client.get("/api/v1/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["email"] == "igor@example.com"
    assert me.json()["unit_prefs"]["distance"] == "km"

    login = client.post("/api/v1/auth/login", json={"email": "igor@example.com", "password": "senha-forte-123"})
    assert login.status_code == 200
    assert login.json()["token_type"] == "bearer"


def test_register_duplicate_email(client):
    register(client)
    resp = client.post(
        "/api/v1/auth/register",
        json={"email": "IGOR@example.com", "password": "outra-senha-123", "name": "X"},
    )
    assert resp.status_code == 409
    assert resp.json()["error"]["code"] == "email_taken"


def test_login_wrong_password(client):
    register(client)
    resp = client.post("/api/v1/auth/login", json={"email": "igor@example.com", "password": "errada-123"})
    assert resp.status_code == 401
    assert resp.json()["error"]["code"] == "invalid_credentials"


def test_short_password_rejected(client):
    resp = client.post("/api/v1/auth/register", json={"email": "a@b.com", "password": "123", "name": "A"})
    assert resp.status_code == 422
    assert resp.json()["error"]["code"] == "validation_error"


def test_requires_token(client):
    assert client.get("/api/v1/me").json()["error"]["code"] == "not_authenticated"
    bad = client.get("/api/v1/me", headers={"Authorization": "Bearer lixo"})
    assert bad.status_code == 401


def test_refresh_flow(client):
    resp = client.post(
        "/api/v1/auth/register", json={"email": "r@example.com", "password": "senha-forte-123", "name": "R"}
    )
    tokens = resp.json()
    # access token must not work as refresh token
    assert client.post("/api/v1/auth/refresh", json={"refresh_token": tokens["access_token"]}).status_code == 401
    new = client.post("/api/v1/auth/refresh", json={"refresh_token": tokens["refresh_token"]})
    assert new.status_code == 200
    me = client.get("/api/v1/me", headers={"Authorization": f"Bearer {new.json()['access_token']}"})
    assert me.status_code == 200


def test_update_prefs(client, auth):
    resp = client.patch("/api/v1/me", headers=auth, json={"unit_prefs": {"pressure": "bar"}, "name": "Igor"})
    assert resp.status_code == 200
    assert resp.json()["unit_prefs"]["pressure"] == "bar"
    assert resp.json()["name"] == "Igor"


def test_health(client):
    assert client.get("/api/v1/health").json() == {"status": "ok", "database": "ok"}
