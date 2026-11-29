"""Submission-gate tier 2: the OFFICIAL MCP SDK client against /mcp.

Tier 1 (tests/test_mcp_session.py) drives the endpoint with raw JSON-RPC
over HTTP. This test goes one level up: it boots the real app in a
subprocess and talks to it with the official `mcp` Python SDK client, the
same client class Amber-side integrators would use. Passing here is the
evidence for "an official MCP client can call our server".

Requires the `mcp` package (already in requirements.txt) and a machine
where `uvicorn app.main:app` starts (vision weights etc.). Skips cleanly
if the server cannot come up.
"""
from __future__ import annotations

import asyncio
import socket
import subprocess
import sys
import time

import pytest

mcp = pytest.importorskip("mcp", reason="official MCP SDK not installed")
from mcp import ClientSession  # noqa: E402
from mcp.client.streamable_http import streamablehttp_client  # noqa: E402


def _free_port() -> int:
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


@pytest.fixture
def live_server(tmp_path):
    port = _free_port()
    env = {"ABT_DB_PATH": str(tmp_path / "sdk-gate.db")}
    import os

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
        env={**os.environ, **env},
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    try:
        import httpx

        deadline = time.time() + 90  # first boot loads vision weights
        while time.time() < deadline:
            if proc.poll() is not None:
                pytest.skip("uvicorn failed to start on this machine")
            try:
                if httpx.get(f"http://127.0.0.1:{port}/", timeout=2).status_code == 200:
                    break
            except Exception:  # noqa: BLE001 - readiness poll: any failure means "not up yet"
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


def test_official_mcp_sdk_session(live_server):
    async def run() -> None:
        async with streamablehttp_client(live_server) as (read, write, _):
            async with ClientSession(read, write) as session:
                init = await session.initialize()
                assert init.serverInfo.name == "amber-box-tracker"

                tools = await session.list_tools()
                names = {t.name for t in tools.tools}
                assert {
                    "find_carton",
                    "where_does_this_go",
                    "delivery_status",
                } <= names

                found = await session.call_tool("find_carton", {"query": "BV2401"})
                assert found.content, "find_carton returned no content"
                assert "BV2401" in found.content[0].text

                dest = await session.call_tool(
                    "where_does_this_go", {"carton_code": "KYC1:BV2401"}
                )
                assert dest.content, "where_does_this_go returned no content"
                body = dest.content[0].text
                assert "L2-B2" in body and "needs_human_review" in body

    asyncio.run(run())
