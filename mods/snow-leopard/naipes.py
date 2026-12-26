# Los naipes del solitario, dibujados para este diseño: 71 x 96, en img/naipes.
# Nombres: <palo>-<número>.svg (0 corazones, 1 diamantes, 2 tréboles, 3 picas),
# select-<palo>-<número>.svg para el elegido y back-<n>.svg para los dorsos.
import os
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'img', 'naipes', '')
W, H = 71, 96
ROJO, NEGRO = '#c8201c', '#1d1f26'
# Cada palo, centrado en 0,0, de unos 20 de lado.
PALO = [
    '<path d="M0 9.5C-3-1-10-2-10-6.2C-10-11.4-2.4-12 0-6.4C2.4-12 10-11.4 10-6.2C10-2 3-1 0 9.5z" transform="translate(0 1)"/>',
    '<path d="M0-10.5Q3.2-4.2 8 0Q3.2 4.2 0 10.5Q-3.2 4.2-8 0Q-3.2-4.2 0-10.5z"/>',
    '<circle cx="0" cy="-5" r="4.7"/><circle cx="-5.2" cy="2" r="4.7"/><circle cx="5.2" cy="2" r="4.7"/><path d="M-1.6-2h3.2Q1.4 6 4.2 9.5h-8.4Q-1.4 6-1.6-2z"/>',
    '<path d="M0-10.5C2.6-4.6 9.6-2.4 9.6 2.6C9.6 7.4 3.4 7.8 1.2 4.2Q1.6 7.6 4.2 9.5h-8.4Q-1.6 7.6-1.2 4.2C-3.4 7.8-9.6 7.4-9.6 2.6C-9.6-2.4-2.6-4.6 0-10.5z"/>',
]
NUM = {1: 'A', 11: 'J', 12: 'Q', 13: 'K'}
I, C, D = 23, 35.5, 48   # columnas
Y = {'a': 20, 'b': 34, 'c': 48, 'd': 62, 'e': 76, 'q': 38.7, 'r': 57.3}
PIPS = {
    2: [(C, 'a'), (C, 'e')], 3: [(C, 'a'), (C, 'c'), (C, 'e')],
    4: [(I, 'a'), (D, 'a'), (I, 'e'), (D, 'e')],
}
PIPS[5] = PIPS[4] + [(C, 'c')]
PIPS[6] = PIPS[4] + [(I, 'c'), (D, 'c')]
PIPS[7] = PIPS[6] + [(C, 'b')]
PIPS[8] = PIPS[7] + [(C, 'd')]
PIPS[9] = PIPS[4] + [(I, 'q'), (D, 'q'), (I, 'r'), (D, 'r'), (C, 'c')]
PIPS[10] = PIPS[4] + [(I, 'q'), (D, 'q'), (I, 'r'), (D, 'r'), (C, 29.3), (C, 66.7)]
HUELLA = '<ellipse cx="0" cy="11" rx="15" ry="12.5"/><ellipse cx="-19" cy="-5" rx="6" ry="8.5" transform="rotate(-22 -19 -5)"/><ellipse cx="-7" cy="-15" rx="6.2" ry="9"/><ellipse cx="7" cy="-15" rx="6.2" ry="9"/><ellipse cx="19" cy="-5" rx="6" ry="8.5" transform="rotate(22 19 -5)"/>'

def palo(s, x, y, k, vuelta=False):
    return f'<g transform="translate({x} {y}) {"rotate(180) " if vuelta else ""}scale({k})">{PALO[s]}</g>'

def esquina(s, n):
    t = NUM.get(n, str(n))
    return f'<text x="9" y="14.5" text-anchor="middle" font-family="Lucida Grande, Verdana, sans-serif" font-size="{9.5 if n == 10 else 12.5}" font-weight="bold">{t}</text>' + palo(s, 9, 22, .42)

def figura(s, n, color):
    # La mitad de arriba; la de abajo es la misma, girada. La huella es la cara.
    if n == 13:    # rey: corona con cruz
        gorro = '<path d="M-10 0V-8l5 4 5-7 5 7 5-4V0z"/><path d="M-1-16h2v5h-2zM-3-14.5h6v2h-6z"/>'
    elif n == 12:  # reina: diadema de perlas
        gorro = '<path d="M-10 0Q-9-6-5-3.500Q-3-9 0-9Q3-9 5-3.500Q9-6 10 0z"/><circle cx="-9" cy="-6.500" r="1.700"/><circle cx="0" cy="-11.500" r="2"/><circle cx="9" cy="-6.500" r="1.700"/>'
    else:          # jota: gorra con pluma
        gorro = '<path d="M-10 0Q-10-8 0-8Q8-8 10 0z"/><path d="M5-6Q8-15 14-14Q12-7 7-4z" fill="#3a78c8" stroke="none"/>'
    mitad = (f'<g transform="translate(35.5 46.500)"><path d="M-16 2C-16-7-9-9 0-9S16-7 16 2z" fill="{color}"/>'
             '<path d="M-4.500-8.700L0 1.500 4.500-8.700z" fill="#f6d36b"/></g>'
             f'<g transform="translate(35.500 32.500) scale(.37)" fill="{color}">{HUELLA}</g>'
             f'<g transform="translate(35.500 24.500) scale(.8)" fill="#e9b52c" stroke="#8a6206" stroke-width=".8">{gorro}</g>')
    return ('<rect x="17.500" y="9.500" width="36" height="77" rx="3" fill="url(#f)" stroke="#8d97a8" stroke-width=".8"/>'
            + mitad + f'<g transform="rotate(180 35.500 48)">{mitad}</g>'
            + f'<g fill="{color}">{palo(s, 23, 17, .36)}{palo(s, 48, 79, .36, True)}</g>')

def carta(s, n, elegida):
    color = ROJO if s < 2 else NEGRO
    claro, oscuro, borde = ('#d9e9ff', '#a9cbf8', '#2a6fdb') if elegida else ('#ffffff', '#eef0f4', '#6f7580')
    if n == 1:
        dentro = palo(s, C, 48, 1.55 if s != 3 else 1.9)
    elif n > 10:
        dentro = ''
    else:
        dentro = ''.join(palo(s, x, Y.get(y, y), .6 if n > 8 else .72, Y.get(y, y) > 48) for x, y in PIPS[n])
    e = esquina(s, n)
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}"><defs>'
            f'<linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{claro}"/><stop offset="1" stop-color="{oscuro}"/></linearGradient>'
            '<linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eaf1fb"/><stop offset=".5" stop-color="#cfdcee"/><stop offset="1" stop-color="#eaf1fb"/></linearGradient></defs>'
            f'<rect x=".5" y=".5" width="70" height="95" rx="5" fill="url(#c)" stroke="{borde}"/>'
            + (figura(s, n, color) if n > 10 else '')
            + f'<g fill="{color}">{dentro}{e}<g transform="rotate(180 35.5 48)">{e}</g></g></svg>')

def dorso(a, b, c):
    puntos = ''.join(f'<g transform="translate({x} {y}) scale(.13)">{HUELLA}</g>'
                     for j, y in enumerate(range(13, 90, 10)) for x in ((14, 28.3, 42.6, 57) if j % 2 == 0 else (21.2, 35.5, 49.8)))
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}"><defs>'
            f'<linearGradient id="d" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{a}"/><stop offset=".5" stop-color="{b}"/><stop offset="1" stop-color="{c}"/></linearGradient></defs>'
            f'<rect x=".5" y=".5" width="70" height="95" rx="5" fill="#fafbfd" stroke="#6f7580"/>'
            f'<rect x="4.5" y="4.5" width="62" height="87" rx="2.500" fill="url(#d)"/><g fill="#ffffff" fill-opacity=".34">{puntos}</g>'
            f'<rect x="6.500" y="6.500" width="58" height="83" rx="1.500" fill="none" stroke="#ffffff" stroke-opacity=".55"/></svg>')

os.makedirs(OUT, exist_ok=True)
for s in range(4):
    for n in range(1, 14):
        open(f'{OUT}{s}-{n}.svg', 'w').write(carta(s, n, False))
        open(f'{OUT}select-{s}-{n}.svg', 'w').write(carta(s, n, True))
open(OUT + 'back-0.svg', 'w').write(dorso('#7fc4fb', '#2a6cc8', '#0e3f8c'))
open(OUT + 'back-1.svg', 'w').write(dorso('#e07ae8', '#7a3fd0', '#2a1a70'))
