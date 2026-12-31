#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
媒析视界 (MediaDeck) 本地静态服务与 Internet Archive 公共库只读中继
- 零第三方依赖，仅使用 Python 标准库
- 默认监听 127.0.0.1；加上 --lan 参数可监听局域网，供 iPhone 等手机同 Wi-Fi 访问
- API 仅访问 archive.org 视频检索及公开元数据接口，不开放任意 URL 代理
"""

import argparse
import json
import re
import socket
import threading
import urllib.parse
import urllib.request
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
SAFE_ARCHIVE_ID_RE = re.compile(r"^[A-Za-z0-9._-]{1,120}$")
USER_AGENT = "MediaDeck-LocalTool/1.1 (+https://archive.org)"

SERVER_STATE = {
    "lan_mode": False,
    "port": 8790,
    "lan_urls": [],
}


def _is_tun_or_ignored_ip(ip: str) -> bool:
    if not ip:
        return True
    # Filter loopback, APIPA link-local, and RFC 2544 TUN benchmark range (198.18.0.0/15, e.g. Clash/Meta TUN)
    return (
        ip.startswith("127.")
        or ip.startswith("169.254.")
        or ip.startswith("198.18.")
        or ip.startswith("198.19.")
    )


def _ip_priority(ip: str) -> int:
    # Prefer standard home/office Wi-Fi & LAN private ranges first
    if ip.startswith("192.168."):
        return 0
    if ip.startswith("10."):
        return 1
    if re.match(r"^172\.(1[6-9]|2\d|3[0-1])\.", ip):
        return 2
    return 3


def detect_lan_ipv4s() -> list[str]:
    ips = []
    # Preferred outbound LAN IP (no packet actually sent)
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("8.8.8.8", 80))
            ip = s.getsockname()[0]
            if not _is_tun_or_ignored_ip(ip):
                ips.append(ip)
    except OSError:
        pass

    # Enumerate host IPv4 addresses
    try:
        for info in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET):
            ip = info[4][0]
            if not _is_tun_or_ignored_ip(ip) and ip not in ips:
                ips.append(ip)
    except OSError:
        pass

    ips.sort(key=_ip_priority)
    return ips


def fetch_upstream_json(url: str, timeout: float = 10.0) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT, "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read()


class MediaDeckHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(BASE_DIR), **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def _send_json_bytes(self, status: int, body: bytes):
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _send_json_obj(self, status: int, obj: dict):
        self._send_json_bytes(status, json.dumps(obj, ensure_ascii=False).encode("utf-8"))

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path

        if path == "/api/health":
            self._send_json_obj(
                200,
                {
                    "ok": True,
                    "service": "MediaDeck Local Server",
                    "lanMode": SERVER_STATE["lan_mode"],
                    "port": SERVER_STATE["port"],
                    "lanUrls": SERVER_STATE["lan_urls"],
                },
            )
            return

        if path == "/api/archive-search":
            params = urllib.parse.parse_qs(parsed.query)
            raw_q = params.get("q", [""])[0]
            words = re.sub(r'["\\]', " ", raw_q).split()
            if not words:
                self._send_json_obj(200, {"response": {"docs": [], "numFound": 0}})
                return

            def positive_param(name: str, default: int) -> int:
                value = params.get(name, [""])[0]
                if not value.isdecimal():
                    return default
                try:
                    return int(value) or default
                except ValueError:
                    return default

            page = positive_param("page", 1)
            rows = min(positive_param("rows", 8), 20)
            terms = " AND ".join(f'"{word}"' for word in words)
            archive_q = f"mediatype:movies AND -access-restricted-item:true AND (title:({terms}) OR subject:({terms}))"
            upstream = (
                "https://archive.org/advancedsearch.php?"
                + urllib.parse.urlencode(
                    [
                        ("q", archive_q),
                        ("fl[]", "identifier"),
                        ("fl[]", "title"),
                        ("fl[]", "description"),
                        ("fl[]", "year"),
                        ("fl[]", "downloads"),
                        ("fl[]", "licenseurl"),
                        ("sort[]", "downloads desc"),
                        ("sort[]", "identifier asc"),
                        ("rows", rows),
                        ("page", page),
                        ("output", "json"),
                    ]
                )
            )
            try:
                data = fetch_upstream_json(upstream, timeout=10.0)
                self._send_json_bytes(200, data)
            except Exception as exc:
                self._send_json_obj(502, {"error": f"archive.org 请求失败: {exc}"})
            return

        if path == "/api/archive-meta":
            params = urllib.parse.parse_qs(parsed.query)
            item_id = (params.get("id") or [""])[0].strip()
            if not SAFE_ARCHIVE_ID_RE.match(item_id):
                self._send_json_obj(400, {"error": "无效的 Archive 标识"})
                return

            upstream = f"https://archive.org/metadata/{urllib.parse.quote(item_id, safe='')}"
            try:
                data = fetch_upstream_json(upstream, timeout=10.0)
                self._send_json_bytes(200, data)
            except Exception as exc:
                self._send_json_obj(502, {"error": f"archive.org 元数据获取失败: {exc}"})
            return

        super().do_GET()

    def log_message(self, fmt, *args):
        print(f"[MediaDeck] {self.address_string()} - {fmt % args}", flush=True)


def find_available_port(host: str, preferred: int) -> int:
    bind_host = "0.0.0.0" if host == "0.0.0.0" else host
    for port in range(preferred, preferred + 20):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
            try:
                sock.bind((bind_host, port))
                return port
            except OSError:
                continue
    return preferred


def main():
    parser = argparse.ArgumentParser(description="启动媒析视界本地网页服务")
    parser.add_argument("--host", default="127.0.0.1", help="监听主机（默认 127.0.0.1）")
    parser.add_argument("--lan", action="store_true", help="开启局域网访问（监听 0.0.0.0，供 iPhone 等手机同 Wi-Fi 打开）")
    parser.add_argument("--port", type=int, default=8790, help="首选端口（默认 8790）")
    parser.add_argument("--open", action="store_true", help="启动后自动打开本机默认浏览器")
    args = parser.parse_args()

    host = "0.0.0.0" if args.lan else args.host
    port = find_available_port(host, args.port)
    local_url = f"http://127.0.0.1:{port}/"
    lan_ips = detect_lan_ipv4s()
    lan_urls = [f"http://{ip}:{port}/" for ip in lan_ips]

    SERVER_STATE["lan_mode"] = host == "0.0.0.0"
    SERVER_STATE["port"] = port
    SERVER_STATE["lan_urls"] = lan_urls

    server = ThreadingHTTPServer((host, port), MediaDeckHandler)

    print("=" * 60, flush=True)
    print("  媒析视界 (MediaDeck) · 媒体检索与在线解码播放器", flush=True)
    print(f"  本机访问地址: {local_url}", flush=True)
    if SERVER_STATE["lan_mode"]:
        if lan_urls:
            for u in lan_urls:
                print(f"  iPhone 手机访问地址 (同一 Wi-Fi): {u}", flush=True)
        else:
            print(f"  已开启局域网监听 (0.0.0.0:{port})，请用电脑局域网 IP 访问", flush=True)
        print("  提示: 若手机无法打开，请在 Windows 防火墙允许 Python 通过专用网络", flush=True)
    print("  按 Ctrl+C 停止服务", flush=True)
    print("=" * 60, flush=True)

    if args.open:
        threading.Timer(0.6, lambda: webbrowser.open(local_url)).start()

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n[MediaDeck] 服务已停止。", flush=True)
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
