"""Local, disposable, practice-only Chrome test of the existing blind reviewer."""
import json
import os
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright


TOOL = Path(__file__).with_name("engine-blind.mjs").resolve()
PACKET = {
    "version": 1, "batch": "synthetic",
    "pairs": [
        {"id": "test1",
         "a": {"side": "w", "moves": ["a2a3", "b7b6", "h2h4", "g7g6"]},
         "b": {"side": "b", "moves": ["h2h4", "g7g6", "b2b3", "h7h5"]}},
        {"id": "test2",
         "a": {"side": "b", "moves": ["b2b3", "a7a5", "f2f4", "h7h5"]},
         "b": {"side": "w", "moves": ["a2a4", "f7f6", "e2e3", "b7b6"]}},
    ],
}


def command(*args):
    return subprocess.run(["node", str(TOOL), *map(str, args)], check=True,
                          capture_output=True, timeout=20, text=True).stdout


def save(page, selector, dest):
    with page.expect_download() as downloaded:
        page.locator(selector).click()
    downloaded.value.save_as(dest)
    return json.loads(dest.read_text(encoding="utf-8"))


def fit(page, count):
    assert page.locator(".board").count() == count
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
    if count:
        assert page.locator(".sq").count() == count * 64
        assert page.locator(".glyph").count() == count * 32
        assert page.locator(".glyph.white").count() == count * 16
        bounds = [x.bounding_box() for x in page.locator(".board").all()]
        assert all(b["width"] > 240 and abs(b["width"]-b["height"]) < 1 for b in bounds)
        if page.viewport_size["width"] < 720:
            assert bounds[1]["y"] >= bounds[0]["y"] + bounds[0]["height"]
        else:
            assert bounds[1]["x"] >= bounds[0]["x"] + bounds[0]["width"]


def run(browser, work):
    src = work / "demo.json"
    src.write_text(json.dumps(PACKET), encoding="utf-8")
    dest = work / "offline"
    command("prepare", src, dest, 2)
    url = (dest / "reviewer-01.html").as_uri()
    context = browser.new_context(offline=True, accept_downloads=True,
                                  viewport={"width": 1280, "height": 900})
    errors, unexpected = [], []
    context.on("request", lambda r: unexpected.append(r.url) if not r.url.startswith(("file:", "blob:")) else None)
    page = context.new_page()
    page.set_default_timeout(6000)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(url)
    fit(page, 0)
    page.locator("input[value=practice]").check()
    page.locator("#start").click()
    fit(page, 2)
    assert page.locator("#questions").evaluate("node => node.disabled"), errors
    assert page.locator('input[name="a"]').first.is_disabled()
    for side in "ab":
        for _ in range(4):
            page.locator("#next-" + side).click()
    assert not page.locator("#questions").evaluate("node => node.disabled"), errors
    assert page.locator('input[name="a"]').first.is_enabled()
    for name, value in [("a", "good"), ("b", "ordinary"), ("cleaner", "a")]:
        page.locator(f'input[name="{name}"][value="{value}"]').check()
    assert page.locator("#confirm").is_disabled()
    page.locator("#aPly").select_option(index=1)
    page.locator("#confirm").click()
    checkpoint = work / "checkpoint.json"
    assert len(save(page, "#checkpoint", checkpoint)["answers"]) == 1
    page.set_viewport_size({"width": 390, "height": 844})
    page.reload()
    fit(page, 0)
    page.locator("#resume").set_input_files(checkpoint)
    page.get_by_text("Pair 2 of 2", exact=True).wait_for()
    fit(page, 2)
    page.locator("#recognized").check()
    page.locator("#confirm").click()
    response = work / "practice.json"
    assert len(save(page, "#download", response)["answers"]) == 2
    report = json.loads(command("score", dest / "private-key.json", response))
    assert report["practice"] == 1 and report["qualified"] == 0
    assert report["overview"]["noEligibleVotes"] == 2
    assert not errors and not unexpected, (errors, unexpected)
    print("Passed Chrome", browser.version, "offline two-column and narrow layout, practice replay, "
          "anchor, checkpoint, resume, download and scoring. No page errors or external page requests.")
    context.close()


if __name__ == "__main__":
    with TemporaryDirectory(prefix="blind-opportunity-") as directory, sync_playwright() as pw:
        local = os.environ.get("CHROME_PATH")
        if not local and os.name == "nt":
            path = Path(os.environ["ProgramFiles"]) / "Google/Chrome/Application/chrome.exe"
            if path.exists():
                local = str(path)
        chrome = pw.chromium.launch(
            executable_path=local or None, headless=True,
            args=["--disable-background-networking", "--host-resolver-rules=MAP * ~NOTFOUND",
                  "--disable-gpu", "--renderer-process-limit=1", "--num-raster-threads=1"])
        try:
            run(chrome, Path(directory))
        finally:
            chrome.close()
