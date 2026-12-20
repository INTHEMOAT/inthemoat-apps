#!/usr/bin/env python3
"""Supabase (inthemoat-apps) keep-alive + CSV export.

GitHub Actions から実行される。Publishable key は公開ページに
埋め込み済みの公開用キー（秘密情報ではない）。

Usage:
  supabase_backup.py ping            # 軽い読み取り1回（一時停止回避）
  supabase_backup.py backup <dir>    # 3テーブルをCSVで <dir> に出力
"""
import csv
import json
import pathlib
import sys
import urllib.request

SB = "https://synjoalefshehjlyxylx.supabase.co/rest/v1/"
# service_roleキーがあればそれを使う（RLSで閉じた学習記録もバックアップするため）。
# キーはGitHub Secrets経由の環境変数でのみ受け取り、ファイルには書かない。
import os
KEY = (os.environ.get("SUPABASE_SERVICE_KEY") or "").strip() or "sb_publishable_1FYbeJHemduakQipLp1f8w_iJ0nBpce"
TABLES = ["scores", "flashcard_users", "flashcard_progress"]


def get(path):
    req = urllib.request.Request(
        SB + path,
        headers=({"apikey": KEY} if KEY.startswith("sb_") else {"apikey": KEY, "Authorization": "Bearer " + KEY}),
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            return resp.status, json.loads(resp.read() or b"[]")
    except urllib.error.HTTPError as e:
        kind = "sb_secret" if KEY.startswith("sb_secret_") else "sb_publishable" if KEY.startswith("sb_publishable_") else "jwt/other"
        print(f"HTTP {e.code} key_type={kind} key_len={len(KEY)} body={e.read()[:300]!r}", file=sys.stderr)
        raise


def ping():
    status, rows = get("scores?select=id&limit=1")
    print(f"ping ok: HTTP {status}, rows={len(rows)}")
    return 0


def fetch_all(table):
    rows, offset, page = [], 0, 1000
    while True:
        _, batch = get(f"{table}?select=*&order=id&limit={page}&offset={offset}")
        rows.extend(batch)
        if len(batch) < page:
            return rows
        offset += page


def backup(out_dir):
    out = pathlib.Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    for table in TABLES:
        rows = fetch_all(table)
        path = out / f"{table}.csv"
        fields = list(rows[0].keys()) if rows else []
        with path.open("w", newline="", encoding="utf-8") as f:
            if fields:
                writer = csv.DictWriter(f, fieldnames=fields)
                writer.writeheader()
                writer.writerows(rows)
        print(f"{table}: {len(rows)} rows")
    return 0


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "ping"
    if cmd == "backup":
        sys.exit(backup(sys.argv[2] if len(sys.argv) > 2 else "."))
    sys.exit(ping())
