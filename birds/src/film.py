"""The clock of the birds of prey ending's film: every shot, every line, every sound reads its times here."""
FPS = 30
SHOTS = [('01 the station', 6.), ('02 its side', 9.), ('03 the face', 9.), ('04 the mouth', 3.5), ('05 it walks', 5.), ('06 round the town', 5.), ('07 under the fair', 6.), ('08 the eagle', 6.),
         ('09 the sky', 14.), ('10 the birds', 8.), ('11 the people', 6.), ('12 home', 13.)]
TRAIN = [n for n, _ in SHOTS[:8]]
SKY = [n for n, _ in SHOTS[8:]]
SPAN, LENGTH = {}, 0.
for n, d in SHOTS: SPAN[n] = (LENGTH, LENGTH + d); LENGTH += d
AT = {n[:2]: a for n, (a, _) in SPAN.items()}
# the line of map/public/sounds/narration-birds.json, and when it is said
SAID = [(0, 2.4), (1, 9.6), (2, AT['05'] + .9), (3, AT['07'] - .6), (4, AT['08'] + .7), (5, AT['09'] + 4.2), (6, AT['09'] + 9.2), (7, AT['10'] + 2.)]
if __name__ == '__main__':
    print(LENGTH, 'seconds,', round(LENGTH * FPS), 'pictures'); [print(f'{n}: {a:.1f} to {b:.1f}') for n, (a, b) in SPAN.items()]
