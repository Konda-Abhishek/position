"""Warehouse map router (PRD-02 section 2.2 extension).

Provides three read-only JSON endpoints that the frontend map tab consumes:

  GET /api/map/layout
      Full warehouse layout: floors, zones, shelves, cameras and their
      (x, y) positions on the SVG canvas (1000 × 600 coordinate space).

  GET /api/map/carton/{label_code}
      Path nodes for one carton: gate entry → current location →
      destination shelf.  Used when the operator searches for a box.

  GET /api/map/misplaced
      All currently misplaced cartons (open wrong_floor or wrong_shelf
      alerts) with their current-location node and correct-destination
      node so the UI can render red-to-green paths.
"""
from __future__ import annotations

from fastapi import APIRouter, HTTPException
from sqlmodel import select

from app.db import SessionDep
from app.models import Alert, Camera, Carton, Shelf

router = APIRouter(prefix="/api/map", tags=["map"])

# ---------------------------------------------------------------------------
# Canvas coordinate map  (SVG viewBox 0 0 1000 600)
# ---------------------------------------------------------------------------
# Positions are (cx, cy) of each named node.  These are static — the
# warehouse layout is fixed for the sample project.  A production system
# would store x/y in the DB; for the demo we hard-code from the seed.

ZONE_POSITIONS: dict[str, dict] = {
    "Gate / Laydown": {
        "level": 0,
        "x": 120, "y": 480,
        "w": 160, "h": 80,
        "label": "Gate / Laydown (L0)",
        "color": "#334155",
    },
    "Floor 2 Store": {
        "level": 2,
        "x": 420, "y": 300,
        "w": 300, "h": 180,
        "label": "Floor 2 Storage",
        "color": "#1e3a5f",
    },
    "Floor 3 Store": {
        "level": 3,
        "x": 420, "y": 60,
        "w": 300, "h": 180,
        "label": "Floor 3 Storage",
        "color": "#1a3d2e",
    },
}

SHELF_POSITIONS: dict[str, dict] = {
    # Floor 2 — 3 shelves spread across the zone
    "L2-B1": {"cx": 450, "cy": 380, "zone": "Floor 2 Store"},
    "L2-B2": {"cx": 570, "cy": 380, "zone": "Floor 2 Store"},
    "L2-B3": {"cx": 690, "cy": 380, "zone": "Floor 2 Store"},
    # Floor 3 — 2 shelves
    "L3-A1": {"cx": 490, "cy": 150, "zone": "Floor 3 Store"},
    "L3-A2": {"cx": 630, "cy": 150, "zone": "Floor 3 Store"},
}

CAMERA_POSITIONS: dict[str, dict] = {
    "CAM-GATE":    {"cx": 120, "cy": 460},
    "CAM-HOIST-3": {"cx": 320, "cy": 155},
    "CAM-AISLE-2": {"cx": 320, "cy": 395},
    "CAM-POV":     {"cx": 120, "cy": 530},
}

# Node for the gate / entry point (used as path start)
GATE_NODE = {"cx": 200, "cy": 480, "label": "Main Gate"}

# Hoist node — represents vertical transit between floors
HOIST_NODE = {"cx": 320, "cy": 300, "label": "Hoist / Stairway"}


def _shelf_node(code: str) -> dict | None:
    pos = SHELF_POSITIONS.get(code)
    if not pos:
        return None
    return {"id": code, "cx": pos["cx"], "cy": pos["cy"], "label": f"Shelf {code}"}


def _camera_node(camera_id: str, camera_name: str) -> dict:
    pos = CAMERA_POSITIONS.get(camera_id, {"cx": 200, "cy": 400})
    return {"id": camera_id, "cx": pos["cx"], "cy": pos["cy"], "label": camera_name}


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@router.get("/layout")
def get_layout(session: SessionDep):
    """Return the full static warehouse layout plus live carton status per shelf."""
    # Build shelf occupancy from DB
    cartons = session.exec(select(Carton)).all()
    shelves_db = {s.code: s for s in session.exec(select(Shelf)).all()}
    cameras_db = session.exec(select(Camera)).all()

    # Count cartons per dest shelf and collect misplaced codes per dest
    shelf_occupancy: dict[str, list[dict]] = {code: [] for code in SHELF_POSITIONS}
    for c in cartons:
        dest_shelf = session.get(Shelf, c.dest_shelf_id)
        if dest_shelf and dest_shelf.code in shelf_occupancy:
            shelf_occupancy[dest_shelf.code].append({
                "label_code": c.label_code,
                "item_name": c.item_name,
                "status": c.status,
            })

    # Enrich shelf positions
    shelves_out = []
    for code, pos in SHELF_POSITIONS.items():
        shelf = shelves_db.get(code)
        shelves_out.append({
            "code": code,
            "cx": pos["cx"],
            "cy": pos["cy"],
            "zone": pos["zone"],
            "light_device_id": shelf.light_device_id if shelf else None,
            "cartons": shelf_occupancy.get(code, []),
        })

    # Cameras with positions
    cameras_out = []
    for cam in cameras_db:
        pos = CAMERA_POSITIONS.get(cam.id, {"cx": 150, "cy": 400})
        cameras_out.append({
            "id": cam.id,
            "name": cam.name,
            "kind": cam.kind,
            "level": cam.level,
            "cx": pos["cx"],
            "cy": pos["cy"],
        })

    return {
        "canvas": {"width": 1000, "height": 600},
        "zones": list(ZONE_POSITIONS.values()),
        "shelves": shelves_out,
        "cameras": cameras_out,
        "nodes": {
            "gate": GATE_NODE,
            "hoist": HOIST_NODE,
        },
    }


@router.get("/carton/{label_code}")
def get_carton_path(label_code: str, session: SessionDep):
    """Return path nodes for a single carton: gate → current → destination."""
    code = label_code.strip().upper()
    carton = session.exec(select(Carton).where(Carton.label_code == code)).first()
    if carton is None:
        raise HTTPException(404, f"carton not found: {label_code}")

    dest_shelf = session.get(Shelf, carton.dest_shelf_id)
    dest_node = _shelf_node(dest_shelf.code) if dest_shelf else None

    # Current location node
    current_node: dict | None = None
    if carton.last_seen_camera_id:
        cam = session.get(Camera, carton.last_seen_camera_id)
        if cam:
            current_node = _camera_node(cam.id, cam.name)
    if current_node is None and carton.last_seen_shelf_id:
        seen_shelf = session.get(Shelf, carton.last_seen_shelf_id)
        if seen_shelf:
            current_node = _shelf_node(seen_shelf.code)

    # Build path segments: gate → (hoist if floor change) → current → dest
    path_nodes = [GATE_NODE]

    # Decide whether to route through hoist
    dest_level = dest_shelf.level if dest_shelf else None
    if dest_level and dest_level > 0:
        path_nodes.append(HOIST_NODE)

    if current_node and current_node.get("cx") != GATE_NODE["cx"]:
        path_nodes.append(current_node)

    if dest_node:
        path_nodes.append(dest_node)

    return {
        "label_code": carton.label_code,
        "item_name": carton.item_name,
        "status": carton.status,
        "dest_shelf": dest_shelf.code if dest_shelf else None,
        "dest_level": dest_level,
        "last_seen_level": carton.last_seen_level,
        "path": path_nodes,
        "is_misplaced": carton.status in ("misplaced",),
    }


@router.get("/misplaced")
def get_misplaced_paths(session: SessionDep):
    """Return current-location → correct-destination paths for all misplaced cartons."""
    open_alerts = session.exec(
        select(Alert).where(
            Alert.status == "open",
            Alert.type.in_(["wrong_floor", "wrong_shelf"]),  # type: ignore[attr-defined]
        )
    ).all()

    results = []
    seen_cartons: set[int] = set()

    for alert in open_alerts:
        if alert.carton_id is None or alert.carton_id in seen_cartons:
            continue
        seen_cartons.add(alert.carton_id)

        carton = session.get(Carton, alert.carton_id)
        if carton is None:
            continue

        dest_shelf = session.get(Shelf, carton.dest_shelf_id)
        dest_node = _shelf_node(dest_shelf.code) if dest_shelf else None

        # Current (wrong) location node
        wrong_node: dict | None = None
        if carton.last_seen_shelf_id:
            wrong_shelf = session.get(Shelf, carton.last_seen_shelf_id)
            if wrong_shelf:
                wrong_node = _shelf_node(wrong_shelf.code)
                if wrong_node:
                    wrong_node["label"] = f"⚠ {wrong_shelf.code} (WRONG)"
        if wrong_node is None and carton.last_seen_camera_id:
            cam = session.get(Camera, carton.last_seen_camera_id)
            if cam:
                wrong_node = _camera_node(cam.id, f"⚠ {cam.name}")

        results.append({
            "label_code": carton.label_code,
            "item_name": carton.item_name,
            "alert_type": alert.type,
            "alert_message": alert.message,
            "wrong_node": wrong_node,
            "correct_node": dest_node,
            "dest_shelf": dest_shelf.code if dest_shelf else None,
            "dest_level": dest_shelf.level if dest_shelf else None,
        })

    return {"misplaced": results, "count": len(results)}
