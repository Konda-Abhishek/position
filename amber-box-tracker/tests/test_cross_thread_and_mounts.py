"""Regression tests for cross-thread event-loop marshaling, snapshot mount, and worker config."""
from __future__ import annotations

import asyncio
import threading
import time

from app import alerts, devices
from app.db import get_engine, init_db
from app.main import BASE_DIR, create_app
from app.seed import seed_if_empty
from app.vision.worker import _pipeline_kwargs_from_settings
from fastapi.testclient import TestClient
from sqlmodel import Session


def test_broadcaster_publish_from_worker_thread_wakes_subscriber():
    async def scenario():
        broadcaster = alerts.AlertBroadcaster()
        q = broadcaster.subscribe()

        def worker_emit():
            time.sleep(0.02)
            broadcaster.publish({"id": 999, "type": "wrong_floor"})

        t = threading.Thread(target=worker_emit)
        t.start()
        try:
            payload = await asyncio.wait_for(q.get(), timeout=1.0)
            assert payload == {"id": 999, "type": "wrong_floor"}
        finally:
            t.join(timeout=1.0)
            broadcaster.unsubscribe(q)

    asyncio.run(scenario())


def test_devices_queue_command_from_worker_thread_wakes_long_poll():
    devices.reset()
    engine = get_engine(":memory:")
    init_db(engine)
    with Session(engine) as s:
        seed_if_empty(s)

    async def scenario():
        def worker_queue():
            time.sleep(0.02)
            devices.queue_command("shelf-light-01", "blink_red", 15)

        t = threading.Thread(target=worker_queue)
        t.start()
        try:
            with Session(engine) as s:
                cmds = await devices.wait_commands(s, "shelf-light-01", wait=1.5)
            assert cmds == [{"cmd": "blink_red", "color": "red", "seconds": 15}]
        finally:
            t.join(timeout=1.0)
            devices.reset()

    asyncio.run(scenario())


def test_data_snapshots_mount_serves_files():
    snap_dir = BASE_DIR / "data" / "snapshots"
    snap_dir.mkdir(parents=True, exist_ok=True)
    probe = snap_dir / "_test_mount_probe.txt"
    probe.write_text("ok", encoding="utf-8")
    try:
        client = TestClient(create_app())
        r1 = client.get("/snapshots/_test_mount_probe.txt")
        r2 = client.get("/data/snapshots/_test_mount_probe.txt")
        assert r1.status_code == 200 and r1.text == "ok"
        assert r2.status_code == 200 and r2.text == "ok"
    finally:
        probe.unlink(missing_ok=True)


def test_worker_settings_mapping(monkeypatch):
    monkeypatch.setenv("ABT_USE_YOLO", "1")
    aisle = _pipeline_kwargs_from_settings("CAM-AISLE-2")
    gate = _pipeline_kwargs_from_settings("CAM-GATE")
    assert aisle["detector_mode"] == "yolo_world"
    assert aisle["imgsz"] == 960
    assert aisle["conf"] == 0.15
    assert gate["imgsz"] == 640
