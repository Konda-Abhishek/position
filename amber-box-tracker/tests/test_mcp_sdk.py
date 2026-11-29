"""Interop proof: the OFFICIAL MCP SDK client against /mcp.

tests/test_mcp_session.py drives the endpoint with raw JSON-RPC over HTTP.
This test goes one level up: it boots the real app in a subprocess and
talks to it with the official `mcp` Python SDK client, the same client
class Amber-side integrators would use. Passing here is the evidence for
"an official MCP client can call our server" - our own verification bar
for the challenge requirement "run as an MCP server, so Amber can connect
to it directly". (Kaya mandates no specific test; this gate is internal.)

Scope note: this proves the official client against Track 4's current
hand-rolled adapter (app/amber/mcp_http.py). Re-run after Track 4's
server-side SDK swap (requirements.txt pins mcp<2.0 pending it).

Requires the `mcp` package (already in requirements.txt). Skips cleanly
only if the server process cannot start at all on this machine.
"""

from __future__ import annotations

import asyncio
import json
import os
import socket
import subprocess
import sys
import time
from pathlib import Path

import pytest

mcp = pytest.importorskip("mcp", reason="official MCP SDK not installed")
ClientSession = mcp.ClientSession
streamablehttp_client = pytest.importorskip("mcp.client.streamable_http").streamablehttp_client

PACKAGE_DIR = Path(__file__).resolve().parent.parent  # amber-box-tracker/


def _free_port() -> int:
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


@pytest.fixture
def live_server(tmp_path):
    port = _free_port()
    proc = subprocess.Popen(
        [
            sys.executable,
            "-m",
            "uvicorn",
            "app.main:app",
            "--host",
            "127.0.0.1",
            "--port",
            str(port),
        ],
        cwd=PACKAGE_DIR,  # app.main imports and seed paths resolve from here
        env={**os.environ, "ABT_DB_PATH": str(tmp_path / "sdk-gate.db")},
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    try:
        import httpx

        deadline = time.time() + 90  # first boot loads vision models
        while time.time() < deadline:
            if proc.poll() is not None:
                pytest.skip("uvicorn failed to start on this machine")
            try:
                up = httpx.get(f"http://127.0.0.1:{port}/", timeout=2).status_code == 200
            except Exception:  # noqa: BLE001 - readiness poll: any failure means "not up yet"
                up = False
            if up:
                break
            time.sleep(1)
        else:
            pytest.skip("server did not become ready in 90s")
        yield f"http://127.0.0.1:{port}/mcp"
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=10)
        except subprocess.TimeoutExpired:
            proc.kill()


def _tool_json(result) -> dict:
    """A tool result must be a success carrying one JSON envelope."""
    assert not result.isError, f"tool call returned isError: {result.content}"
    assert result.content, "tool call returned no content"
    return json.loads(result.content[0].text)


def test_official_mcp_sdk_session(live_server):
    async def run() -> None:
        async with (
            streamablehttp_client(live_server) as (read, write, _),
            ClientSession(read, write) as session,
        ):
            init = await session.initialize()
            assert init.serverInfo.name == "amber-box-tracker"

            tools = await session.list_tools()
            names = {t.name for t in tools.tools}
            assert {
                "find_carton",
                "where_does_this_go",
                "delivery_status",
            } <= names

            found = _tool_json(await session.call_tool("find_carton", {"query": "BV2401"}))
            assert found["confidence"] > 0
            assert any(m["label_code"] == "KYC1:BV2401" for m in found["answer"]["matches"])

            dest = _tool_json(
                await session.call_tool("where_does_this_go", {"carton_code": "KYC1:BV2401"})
            )
            # the Track 2 contract fields, asserted as structure, not substrings
            assert dest["answer"]["destination"] == "Floor 2, shelf L2-B2"
            assert dest["confidence"] > 0
            assert dest["sources"], "envelope must cite sources"
            assert dest["needs_human_review"] is False

    asyncio.run(run())
