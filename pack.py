"""Index docker exports without extracting or executing guest files."""
import gzip
import hashlib
import json
from pathlib import Path
import sys
import tarfile


def pack(path):
    chunks = path.parent / 'chunks'
    chunks.mkdir(exist_ok=True)
    entries = {}
    with tarfile.open(path, 'r:') as archive:
        for item in archive:
            name = '/' + item.name.removeprefix('./').rstrip('/')
            if item.isfile():
                entries[name] = ['file', item.mode, item.size, item.offset_data]
            elif item.isdir():
                entries[name] = ['dir', item.mode, 0]
            elif item.issym():
                entries[name] = ['symlink', item.mode, len(item.linkname), item.linkname]
            elif item.islnk():
                entries[name] = entries['/' + item.linkname.removeprefix('./')]
    size = 256 * 1024
    hashes = []
    with path.open('rb') as source:
        while block := source.read(size):
            digest = hashlib.sha256(block).hexdigest()
            hashes.append(digest)
            dest = chunks / digest
            if not dest.exists():
                tmp = dest.with_suffix('.' + path.stem)
                tmp.write_bytes(gzip.compress(block, compresslevel=2, mtime=0))
                tmp.replace(dest)
    manifest = json.dumps(dict(entries=entries, hashes=hashes, size=size), separators=(',', ':'))
    tmp = path.with_suffix('.json.gz.part')
    tmp.write_bytes(gzip.compress(manifest.encode(), mtime=0))
    tmp.replace(path.with_suffix('.json.gz'))
    print(path, len(entries), 'entries,', len(hashes), 'chunks')


if __name__ == '__main__':
    for arg in sys.argv[1:]:
        pack(Path(arg))
