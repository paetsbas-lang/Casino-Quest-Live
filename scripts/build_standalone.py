#!/usr/bin/env python3
"""Assemble standalone.html : l'app complète en un seul fichier, sans serveur."""

import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")


def read(*parts):
    with open(os.path.join(ROOT, *parts), encoding="utf-8") as f:
        return f.read()


html = read("templates", "index.html")
css = read("static", "css", "style.css")
i18n = read("static", "js", "i18n.js")
sfx = read("static", "js", "sfx.js")
brain = read("static", "js", "jemo_brain.js")
jemo = read("static", "js", "jemo.js")
engine = read("static", "js", "engine.js")
app_js = read("static", "js", "app.js")

html = html.replace(
    '<link rel="stylesheet" href="{{ url_for(\'static\', filename=\'css/style.css\') }}">',
    f"<style>\n{css}\n</style>",
)
html = re.sub(r'<link rel="manifest"[^>]*>\n?', "", html)
html = re.sub(r'<link rel="apple-touch-icon"[^>]*>\n?', "", html)
html = re.sub(r'<link rel="icon"[^>]*>\n?', "", html)

scripts = (
    f"<script>\n{i18n}\n</script>\n"
    f"<script>\n{sfx}\n</script>\n"
    f"<script>\n{brain}\n</script>\n"
    f"<script>\n{jemo}\n</script>\n"
    f"<script>\n{engine}\n</script>\n"
    f"<script>\n{app_js}\n</script>"
)
html = re.sub(r'<script src="\{\{ url_for\(\'static\', filename=\'js/[^"]*\'\) \}\}"></script>\n?', "", html)
# lambda obligatoire : le JS contient des séquences \u que re.sub interpréterait sinon
html = re.sub(r'<script>\n?\s*if \("serviceWorker" in navigator\).*?</script>', lambda m: scripts, html, flags=re.DOTALL)
html = html.replace("<title>Casino Quest Live</title>", "<title>Casino Quest Live — Solo</title>")

out = os.path.join(ROOT, "standalone.html")
with open(out, "w", encoding="utf-8") as f:
    f.write(html)
print(f"OK {out} ({os.path.getsize(out)} octets)")
