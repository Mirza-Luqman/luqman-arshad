"""Stage only public site files; never upload the repository or test dependencies."""
from pathlib import Path
import shutil
root = Path(__file__).resolve().parents[1]
out = root / '_site'
if out.exists(): shutil.rmtree(out)
out.mkdir()
for name in ('index.html', '404.html', 'styles.css', 'script.js', 'robots.txt', 'sitemap.xml', '.nojekyll'):
    shutil.copy2(root / name, out / name)
shutil.copytree(root / 'assets', out / 'assets')
print(f'Staged {sum(p.is_file() for p in out.rglob("*"))} public files in _site/')
