"""Optional visual regression. Requires the local walk server, Edge, Playwright and Pillow."""
import io
import os
import time
from pathlib import Path
from PIL import Image, ImageStat
from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parents[1]
out = root / "dist/studio/hydraulics"
out.mkdir(parents=True, exist_ok=True)
url = os.environ.get("WALK_URL", "http://localhost:5220/walk.html")
errors = []

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel=os.environ.get("BROWSER_CHANNEL", "msedge"),
                                 args=["--enable-gpu", "--ignore-gpu-blocklist", "--disable-gpu-watchdog"])
    page = browser.new_page(viewport={"width": 1376, "height": 850})
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text[:500]) if m.type == "error" else None)
    page.set_default_timeout(10000)
    start = time.monotonic()
    page.goto(url + "?flood=ship&watch=gate-E&seconds=450", wait_until="domcontentloaded")
    page.wait_for_selector("#waterOther", state="visible", timeout=150000)
    print("Startup including solve, seconds", round(time.monotonic() - start, 2))

    def picture(name):
        page.wait_for_timeout(450)
        data = page.screenshot(path=out / (name + ".jpg"), type="jpeg", quality=94)
        image = Image.open(io.BytesIO(data)).convert("RGB")
        # Clear central part of the passage, above the timeline.
        area = ImageStat.Stat(image.crop((515, 538, 862, 681)))
        r, g, b = area.mean
        # At 23:47 the No. 5 floor is dark during the circuit outage.
        # Check the full passage for a blank render, then the floor for teal water.
        assert sum(ImageStat.Stat(image.crop((85, 100, 1291, 645))).mean) > 32, "Black frame at " + name
        return (b + g) / 2 - r

    clock = page.locator("#waterTime")
    rate = page.locator("#waterRate")
    expect(rate).to_contain_text("WT E")
    stamp = clock.inner_text()
    expect(clock).to_have_text("23:47:30")
    wet = picture("forward")
    page.keyboard.press("j")
    dry = picture("aft")
    expect(clock).to_have_text(stamp)
    expect(rate).to_contain_text(" 0 cm")
    assert wet > dry + 10, (wet, dry)
    page.locator("#waterOther").click()
    assert abs(picture("return") - wet) < 5
    expect(clock).to_have_text(stamp)
    page.keyboard.press("i")
    expect(page.locator(".waterReview")).to_be_visible()
    page.locator(".waterBar select").select_option("G")
    page.get_by_role("button", name="Barriers", exact=True).click()
    picture("barriers")
    page.keyboard.press("Escape")
    slider = page.locator("#waterSeek")
    expect(slider).to_have_attribute("max", "9480")
    for seconds, ship_time in [(0, "23:40:00"), (1200, "00:00:00"), (9480, "02:18:00")]:
        slider.evaluate("""(el, seconds) => {
          el.value = seconds;
          el.dispatchEvent(new Event('input'));
        }""", seconds)
        expect(clock).to_have_text(ship_time)
    expect(page.locator("#waterEvents")).to_contain_text("Structural failure")
    page.locator("#waterEvents").click()
    page.get_by_role("button", name="Account · Water over the bridge").click()
    expect(clock).to_have_text("02:17:00")
    page.keyboard.press("b")
    page.get_by_role("button", name="Mail stair · first spill", exact=True).click()
    picture("mail-before")
    page.locator("#waterAudio").click()
    page.keyboard.press("Space")
    fps = page.evaluate("""async () => {
      const t = performance.now();
      for(let i=0;i<60;i++) await new Promise(requestAnimationFrame);
      return 60000/(performance.now()-t);
    }""")
    print("Mail stair animation frames/s", round(fps, 1))
    page.keyboard.press("Space")
    page.locator("#waterSeek").evaluate("""el => {
      el.value = Number(el.value)+15;
      el.dispatchEvent(new Event('input'));
    }""")
    picture("mail-crest")
    page.locator("#waterExit").click()
    expect(page.locator("#waterDock")).to_be_hidden()
    browser.close()
    assert not errors, errors
    print("Review captures in", out)
