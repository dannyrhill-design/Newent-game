"""What each film is made of. The opening borrows pictures of the cinematic trailer: (shot's folder, from this second of it,
to this one, how fast). Then comes its own shot, `dream`."""
FPS = 30
OPENING = [('01-the-valley', 0, 6.6, 1), ('04-they-knelt', 0, 2.8, 1), ('05-torches', 0, 4.1, 1), ('06-the-great-fire', 0, 3.3, 1), ('07-five-flowers', 0, 2.4, 1), ('09-the-ground-opens', .6, 5.0, 1),
           ('10-the-town-grows', 1.6, 12.0, 1.3), ('17-snow-and-decay', .8, 4.2, 1), ('21-people-vanish', 1.4, 5.0, 1), ('35-the-glass-closes', .6, 7.0, 1), ('dream', 0, 15, 1)]
STARTS = {'01': 0, '04': 15.4, '05': 18.2, '06': 22.3, '07': 25.6, '09': 32.0, '10': 38.6, '17': 66.6, '21': 79.8, '35': 113.0}   # where each shot is in the trailer
def opening():
    """[(folder, picture)] for each thirtieth of a second."""
    L = []
    for name, a, b, fast in OPENING:
        n = int(round((b - a) / fast * FPS)); L += [(name, min(int(round((a + i * fast / FPS) * FPS)), int(round(b * FPS)) - 1) + 1) for i in range(n)]
    return L
LENGTH = len(opening()) / FPS
WHITE = 'B9C3D0'   # the snow that the opening ends in; the game goes on from the same colour
FLOWERS, FLOWER_PICTURES = ('sunflower', 'carnation', 'rose', 'tulip', 'daffodil'), 255
