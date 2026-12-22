#!/usr/bin/env python3
"""Build do Nalia.
1) Carimba sw.js com uma versão derivada do conteúdo dos arquivos (muda o cache quando algo muda).
2) Gera dist/nalia-arquivo-unico.html: o app inteiro (CSS + JS + ícone) em um único arquivo.
Uso: python3 scripts/build.py
"""
import base64, hashlib, pathlib, re
root = pathlib.Path(__file__).resolve().parent.parent
assets = ['index.html', 'manifest.webmanifest', 'css/app.css', 'js/core.js', 'js/ui.js', 'js/forms.js',
          'js/views-a.js', 'js/views-b.js', 'js/app.js'] + sorted(str(p.relative_to(root)) for p in (root / 'icons').glob('*'))
h = hashlib.sha1()
for a in assets: h.update((root / a).read_bytes())
build = h.hexdigest()[:10]
sw = root / 'sw.js'; t = sw.read_text(encoding='utf-8')
sw.write_text(re.sub(r"const BUILD = '[^']*';", "const BUILD = '%s';" % build, t), encoding='utf-8')
print('sw.js carimbado com versão', build)

html = (root / 'index.html').read_text(encoding='utf-8')
icon = 'data:image/png;base64,' + base64.b64encode((root / 'icons/apple-touch-icon.png').read_bytes()).decode()
fav = 'data:image/png;base64,' + base64.b64encode((root / 'icons/favicon-32.png').read_bytes()).decode()
html = re.sub(r'\s*<link rel="manifest"[^>]*>', '', html)
html = re.sub(r'<link rel="icon" href="icons/icon.svg"[^>]*>', '', html)
html = html.replace('href="icons/favicon-32.png"', 'href="%s"' % fav).replace('href="icons/apple-touch-icon.png"', 'href="%s"' % icon)
css = (root / 'css/app.css').read_text(encoding='utf-8')
html = html.replace('<link rel="stylesheet" href="css/app.css">', '<style>\n%s\n</style>' % css)
def inline(m):
    js = (root / m.group(1)).read_text(encoding='utf-8').replace('</script', '<\\/script')
    return '<script>\n%s\n</script>' % js
html = re.sub(r'<script src="([^"]+)"></script>', inline, html)
out = root / 'dist'; out.mkdir(exist_ok=True)
(out / 'nalia-arquivo-unico.html').write_text(html, encoding='utf-8')
print('dist/nalia-arquivo-unico.html', round(len(html.encode()) / 1024), 'KB')
