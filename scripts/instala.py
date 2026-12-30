"""Arma instala/: el catálogo por URL y el zip del mod, para instalar sin git (la app de escritorio ya no lo exige).

Uso:  python -I scripts/instala.py [--check] [--ref x100-masters-v0.11.0]
El catálogo vive en la rama `release`; el zip se lee de la etiqueta de la versión, que no cambia: nunca queda un catálogo nuevo con un zip viejo.
Solo entran archivos que git conoce: nada suelto en la carpeta llega a un zip público. --check compara el contenido, no los bytes del zip.
"""
import argparse, hashlib, io, json, subprocess, sys, zipfile
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
MOD = RAIZ / 'plugins' / 'x100-masters'
SALE = RAIZ / 'instala'
REPO = 'https://raw.githubusercontent.com/The-100x-Company/100x_AI_MASTERS_SCORE'


def viaja(ruta: Path) -> bool:
    partes = ruta.relative_to(MOD).as_posix()
    return ruta.is_file() and '.test.' not in ruta.name and not partes.startswith('.claude-plugin/types/') and ruta.name != 'portal.fixture.ts'


def conocidos() -> list[Path]:
    lista = subprocess.run(['git', '-C', str(MOD), 'ls-files', '-z', '.'], capture_output=True, check=True).stdout
    return [MOD / nombre for nombre in lista.decode('utf-8').split('\0') if nombre]


def contenido(datos: bytes) -> dict[str, bytes]:
    with zipfile.ZipFile(io.BytesIO(datos)) as z:
        return {n: z.read(n) for n in z.namelist()}


def zip_del_mod() -> bytes:
    salida = io.BytesIO()
    with zipfile.ZipFile(salida, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for ruta in sorted((r for r in conocidos() if viaja(r)), key=lambda r: r.relative_to(MOD).as_posix()):
            info = zipfile.ZipInfo(ruta.relative_to(MOD).as_posix(), (2026, 1, 1, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o644 << 16
            info.create_system = 3
            datos = ruta.read_bytes()
            # Git puede dar CRLF en Windows: el zip lleva siempre LF.
            z.writestr(info, datos if b'\0' in datos else datos.replace(b'\r\n', b'\n'))
    return salida.getvalue()


def main() -> int:
    a = argparse.ArgumentParser()
    a.add_argument('--check', action='store_true')
    a.add_argument('--ref')
    args = a.parse_args()
    manifiesto = json.loads((MOD / '.claude-plugin' / 'plugin.json').read_text(encoding='utf-8'))
    version = manifiesto['version']
    ref = args.ref or f'x100-masters-v{version}'
    datos = zip_del_mod()
    catalogo = {
        'name': 'ai-score',
        'owner': {'name': 'The 100x Company', 'url': 'https://www.the100xco.com/'},
        'description': 'Tu AI Score by The 100x Company.',
        'plugins': [{
            'name': 'x100-masters',
            'version': version,
            'description': manifiesto['description'],
            'source': {'source': 'archive', 'url': f'{REPO}/{ref}/instala/x100-masters.zip', 'sha256': hashlib.sha256(datos).hexdigest()},
        }],
    }
    texto = (json.dumps(catalogo, ensure_ascii=False, indent=2) + '\n').encode('utf-8')
    piezas = {'x100-masters.zip': datos, 'marketplace.json': texto}
    if args.check:
        zip_hecho, cat_hecho = SALE / 'x100-masters.zip', SALE / 'marketplace.json'
        if not zip_hecho.is_file() or not cat_hecho.is_file():
            print('falta instala/. Corre python -I scripts/instala.py')
            return 1
        hechos = zip_hecho.read_bytes()
        catalogo['plugins'][0]['source']['sha256'] = hashlib.sha256(hechos).hexdigest()
        if contenido(hechos) != contenido(datos) or json.loads(cat_hecho.read_text(encoding='utf-8')) != catalogo:
            print('instala/ no coincide con el mod. Corre python -I scripts/instala.py')
            return 1
        print(f'instala/ al día ({version})')
        return 0
    SALE.mkdir(exist_ok=True)
    for nombre, pieza in piezas.items():
        (SALE / nombre).write_bytes(pieza)
    print(f'instala/ {version} · {len(datos)} bytes · {ref}')
    return 0


if __name__ == '__main__':
    sys.exit(main())
