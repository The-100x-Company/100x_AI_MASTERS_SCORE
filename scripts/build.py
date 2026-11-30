"""Checks that the repo is ready to publish and writes the one managed-settings JSON.

Usage: python -I scripts/build.py [--check]

The managed-settings JSON no longer holds versions, urls nor hashes: it points at the `release`
branch of this repo (github source, autoUpdate on) and never changes. Publishing a mod is bumping
`version` in its plugin.json and moving `release` (scripts/0A_PUBLICAR.ps1 does it).

This script only checks:
  - .claude-plugin/marketplace.json lists each plugin with a relative path that exists;
  - each listed plugin has a plugin.json with the same name and a version (without a version,
    every commit would be an update).
It rewrites deploy/managed-settings.ism-mods.json from constants; with --check it only compares and
exits 1 on a difference (use it before publishing). Prints one `name version` line per plugin.
"""

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MARKETPLACE = 'ism-mods'
REPO = 'The-100x-Company/100x_AI_MASTERS_SCORE'
RELEASE_REF = 'release'
ENABLED = ['x100-masters']  # plugins every computer of the organization gets, on

SETTINGS = {
    'extraKnownMarketplaces': {
        MARKETPLACE: {
            'source': {'source': 'github', 'repo': REPO, 'ref': RELEASE_REF},
            'autoUpdate': True,
        },
    },
    'enabledPlugins': {f'{name}@{MARKETPLACE}': True for name in ENABLED},
}


def check_plugins() -> list[str]:
    market = json.loads((ROOT / '.claude-plugin' / 'marketplace.json').read_text(encoding='utf-8'))
    errors = []
    if market.get('name') != MARKETPLACE:
        errors.append(f'marketplace.json name is {market.get("name")!r}, expected {MARKETPLACE!r}')
    listed = {plugin['name']: plugin for plugin in market['plugins']}
    for name in ENABLED:
        if name not in listed:
            errors.append(f'{name} is enabled in the JSON but not listed in marketplace.json')
    for name, entry in listed.items():
        source = entry['source']
        if not isinstance(source, str) or not source.startswith('./'):
            errors.append(f'{name}: source must be a relative path ("./plugins/{name}"), got {source!r}')
            continue
        manifest = ROOT / source / '.claude-plugin' / 'plugin.json'
        if not manifest.is_file():
            errors.append(f'{name}: {manifest.relative_to(ROOT).as_posix()} does not exist')
            continue
        data = json.loads(manifest.read_text(encoding='utf-8'))
        if data.get('name') != name:
            errors.append(f'{name}: plugin.json name is {data.get("name")!r}')
        if not data.get('version'):
            errors.append(f'{name}: plugin.json has no version')
        if 'version' in entry:
            errors.append(f'{name}: marketplace.json entry must not set version (plugin.json is the one place)')
        print(f'{name} {data.get("version")}')
    return errors


def main(check: bool) -> None:
    errors = check_plugins()
    out = ROOT / 'deploy' / f'managed-settings.{MARKETPLACE}.json'
    text = json.dumps(SETTINGS, indent=2) + '\n'
    if check:
        if not out.is_file() or out.read_text(encoding='utf-8') != text:
            errors.append(f'{out.relative_to(ROOT).as_posix()} differs from the constants of scripts/build.py')
    else:
        out.write_text(text, encoding='utf-8')
        print(f'json: {out.relative_to(ROOT).as_posix()}')
    if errors:
        sys.exit('\n'.join(f'ERROR {e}' for e in errors))


if __name__ == '__main__':
    main('--check' in sys.argv[1:])
