"""Index docker exports without extracting or executing guest files."""
import gzip
import hashlib
import io
import json
from pathlib import Path
import sys
import tarfile


def python_runtime(name):
    # CPython probes many sibling files while importing CLI plugins. Batch
    # the small-file trees; leave development tools and large modules lazy.
    if name.startswith('usr/lib/python3/dist-packages/'):
        package = name.split('/')[4]
        return not package.startswith(('mypy', 'pygments', 'numpy', 'cryptography', 'lxml')) and '__mypyc' not in package
    return (name.startswith('usr/lib/python3.') and not name.endswith('.a')) or (
        name.startswith('opt/ros/') and '/lib/python3.' in name)


def pack(path):
    chunks = path.parent / 'chunks'
    chunks.mkdir(exist_ok=True)
    entries = {}
    runtime = io.BytesIO()
    with tarfile.open(path, 'r:') as archive, tarfile.open(fileobj=runtime, mode='w') as hot:
        for item in archive:
            name = '/' + item.name.removeprefix('./').rstrip('/')
            if item.isfile():
                entries[name] = ['file', item.mode, item.size, item.offset_data]
                if python_runtime(item.name):
                    hot.addfile(item, archive.extractfile(item))
            elif item.isdir():
                entries[name] = ['dir', item.mode, 0]
            elif item.issym():
                entries[name] = ['symlink', item.mode, len(item.linkname), item.linkname]
            elif item.islnk():
                entries[name] = entries['/' + item.linkname.removeprefix('./')]
    size = 256 * 1024
    def store(source):
        hashes = []
        while block := source.read(size):
            digest = hashlib.sha256(block).hexdigest()
            hashes.append(digest)
            dest = chunks / digest
            if not dest.exists():
                tmp = dest.with_suffix('.' + path.stem)
                tmp.write_bytes(gzip.compress(block, compresslevel=2, mtime=0))
                tmp.replace(dest)
        return hashes
    with path.open('rb') as source:
        hashes = store(source)
    runtime.seek(0)
    manifest = json.dumps(dict(entries=entries, hashes=hashes, size=size, python=store(runtime)), separators=(',', ':'))
    tmp = path.with_suffix('.json.gz.part')
    tmp.write_bytes(gzip.compress(manifest.encode(), mtime=0))
    tmp.replace(path.with_suffix('.json.gz'))
    print(path, len(entries), 'entries,', len(hashes), 'chunks')


if __name__ == '__main__':
    for arg in sys.argv[1:]:
        pack(Path(arg))
