"""Select turtlesim, Qt's linuxfb plugin and their runtime libraries only."""
import os
import posixpath
import re
import subprocess
import sys
import tarfile
import tempfile

distro = sys.argv[1]
prefix, qt = {'lyrical': ('', 'qt6'), 'jazzy': ('jazzy-', 'qt5')}[distro]
ros = f'opt/ros/{distro}/'
lib = 'usr/lib/aarch64-linux-gnu/'
with tarfile.open(f'.images/{distro}.tar') as core:
    existing = set(core.getnames())
    vendor = {posixpath.basename(path) for path in existing if path.startswith(ros)}

with tarfile.open(f'.images/{prefix}desktop.tar') as desktop, tarfile.open(f'.images/{prefix}gui.tar', 'w') as gui:
    files = {item.name: item for item in desktop if item.isfile() or item.issym()}
    pending = [name for name in files if name.startswith((
        ros + 'lib/turtlesim/', ros + 'lib/libturtlesim', ros + 'share/turtlesim',
        ros + 'share/ament_index/resource_index/packages/turtlesim',
        'usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 'etc/fonts/',
    )) or name.endswith(f'/{qt}/plugins/platforms/libqlinuxfb.so')]
    added = set()
    while pending:
        name = pending.pop()
        if name in added or name in existing:
            continue
        item = files[name]
        added.add(name)
        if item.issym():
            gui.addfile(item)
            target = posixpath.normpath(posixpath.join(posixpath.dirname(name), item.linkname)).lstrip('/')
            if target in files:
                pending.append(target)
            continue
        source = desktop.extractfile(item)
        assert source is not None
        with source:
            gui.addfile(item, source)
            source.seek(0)
            if source.read(4) != b'\x7fELF':
                continue
            source.seek(0)
            with tempfile.NamedTemporaryFile(dir='.images') as binary:
                binary.write(source.read())
                binary.flush()
                info = subprocess.check_output(['readelf', '-d', binary.name], text=True,
                                               env={**os.environ, 'LC_ALL': 'C'})
            for dep in re.findall(r'NEEDED.*?\[(.*?)\]', info):
                candidates = [path + dep for path in (ros + 'lib/', lib, 'usr/lib/')]
                if dep not in vendor and not any(path in existing for path in candidates):
                    match = next((path for path in candidates if path in files), None)
                    if not match:
                        raise SystemExit(f'{name} needs {dep}')
                    pending.append(match)
    for binary in ('turtlesim_node', 'turtle_teleop_key', 'libqlinuxfb.so'):
        if not any(name.endswith('/' + binary) for name in added):
            raise SystemExit(f'Missing {binary}')
    print(f'Selected {len(added)} files')
