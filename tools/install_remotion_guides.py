"""Install pinned upstream Markdown only, project-local and without running upstream code."""
import hashlib
import io
import tarfile
import tempfile
import urllib.request
from pathlib import Path

REV = '5aa7ec5dea3e3f8dcb97345393b05a4f43648e1a'
SHA256 = '24b67fc8f7fbbac15d01d04fe88e4b0d212adcbe8df2ff81f1f861f337b1ae5e'
ROOT = Path(__file__).resolve().parents[1] / '.agents' / 'skills'


def install():
    with urllib.request.urlopen('https://codeload.github.com/remotion-dev/skills/tar.gz/' + REV, timeout=45) as response:
        archive = response.read(2_000_000)
    if hashlib.sha256(archive).hexdigest() != SHA256:
        raise ValueError('Unexpected Remotion skills archive. No changes made.')
    with tarfile.open(fileobj=io.BytesIO(archive), mode='r:gz') as src:
        for name in ('remotion-markup', 'remotion-captions'):
            dest = ROOT / name
            prefix = f'skills-{REV}/skills/{name}/'
            docs = {m.name[len(prefix):]: src.extractfile(m).read() for m in src
                    if m.isfile() and m.name.startswith(prefix) and m.name.endswith('.md')}
            if 'SKILL.md' not in docs:
                raise ValueError('Missing ' + name)
            if dest.exists() or dest.is_symlink():
                if dest.is_symlink() or any(not (dest / k).is_file() or (dest / k).read_bytes() != v for k,v in docs.items()):
                    raise FileExistsError(f'Preserving local changes in {dest}')
                print(name, 'is current')
                continue
            with tempfile.TemporaryDirectory(dir=ROOT) as tmp:
                folder = Path(tmp) / name
                for rel, data in docs.items():
                    target = folder / rel
                    if not target.resolve().is_relative_to(folder.resolve()):
                        raise ValueError('Invalid path in guide archive')
                    target.parent.mkdir(parents=True, exist_ok=True)
                    target.write_bytes(data)
                folder.rename(dest)
            print(name, len(docs), 'Markdown files installed at', dest)


if __name__ == '__main__':
    install()
