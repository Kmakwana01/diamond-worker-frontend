"""Verify the actual AAB contains the owner-configured ad IDs, not a stale JS bundle."""
import json
from pathlib import Path
import sys
import zipfile

root = Path(__file__).resolve().parent.parent
config = json.loads((root / "src/ads/config.json").read_text())
path = Path(sys.argv[1]) if len(sys.argv) > 1 else root / "android/app/build/outputs/bundle/release/app-release.aab"
if not config["productionEnabled"]:
    raise SystemExit("Production ads are disabled in source configuration")
with zipfile.ZipFile(path) as bundle:
    script = bundle.read("base/assets/index.android.bundle")
for kind in ("banner", "interstitial", "rewarded", "appOpen"):
    if config[kind + "UnitId"].encode() not in script:
        raise SystemExit(f"Configured {kind} ID is missing from the compiled AAB; rebuild the JavaScript bundle")
    print(kind, "configured ID found in compiled AAB")
if b"ca-app-pub-6812441129105873" in script:
    raise SystemExit("Obsolete publisher found in compiled bundle")
print("No obsolete publisher ID in compiled AAB")
