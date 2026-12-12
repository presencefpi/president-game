#!/usr/bin/env python3
"""Génère asset-manifest.json : une empreinte par fichier du jeu.
À relancer après chaque modification de fichiers (python3 outils/generer-manifeste.py) puis à publier avec le reste.
Le cache des joueurs ne retélécharge alors QUE les fichiers dont l'empreinte a changé."""
import hashlib, json, os, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
SKIP_DIRS = {'.git', 'outils', 'node_modules', 'optionnel'}
SKIP_FILES = {'asset-manifest.json', 'sw.js', 'README.md', '.gitignore'}
SKIP_PREFIX = ('SAUVEGARDE-',)
files = {}
for d, ds, fs in os.walk(ROOT):
    ds[:] = sorted(x for x in ds if x not in SKIP_DIRS)
    for f in sorted(fs):
        if f in SKIP_FILES or f.startswith(SKIP_PREFIX) or f.endswith('.zip'):
            continue
        p = os.path.join(d, f); r = os.path.relpath(p, ROOT).replace(os.sep, '/')
        h = hashlib.sha1()
        with open(p, 'rb') as fh:
            for b in iter(lambda: fh.read(1 << 20), b''):
                h.update(b)
        files[r] = h.hexdigest()[:12]
ver = hashlib.sha1(json.dumps(files, sort_keys=True).encode()).hexdigest()[:10]
with open(os.path.join(ROOT, 'asset-manifest.json'), 'w', encoding='utf-8') as fh:
    json.dump({'version': ver, 'files': files}, fh, ensure_ascii=False, indent=0, sort_keys=True)
print('asset-manifest.json :', len(files), 'fichiers, version', ver)
