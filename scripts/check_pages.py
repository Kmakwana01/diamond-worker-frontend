"""Read every 64-bit native ELF LOAD alignment in a built Android bundle."""
from pathlib import Path
import struct
import sys
import zipfile

path = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("android/app/build/outputs/bundle/release/app-release.aab")
count = 0
errors = []
with zipfile.ZipFile(path) as bundle:
    for name in bundle.namelist():
        if not name.endswith(".so") or not any(abi in name for abi in ("/arm64-v8a/", "/x86_64/")):
            continue
        count += 1
        with bundle.open(name) as lib:
            header = lib.read(64)
            if header[:6] != b"\x7fELF\x02\x01":
                raise ValueError(name)
            offset = struct.unpack_from("<Q", header, 32)[0]
            length, n = struct.unpack_from("<HH", header, 54)
            lib.seek(offset)
            for _ in range(n):
                segment = lib.read(length)
                if struct.unpack_from("<I", segment)[0] == 1 and struct.unpack_from("<Q", segment, 48)[0] < 16384:
                    errors.append(name)
                    break
print("64-bit libraries checked", count)
if not count or errors:
    print("Review 16 KB alignment", errors)
    sys.exit(1)
print("All 64-bit LOAD segments aligned at least 16 KB")
