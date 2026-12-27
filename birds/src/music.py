"""The music of the birds of prey ending's film, played by the orchestra of catacombs-sound/ (see the README there), cut to film.py.
Usage: music.py <file to write>

The Forsaken's falling tune rides the train, over its wheels; the trailer's tune for the town (TOWN) opens into the major when the birds break the dark."""
import os, sys
sys.path[:0] = [os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'catacombs-sound')]
import numpy as np, soundfile as sf
import orchestra as o
from catacombs import ANVILS, FORSAKEN
from score import Score
from film import AT, LENGTH
TOWN, TOWN_C = 'G3:1 C4:1.5 D4:.5 E4:1 | G4:2 F4:1 E4:1 | A4:1.5 G4:.5 F4:1 C5:1 | B4:2 D5:2 | C5:1.5 B4:.5 A4:1 G4:1 | E5:3 D5:1 | C5:2 D5:2 | G4:4', 'C:4 | C/E:2 Bb:2 | F:2 Dm:2 | G:4 | Am:2 Em:2 | C/G:2 G:2 | F:2 D7/F#:2 | G:4'   # the trailer's tune for the town


def write():
    p = Score(31)
    # the station: a low C, his tune far down, strings that shiver
    s = p.section(4, t0=0, t1=AT['03']); d = [(0, .24), (1.6, .42), (3, .5), (4, .72)]
    s.bass('organ', 'Cm:16', 'C1', dyn=.5).bass('cb', 'Cm:16', 'C2', dyn=d); s.pad('vla.trem', 'Cm:4 Ab/C:4 Db/C:4 Bdim7/C:4', 'G3', 'Eb4', 2, dyn=d, add=-.1); s.pad('vln1.trem vln2.trem', 'Cm:4 Ab/C:4 Db/C:4 F#dim7:4', 'C5', 'C6', 2, dyn=d, add=-.14)
    s.mel('trb tuba', FORSAKEN, 1, -12, dyn=d, add=.1); s.pad('choir', 'Db/C:4 Bdim7/C:4', 'G3', 'Eb4', 3, 2, dyn=d, add=-.06); s.hit('gong', 0, .3).hit('rub', .6, .5).hit('scrape', 2.2, .5).beat('timp', 'C2', (0, .5), 1, 3, d, -.1).hit('swell', 4, .8, True)
    # its face, nearer and nearer; then the mouth opens
    s = p.section(3, t0=AT['03'], t1=AT['04'] + 1.7); d = [(0, .7), (1, .5), (2.2, .72), (3, 1)]; c = 'Cm:4 F#dim7:2 Fdim7:2 Bdim7/C:4'
    s.hit('drum', 0, .8).hit('gong', 0, .7); s.pad('vln1.trem vln2.trem vla.trem', c, 'C4', 'C6', 5, dyn=d, add=-.1); s.pad('choir', c, 'G3', 'G4', 4, dyn=d, add=-.06); s.bass('cb organ', c, 'B0', dyn=d); s.mel('trb horn', 'C4:1.5 C4:.5 Ab4:2 | G4:2.5 Gb4:.5 Eb4:1 | D4:2 Eb4:1 F4:1', 0, -12, dyn=d); s.beat('timp', 'C2', (0, .5, 2, 2.5), 0, 2, d, -.12); s.hit('bow', 1, .6); s.roll('C2', 2, 1, [(2, .3), (3, 1)]).hit('swell', 3, 1, True)
    s = p.section(1, t0=AT['04'] + 1.7, t1=AT['05'] + .5); s.hit('gong', 0, 1).hit('drum', 0, 1).hit('crash', 0, 1); s.pad('trb trb2 horn trp choir', 'Bdim7/C:4', 'C3', 'C5', 6, dyn=[(0, 1), (1, .7)]); s.pad('vln1.trem vln2.trem vla.trem', 'Bdim7/C:4', 'C4', 'C6', 6, dyn=1.); s.bass('cb tuba organ', 'Cm:4', 'C2', dyn=1.)
    # the lap: wheels in the low strings and anvils, a step higher under the fair
    s = p.section(8, t0=AT['05'] + .5, t1=AT['08']); d = [(0, .8), (3, .76), (5, .84), (8, .98)]; c = 'Cm:4 Ab/C:4 Cm:2 Db/C:2 Bdim7/C:4 Dm:4 Bb/D:4 G#dim7:4 G7:4'
    s.figure('vc.spic cb.spic', c, 'C2', (0, 0, 1, 0, 2, 0, 1, 0), .5, dyn=d).figure('vla.spic', c, 'C3', (0, 2, 1, 2, 3, 2, 1, 2), .25, dyn=d, add=-.1); s.beat('anvil', 'C4', ANVILS, 0, 8, .42).beat('timp', 'C2', (0, 1.5, 2, 3), 0, 4, d, -.1).beat('timp', 'D2', (0, 1.5, 2, 3), 4, 2, d, -.1)
    s.mel('trb horn', FORSAKEN, 0, -12, dyn=d).mel('trp', FORSAKEN, 4, 2, dyn=d, add=-.12).mel('trb horn', FORSAKEN, 4, -10, dyn=d); s.pad('vln1.trem vln2.trem', c, 'C5', 'C6', 4, dyn=d, add=-.12); s.pad('choir', c, 'G3', 'G5', 4, 4, dyn=d, add=-.06); s.bass('tuba organ', c, 'B0', dyn=d, add=-.05); [s.hit('drum', b, .7) for b in (0, 2, 4, 6)]; s.run('vln1 vln2', 'G4', 'C6', 'C', 8, 3, .9).roll('G2', 7, 1, [(7, .2), (8, .9)])
    # rails of light: strings and horns, and a climb to the blow
    s = p.section(3, t0=AT['08'], t1=AT['09']); d = [(0, .5), (1.6, .66), (3, 1)]; c = 'Ab:4 Fm:2 Bb:2 G7:4'
    s.mel('horn vla', 'C4:1 Eb4:1.5 F4:.5 G4:1 | Ab4:2 Bb4:1 C5:1 | B4:4', 0, dyn=d, add=.06).mel('vln1', 'r:4 | C5:2 D5:1 Eb5:1 | D5:2 G5:2', 0, 12, dyn=d); s.pad('vln2.trem', c, 'C5', 'G5', 3, dyn=d, add=-.12); s.figure('harp', c, 'C3', (0, 2, 4, 6, 8, 7, 5, 3), .5, dyn=d); s.pad('choir trb2', c, 'G3', 'G5', 4, dyn=d, add=-.06); s.bass('cb organ', c, 'F1', dyn=d); s.roll('G2', 2, 1, [(2, .2), (3, 1)]).hit('swell', 3, 1, True)
    # the dark breaks: nothing but air, and then the whole town below
    s = p.section(6, t0=AT['09'], t1=AT['10']); d = [(0, .95), (.8, .5), (2, .46), (4, .7), (6, .9)]; c = 'C:8 F:2 Dm:2 G:4 Am:2 Em:2 C/G:2 G:2'
    s.hit('crash', 0, .9).hit('drum', 0, .9); s.pad('vln1 vln2 vla choir', c, 'C4', 'C6', 6, dyn=d, add=-.06); s.pad('horn trb2', c, 'G2', 'E4', 4, dyn=d, add=-.1); s.mel('fl', 'r:4 | G5:1 C6:1.5 D6:.5 E6:1', 0, dyn=.5); s.mel('horn', TOWN.split(' | ', 2)[2], 2, dyn=d, add=.06).mel('vc', TOWN.split(' | ', 2)[2], 2, 0, dyn=d); s.figure('harp', c, 'C3', (0, 2, 4, 6, 8, 6, 4, 2), .5, dyn=d, add=.06); s.bass('cb organ', c, 'E1', dyn=d); s.run('vln1 vln2', 'G4', 'G5', 'C', 6, 3, .85).roll('G2', 5, 1, [(5, .2), (6, .8)]).hit('swell.short', 6, .7, True)
    # over the roofs, down among the people: the tune whole, in the trumpets
    s = p.section(8, t0=AT['10'], t1=AT['12']); d = [(0, .9), (4, .84), (6, .92), (8, .95)]
    s.mel('trp horn', TOWN, 0, dyn=d).mel('vln1 vln2', TOWN, 0, 12, dyn=d); s.pad('vla', TOWN_C, 'G3', 'E4', 3, dyn=d); s.pad('trb trb2', TOWN_C, 'G2', 'G3', 4, dyn=d, add=-.12); s.pad('choir', TOWN_C, 'C4', 'G5', 4, dyn=d, add=-.04); s.bass('cb tuba organ', TOWN_C, 'E1', dyn=d, add=-.05); s.figure('vc.spic', TOWN_C, 'C2', (0, 1, 2, 1), .5, dyn=d); s.figure('harp', TOWN_C, 'C3', (0, 2, 4, 6, 8, 7, 5, 3), .5, dyn=d); s.beat('timp', 'C2', (0, 2, 3), 0, 2, d, -.12).beat('timp', 'G2', (0, 2, 3), 3, 1, d, -.12); [s.hit('crash', b, .6).hit('drum', b, .55) for b in (0, 4, 6)]; s.run('vln1 vln2', 'G4', 'C6', 'C', 8, 3, .85)
    # home: broad, and then at rest
    s = p.section(5, t0=AT['12'], t1=LENGTH - 1.2); d = [(0, .95), (2, .74), (3, .8), (4, .6), (5, .34)]; c = 'F:2 Dm:2 C/G:2 G:2 F:2 Fm:2 C:8'
    s.hit('crash', 0, .7).hit('drum', 0, .6); s.mel('horn trp', 'A4:1.5 G4:.5 F4:1 C5:1 | E5:2 D5:2 | C5:1.5 D5:.5 C5:1 Ab4:1 | G4:4 | r:4', 0, dyn=d).mel('vln1', 'A4:1.5 G4:.5 F4:1 C5:1 | E5:2 D5:2 | C5:1.5 D5:.5 C5:1 Ab4:1 | G4:4 | E5:4', 0, 12, dyn=d); s.pad('vln2 vla choir', c, 'G3', 'G5', 5, dyn=d, add=-.06); s.pad('trb trb2', c, 'G2', 'G3', 3, dyn=d, add=-.14); s.bass('cb vc tuba organ', c, 'E1', dyn=d); s.figure('harp', c, 'C3', (0, 2, 4, 6, 8, 6, 4, 2), .5, dyn=d, add=.06); s.mel('fl ob', 'G5:1 C6:1.5 D6:.5 E6:1 | G6:4', 3, dyn=.4)
    return p


if __name__ == '__main__':
    p = write(); x = p.play(tail=2); n = int(LENGTH * o.FS); x = np.pad(x, ((0, max(0, n - len(x))), (0, 0)))[:n]; x = o.master(x, -16, ride=.15); f = int(1.4 * o.FS); x[-f:] *= np.linspace(1, 0, f)[:, None]; sf.write(sys.argv[1], x, o.FS, subtype='PCM_24'); print('loudness every 6 s', [round(20 * np.log10(np.sqrt((x[i:i + 6 * o.FS] ** 2).mean()) + 1e-6)) for i in range(0, n, 6 * o.FS)])
