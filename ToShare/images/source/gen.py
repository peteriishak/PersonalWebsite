#!/usr/bin/env python3
"""Builds the article graphics for the electronics homelab post.

    python3 ToShare/images/source/gen.py

Writes one HTML file per graphic next to this script, then renders each to
ToShare/images/<name>.png with headless Chromium (same approach as tools/og/build.mjs).
Style matches peterishak.dev: cream background, ink text, gold accent, Geist + Plex Mono.
"""
import pathlib
import shutil
import subprocess

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE.parent
FONTS = (HERE / "../../../assets/fonts").resolve()

INK, MUTED, SOFT, GOLD, GOLD_L, TRACE, CREAM, PANEL = (
    "#17171b", "#4b4842", "#767066", "#9a7a38", "#c6a664", "#8e877c", "#f4efe6", "#faf8f4")

CSS = f"""
@font-face {{ font-family: "Geist"; src: url("{(FONTS / 'geist.woff2').as_uri()}") format("woff2"); font-weight: 300 700; }}
@font-face {{ font-family: "Plex"; src: url("{(FONTS / 'plex-mono.woff2').as_uri()}") format("woff2"); }}
* {{ box-sizing: border-box; margin: 0; padding: 0; }}
html, body {{ overflow: hidden; }}
body {{ position: relative; background: {CREAM}; color: {INK}; font-family: "Geist", sans-serif;
  -webkit-font-smoothing: antialiased; text-rendering: geometricPrecision; }}
.mono {{ font-family: "Plex", monospace; letter-spacing: .14em; text-transform: uppercase; color: {SOFT}; }}
.gold {{ color: {GOLD}; }}
h1, h2 {{ font-weight: 400; letter-spacing: -.04em; line-height: 1.02; text-wrap: balance; }}
.dot {{ display: inline-block; width: .13em; height: .13em; margin-left: .05em; background: {GOLD}; }}
.panel {{ border: 2px solid rgba(23,23,27,.11); border-radius: 30px; background-color: {PANEL};
  background-image: radial-gradient(circle, rgba(23,23,27,.12) 1.6px, transparent 2px);
  background-size: 30px 30px; background-position: 15px 15px; }}
.brand {{ display: flex; align-items: center; gap: 14px; font-size: 24px; font-weight: 500; letter-spacing: -.02em; }}
.brand svg {{ width: 34px; height: 33px; }}
.url {{ font-family: "Plex", monospace; font-size: 20px; color: {MUTED}; }}
svg text {{ font-family: "Geist", sans-serif; }}
svg .m {{ font-family: "Plex", monospace; letter-spacing: .08em; }}
"""

PI_MARK = f"""<svg viewBox="0 0 42 40" fill="none"><path d="M2 4 H21 L28 11 V23 H12 V17 H22 V13.5 L18.5 10 H8 V36 H2 Z" fill="currentColor"/>
<rect x="34" y="15" width="6" height="21" fill="currentColor"/><rect x="34" y="4" width="6" height="6" fill="{GOLD}"/></svg>"""

FOOT = f"""<div style="position:absolute;left:{{l}}px;right:{{r}}px;bottom:{{b}}px;display:flex;justify-content:space-between;align-items:center">
<div class="brand">{PI_MARK}Peter Ishak</div><div class="url">peterishak.dev</div></div>"""


def foot(l=80, r=80, b=50):
    return ""  # no name or site branding on the article images


def page(w, h, body):
    return f"""<!doctype html><html><head><meta charset="utf-8"><style>{CSS}
html, body {{ width: {w}px; height: {h}px; }}</style></head><body>{body}</body></html>"""


# ------------------------------------------------------------------ line art pieces

def scope_art(tx, ty, s):
    """The oscilloscope drawing used on peterishak.dev/picks (viewBox 240x160)."""
    return f"""<g transform="translate({tx} {ty}) scale({s})" stroke-width="{1.6 / s * 1.6:.2f}">
<rect x="24" y="26" width="192" height="108" rx="8"/><path d="M40 134v6h20v-6M180 134v6h20v-6"/>
<rect x="36" y="38" width="104" height="70" rx="3" fill="{INK}" stroke="none"/>
<path d="M62 38v70M88 38v70M114 38v70M36 61h104M36 84h104" stroke="#f3eee4" stroke-width="1" opacity=".16"/>
<path d="M40 66q6 -22 12 0t12 0t12 0t12 0t12 0t12 0t12 0t12 0" stroke="{GOLD_L}"/>
<path d="M40 100h10v-8h12v8h12v-8h12v8h12v-8h12v8h12v-8h8" stroke="{TRACE}" stroke-width="1.3"/>
<rect x="152" y="34" width="10" height="6" rx="1.5"/><rect x="166" y="34" width="10" height="6" rx="1.5"/><rect x="180" y="34" width="10" height="6" rx="1.5"/><rect x="194" y="34" width="10" height="6" rx="1.5"/>
<circle cx="178" cy="64" r="13"/><path d="M178 64l5-9"/>
<circle cx="160" cy="96" r="6"/><path d="M160 96l-3-4"/><circle cx="178" cy="96" r="6"/><path d="M178 96l3-4"/><circle cx="196" cy="96" r="6"/><path d="M196 96v-5"/>
<circle cx="52" cy="121" r="6"/><circle cx="52" cy="121" r="2.2"/>
<circle cx="74" cy="121" r="6" stroke="{GOLD}"/><circle cx="74" cy="121" r="2.2" fill="{GOLD}" stroke="none"/>
<rect x="116" y="117" width="14" height="8" rx="1.5"/><rect x="154" y="117" width="14" height="8" rx="2"/><rect x="174" y="117" width="14" height="8" rx="2"/>
<circle cx="202" cy="121" r="5"/><circle cx="202" cy="121" r="1.8" fill="{GOLD}" stroke="none"/></g>"""


def supply_art(x, y, w=300, h=150):
    """Bench power supply with two readouts."""
    dw, dh = 104, 46
    return f"""<g>
<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="10"/>
<path d="M{x + 24} {y + h}v8h26v-8M{x + w - 50} {y + h}v8h26v-8"/>
<rect x="{x + 20}" y="{y + 20}" width="{dw}" height="{dh}" rx="4" fill="{INK}" stroke="none"/>
<rect x="{x + 140}" y="{y + 20}" width="{dw}" height="{dh}" rx="4" fill="{INK}" stroke="none"/>
<text class="m" x="{x + 20 + dw / 2}" y="{y + 52}" text-anchor="middle" fill="{GOLD_L}" stroke="none" font-size="24">12.00</text>
<text class="m" x="{x + 140 + dw / 2}" y="{y + 52}" text-anchor="middle" fill="{GOLD_L}" stroke="none" font-size="24">0.250</text>
<text class="m" x="{x + 130}" y="{y + 40}" fill="{TRACE}" stroke="none" font-size="11">V</text>
<text class="m" x="{x + 250}" y="{y + 40}" fill="{TRACE}" stroke="none" font-size="11">A</text>
<circle cx="{x + 52}" cy="{y + 104}" r="17"/><path d="M{x + 52} {y + 104}l7-12"/>
<circle cx="{x + 112}" cy="{y + 104}" r="17"/><path d="M{x + 112} {y + 104}l-8-11"/>
<circle cx="{x + 190}" cy="{y + 112}" r="9"/><circle cx="{x + 190}" cy="{y + 112}" r="3"/>
<circle cx="{x + 230}" cy="{y + 112}" r="9" stroke="{GOLD}"/><circle cx="{x + 230}" cy="{y + 112}" r="3" fill="{GOLD}" stroke="none"/>
<rect x="{x + 262}" y="{y + 100}" width="20" height="12" rx="2"/></g>"""


def pi_art(x, y, w=240, h=156):
    """Raspberry Pi style board: GPIO header, SoC with fan, ports on the right edge."""
    pins = "".join(f'<rect x="{x + 22 + i * 9.6:.1f}" y="{y + 10 + r * 9}" width="6" height="6" rx="1"/>'
                   for i in range(16) for r in range(2))
    return f"""<g>
<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="9"/>
<circle cx="{x + 10}" cy="{y + 10}" r="3.5"/><circle cx="{x + w - 10}" cy="{y + 10}" r="3.5"/><circle cx="{x + 10}" cy="{y + h - 10}" r="3.5"/>
{pins}
<rect x="{x + 34}" y="{y + 44}" width="80" height="80" rx="6"/>
<circle cx="{x + 74}" cy="{y + 84}" r="28"/><circle cx="{x + 74}" cy="{y + 84}" r="6" fill="{GOLD}" stroke="none"/>
<path d="M{x + 74} {y + 84}l18-14M{x + 74} {y + 84}l-18 14M{x + 74} {y + 84}l14 18M{x + 74} {y + 84}l-14-18" opacity=".55"/>
<rect x="{x + 130}" y="{y + 58}" width="34" height="26" rx="3"/><rect x="{x + 130}" y="{y + 94}" width="34" height="18" rx="3"/>
<rect x="{x + w - 36}" y="{y + 40}" width="44" height="30" rx="3"/><rect x="{x + w - 36}" y="{y + 80}" width="44" height="30" rx="3"/>
<rect x="{x + w - 30}" y="{y + 118}" width="38" height="28" rx="3"/>
<path d="M{x + 40} {y + h}v8M{x + 70} {y + h}v8M{x + 100} {y + h}v8" opacity=".6"/></g>"""


def breadboard_art(x, y, w=340, h=128, leds=True):
    holes = []
    for row in range(5):
        for col in range(int((w - 40) / 13)):
            holes.append(f'<circle cx="{x + 22 + col * 13}" cy="{y + 30 + row * 12}" r="1.6" fill="{TRACE}" stroke="none"/>')
    for row in range(3):
        for col in range(int((w - 40) / 13)):
            holes.append(f'<circle cx="{x + 22 + col * 13}" cy="{y + 98 + row * 11}" r="1.6" fill="{TRACE}" stroke="none"/>')
    led = ""
    if leds:
        for i, lx in enumerate((x + 120, x + 172, x + 224)):
            fill = GOLD if i != 1 else "none"
            led += f"""<path d="M{lx - 4} {y + 54}v34M{lx + 4} {y + 54}v40" stroke-width="1.5"/>
<path d="M{lx - 9} {y + 54}v-14a9 9 0 0 1 18 0v14z" fill="{fill}" {'stroke="' + GOLD + '"' if i != 1 else ''}/>"""
        led += f"""<path d="M{x + 60} {y + 66}h14M{x + 98} {y + 66}h14" stroke-width="1.5"/>
<rect x="{x + 74}" y="{y + 60}" width="24" height="12" rx="5"/>
<path d="M{x + 80} {y + 60}v12M{x + 90} {y + 60}v12" stroke="{GOLD}" stroke-width="1.5"/>"""
    return f"""<g><rect x="{x}" y="{y}" width="{w}" height="{h}" rx="7"/>
<path d="M{x + 12} {y + 88}h{w - 24}" opacity=".35"/>{''.join(holes)}{led}</g>"""


def meter_art(x, y, s=1.0, reading="2.50", unit="V DC"):
    return f"""<g transform="translate({x} {y}) scale({s})">
<rect x="0" y="0" width="230" height="380" rx="26"/>
<rect x="22" y="24" width="186" height="96" rx="8" fill="{INK}" stroke="none"/>
<text class="m" x="192" y="84" text-anchor="end" fill="{GOLD_L}" stroke="none" font-size="54">{reading}</text>
<text class="m" x="192" y="108" text-anchor="end" fill="{TRACE}" stroke="none" font-size="13">{unit}</text>
<circle cx="115" cy="222" r="62"/><circle cx="115" cy="222" r="40"/>
<path d="M115 222l26-26" stroke-width="5" stroke-linecap="round"/>
<path d="M115 152v-8M168 170l6-6M185 222h8M62 170l-6-6M45 222h-8M168 274l6 6M62 274l-6 6" />
<circle cx="64" cy="336" r="15"/><circle cx="64" cy="336" r="6" fill="{INK}" stroke="none"/>
<circle cx="166" cy="336" r="15" stroke="{GOLD}"/><circle cx="166" cy="336" r="6" fill="{GOLD}" stroke="none"/>
<text class="m" x="64" y="372" text-anchor="middle" fill="{SOFT}" stroke="none" font-size="11">COM</text>
<text class="m" x="166" y="372" text-anchor="middle" fill="{SOFT}" stroke="none" font-size="11">VΩ</text></g>"""


def laptop_art(x, y, s=1.0):
    return f"""<g transform="translate({x} {y}) scale({s})">
<rect x="20" y="0" width="200" height="128" rx="8"/><rect x="32" y="12" width="176" height="104" rx="3" fill="{INK}" stroke="none"/>
<path d="M44 34h40M52 48h70M52 62h54M44 76h20M52 90h80" stroke="{GOLD_L}" stroke-width="3"/>
<path d="M0 140h240l-12 14H12z"/></g>"""


def drawers_art(x, y, s=1.0):
    cells = ""
    for r in range(4):
        for c in range(4):
            cx, cy = 12 + c * 54, 12 + r * 40
            cells += f'<rect x="{cx}" y="{cy}" width="46" height="32" rx="3"/><path d="M{cx + 16} {cy + 22}h14"/>'
    labels = f'<rect x="12" y="12" width="46" height="32" rx="3" fill="{GOLD}" fill-opacity=".14" stroke="{GOLD}"/><path d="M28 34h14" stroke="{GOLD}"/>'
    return f"""<g transform="translate({x} {y}) scale({s})"><rect x="0" y="0" width="234" height="184" rx="8"/>{cells}{labels}</g>"""


# ------------------------------------------------------------------ 00 cover (5:2 for X articles)

def cover():
    W, H = 2000, 800
    art = f"""<svg viewBox="0 0 820 560" width="820" height="560" fill="none" stroke="{MUTED}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
<path d="M30 20v530M790 20v530M20 276h780M20 500h780" />
{scope_art(56, 66, 1.32)}
{supply_art(440, 110)}
{pi_art(66, 320)}
{breadboard_art(400, 352, 360, 140)}
<path d="M{440 + 190} {110 + 112}c0 70 -40 80 -40 140M{440 + 230} {110 + 112}c0 70 40 70 40 132" stroke="{GOLD}" stroke-width="2.2"/>
<path d="M130 330c10 -40 160 -40 200 10s70 30 92 40" stroke="{GOLD}" stroke-width="2.2"/>
<path d="M160 330c0 -24 130 -30 170 10" stroke="{TRACE}" stroke-width="2"/>
</svg>"""
    body = f"""
<div style="position:absolute;left:110px;top:90px;width:900px;bottom:90px;display:flex;flex-direction:column">
  <div class="mono" style="font-size:22px">Guide <span class="gold">·</span> Electronics</div>
  <div style="margin:auto 0">
    <h1 style="font-size:116px">Build your own electronics homelab<span class="dot"></span></h1>
    <p style="margin-top:34px;font-size:34px;line-height:1.4;color:{MUTED};letter-spacing:-.01em;max-width:820px">The tools, boards and first projects I'd start with, and what can wait.</p>
  </div>
</div>
<div class="panel" style="position:absolute;right:70px;top:70px;bottom:70px;width:900px;display:grid;place-items:center">{art}</div>"""
    return W, H, body


# ------------------------------------------------------------------ 01 workspace zones

def zones():
    W, H = 1600, 940
    z = [
        ("01", "Development", "Laptop, dev boards, cables.<br>Write code, design circuits.", laptop_art(0, 0, 1.0), 240),
        ("02", "Prototyping", "Breadboards, jumpers, parts.<br>Ideas become circuits.", f'<g transform="translate(0 6) scale(.72)">{breadboard_art(0, 0, 330, 140)}</g>', 240),
        ("03", "Measurement", "Multimeter, scope, supply.<br>See what's really happening.", f'{scope_art(-14, -18, .82)}<g transform="translate(196 0) scale(.36)">{meter_art(0, 0)}</g>', 280),
        ("04", "Storage", "Labeled drawers for parts,<br>cables, adapters, screws.", drawers_art(0, 0, .82), 200),
    ]
    cells = ""
    pos = [(120, 240), (120, 565), (805, 240), (805, 565)]
    for (num, title, text, art, aw), (x, y) in zip(z, pos):
        cells += f"""<div style="position:absolute;left:{x}px;top:{y}px;width:675px;height:300px;border:2px dashed rgba(154,122,56,.55);border-radius:22px;background:rgba(250,248,244,.92);padding:34px 36px">
  <div style="margin-top:6px;font-size:44px;letter-spacing:-.03em">{title}</div>
  <div style="margin-top:14px;font-size:23px;line-height:1.45;color:{MUTED}">{text}</div>
  <svg style="position:absolute;right:30px;bottom:34px" width="{aw}" height="170" viewBox="-6 -6 {aw + 12} 176" fill="none" stroke="{MUTED}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">{art}</svg>
</div>"""
    body = f"""
<div style="position:absolute;left:80px;top:60px" class="mono"><span style="font-size:20px">The workspace</span></div>
<h2 style="position:absolute;left:80px;top:100px;font-size:64px">One desk, four zones<span class="dot"></span></h2>
<div class="panel" style="position:absolute;left:80px;right:80px;top:205px;bottom:50px"></div>
{cells}
{foot(80, 80, 44)}"""
    return W, H, body


# ------------------------------------------------------------------ 02 multimeter vs scope

def square_path(x0, x1, y_lo, y_hi, period, duty, start_high=True):
    d, x, first = f"M{x0} {y_hi if start_high else y_lo}", x0, True
    while x < x1:
        hi_end = min(x + period * duty, x1)
        d += f"H{hi_end:.1f}"
        if hi_end >= x1:
            break
        d += f"V{y_lo}"
        lo_end = min(x + period, x1)
        d += f"H{lo_end:.1f}"
        if lo_end >= x1:
            break
        d += f"V{y_hi}"
        x += period
    return d


def meter_vs_scope():
    W, H = 1600, 900
    sx, sy, sw, sh = 0, 0, 690, 420
    grid = "".join(f'<path d="M{sx + i * sw / 10} {sy}v{sh}"/>' for i in range(1, 10))
    grid += "".join(f'<path d="M{sx} {sy + i * sh / 8}h{sw}"/>' for i in range(1, 8))
    y5, y0 = sy + sh / 8 * 1.5, sy + sh / 8 * 6.5
    ymid = (y5 + y0) / 2
    wave = square_path(sx + 20, sx + 20 + 4 * 160, y0, y5, 160, 0.5)
    scope = f"""<svg width="{sw + 250}" height="{sh + 40}" viewBox="-80 -20 {sw + 250} {sh + 40}" fill="none" stroke-linecap="round" stroke-linejoin="round">
<rect x="{sx}" y="{sy}" width="{sw}" height="{sh}" rx="10" fill="{INK}"/>
<g stroke="#f3eee4" stroke-width="1" opacity=".13">{grid}</g>
<path d="{wave}" stroke="{GOLD_L}" stroke-width="4"/>
<path d="M{sx + 10} {ymid}H{sx + sw - 10}" stroke="#f3eee4" stroke-width="2" stroke-dasharray="10 10" opacity=".55"/>
<text class="m" x="-14" y="{y5 + 7}" text-anchor="end" fill="{MUTED}" font-size="20">5 V</text>
<text class="m" x="-14" y="{y0 + 7}" text-anchor="end" fill="{MUTED}" font-size="20">0 V</text>
<text class="m" x="{sx + sw + 16}" y="{ymid + 7}" fill="{GOLD}" font-size="20">avg</text><text class="m" x="{sx + sw + 16}" y="{ymid + 33}" fill="{GOLD}" font-size="20">2.5 V</text>
<text class="m" x="{sx + 24}" y="{sy + 34}" fill="{TRACE}" font-size="16">CH1  2 V/div   500 µs/div</text>
</svg>"""
    meter = f"""<svg width="300" height="480" viewBox="-6 -6 242 392" fill="none" stroke="{MUTED}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">{meter_art(0, 0)}</svg>"""
    body = f"""
<div class="mono" style="position:absolute;left:80px;top:62px;font-size:20px">Same pin <span class="gold">·</span> two answers</div>
<h2 style="position:absolute;left:80px;top:104px;font-size:56px;white-space:nowrap;text-wrap:nowrap">The meter averages. The scope shows what's happening<span class="dot"></span></h2>
<div class="panel" style="position:absolute;left:80px;top:220px;width:400px;height:560px;display:grid;place-items:center">{meter}</div>
<div class="panel" style="position:absolute;left:510px;top:220px;right:80px;height:560px;display:grid;place-items:center">{scope}</div>
<div style="position:absolute;left:80px;top:800px;width:400px;font-size:22px;color:{MUTED};line-height:1.4"><b style="color:{INK};font-weight:500">Multimeter:</b> 2.50 V. Looks fine.</div>
<div style="position:absolute;left:510px;top:800px;right:80px;font-size:22px;color:{MUTED};line-height:1.4"><b style="color:{INK};font-weight:500">Scope:</b> the pin is never at 2.5 V. It flips between 0 and 5 V, about 490 times a second.</div>
<div class="mono" style="position:absolute;right:80px;top:68px;font-size:16px">Arduino Uno · analogWrite(9, 128)</div>"""
    return W, H, body


# ------------------------------------------------------------------ 03 PWM duty cycle chart

def pwm():
    W, H = 1600, 950
    rows = [(0.25, 64, "1.25"), (0.50, 128, "2.50"), (0.75, 191, "3.75")]
    x0, period = 230, 236
    x1 = x0 + 4 * period
    svg = ""
    for i, (duty, val, avg) in enumerate(rows):
        top = 40 + i * 215
        y5, y0 = top + 30, top + 150
        yavg = y0 - (y0 - y5) * duty
        wave = square_path(x0, x1, y0, y5, period, duty)
        svg += f"""
<text x="0" y="{top + 92}" font-size="64" fill="{INK}" letter-spacing="-2">{int(duty * 100)}%</text>
<text class="m" x="2" y="{top + 128}" font-size="17" fill="{SOFT}">analogWrite({val})</text>
<path d="M{x0 - 10} {y0}H{x1 + 10}" stroke="{INK}" stroke-opacity=".18" stroke-width="2"/>
<path d="M{x0 - 10} {y5}H{x1 + 10}" stroke="{INK}" stroke-opacity=".10" stroke-width="2" stroke-dasharray="3 8"/>
<text class="m" x="{x0 - 22}" y="{y5 + 6}" text-anchor="end" font-size="16" fill="{SOFT}">5 V</text>
<text class="m" x="{x0 - 22}" y="{y0 + 6}" text-anchor="end" font-size="16" fill="{SOFT}">0 V</text>
<path d="{wave}" stroke="{INK}" stroke-width="3.2"/>
<path d="M{x0} {yavg}H{x1}" stroke="{GOLD}" stroke-width="3" stroke-dasharray="12 9"/>
<text class="m" x="{x1 + 34}" y="{yavg + 7}" font-size="22" fill="{GOLD}">≈ {avg} V</text>
<text class="m" x="{x1 + 34}" y="{yavg + 33}" font-size="14" fill="{SOFT}">average</text>"""
    body = f"""
<div class="mono" style="position:absolute;left:80px;top:62px;font-size:20px">Project 4 <span class="gold">·</span> PWM on a scope</div>
<h2 style="position:absolute;left:80px;top:100px;font-size:60px">Duty cycle sets the average voltage<span class="dot"></span></h2>
<div class="panel" style="position:absolute;left:80px;right:80px;top:210px;bottom:82px"></div>
<svg style="position:absolute;left:130px;top:220px" width="1400" height="660" viewBox="0 0 1400 660" fill="none" stroke-linecap="round" stroke-linejoin="round">{svg}</svg>
<div style="position:absolute;left:80px;bottom:36px;font-size:20px;color:{MUTED}">5 V Arduino Uno, pin 9 (≈490 Hz, one period ≈ 2 ms). Average = 5 V × duty cycle.</div>
{foot(80, 80, 34)}"""
    return W, H, body


# ------------------------------------------------------------------ 04 temperature system flow

def flow():
    W, H = 1800, 760
    nodes = [
        ("Temp sensor", "measures the room", f'<rect x="30" y="20" width="60" height="44" rx="5"/><circle cx="60" cy="42" r="12" stroke="{GOLD}"/><path d="M42 64v18M54 64v18M66 64v18M78 64v18"/>'),
        ("Arduino Uno", "reads + sends", f'<rect x="4" y="14" width="112" height="72" rx="6"/><rect x="40" y="38" width="44" height="22" rx="2"/><path d="M14 22h60M14 78h44" stroke-dasharray="2 5"/><rect x="0" y="30" width="18" height="16" rx="2" fill="{GOLD}" fill-opacity=".2" stroke="{GOLD}"/>'),
        ("Raspberry Pi 5", "stores the readings", f'<rect x="4" y="12" width="112" height="76" rx="6"/><circle cx="44" cy="52" r="18"/><circle cx="44" cy="52" r="4" fill="{GOLD}" stroke="none"/><path d="M14 20h70" stroke-dasharray="2 4"/><rect x="88" y="34" width="28" height="18" rx="2"/><rect x="88" y="58" width="28" height="18" rx="2"/>'),
        ("Dashboard", "history in a browser", f'<rect x="4" y="12" width="112" height="76" rx="6"/><path d="M4 28h112"/><path d="M18 74l18-16 16 8 22-24 18 10 12-10" stroke="{GOLD}" stroke-width="2.6"/>'),
    ]
    links = ["I2C", "USB serial", "local network"]
    nx = [80, 500, 920, 1340]
    html = ""
    for (t, sub, icon), x in zip(nodes, nx):
        html += f"""<div class="panel" style="position:absolute;left:{x}px;top:230px;width:350px;height:300px;padding:34px">
<svg width="120" height="100" viewBox="0 0 120 100" fill="none" stroke="{MUTED}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">{icon}</svg>
<div style="margin-top:26px;font-size:38px;letter-spacing:-.03em">{t}</div>
<div class="mono" style="margin-top:10px;font-size:17px">{sub}</div></div>"""
    arrows = ""
    for i, lab in enumerate(links):
        ax = nx[i] + 350
        arrows += f"""<path d="M{ax + 10} 380H{ax + 58}" stroke="{GOLD}" stroke-width="3"/><path d="M{ax + 50} 371l9 9-9 9" stroke="{GOLD}" stroke-width="3"/>"""
    labels = "".join(f'<div class="mono gold" style="position:absolute;left:{nx[i] + 350 + 35 - 140}px;width:280px;text-align:center;top:196px;font-size:16px">{lab}</div>' for i, lab in enumerate(links))
    probe = f"""<path d="M462 386V650H500" stroke="{MUTED}" stroke-width="2.4" stroke-dasharray="8 8"/>
<circle cx="462" cy="380" r="8" fill="{GOLD}"/>"""
    body = f"""
<div class="mono" style="position:absolute;left:80px;top:62px;font-size:20px">How it fits together</div>
<h2 style="position:absolute;left:80px;top:100px;font-size:60px">A temperature monitor, end to end<span class="dot"></span></h2>
{html}{labels}
<svg style="position:absolute;left:0;top:0" width="{W}" height="{H}" fill="none" stroke-linecap="round" stroke-linejoin="round">{arrows}{probe}</svg>
<div style="position:absolute;left:510px;top:600px;display:flex;align-items:center;gap:24px">
  <svg width="150" height="100" viewBox="20 20 200 125" fill="none" stroke="{MUTED}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">{scope_art(0, 0, 1)}</svg>
  <div><div style="font-size:28px;letter-spacing:-.02em">Scope or logic analyzer on the bus</div>
  <div style="margin-top:6px;font-size:21px;color:{MUTED}">for when the numbers look wrong: wiring, timing or code?</div></div>
</div>
{foot(80, 80, 40)}"""
    return W, H, body


# ------------------------------------------------------------------ 05 three-stage roadmap

def roadmap():
    W, H = 1600, 930
    stages = [
        ("Stage 1", "Get started", ["Raspberry Pi or Arduino", "Breadboard + jumper wires", "Basic sensor kit", "Multimeter"], "Learn how circuits and microcontrollers behave."),
        ("Stage 2", "Measure properly", ["Bench power supply", "Digital oscilloscope", "Proper part storage", "More sensors and boards"], "See signals and power instead of guessing."),
        ("Stage 3", "Expand", ["Logic analyzer", "Soldering station", "Your own PCBs", "Other microcontrollers"], "Take on bigger, more ambitious builds."),
    ]
    cols = ""
    for i, (s, t, items, out) in enumerate(stages):
        x = 80 + i * 490
        top = 390 - i * 70
        li = "".join(f'<div style="display:flex;gap:14px;align-items:baseline;margin-top:14px"><span style="width:9px;height:9px;flex:none;background:{GOLD if j == 0 else "transparent"};border:2px solid {GOLD};transform:translateY(-3px)"></span>{it}</div>' for j, it in enumerate(items))
        cols += f"""<div class="panel" style="position:absolute;left:{x}px;top:{top}px;width:460px;bottom:60px;padding:36px 36px">
<div style="font-size:46px;letter-spacing:-.035em">{t}</div>
<div style="margin-top:18px;font-size:24px;color:{INK}">{li}</div>
<div style="position:absolute;left:36px;right:36px;bottom:34px;font-size:20px;line-height:1.4;color:{MUTED};border-top:2px solid rgba(23,23,27,.1);padding-top:18px">{out}</div></div>"""
    steps = f'<path d="M80 {372}H540V302H1030V232H1520" stroke="{GOLD}" stroke-width="3" fill="none"/>'
    body = f"""
<div class="mono" style="position:absolute;left:80px;top:62px;font-size:20px">How I'd start</div>
<h2 style="position:absolute;left:80px;top:100px;font-size:60px">Build it in three stages<span class="dot"></span></h2>
<div style="position:absolute;right:80px;top:120px;font-size:22px;color:{MUTED};text-align:right">Upgrade when a project<br>actually needs it.</div>
<svg style="position:absolute;left:0;top:0" width="{W}" height="{H}">{steps}</svg>
{cols}
{foot(80, 80, 44)}"""
    return W, H, body


GRAPHICS = {
    "00-cover": cover,
    "01-workspace-zones": zones,
    "02-multimeter-vs-scope": meter_vs_scope,
    "03-pwm-duty-cycle": pwm,
    "04-temperature-monitor-flow": flow,
    "05-three-stage-roadmap": roadmap,
}


def find_chrome():
    for name in ("chromium-browser", "chromium", "google-chrome", "google-chrome-stable"):
        p = shutil.which(name)
        if p:
            return p
    raise SystemExit("No Chromium found")


def main():
    chrome = find_chrome()
    for name, fn in GRAPHICS.items():
        w, h, body = fn()
        src = HERE / f"{name}.html"
        src.write_text(page(w, h, body), encoding="utf-8")
        out = OUT / f"{name}.png"
        subprocess.run([chrome, "--headless", "--no-sandbox", "--hide-scrollbars", "--allow-file-access-from-files",
                        "--force-device-scale-factor=1", f"--window-size={w},{h}", "--virtual-time-budget=4000",
                        f"--screenshot={out}", src.as_uri()], check=True, capture_output=True, timeout=90)
        print(f"{out.name}  {w}x{h}")


if __name__ == "__main__":
    main()
