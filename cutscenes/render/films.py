"""What each film is made of. The opening borrows pictures of the cinematic trailer: (shot's folder, from this second of it,
to this one, how fast). (Danny, 1 January 2027: "the Old, the current, then zoom
into the globe and start the game".) `dream`, its own last shot in Blender, is no longer used."""
FPS = 30
OPENING = [('01-the-valley', 0, 6.6, 1), ('04-they-knelt', 0, 2.8, 1), ('05-torches', 0, 4.1, 1), ('06-the-great-fire', 0, 3.3, 1), ('07-five-flowers', 0, 2.4, 1), ('09-the-ground-opens', .4, 5.0, 1),   # the old
           ('10-the-town-grows', 0, 8.3, 1.3), ('14-the-square', 0, 13.8, 1.5), ('21-people-vanish', 1.4, 5.0, 1),   # the current: 14 to 17 are one shot
           ('35-the-glass-closes', 0, 7.0, -7 / 9.), ('34-up-from-the-square', 0, 4.8, -.8)]   # backwards: from the table into the globe and down to the square, where the game begins
GLOBE = 15.   # how long that flight takes, with the game's announcement over it
def opening():
    """[(folder, picture)] for each thirtieth of a second. A speed below nought plays the piece backwards."""
    L = []
    for name, a, b, fast in OPENING:
        n = int(round((b - a) / abs(fast) * FPS)); at = [a + i * abs(fast) / FPS for i in range(n)]; at = [b - 1 / FPS - (q - a) for q in at] if fast < 0 else at; L += [(name, min(max(int(round(q * FPS)), 0), int(round(b * FPS)) - 1) + 1) for q in at]
    return L
LENGTH = len(opening()) / FPS
WHITE = 'B9C3D0'   # the snow that the opening ends in; the game goes on from the same colour
FLOWERS, FLOWER_PICTURES = ('sunflower', 'carnation', 'rose', 'tulip', 'daffodil'), 255
