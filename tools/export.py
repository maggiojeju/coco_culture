"""슬라이드 원본 폴더를 웹앱용으로 바꿉니다.
사용법: python3 tools/export.py <slide-source 폴더>
만드는 것: slides/deck.json(학생도 받음), slides/notes.json(강사 화면만 받음), assets/"""
import json, os, re, shutil, sys, html
src = sys.argv[1]
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
deck = json.load(open(f"{src}/project/deck.json"))
css = open(f"{src}/project/deck.css").read()
urls = json.load(open(f"{src}/urls.json"))
name = {}
for f, u in urls.items():
    # 국기 파일 이름은 정답(나라 코드)이 드러나지 않게 바꿉니다.
    name[u] = ("flag-" + u.split("/")[-1][:8] + ".png") if f.startswith("f-") else f
used, slides, notes = set(), [], {}
starts = {v["start"]: v["description"] for v in deck["sections"].values()}
def asset(m):
    n = name[m.group(0)]; used.add(m.group(0)); return "assets/" + n
for i in deck["order"]:
    t = open(f"{src}/project/slides/{i}.html").read()
    note = re.search(r"<aside>(.*?)</aside>", t, re.S)
    notes[i] = html.unescape(note[1]) if note else ""
    t = re.sub(r"\s*<aside>.*?</aside>", "", t, flags=re.S)
    def video(m):
        g = lambda a: re.search(a + r'="([^"]*)"', m.group(0))[1]
        return f'<video controls playsinline preload="none" poster="{g("src")}" src="{g("data-video")}" style="{g("style")}"></video>'
    t = re.sub(r"<img[^>]*data-video=[^>]*>", video, t)
    t = re.sub(r"/_blob/[0-9a-f]{32}", asset, t)
    h = re.search(r"<h[12][^>]*>(.*?)</h[12]>", t, re.S)
    title = html.unescape(re.sub("<[^>]+>", "", re.sub("<br>", " ", h[1]))) if h else "표지"
    s = {"id": i, "title": title, "frags": len(re.findall(r'class="[^"]*\bfragment\b', t)), "body": t.strip()}
    if i in starts: s["sec"] = starts[i]
    slides.append(s)
os.makedirs(f"{root}/assets", exist_ok=True); os.makedirs(f"{root}/slides", exist_ok=True)
for f, u in urls.items():
    if u in used: shutil.copyfile(f"{src}/assets/{f}", f"{root}/assets/{name[u]}")
json.dump({"css": css, "slides": slides}, open(f"{root}/slides/deck.json", "w"), ensure_ascii=False, indent=0)
json.dump(notes, open(f"{root}/slides/notes.json", "w"), ensure_ascii=False, indent=0)
print(len(slides), "장,", len(used), "개 파일")
