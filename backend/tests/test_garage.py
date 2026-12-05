import uuid

from tests.conftest import register

CHEROKEE = {
    "nickname": "Cherokee",
    "make": "Jeep",
    "model": "Cherokee",
    "year": 1998,
    "trim": "Sport",
    "connection_mode": "manual",
    "initial_odometer_km": 245000,
}


def _create(client, headers, **overrides):
    resp = client.post("/api/v1/vehicles", headers=headers, json={**CHEROKEE, **overrides})
    assert resp.status_code == 201, resp.text
    return resp.json()


def test_create_and_list(client, auth):
    v = _create(client, auth)
    assert v["current_odometer_km"] == 245000
    items = client.get("/api/v1/vehicles", headers=auth).json()["items"]
    assert [i["id"] for i in items] == [v["id"]]


def test_idempotent_create_with_client_id(client, auth):
    vid = str(uuid.uuid4())
    a = _create(client, auth, id=vid)
    b = client.post("/api/v1/vehicles", headers=auth, json={**CHEROKEE, "id": vid})
    assert b.status_code == 201 and b.json()["id"] == a["id"]
    assert len(client.get("/api/v1/vehicles", headers=auth).json()["items"]) == 1


def test_isolation_between_users(client, auth):
    v = _create(client, auth)
    other = register(client, "outro@example.com")
    assert client.get(f"/api/v1/vehicles/{v['id']}", headers=other).status_code == 404
    assert client.get("/api/v1/vehicles", headers=other).json()["items"] == []
    assert client.patch(f"/api/v1/vehicles/{v['id']}", headers=other, json={"nickname": "x"}).status_code == 404
    assert client.get(f"/api/v1/vehicles/{v['id']}/specs", headers=other).status_code == 404
    # reusing someone else's id is a conflict, not a takeover
    resp = client.post("/api/v1/vehicles", headers=other, json={**CHEROKEE, "id": v["id"]})
    assert resp.status_code == 409


def test_update_and_archive(client, auth):
    v = _create(client, auth)
    resp = client.patch(f"/api/v1/vehicles/{v['id']}", headers=auth, json={"trim": "Limited"})
    assert resp.json()["trim"] == "Limited"
    assert client.patch(f"/api/v1/vehicles/{v['id']}", headers=auth, json={"make": None}).status_code == 422

    client.post(f"/api/v1/vehicles/{v['id']}/archive", headers=auth)
    assert client.get("/api/v1/vehicles", headers=auth).json()["items"] == []
    archived = client.get("/api/v1/vehicles?archived=true", headers=auth).json()["items"]
    assert len(archived) == 1
    client.post(f"/api/v1/vehicles/{v['id']}/unarchive", headers=auth)
    assert len(client.get("/api/v1/vehicles", headers=auth).json()["items"]) == 1


def test_specs_factory_vs_current(client, auth):
    v = _create(client, auth)
    url = f"/api/v1/vehicles/{v['id']}/specs"
    factory = client.put(url, headers=auth, json={"kind": "factory", "items": [
        {"field": "tires.size", "value": "225/75 R15", "source": "fabrica"},
        {"field": "engine.displacement_cc", "value": 3960, "source": "fabrica"},
        {"field": "drivetrain", "value": "4x4_part_time", "source": "fabrica"},
    ]})
    assert factory.status_code == 200, factory.text
    assert factory.json()["fields"]["engine.displacement_cc"]["unit"] == "cc"

    client.put(url, headers=auth, json={"kind": "current", "items": [
        {"field": "tires.size", "value": "31x10.5 R15", "source": "manual"},
        {"field": "drivetrain", "value": "4x4_part_time", "source": "manual"},
    ]})
    current = client.get(url, headers=auth, params={"kind": "current"}).json()["fields"]
    assert current["tires.size"]["value"] == "31x10.5 R15"

    rows = {r["field"]: r for r in client.get(f"{url}/compare", headers=auth).json()["rows"]}
    assert rows["tires.size"]["changed"] is True
    assert rows["drivetrain"]["changed"] is False
    assert rows["engine.displacement_cc"]["current"] is None


def test_specs_validation(client, auth):
    v = _create(client, auth)
    resp = client.put(f"/api/v1/vehicles/{v['id']}/specs", headers=auth, json={"kind": "current", "items": [
        {"field": "nao.existe", "value": 1},
        {"field": "drivetrain", "value": "6x6"},
        {"field": "engine.cylinders", "value": 4.5},
        {"field": "capacity.tank_l", "value": "muito"},
    ]})
    assert resp.status_code == 422
    assert len(resp.json()["error"]["details"]["errors"]) == 4


def test_spec_clear_with_null(client, auth):
    v = _create(client, auth)
    url = f"/api/v1/vehicles/{v['id']}/specs"
    client.put(url, headers=auth, json={"kind": "current", "items": [{"field": "suspension.lift_mm", "value": 75}]})
    client.put(url, headers=auth, json={"kind": "current", "items": [{"field": "suspension.lift_mm", "value": None}]})
    assert "suspension.lift_mm" not in client.get(url, headers=auth).json()["fields"]


def test_odometer_rules(client, auth):
    v = _create(client, auth)
    url = f"/api/v1/vehicles/{v['id']}/odometer"
    assert client.post(url, headers=auth, json={"odometer_km": 246500}).status_code == 201

    lower = client.post(url, headers=auth, json={"odometer_km": 1000})
    assert lower.status_code == 422
    assert lower.json()["error"]["code"] == "odometer_decrease_requires_note"

    ok = client.post(url, headers=auth, json={"odometer_km": 1000, "note": "Troca do painel de instrumentos"})
    assert ok.status_code == 201
    assert len(client.get(url, headers=auth).json()["items"]) == 3


def test_catalog(client):
    items = client.get("/api/v1/catalog/spec-fields").json()["items"]
    keys = {i["key"] for i in items}
    assert {"engine.displacement_cc", "tires.size", "obd.port"} <= keys
