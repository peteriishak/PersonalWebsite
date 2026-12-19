#!/usr/bin/env python3
"""Builds the copy-paste kit for the X article from x-article.md.

    python3 ToShare/build_preview.py

Writes:
  preview.html        one card per step, each with a Copy button (copies formatted text:
                      headings, bold, lists and links) and the image to insert after it
  upload-in-order/    the article's images, numbered in the order you insert them

x-article.md format: "TITLE:" and "COVER:" lines first, then sections that start with "## ",
and "IMAGE: path" on its own line (always at the end of a section).
"""
import html
import pathlib
import re
import shutil

HERE = pathlib.Path(__file__).resolve().parent
UPLOAD = HERE / "upload-in-order"
src = (HERE / "x-article.md").read_text(encoding="utf-8")


def inline(t):
    t = html.escape(t, quote=False)
    t = re.sub(r"\[([^\]]+)\]\(([^)]+)\)", r'<a href="\2">\1</a>', t)
    t = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", t)
    t = re.sub(r"(?<!\*)\*([^*]+)\*(?!\*)", r"<em>\1</em>", t)
    return t


def render(lines):
    out, para, lst = [], [], None

    def flush():
        nonlocal para, lst
        if para:
            out.append("<p>" + " ".join(inline(p) for p in para) + "</p>")
            para = []
        if lst:
            out.append(f"<{lst[0]}>" + "".join(f"<li>{inline(i)}</li>" for i in lst[1]) + f"</{lst[0]}>")
            lst = None

    for s in (l.strip() for l in lines):
        m_ul, m_ol = re.match(r"- (.*)", s), re.match(r"\d+\. (.*)", s)
        if not s:
            flush()
        elif s.startswith("## "):
            flush()
            out.append(f"<h2>{inline(s[3:])}</h2>")
        elif m_ul or m_ol:
            tag = "ul" if m_ul else "ol"
            if para or (lst and lst[0] != tag):
                flush()
            lst = lst or (tag, [])
            lst[1].append((m_ul or m_ol).group(1))
        else:
            if lst:
                flush()
            para.append(s)
    flush()
    return "".join(out)


# ---- parse
title = re.search(r"^TITLE: (.+)$", src, re.M).group(1).strip()
cover = re.search(r"^COVER: (.+)$", src, re.M).group(1).strip()
body = re.sub(r"^(TITLE|COVER): .+\n", "", src, flags=re.M)
sections = re.split(r"(?m)^(?=## )", body)

steps = []  # (text_lines, image_or_None)
for sec in sections:
    if not sec.strip():
        continue
    img = None
    lines = []
    for line in sec.splitlines():
        m = re.match(r"IMAGE: (.+)$", line.strip())
        if m:
            img = m.group(1).strip()
        else:
            lines.append(line)
    steps.append((lines, img))

# ---- numbered upload folder
if UPLOAD.exists():
    shutil.rmtree(UPLOAD)
UPLOAD.mkdir()
n = 0


def stage(path):
    global n
    n += 1
    p = HERE / path
    name = re.sub(r"^\d+-", "", p.stem).replace("photo-", "")
    dest = UPLOAD / f"{n:02d}-{name}{p.suffix}"
    shutil.copy2(p, dest)
    return dest.relative_to(HERE).as_posix()


cards = []
cover_up = stage(cover)
cards.append(f"""<section class="card"><div class="step">Step 1 <span>· title and cover</span></div>
<div class="row"><div class="copy" id="c0"><p class="title">{html.escape(title)}</p></div><button data-for="c0">Copy</button></div>
<p class="hint">Paste into the <b>Title</b> field. Upload this as the <b>header image</b>:</p>
<figure><img src="{cover_up}"><figcaption>{cover_up}</figcaption></figure></section>""")

for i, (lines, img) in enumerate(steps, start=1):
    fig = ""
    if img:
        up = stage(img)
        fig = f"""<p class="hint">Then insert this image (media button):</p>
<figure><img src="{up}"><figcaption>{up}</figcaption></figure>"""
    label = "intro" if i == 1 else re.sub(r"^## ", "", next(l for l in lines if l.startswith("## ")))
    cards.append(f"""<section class="card"><div class="step">Step {i + 1} <span>· {html.escape(label)}</span></div>
<div class="row"><div class="copy" id="c{i}">{render(lines)}</div><button data-for="c{i}">Copy</button></div>{fig}</section>""")

words = len(re.findall(r"\w+", re.sub(r"\(https?://[^)]+\)|IMAGE: .+|COVER: .+", "", src)))

page = f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><title>X article: copy-paste kit</title>
<style>
body{{margin:0;background:#f4efe6;color:#17171b;font:17px/1.6 ui-sans-serif,system-ui,sans-serif}}
main{{max-width:760px;margin:32px auto;padding:0 20px 80px}}
.intro{{background:#17171b;color:#f4efe6;border-radius:14px;padding:18px 22px;font-size:15px}}
.intro b{{color:#c6a664}} .intro ol{{margin:8px 0 0;padding-left:20px}}
.card{{background:#faf8f4;border:1px solid #e2dacb;border-radius:14px;padding:18px 22px;margin-top:18px}}
.step{{font:600 13px/1 ui-monospace,monospace;letter-spacing:.08em;text-transform:uppercase;color:#9a7a38}}
.step span{{color:#767066;font-weight:400}}
.row{{display:flex;gap:16px;align-items:flex-start;margin-top:10px}}
.copy{{flex:1;min-width:0}} .copy h2{{font-size:24px;margin:0 0 6px}} .copy p{{margin:0 0 12px}}
.copy .title{{font-size:26px;font-weight:700;line-height:1.2}}
a{{color:#7a5f25}}
button{{flex:none;font:600 14px ui-sans-serif,system-ui;background:#17171b;color:#f4efe6;border:0;border-radius:9px;padding:10px 16px;cursor:pointer}}
button.ok{{background:#9a7a38}}
.hint{{margin:14px 0 6px;font-size:14px;color:#4b4842}}
figure{{margin:0}} img{{width:100%;max-height:320px;object-fit:contain;background:#efe8db;border-radius:10px;display:block}}
figcaption{{font:12px ui-monospace,monospace;color:#767066;margin-top:6px}}
</style></head><body><main>
<div class="intro"><b>{len(cards)} steps · about {words} words · {n} images</b>
<ol><li>Open a new article on X.</li>
<li>Go down the steps: press <b>Copy</b>, paste into the editor, then insert the image shown under it.</li>
<li>Images are in <b>upload-in-order/</b>, numbered in the order you insert them.</li></ol></div>
{''.join(cards)}
</main>
<script>
document.querySelectorAll("button[data-for]").forEach(b => b.addEventListener("click", () => {{
  const el = document.getElementById(b.dataset.for);
  const r = document.createRange(); r.selectNodeContents(el);
  const s = getSelection(); s.removeAllRanges(); s.addRange(r);
  document.execCommand("copy"); s.removeAllRanges();
  b.textContent = "Copied"; b.classList.add("ok");
  setTimeout(() => {{ b.textContent = "Copy"; b.classList.remove("ok"); }}, 1500);
}}));
</script></body></html>"""
(HERE / "preview.html").write_text(page, encoding="utf-8")
print(f"preview.html: {len(cards)} steps, ~{words} words, {n} images in upload-in-order/")
