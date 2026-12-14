"""Wave 4B Observatory unification checks: unified Trio shell, wording/gold bounds, QorHub bridge, and LF."""
import re
import shutil
import subprocess
from pathlib import Path

from qor_receipt.ai_ruling.guardrail import BANNED

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / "site"
LEGACY_UPGRADED = [
    SITE / "matches/index.html",
    SITE / "challenge/index.html",
    SITE / "record-pack/index.html",
    SITE / "early-access/index.html",
    SITE / "hackathon/index.html",
]
WAVE4B_ASSETS = [
    SITE / "wave4b-observatory.css",
    SITE / "wave4b-observatory.js",
    SITE / "record-pack/record-pack.css",
    ROOT / "qor_receipt/match_index/index_template.html",
]
FORBIDDEN = (
    "anti-cheat",
    "anticheat",
    "anti cheat",
    "attested",
    "proof-of-human",
    "proof of human",
    "who-held",
    "verified skill",
    "qorgrip",
    "qorbox",
    "qoresence",
    "qoract",
)
QORHUB_CHECK_URL = "https://conwan30.github.io/qorhub/check/"


def test_wave4b_files_exist_lf_and_no_bom():
    for path in LEGACY_UPGRADED + WAVE4B_ASSETS:
        assert path.is_file(), f"missing {path}"
        raw = path.read_bytes()
        assert b"\r" not in raw, f"CR found in {path}"
        assert not raw.startswith(b"\xef\xbb\xbf"), f"UTF-8 BOM in {path}"


def test_legacy_pages_use_unified_trio_shell_without_google_fonts():
    for path in LEGACY_UPGRADED:
        html = path.read_text(encoding="utf-8")
        assert 'data-qor-site="receipts"' in html, path
        assert "../trio-observatory.css" in html, path
        assert "../wave4b-observatory.css" in html, path
        assert "../wave4b-observatory.js" in html, path
        assert "fonts.googleapis.com" not in html, path
        for key in ('data-qor-link="receipts"', 'data-qor-link="capture"', 'data-qor-link="watch"'):
            assert key in html, f"{path}: missing {key}"


def test_wave4b_wording_and_gold_hygiene():
    for path in LEGACY_UPGRADED + [SITE / "wave4b-observatory.css", SITE / "wave4b-observatory.js"]:
        text = path.read_text(encoding="utf-8")
        low = text.lower()
        assert [why for rx, why in BANNED if rx.search(text)] == [], path
        for word in FORBIDDEN:
            assert word not in low, f"{path}: forbidden {word}"
    for non_verified in (
        SITE / "challenge/index.html",
        SITE / "early-access/index.html",
        SITE / "record-pack/index.html",
        SITE / "hackathon/index.html",
        SITE / "wave4b-observatory.css",
        SITE / "wave4b-observatory.js",
    ):
        assert "e4c56d" not in non_verified.read_text(encoding="utf-8").lower(), non_verified
    assert "first" not in (ROOT / "qor_receipt/match_index/index_template.html").read_text(encoding="utf-8").lower().replace("first-", "")


def test_wave4b_css_reduced_motion_and_js_syntax():
    for css_path in (SITE / "wave4b-observatory.css", SITE / "record-pack/record-pack.css"):
        assert "prefers-reduced-motion" in css_path.read_text(encoding="utf-8"), css_path
    js_src = (SITE / "wave4b-observatory.js").read_text(encoding="utf-8")
    for line in js_src.splitlines():
        if ".hidden =" in line:
            assert line.strip().startswith("card.hidden ="), f"unexpected .hidden = usage: {line}"
    node = shutil.which("node")
    if node:
        proc = subprocess.run([node, "--check", str(SITE / "wave4b-observatory.js")], capture_output=True, text=True)
        assert proc.returncode == 0, proc.stderr


def test_qorhub_check_bridge_linked():
    for page in (
        SITE / "index.html",
        SITE / "matches/index.html",
        SITE / "record-pack/index.html",
        SITE / "early-access/index.html",
        SITE / "challenge/index.html",
    ):
        html = page.read_text(encoding="utf-8")
        assert QORHUB_CHECK_URL in html, f"{page}: missing QorHub /check/ bridge link"
        assert not re.search(r"<nav[^>]*>.*?hackathon.*?</nav>", html, re.S | re.I), f"{page}: hackathon inside nav"
