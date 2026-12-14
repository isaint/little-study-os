#!/usr/bin/env python3
"""
End-to-end verification suite for LittleStudy OS v1.0.
Runs an isolated local FastAPI/Uvicorn server against a temporary SQLite DB and
temporary copy of packs/ so repository files are never mutated.
"""

from __future__ import annotations

import base64
import http.cookiejar
import json
import os
import shutil
import socket
import sys
import tempfile
import threading
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SERVER_DIR = ROOT / "server"
PACKS_SRC = ROOT / "packs"
WEB_DIR = ROOT / "apps" / "web"

# 1x1 transparent PNG
SAMPLE_PNG_B64 = base64.b64encode(
    b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01"
    b"\x08\x06\x00\x00\x00\x1f\x15\xc4\x89\x00\x00\x00\nIDATx\x9cc\x00\x01"
    b"\x00\x00\x05\x00\x01\r\n-\xb4\x00\x00\x00\x00IEND\xaeB`\x82"
).decode("ascii")


def main() -> int:
    with tempfile.TemporaryDirectory(prefix="littlestudy_e2e_") as tmp:
        tmp_path = Path(tmp)
        tmp_db = tmp_path / "littlestudy.db"
        tmp_packs = tmp_path / "packs"
        shutil.copytree(PACKS_SRC, tmp_packs)

        os.environ["SF_DB_PATH"] = str(tmp_db)
        os.environ["SF_PACKS_DIR"] = str(tmp_packs)
        os.environ["SF_WEB_DIR"] = str(WEB_DIR)
        os.environ["SF_STORAGE_BACKEND"] = "local"

        sys.path.insert(0, str(SERVER_DIR))
        import uvicorn
        import app as srv_app

        s = socket.socket()
        s.bind(("127.0.0.1", 0))
        port = s.getsockname()[1]
        s.close()

        config = uvicorn.Config(srv_app.app, host="127.0.0.1", port=port, log_level="error")
        server = uvicorn.Server(config)
        thread = threading.Thread(target=server.run, daemon=True)
        thread.start()

        base = f"http://127.0.0.1:{port}"
        try:
            health = None
            for _ in range(50):
                try:
                    with urllib.request.urlopen(f"{base}/healthz", timeout=1) as r:
                        health = json.loads(r.read())
                        break
                except Exception:
                    time.sleep(0.1)
            assert health and health["status"] == "ok", health
            assert health["packs"] == 6 and health["books"] == 1 and health["activities"] >= 13, health
            print("1. /healthz OK:", health)

            class NoRedirect(urllib.request.HTTPRedirectHandler):
                def redirect_request(self, req, fp, code, msg, headers, newurl):
                    return None

            no_redir = urllib.request.build_opener(NoRedirect)
            try:
                no_redir.open(f"{base}/")
                raise AssertionError("Expected 302 redirect on /")
            except urllib.error.HTTPError as e:
                assert e.code == 302 and e.headers["Location"] == "/login"
            print("2. unauthenticated / -> 302 /login OK")

            cj = http.cookiejar.CookieJar()
            opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj))

            def req_json(path: str, payload: dict | None = None, method: str | None = None):
                data = json.dumps(payload).encode("utf-8") if payload is not None else None
                headers = {"Content-Type": "application/json"} if data is not None else {}
                req = urllib.request.Request(f"{base}{path}", data=data, headers=headers, method=method)
                with opener.open(req, timeout=5) as r:
                    hdrs = {k.lower(): v for k, v in r.headers.items()}
                    return r.status, hdrs, json.loads(r.read())

            st, hdrs, body = req_json(
                "/api/auth/login",
                {"password": "123456", "device_label": "E2E Tablet", "is_kid_device": True},
            )
            assert st == 200 and body["ok"] and body["is_kid_device"] is True
            assert "Max-Age=31536000" in hdrs.get("set-cookie", ""), hdrs
            print("3. 6-digit login + 365d cookie + kid_device OK")

            with opener.open(f"{base}/", timeout=5) as r:
                html = r.read().decode("utf-8")
                assert r.status == 200 and "LittleStudy" in html and "domainDock" in html
            for mod in ("safety.js", "home.js", "rooms.js", "garden.js", "phonics.js", "tracing.js", "radio.js", "voice_dialogic.js", "math.js", "explore.js", "art.js"):
                with opener.open(f"{base}/modules/{mod}", timeout=5) as r:
                    assert r.status == 200 and len(r.read()) > 500
            print("4. PWA shell + 11 frontend modules served OK")

            st, _, cat = req_json("/data/catalog.json")
            assert st == 200 and len(cat["stories"]) == 1 and cat["stories"][0]["id"] == "cc0-little-panda-day"
            st, _, acts = req_json("/api/activities")
            domains_found = {a["domain"] for a in acts["activities"]}
            assert {"phonics", "math", "science", "habit", "focus"}.issubset(domains_found), domains_found
            # Verify relative media rewritten for phonics & science
            phonics = next(a for a in acts["activities"] if a["domain"] == "phonics")
            assert phonics["rounds"][0]["image"].startswith("packs/starter-phonics-garden/media/"), phonics["rounds"][0]
            with opener.open(f"{base}/{phonics['rounds'][0]['image']}", timeout=5) as r:
                assert r.status == 200 and b"<svg" in r.read()
            print("5. 6-domain packs, activities & rewritten SVG assets OK:", sorted(domains_found))

            # Art creation CRUD
            st, _, cr = req_json(
                "/api/creations",
                {
                    "child_id": "kid-1",
                    "title": "Rainbow House",
                    "caption": "My happy home",
                    "lang": "en",
                    "image_data_url": f"data:image/png;base64,{SAMPLE_PNG_B64}",
                },
            )
            assert st == 200 and cr["ok"] and cr["id"]
            with opener.open(f"{base}{cr['image_url']}", timeout=5) as r:
                assert r.status == 200 and r.read().startswith(b"\x89PNG")
            st, _, cr_list = req_json("/api/creations?child_id=kid-1")
            assert len(cr_list["creations"]) == 1
            print("6. Art creation upload, serve & gallery list OK")

            # Telemetry across multiple domains
            st, _, tr = req_json(
                "/api/track/batch",
                {
                    "events": [
                        {
                            "event_id": "e2e-book-01",
                            "child_id": "kid-1",
                            "story_id": "cc0-little-panda-day",
                            "page_index": 4,
                            "lang": "yue",
                            "event_type": "story_complete",
                            "duration_sec": 60,
                        },
                        {
                            "event_id": "e2e-math-01",
                            "child_id": "kid-1",
                            "story_id": "ten-frame-1-to-5",
                            "page_index": 0,
                            "lang": "zh",
                            "event_type": "activity_complete",
                            "domain": "math",
                            "duration_sec": 45,
                        },
                        {
                            "event_id": "e2e-sci-01",
                            "child_id": "kid-1",
                            "story_id": "wonder-questions",
                            "page_index": 0,
                            "lang": "en",
                            "event_type": "offline_mission_done",
                            "domain": "science",
                            "duration_sec": 30,
                        },
                    ]
                },
            )
            assert st == 200 and tr["accepted"] == 3
            print("7. Multi-domain telemetry ingestion OK")

            # Parent PIN unlock + Safety Settings + Story Studio + 7-domain Dashboard
            st, _, _ = req_json("/api/auth/parent-unlock", {"pin": "0000"})
            assert st == 200

            st, _, fs = req_json("/api/family/settings")
            assert st == 200 and fs["eye_rest_min"] == 20
            st, _, _ = req_json(
                "/api/admin/settings",
                {
                    "eye_rest_min": 15,
                    "daily_limit_min": 40,
                    "bedtime_start": "21:00",
                    "bedtime_end": "07:00",
                    "bedtime_audio_only": True,
                },
                method="PUT",
            )
            assert st == 200
            st, _, fs2 = req_json("/api/family/settings")
            assert fs2["eye_rest_min"] == 15 and fs2["bedtime_start"] == "21:00"
            print("8. Child-safe eye-rest & bedtime settings OK")

            st, _, sb = req_json(
                "/api/admin/studio/create-book",
                {
                    "title": {"zh": "周末公园", "yue": "週末公園", "en": "Weekend Park"},
                    "level": 1,
                    "pages": [
                        {
                            "emoji": "🦊",
                            "bg_color": "#FFF3E0",
                            "text": {"zh": "小狐狸去公园。", "yue": "小狐狸去公園。", "en": "Little Fox goes to the park."},
                            "parent_tip": {"zh": "指一指小狐狸。"},
                        }
                    ],
                },
            )
            assert st == 200 and sb["ok"] and sb["story_id"]
            st, _, cat2 = req_json("/data/catalog.json")
            assert any(x["id"] == sb["story_id"] for x in cat2["stories"])
            print("9. Browser Story Studio create-book + live hot-reload OK:", sb["story_id"])

            st, _, dash = req_json("/api/admin/dashboard?days=14")
            assert st == 200
            assert dash["summary"]["completed_books"] == 1
            assert dash["summary"]["creations_count"] == 1
            assert dash["domains"]["math"]["completions"] == 1
            assert dash["domains"]["science"]["completions"] == 1
            assert dash["domains"]["art"]["completions"] == 1
            print("10. 7-domain Parent Dashboard analytics OK:", dash["domains"])

            # Delete creation cleanup check
            st, _, dl = req_json(f"/api/creations/{cr['id']}", method="DELETE")
            assert st == 200 and dl["ok"]
            print("11. Creation delete OK")

            # v1.2 Learning Center: Daily Plan, Parent Pinning, Sticker Garden & Weekly Insights
            st, _, pin = req_json(
                "/api/admin/assignments",
                {
                    "child_id": "kid-1",
                    "item_type": "activity",
                    "item_id": "make-ten-bridge",
                    "domain": "math",
                    "note": "Practice Make-10 together!",
                },
            )
            assert st == 200 and pin["ok"] and pin["id"]

            st, _, plan = req_json("/api/learning/plan?child_id=kid-1")
            assert st == 200 and len(plan["today_steps"]) == 3
            assert plan["today_steps"][0]["item_id"] == "make-ten-bridge"
            assert plan["today_steps"][0]["pinned_by_parent"] is True
            assert plan["garden"]["water_drops"] >= 2
            assert len(plan["garden"]["unlocked_stickers"]) >= 3
            print("12. Learning Center Daily Plan + Parent Pin + Mastery Rewards OK")

            st, _, wt = req_json("/api/learning/garden/water", {"child_id": "kid-1"})
            assert st == 200 and wt["ok"] and wt["garden"]["tree_xp"] >= 1
            unlocked = wt["garden"]["unlocked_stickers"]
            st, _, stk = req_json(
                "/api/learning/garden/stickers",
                {"child_id": "kid-1", "placed": [{"id": unlocked[0], "x": 25, "y": 30}, {"id": unlocked[-1], "x": 70, "y": 65}]},
                method="PUT",
            )
            assert st == 200 and stk["ok"] and len(stk["garden"]["placed_stickers"]) == 2
            print("13. Growth Garden watering + interactive sticker placement OK")

            st, _, ins = req_json("/api/admin/insights?child_id=kid-1")
            assert st == 200 and ins["summary_text"] and len(ins["insights"]) >= 1
            assert ins.get("weekly_theme") and ins["weekly_theme"].get("weekend_family_project")
            assert len(ins["available_items"]) >= 14 and len(ins["pending_assignments"]) == 1
            st, _, del_pin = req_json(f"/api/admin/assignments/{pin['id']}", method="DELETE")
            assert st == 200 and del_pin["ok"]
            print("14. Parent Weekly Coaching Insights + Weekly Theme + Assignment lifecycle OK")

            # v1.4 Interest-Led Personalization & Weekly Thematic Engine
            st, _, upd_int = req_json(
                "/api/family/child/kid-1/interests",
                {"interests": ["numbers", "animals", "logic"]},
                method="PUT",
            )
            assert st == 200 and upd_int["ok"] and upd_int["interests"] == ["numbers", "animals", "logic"]
            st, _, plan2 = req_json("/api/learning/plan?child_id=kid-1")
            assert st == 200 and plan2["child"]["interests"] == ["numbers", "animals", "logic"]
            assert plan2.get("weekly_theme") and len(plan2.get("interest_catalog", [])) == 6
            print("15. v1.4 Interest-Led Personalization & Weekly Thematic Engine OK")

            # v1.6 Drawing + Voice -> Talking Picture Book (Family & Studio APIs)
            fake_webm_b64 = base64.b64encode(b"\x1a\x45\xdf\xa3" + b"test-voice-audio").decode("ascii")
            audio_url = f"data:audio/webm;codecs=opus;base64,{fake_webm_b64}"
            st, _, cr2 = req_json(
                "/api/creations",
                {
                    "child_id": "kid-1",
                    "title": "Rainbow Dino",
                    "caption": "Dino sees a rainbow!",
                    "lang": "yue",
                    "image_data_url": f"data:image/png;base64,{SAMPLE_PNG_B64}",
                },
            )
            assert st == 200 and cr2["ok"]
            st, _, kb = req_json(
                "/api/family/books/from-art",
                {
                    "title": {"zh": "彩虹小恐龙", "yue": "彩虹小恐龍", "en": "Rainbow Dino"},
                    "level": 1,
                    "child_id": "kid-1",
                    "source_kind": "kid-art",
                    "pages": [
                        {
                            "creation_id": cr2["id"],
                            "text": {"zh": "小恐龙看到彩虹！", "yue": "小恐龍見到彩虹！", "en": "Dino sees a rainbow!"},
                            "audio_data_urls": {"yue": audio_url, "zh": audio_url, "en": audio_url},
                        }
                    ],
                },
            )
            assert st == 200 and kb["ok"] and kb["story_id"] and set(kb["audio_langs"]) == {"yue", "zh", "en"}
            assert kb.get("reward") and kb["reward"]["garden"]["water_drops"] >= 1
            st, _, kb_story = req_json(f"/data/stories/{kb['story_id']}.json")
            assert st == 200 and len(kb_story["pages"]) == 1
            aud_path = kb_story["pages"][0]["audio"]["yue"]
            with opener.open(f"{base}/{aud_path}", timeout=5) as r:
                assert r.status == 200 and r.read().startswith(b"\x1a\x45\xdf\xa3")
            st, _, sbooks = req_json("/api/admin/studio/books")
            assert st == 200 and any(b["id"] == kb["story_id"] for b in sbooks["books"])
            st, _, del_kb = req_json(f"/api/admin/studio/books/{kb['story_id']}", method="DELETE")
            assert st == 200 and del_kb["ok"]
            print("16. v1.6 Drawing + Voice -> Talking Picture Book + Audio Serve + Delete OK")

            # v1.7 Printable Screen-Free Family Activity Cards Studio
            st, _, pk = req_json("/api/family/print-kit")
            assert st == 200 and len(pk.get("children", [])) >= 1
            assert pk.get("weekly_theme") and len(pk.get("all_themes", [])) >= 6
            assert isinstance(pk.get("phonics_cards"), list) and len(pk["phonics_cards"]) >= 4
            with opener.open(f"{base}/print", timeout=5) as r:
                body = r.read().decode("utf-8")
                assert r.status == 200 and "a4-sheet" in body and "btnPrintNow" in body
            print("17. v1.7 Printable Family Activity Cards Studio (/print + /api/family/print-kit) OK")

            # v1.8 AI One-Click Trilingual Picture Book Generator + BYO-AI Config
            st, _, ai_st = req_json("/api/admin/ai/status")
            assert st == 200 and len(ai_st.get("presets", [])) >= 6
            # Verify SSRF metadata URL is rejected
            ssrf_rejected = False
            try:
                req_json(
                    "/api/admin/ai/config",
                    {"base_url": "http://169.254.169.254/v1", "model": "test", "api_key": "sk-test"},
                    method="PUT",
                )
            except urllib.error.HTTPError as e:
                ssrf_rejected = e.code == 400
            assert ssrf_rejected
            # Verify valid BYO-AI config saves & masks API key, then resets cleanly
            st, _, ai_cfg = req_json(
                "/api/admin/ai/config",
                {"base_url": "https://api.openai.com/v1", "model": "gpt-4o-mini", "api_key": "sk-test-12345678"},
                method="PUT",
            )
            assert st == 200 and ai_cfg["configured"] and "5678" in ai_cfg["api_key_masked"] and "1234" not in ai_cfg["api_key_masked"]
            st, _, ai_rst = req_json(
                "/api/admin/ai/config",
                {"base_url": "", "model": "gpt-4o-mini", "api_key": "", "clear_key": True},
                method="PUT",
            )
            assert st == 200 and not ai_rst["configured"] and ai_rst["api_key_masked"] == ""
            # Draft generation (offline built-in engine)
            st, _, draft = req_json(
                "/api/admin/studio/ai-generate",
                {"topic": "下雨天打伞找小蜗牛", "child_name": "乐乐", "hero_emoji": "🐰", "level": 1, "page_count": 6, "use_llm": False, "auto_publish": False},
            )
            assert st == 200 and draft["ok"] and not draft["published"] and len(draft["pages"]) == 6
            assert draft["pages"][0]["image_data_url"].startswith("data:image/svg+xml;base64,")
            # Auto-publish generation straight to bookshelf + cleanup
            st, _, pub = req_json(
                "/api/admin/studio/ai-generate",
                {"topic": "坐火箭飞去月亮吃草莓", "child_name": "乐乐", "hero_emoji": "🦖", "level": 2, "page_count": 4, "use_llm": False, "auto_publish": True},
            )
            assert st == 200 and pub["ok"] and pub["published"] and pub.get("story_id")
            st, _, pub_story = req_json(f"/data/stories/{pub['story_id']}.json")
            assert st == 200 and len(pub_story["pages"]) == 4
            with opener.open(f"{base}/{pub_story['cover']}", timeout=5) as r:
                assert r.status == 200 and b"<svg" in r.read()
            st, _, del_pub = req_json(f"/api/admin/studio/books/{pub['story_id']}", method="DELETE")
            assert st == 200 and del_pub["ok"]
            print("18. v1.8 AI One-Click Trilingual Picture Book Generator + BYO-AI Config OK")

            # v1.9 Community Content Pack Import / Export / Uninstall Lifecycle
            import io as _io, zipfile as _zf
            st, _, plist = req_json("/api/admin/packs")
            assert st == 200 and len(plist["packs"]) >= 6
            # Export a bundled starter pack as .zip
            with opener.open(f"{base}/api/admin/packs/starter-little-panda/export.zip", timeout=5) as r:
                exported_zip = r.read()
                assert r.status == 200 and exported_zip[:2] == b"PK"
            # Repack under a GitHub-style subfolder with a new community pack ID & story ID
            repack = _io.BytesIO()
            with _zf.ZipFile(_io.BytesIO(exported_zip), "r") as zsrc, _zf.ZipFile(repack, "w") as zdst:
                for info in zsrc.infolist():
                    raw = zsrc.read(info)
                    if info.filename == "pack.json":
                        m = json.loads(raw.decode("utf-8"))
                        m["id"] = "community-e2e-pack"
                        m["items"][0]["id"] = "community-e2e-story"
                        raw = json.dumps(m).encode("utf-8")
                    elif info.filename.startswith("stories/") and info.filename.endswith(".json"):
                        sdata = json.loads(raw.decode("utf-8"))
                        sdata["id"] = "community-e2e-story"
                        raw = json.dumps(sdata).encode("utf-8")
                    zdst.writestr("gh-repo-main/" + info.filename, raw)
            # Upload & install community pack
            st, _, imp = req_json(
                "/api/admin/packs/import-upload",
                {
                    "filename": "community-e2e-pack.zip",
                    "zip_base64": base64.b64encode(repack.getvalue()).decode("ascii"),
                },
            )
            assert st == 200 and imp["ok"] and imp["pack_id"] == "community-e2e-pack"
            st, _, cat_after = req_json("/data/catalog.json")
            comm_stories = [s for s in cat_after["stories"] if s["id"] == "community-e2e-story"]
            assert len(comm_stories) == 1
            with opener.open(f"{base}/{comm_stories[0]['cover']}", timeout=5) as r:
                assert r.status == 200 and b"<svg" in r.read()
                assert "sandbox" in (r.headers.get("Content-Security-Policy") or "")
            # Malicious SVG with <script> inside zip must be rejected
            xss_buf = _io.BytesIO()
            with _zf.ZipFile(xss_buf, "w") as xzf:
                xzf.writestr("pack.json", json.dumps({"spec_version": "1.0", "id": "xss-pack", "domain": "book", "title": {"zh": "X"}, "license": "CC0-1.0", "items": [{"id": "x1", "file": "stories/x1.json"}]}))
                xzf.writestr("stories/x1.json", json.dumps({"id": "x1", "title": {"zh": "X"}, "pages": []}))
                xzf.writestr("media/bad.svg", "<svg xmlns='http://www.w3.org/2000/svg'><script>alert(1)</script></svg>")
            xss_blocked = False
            try:
                req_json(
                    "/api/admin/packs/import-upload",
                    {"filename": "xss.zip", "zip_base64": base64.b64encode(xss_buf.getvalue()).decode("ascii")},
                )
            except urllib.error.HTTPError as e:
                xss_blocked = e.code == 400
            assert xss_blocked
            # SSRF URL import must be rejected
            url_blocked = False
            try:
                req_json("/api/admin/packs/import-url", {"url": "http://127.0.0.1/evil.zip"})
            except urllib.error.HTTPError as e:
                url_blocked = e.code == 400
            assert url_blocked
            # Bundled pack cannot be deleted
            bundled_protected = False
            try:
                req_json("/api/admin/packs/starter-little-panda", method="DELETE")
            except urllib.error.HTTPError as e:
                bundled_protected = e.code == 400
            assert bundled_protected
            # Export family studio books as a portable Content Pack Spec v1 .zip
            with opener.open(f"{base}/api/admin/studio/export-pack.zip", timeout=5) as r:
                fam_zip = r.read()
                assert r.status == 200 and fam_zip[:2] == b"PK"
                with _zf.ZipFile(_io.BytesIO(fam_zip), "r") as fz:
                    assert "pack.json" in fz.namelist()
            # Uninstall community pack cleanly
            st, _, uninst = req_json("/api/admin/packs/community-e2e-pack", method="DELETE")
            assert st == 200 and uninst["ok"]
            print("19. v1.9 Community Content Pack Import, Export, SSRF Guard & Uninstall OK")

            # v1.10 Kid Reader & Offline Bookshelf Deep Upgrade
            with opener.open(f"{base}/", timeout=5) as r:
                home_html = r.read().decode("utf-8")
                assert r.status == 200
                assert 'data-filter="family"' in home_html
                assert 'id="shelfSearchInput"' in home_html
                assert 'id="btnSpeed"' in home_html
                assert 'id="offlinePill"' in home_html
                assert 'id="artTapHint"' in home_html
            with opener.open(f"{base}/app.js", timeout=5) as r:
                app_js = r.read().decode("utf-8")
                assert "pickBestVoice" in app_js and "preloadNextPage" in app_js
                assert "getSavedPage" in app_js and "refreshCachedStories" in app_js
                assert "hasCoverPage" in app_js
            with opener.open(f"{base}/sw.js", timeout=5) as r:
                sw_js = r.read().decode("utf-8")
                assert "littlestudy-shell-v" in sw_js and "networkUpdate" in sw_js and "/report" in sw_js
            print("20. v1.10 Smart Bookshelf Search, Slow Reading Mode, Preload, Resume & SWR Offline OK")

            # v1.11 One-Click Trilingual Neural Voice Synthesis (TTS Config, SSRF Guard, Preview, Studio & Pack Synthesis)
            from http.server import BaseHTTPRequestHandler, HTTPServer

            st, _, tts_st = req_json("/api/admin/tts/status")
            assert st == 200 and "voice_catalog" in tts_st and "yue" in tts_st["voice_catalog"]
            # SSRF guard on TTS base_url (LS_ALLOW_LOCAL_AI not set yet)
            tts_ssrf_blocked = False
            try:
                req_json("/api/admin/tts/config", {"provider": "openai", "base_url": "http://169.254.169.254/v1"}, method="PUT")
            except urllib.error.HTTPError as e:
                tts_ssrf_blocked = e.code == 400
            assert tts_ssrf_blocked

            # Start deterministic local mock OpenAI /audio/speech server for offline E2E verification
            FAKE_MP3 = b"ID3\x03\x00\x00\x00\x00\x00\x00" + (b"\xff\xfb\x90\x00" + b"\x00" * 60) * 4

            class _MockTTSHandler(BaseHTTPRequestHandler):
                def do_POST(self):
                    ln = int(self.headers.get("Content-Length", "0"))
                    _ = self.rfile.read(ln)
                    self.send_response(200)
                    self.send_header("Content-Type", "audio/mpeg")
                    self.send_header("Content-Length", str(len(FAKE_MP3)))
                    self.end_headers()
                    self.wfile.write(FAKE_MP3)

                def log_message(self, fmt, *args):
                    pass

            mock_srv = HTTPServer(("127.0.0.1", 0), _MockTTSHandler)
            mock_port = mock_srv.server_address[1]
            mock_thr = threading.Thread(target=mock_srv.serve_forever, daemon=True)
            mock_thr.start()
            os.environ["LS_ALLOW_LOCAL_AI"] = "1"
            try:
                st, _, tts_cfg = req_json(
                    "/api/admin/tts/config",
                    {
                        "provider": "openai",
                        "base_url": f"http://127.0.0.1:{mock_port}/v1",
                        "model": "tts-1",
                        "openai_voice": "nova",
                        "api_key": "sk-tts-secret-9999",
                        "rate": "-8%",
                    },
                    method="PUT",
                )
                assert st == 200 and tts_cfg["ready"] and "9999" in tts_cfg["api_key_masked"] and "secret" not in tts_cfg["api_key_masked"]

                # Preview endpoint returns audio/mpeg
                prev_req = urllib.request.Request(
                    f"{base}/api/admin/tts/preview",
                    data=json.dumps({"lang": "yue"}).encode("utf-8"),
                    headers={"Content-Type": "application/json"},
                    method="POST",
                )
                with opener.open(prev_req, timeout=5) as r:
                    prev_bytes = r.read()
                    assert r.status == 200 and r.headers.get("Content-Type", "").startswith("audio/mpeg")
                    assert prev_bytes.startswith(b"ID3")

                # AI generate with auto_publish + auto_tts -> 4 pages x 3 langs = 12 MP3 clips!
                st, _, tts_pub = req_json(
                    "/api/admin/studio/ai-generate",
                    {
                        "topic": "小熊去公园看彩虹",
                        "child_name": "乐乐",
                        "hero_emoji": "🐻",
                        "level": 1,
                        "page_count": 4,
                        "use_llm": False,
                        "auto_publish": True,
                        "auto_tts": True,
                    },
                )
                assert st == 200 and tts_pub["ok"] and tts_pub["published"] and tts_pub["tts_generated"] == 12
                assert sorted(tts_pub["audio_langs"]) == ["en", "yue", "zh"]
                sid_tts = tts_pub["story_id"]

                # Verify MP3 is actually served for page 0 Cantonese
                st, _, s_tts = req_json(f"/data/stories/{sid_tts}.json")
                assert st == 200 and s_tts["pages"][0]["audio"]["yue"].endswith(".mp3")
                with opener.open(f"{base}/{s_tts['pages'][0]['audio']['yue']}", timeout=5) as r:
                    assert r.status == 200 and r.read().startswith(b"ID3")

                # Calling synthesize-audio with overwrite=False skips all 12 existing clips
                st, _, syn_skip = req_json(
                    f"/api/admin/studio/books/{sid_tts}/synthesize-audio",
                    {"langs": ["yue", "zh", "en"], "overwrite": False},
                )
                assert st == 200 and syn_skip["generated"] == 0 and syn_skip["skipped"] == 12

                # Clean up book & reset TTS config back to default edge
                st, _, _ = req_json(f"/api/admin/studio/books/{sid_tts}", method="DELETE")
                assert st == 200
                st, _, _ = req_json(
                    "/api/admin/tts/config",
                    {"provider": "edge", "base_url": "", "api_key": "", "clear_key": True},
                    method="PUT",
                )
                assert st == 200
            finally:
                os.environ.pop("LS_ALLOW_LOCAL_AI", None)
                mock_srv.shutdown()
                mock_srv.server_close()
            print("21. v1.11 One-Click Trilingual Neural Voice Synthesis (Config, Preview, Auto-TTS & Audio Serve) OK")

            # 22. v1.12 Parent Weekly Growth Report Card Studio (/report + weekly-report API + parent note)
            with opener.open(f"{base}/report", timeout=5) as r:
                rpt_html = r.read().decode("utf-8")
                assert r.status == 200 and "家长成长周报卡" in rpt_html and "btnExportPng" in rpt_html and "btnPrintReport" in rpt_html

            st, _, rpt = req_json("/api/admin/weekly-report?mode=rolling&week_offset=0")
            assert st == 200
            assert rpt["period"]["mode"] == "rolling" and rpt["period"]["iso_week"]
            assert len(rpt["daily_bars"]) == 7
            assert len(rpt["domains"]) == 7
            assert set(rpt["languages"].keys()) == {"yue", "zh", "en"}
            assert rpt["highlights"]["total_minutes"] > 0 and rpt["highlights"]["active_days"] >= 1
            assert rpt["award"]["title"] and rpt["coach_summary"] and rpt["wechat_text"]
            assert isinstance(rpt["children"], list) and len(rpt["children"]) >= 1

            # Calendar week offset -1 (last week)
            st, _, rpt_prev = req_json("/api/admin/weekly-report?mode=calendar&week_offset=-1")
            assert st == 200 and rpt_prev["period"]["mode"] == "calendar" and rpt_prev["period"]["week_offset"] == -1

            # Invalid iso_week rejected with 400
            try:
                req_json(
                    "/api/admin/weekly-report/note",
                    {"child_id": rpt["child"]["id"], "iso_week": "bad-week", "note": "hi"},
                    method="PUT",
                )
                assert False, "Expected 400 for invalid iso_week"
            except urllib.error.HTTPError as e:
                assert e.code == 400

            # Save parent blessing & verify persistence in report + wechat_text
            iso_wk = rpt["period"]["iso_week"]
            blessing = "本周宝贝主动用粤语讲了小熊猫的故事，超棒！"
            st, _, nres = req_json(
                "/api/admin/weekly-report/note",
                {"child_id": rpt["child"]["id"], "iso_week": iso_wk, "note": blessing},
                method="PUT",
            )
            assert st == 200 and nres["ok"] and nres["note"] == blessing
            st, _, rpt2 = req_json(f"/api/admin/weekly-report?child_id={rpt['child']['id']}&mode=rolling")
            assert st == 200 and rpt2["parent_note"] == blessing and blessing in rpt2["wechat_text"]

            # Clear note
            st, _, nclr = req_json(
                "/api/admin/weekly-report/note",
                {"child_id": rpt["child"]["id"], "iso_week": iso_wk, "note": ""},
                method="PUT",
            )
            assert st == 200 and nclr["note"] == ""

            # Unauthenticated request to weekly-report must be rejected (401)
            anon_opener = urllib.request.build_opener()
            try:
                anon_opener.open(f"{base}/api/admin/weekly-report", timeout=5)
                assert False, "Expected 401 for unauthenticated weekly-report"
            except urllib.error.HTTPError as e:
                assert e.code == 401

            print("22. v1.12 Parent Weekly Growth Report Card (/report, rolling/calendar API, blessing persistence & auth) OK")

            # 23. v1.13 One-Click Travel Offline Pack Studio & Airplane-Mode Service Worker
            with opener.open(f"{base}/modules/offline.js", timeout=5) as r:
                off_js = r.read().decode("utf-8")
                assert r.status == 200 and "LSModules.Offline" in off_js and "navigator.storage.persist" in off_js and "formatBadgeText" in off_js
            with opener.open(f"{base}/sw.js", timeout=5) as r:
                sw_v13 = r.read().decode("utf-8")
                assert r.status == 200
                assert "./modules/offline.js" in sw_v13
                assert "serveCachedWithRange" in sw_v13
                assert "'/api/activities': true" in sw_v13
                assert "206" in sw_v13
            with opener.open(f"{base}/", timeout=5) as r:
                idx_v13 = r.read().decode("utf-8")
                assert r.status == 200 and "btnTravelOffline" in idx_v13 and "./modules/offline.js" in idx_v13
            with opener.open(f"{base}/dashboard", timeout=5) as r:
                dash_v13 = r.read().decode("utf-8")
                assert r.status == 200 and "btnDashTravelOffline" in dash_v13 and "open_offline=1" in dash_v13
            print("23. v1.13 One-Click Travel Offline Pack Studio & Airplane-Mode SW (Range 206 + Offline APIs) OK")

            print("ALL 23 V1.13 E2E TESTS PASSED!")
            return 0
        finally:
            server.should_exit = True
            thread.join(timeout=3)


if __name__ == "__main__":
    raise SystemExit(main())
