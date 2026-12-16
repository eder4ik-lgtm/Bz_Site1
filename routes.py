"""Run after editing index.html to refresh the GitHub Pages entry points."""
from pathlib import Path
import re

shell = Path('index.html').read_text()
shell = re.sub(r'(src|href)="(?!data:|#)', r'\1="../', shell)
# Normalize the URL after the parser has resolved static assets and before
# deferred scripts construct relative links, audio URLs and local SVG references.
shell = shell.replace('</body>', r"""  <script>
    history.replaceState(history.state, '', location.pathname.replace(/\/(index\.html)?$/, '') + location.search + location.hash);
  </script>
</body>""")
for route in re.findall("route:'([a-z-]+)'", Path('stories.js').read_text()):
    Path(route).mkdir(exist_ok=True)
    Path(route, 'index.html').write_text(shell)
