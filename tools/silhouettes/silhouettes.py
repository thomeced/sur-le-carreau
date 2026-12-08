#!/usr/bin/env python3
"""Silhouettes de pays (story 8.3) : contours Natural Earth (domaine public) → silhouettes.js.

Lancer depuis la racine du dépôt :
    python3 tools/silhouettes/silhouettes.py            # écrit silhouettes.js et la planche de contrôle
    python3 tools/silhouettes/silhouettes.py --verifier # contrôle seulement (taille, tracés), n'écrit rien

Source : Natural Earth, Admin 0 Countries, échelle 1:50m, au format GeoJSON
(https://www.naturalearthdata.com/, domaine public). Le fichier est lu dans tools/silhouettes/sources/ ;
s'il n'y est pas, le script le télécharge depuis le dépôt GitHub de Natural Earth (sur un Mac : lancer le
script dans le Terminal ; en cas d'erreur de certificat, télécharger le fichier à la main dans sources/).
Le dossier sources/ n'est pas versionné (3 Mo).

Pour chaque pays de liste.txt :
1. on garde les terres du cadre facultatif (territoires lointains écartés), puis les îles d'au moins ILOT
   de la surface du plus grand morceau (îlots minuscules retirés) ; les trous (enclaves) sont gardés s'ils
   sont assez grands (Lesotho dans l'Afrique du Sud) ;
2. projection locale : équirectangulaire centrée sur le pays, longitudes × cos(latitude moyenne), nord en
   haut, pour ne pas étirer les pays du nord ;
3. simplification de Douglas-Peucker (TOL de la plus grande dimension) ;
4. mise à l'échelle dans une boîte de 1000 × 1000 (proportions gardées), coordonnées entières ;
5. chemin SVG « d » (à remplir avec fill-rule="evenodd") et ratio = largeur / hauteur.

Sorties : silhouettes.js à la racine (const SILHOUETTES={code:{d, ratio}} et SILHOUETTES_PAYS, les éléments de la
catégorie « Pays en silhouette » ; à ne pas modifier à la main) et
tools/silhouettes/planche.html (planche de contrôle à ouvrir dans un navigateur, non versionnée).
"""
import json, math, os, sys, urllib.request

ICI = os.path.dirname(os.path.abspath(__file__))
RACINE = os.path.dirname(os.path.dirname(ICI))
SOURCE = os.path.join(ICI, 'sources', 'ne_50m_admin_0_countries.geojson')
URL = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_0_countries.geojson'
SORTIE = os.path.join(RACINE, 'silhouettes.js')
PLANCHE = os.path.join(ICI, 'planche.html')
BOITE = 1000      # côté de la boîte de normalisation
TOL = 0.0035      # tolérance de Douglas-Peucker, en part de la plus grande dimension du pays
ILOT = 0.004      # surface minimale d'une île, en part du plus grand morceau du pays
TROU = 0.01       # surface minimale d'un trou (enclave), en part du plus grand morceau
MAX_OCTETS = 200_000


def lire_liste():
    pays = []
    for n, ligne in enumerate(open(os.path.join(ICI, 'liste.txt'), encoding='utf-8'), 1):
        ligne = ligne.strip()
        if not ligne or ligne.startswith('#'):
            continue
        champs = [c.strip() for c in ligne.split(';')]
        if len(champs) not in (3, 4):
            sys.exit(f'liste.txt, ligne {n} : 3 ou 4 champs attendus')
        code, rep, niv = champs[:3]
        cadre = [float(x) for x in champs[3].split()] if len(champs) == 4 else None
        if cadre and len(cadre) != 4:
            sys.exit(f'liste.txt, ligne {n} : cadre « ouest sud est nord » attendu')
        pays.append({'code': code, 'rep': rep, 'nom': rep.split('|')[0], 'niv': int(niv), 'cadre': cadre})
    return pays


def lire_source():
    if not os.path.exists(SOURCE):
        os.makedirs(os.path.dirname(SOURCE), exist_ok=True)
        print('Téléchargement de Natural Earth (3 Mo)…')
        urllib.request.urlretrieve(URL, SOURCE)
    d = json.load(open(SOURCE, encoding='utf-8'))
    return {f['properties']['ADM0_A3']: f for f in d['features']}


def surface(anneau):
    s = 0.0
    for (x1, y1), (x2, y2) in zip(anneau, anneau[1:] + anneau[:1]):
        s += x1 * y2 - x2 * y1
    return abs(s) / 2


def dans(anneau, cadre):
    if not cadre:
        return True
    o, s, e, n = cadre
    xs = [p[0] for p in anneau]
    ys = [p[1] for p in anneau]
    cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
    return o <= cx <= e and s <= cy <= n


def douglas(points, tol):
    """Douglas-Peucker itératif sur un anneau fermé (premier point = dernier)."""
    if len(points) < 4:
        return points
    garde = [False] * len(points)
    garde[0] = garde[-1] = True
    # anneau : on coupe aussi au point le plus éloigné du premier, sinon tout s'effondre sur la corde nulle
    x0, y0 = points[0]
    loin = max(range(len(points)), key=lambda i: (points[i][0] - x0) ** 2 + (points[i][1] - y0) ** 2)
    garde[loin] = True
    pile = [(0, loin), (loin, len(points) - 1)]
    while pile:
        a, b = pile.pop()
        (ax, ay), (bx, by) = points[a], points[b]
        dx, dy = bx - ax, by - ay
        L = math.hypot(dx, dy)
        dmax, imax = 0.0, -1
        for i in range(a + 1, b):
            px, py = points[i]
            d = abs(dy * (px - ax) - dx * (py - ay)) / L if L else math.hypot(px - ax, py - ay)
            if d > dmax:
                dmax, imax = d, i
        if dmax > tol and imax > 0:
            garde[imax] = True
            pile += [(a, imax), (imax, b)]
    return [p for p, g in zip(points, garde) if g]


def silhouette(feature, cadre):
    geo = feature['geometry']
    polys = geo['coordinates'] if geo['type'] == 'MultiPolygon' else [geo['coordinates']]
    polys = [p for p in polys if dans(p[0], cadre)]
    if not polys:
        raise ValueError('aucune terre dans le cadre')
    # Projection locale : latitude moyenne pondérée par la surface des morceaux.
    plus_grand = max(surface(p[0]) for p in polys)
    polys = [p for p in polys if surface(p[0]) >= ILOT * plus_grand]
    poids = sum(surface(p[0]) for p in polys)
    lat0 = sum(surface(p[0]) * sum(y for _, y in p[0]) / len(p[0]) for p in polys) / poids
    lon0 = sum(surface(p[0]) * sum(x for x, _ in p[0]) / len(p[0]) for p in polys) / poids
    k = math.cos(math.radians(lat0))
    proj = lambda pt: ((pt[0] - lon0) * k, -(pt[1] - lat0))
    anneaux = []
    for p in polys:
        ext = [proj(q) for q in p[0]]
        anneaux.append(ext)
        for trou in p[1:]:
            if surface(trou) >= TROU * plus_grand:
                anneaux.append([proj(q) for q in trou])
    xs = [x for a in anneaux for x, _ in a]
    ys = [y for a in anneaux for _, y in a]
    x1, y1, x2, y2 = min(xs), min(ys), max(xs), max(ys)
    w, h = x2 - x1, y2 - y1
    taille = max(w, h)
    ech = BOITE / taille
    ox, oy = (BOITE - w * ech) / 2, (BOITE - h * ech) / 2
    morceaux, n_pts = [], 0
    for a in anneaux:
        a = douglas(a if a[0] == a[-1] else a + [a[0]], TOL * taille)
        pts = []
        for x, y in a[:-1]:
            q = (round((x - x1) * ech + ox), round((y - y1) * ech + oy))
            if not pts or q != pts[-1]:
                pts.append(q)
        if len(pts) >= 3 and surface(pts) > 4:
            n_pts += len(pts)
            morceaux.append('M' + ' '.join(f'{x} {y}' for x, y in pts) + 'Z')
    if not morceaux:
        raise ValueError('tracé vide')
    return {'d': ''.join(morceaux), 'ratio': round(w / h, 3)}, n_pts, len(morceaux)


def planche(pays, formes):
    cases = []
    for p in pays:
        f = formes[p['code']]
        cases.append(f'<figure><svg viewBox="0 0 {BOITE} {BOITE}" role="img" aria-label="{p["nom"]}">'
                     f'<path d="{f["d"]}" fill-rule="evenodd"/></svg>'
                     f'<figcaption>{p["nom"]} <small>{p["code"]} · niveau {p["niv"]} · ratio {f["ratio"]}</small></figcaption></figure>')
    return ('<!doctype html><html lang="fr"><meta charset="utf-8"><title>Planche des silhouettes</title><style>'
            'body{margin:0;padding:20px;background:#03040E;color:#F4F6FF;font:15px system-ui,sans-serif}'
            'main{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:14px}'
            'figure{margin:0;padding:10px;background:#0A1440;border:1px solid #2A3A8A;border-radius:8px;text-align:center}'
            'svg{width:100%;aspect-ratio:1;display:block}path{fill:#F2C44E;stroke:#FFF3C4;stroke-width:4;stroke-linejoin:round}'
            'small{display:block;opacity:.7}</style><h1>Planche des silhouettes (' + str(len(pays)) +
            ' pays)</h1><main>' + ''.join(cases) + '</main></html>')


def main():
    verifier = '--verifier' in sys.argv
    pays = lire_liste()
    codes = [p['code'] for p in pays]
    if len(set(codes)) != len(codes):
        sys.exit('liste.txt : code en double')
    source = lire_source()
    formes, erreurs = {}, []
    for p in pays:
        if p['code'] not in source:
            erreurs.append(f'{p["code"]} : absent de Natural Earth')
            continue
        try:
            formes[p['code']], n_pts, n_m = silhouette(source[p['code']], p['cadre'])
            print(f'{p["code"]} {p["nom"]:<18} niveau {p["niv"]}  {n_m:>2} morceau(x) {n_pts:>4} points  ratio {formes[p["code"]]["ratio"]}')
        except ValueError as e:
            erreurs.append(f'{p["code"]} : {e}')
    if erreurs:
        sys.exit('Erreurs :\n' + '\n'.join(erreurs))
    js = ('/* Silhouettes de pays (story 8.3), générées par tools/silhouettes/silhouettes.py : NE PAS MODIFIER À LA MAIN.\n'
          '   Source : Natural Earth, Admin 0 Countries 1:50m (domaine public), https://www.naturalearthdata.com/\n'
          f'   Chaque forme tient dans une boîte de {BOITE} × {BOITE} (nord en haut) ; d : chemin SVG à remplir en\n'
          '   fill-rule="evenodd" ; ratio : largeur / hauteur. */\n'
          'const SILHOUETTES = {\n' +
          ',\n'.join(f'  {c}: {json.dumps(formes[c], ensure_ascii=False)}' for c in codes) + '\n};\n'
          '/* Éléments de la catégorie « Pays en silhouette » (story 8.4, lue par categories.js) : [code, réponses, niveau]. */\n'
          'const SILHOUETTES_PAYS = [\n' +
          ',\n'.join('  ' + json.dumps([p['code'], p['rep'], p['niv']], ensure_ascii=False) for p in pays) + '\n];\n')
    octets = len(js.encode('utf-8'))
    par_niv = {n: sum(1 for p in pays if p['niv'] == n) for n in range(1, 6)}
    print(f'{len(formes)} pays, par niveau {par_niv}, {octets / 1000:.0f} Ko (maximum {MAX_OCTETS // 1000} Ko)')
    if octets > MAX_OCTETS:
        sys.exit('silhouettes.js trop lourd')
    if verifier:
        actuel = open(SORTIE, encoding='utf-8').read() if os.path.exists(SORTIE) else ''
        sys.exit(0 if actuel == js else 'silhouettes.js n’est pas à jour : relancer sans --verifier')
    open(SORTIE, 'w', encoding='utf-8').write(js)
    open(PLANCHE, 'w', encoding='utf-8').write(planche(pays, formes))
    print('Écrit : silhouettes.js et tools/silhouettes/planche.html')


if __name__ == '__main__':
    main()
