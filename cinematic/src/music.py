"""The trailer's music: one piece for orchestra and choir, 2:12 long, in the manner of Wagner with tunes of its own, cut to times.py.
It is played by the orchestra of catacombs-sound/ (see the README there for what it needs) and shares the Forsaken's tune with that music.
Usage: music.py <file to write>

  VALLEY     horns climbing a bare fifth: the old land
  FORSAKEN   the falling tune with the dark sixth
  NAMES      a plain, rising tune: the few who stood up; it becomes the town, and at the end the player
  WINGS      a galloping figure in nine: the Beast"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'catacombs-sound'))
import numpy as np, soundfile as sf
import orchestra as o
from catacombs import ANVILS, FORSAKEN, FORSAKEN_C, RISING, RISING_C
from score import Score
from times import LENGTH
NAMES, NAMES_C = 'G3:1 C4:1.5 D4:.5 Eb4:1 | G4:2 F4:1 Eb4:1 | Ab4:1.5 G4:.5 F4:1 C5:1 | B4:4', 'Cm:4 | Cm/Eb:2 Bb:2 | Fm:2 Ab:2 | G:4'
TOWN, TOWN_C = 'G3:1 C4:1.5 D4:.5 E4:1 | G4:2 F4:1 E4:1 | A4:1.5 G4:.5 F4:1 C5:1 | B4:2 D5:2 | C5:1.5 B4:.5 A4:1 G4:1 | E5:3 D5:1 | C5:2 D5:2 | G4:4', 'C:4 | C/E:2 Bb:2 | F:2 Dm:2 | G:4 | Am:2 Em:2 | C/G:2 G:2 | F:2 D7/F#:2 | G:4'
FALL = 'C4:.75 G3:.25 Eb4:1'


def write():
    p = Score(27)
    # 0:00 the valley: a low C, horns one after another; the strings wake, and sour as the crops die
    s = p.section(6, t0=0, t1=18.2); d = [(0, .26), (1.5, .42), (3.2, .5), (4.2, .42), (6, .62)]
    s.bass('organ', 'Cm:24', 'C1', dyn=.5).bass('cb', 'Cm:24', 'C2', dyn=d); s.pad('vc', 'C5:8 Ab/C:4 Cm:4 Db/C:4 Cm:4', 'C2', 'Eb3', 2, dyn=d)
    s.mel('horn', 'C3:1 G3:1 C4:2 | D4:1 Eb4:1 G4:2', 0, dyn=d, add=.12).mel('horn', 'r:2 C3:.5 G3:1.5 | C4:1 G4:1 C4:2', .5, dyn=d, add=.05); s.pad('vla.trem', 'Cm:8 Ab/C:4 Fm/C:4 Db/C:4 Cm:4', 'G3', 'Eb4', 2, dyn=d, add=-.12); s.pad('vln1.trem vln2.trem', 'Cm:4 Ab/C:4 Bdim7/C:4 Db/C:4 F#dim7:4', 'C5', 'C6', 2, 1, dyn=d, add=-.14)
    s.mel('trb tuba', FORSAKEN, 2.6, -12, dyn=d, add=.14); s.pad('choir', 'Cm:4 Db/C:4 Cm:4', 'G3', 'Eb4', 3, 3, dyn=d, add=-.04); s.mel('ob', 'Eb5:1.5 D5:.5 Db5:1 C5:1 | B4:3 r:1', 4, dyn=.36)
    s.hit('gong', 0, .3).hit('gong', 3.45, .5).beat('timp', 'C2', (0, .5, 1), 3, 1, .3).beat('timp', 'C2', (0, .5, 1), 5, 1, .5).roll('G2', 5.4, .6, [(5.4, .1), (6, .6)]).hit('swell.short', 6, .55, True)
    # 0:18 a few of them stood up: their tune, softly in the cellos, then the horns, and marching feet
    s = p.section(4, t0=18.2, t1=28.0); d = [(0, .36), (1.5, .5), (3, .74), (4, .95)]
    s.mel('vc vla', NAMES, 0, 0, dyn=d, add=.1).mel('horn', NAMES, 0, 0, dyn=[(0, .1), (1, .45), (4, .95)]).mel('vln1 vln2', 'r:8 | Ab5:1.5 G5:.5 F5:1 C6:1 | B5:4', 0, dyn=d); s.pad('vln2.trem vla.trem', NAMES_C, 'G3', 'G5', 4, dyn=d, add=-.12); s.bass('cb', NAMES_C, 'E1', dyn=d); s.pad('trb2', NAMES_C, 'G2', 'G3', 3, 1, dyn=d, add=-.12); s.pad('choir', 'Fm:2 Ab:2 G:4', 'C4', 'G5', 4, 2, dyn=d)
    s.figure('vc.spic cb.spic', NAMES_C, 'C2', (0, None, 0, 1), .5, dyn=d, add=-.06); s.beat('timp', 'C2', (0, 1, 2, 3), 0, 2, d, -.14).beat('timp', 'G2', (0, .5, 1, 1.5, 2, 2.5, 3, 3.5), 2, 2, d, -.1); s.run('vln1 vln2', 'G4', 'C6', 'C', 4, 3, .9).roll('G2', 3, 1, [(3, .3), (4, 1)]).hit('swell', 4, 1, True)
    # 0:28 he screams in the fire
    s = p.section(2, t0=28.0, t1=32.0); d = .99; s.hit('gong', 0, 1).hit('drum', 0, 1).hit('crash', 0, 1).hit('crash', 1, .9).hit('drum', 1, 1)
    s.mel('trb horn', 'C4:1.5 C4:.5 Ab4:2 | G4:2.5 Gb4:.5 Eb4:1', 0, -12, dyn=d).mel('trp', 'C4:1.5 C4:.5 Ab4:2 | G4:2.5 Gb4:.5 Eb4:1', 0, dyn=d).mel('vln1', 'C6:4 | B5:4', 0, dyn=d); c = 'Bdim7/C:2 Ab/C:2 | Cm:2.5 Ebm/Bb:1.5'; s.pad('vln2.trem vla.trem choir', c, 'C4', 'C6', 6, dyn=d); s.pad('trb2 horn', c, 'G2', 'G3', 3, dyn=d); s.bass('tuba cb organ', c, 'Bb1', dyn=d); s.beat('vc.spic', 'C3', ANVILS, 0, 2, d).roll('C2', 0, 2, d, -.1).beat('anvil', 'C4', ANVILS, 0, 2, .6)
    # 0:32 the ground takes him: every bar a step lower, until only the low C is left
    s = p.section(3, t0=32.0, t1=38.6); d = [(0, 1), (1, .72), (2, .6), (2.7, .8), (3, .3)]; c = 'Cm:2 Bm:2 Bbm:2 Am:2 Abm:2 G7b9/G:2'
    s.pad('vln1.trem vln2.trem vla.trem', c, 'C4', 'C6', 5, dyn=d, add=-.08); s.pad('horn trb2 choir', c, 'G2', 'G4', 4, dyn=d, add=-.04); s.bass('cb tuba organ', c, 'G1', dyn=d); [s.mel('trb', FALL, i / 2, -i, dyn=d) for i in range(5)]; s.hit('drum', 0, 1).hit('crash', 0, .8).hit('drum', 1, .9).hit('drum', 2, .9).hit('drum', 2.72, 1).hit('gong', 2.72, .9).roll('C2', 0, 2.7, d, -.1)
    # 0:38 the market, the bells, called home: their tune in the major, quietly; from 0:49 a hymn that gathers voices as the roofs go up
    s = p.section(8, t0=38.6, t1=57.6); d = [(0, .32), (2, .4), (4.4, .5), (5.1, .82), (6.4, .9), (7.2, .66), (8, .46)]
    s.mel('horn', TOWN, 0, dyn=d, add=.06).mel('vc', TOWN, 0, -12, dyn=d); s.mel('vln1', TOWN.replace('G3:1 C4:1.5 D4:.5 E4:1 | G4:2 F4:1 E4:1', 'r:8'), 0, 12, dyn=d).mel('trp', 'r:12 | r:2 D4:2 | C4:1.5 B3:.5 A3:1 G3:1 | E4:3 D4:1 | r:8', 0, 12, dyn=d, add=-.05); s.pad('vln2 vla', TOWN_C, 'G3', 'G5', 4, dyn=d, add=-.08); s.pad('trb trb2', TOWN_C, 'G2', 'G3', 3, 0, dyn=[(0, .2), (3, .55), (5, .8), (6, .4), (8, .3)]); s.bass('cb tuba', TOWN_C, 'E1', dyn=d); s.pad('choir', 'F:2 Dm:2 G:4 Am:2 Em:2 C/G:2 G:2 F:2 D7/F#:2 G:4', 'C4', 'G5', 4, 2, dyn=d)
    s.figure('harp', TOWN_C, 'C3', (0, 2, 4, 6, 8, 6, 4, 2), .5, dyn=d, add=.06).figure('vla.spic', TOWN_C, 'C3', (0, 2, 3, 2), .5, dyn=d, add=-.1); s.run('vln2', 'G4', 'D5', 'C', 3, 2, .6).run('vln1 vln2', 'G4', 'C6', 'C', 5, 3, .8).hit('crash', 5, .55).hit('drum', 5, .5).roll('G2', 4, 1, [(4, .2), (5, .65)]).hit('swell.short', 5, .6, True)
    s.mel('bsn tuba', 'C3:1.5 C3:.5 Ab3:2 | G3:3 r:1', 0, -12, dyn=.42).bass('organ', 'C:8', 'C1', 0, dyn=.45)   # he lies underneath and listens
    # 0:57 the prosperous town, bright; something walks in it out of step
    s = p.section(3, t0=57.6, t1=66.6); d = [(0, .62), (1, .6), (2, .5), (3, .62)]; c = 'C:4 C:2 Ab/C:2 Fm/C:2 Db/C:2'
    s.mel('fl ob', 'E5:1.5 F5:.5 G5:1 C6:1 | B5:1 A5:1 G5:2 | r:4', 0, dyn=d); s.pad('vln1 vln2 vla', c, 'G3', 'G5', 4, dyn=d, add=-.14); s.figure('harp', 'C:4 C:2 Ab/C:2', 'C3', (0, 2, 4, 6, 8, 7, 5, 3), .5, dyn=d); s.bass('cb vc', c, 'C2', dyn=d, add=-.06)
    s.beat('cb.pizz', 'C2', (0, 1, 2, 3), 1, 2, .5).beat('vc.pizz', 'C3', (0, 1, 2, 3), 1, 2, .45); s.mel('trb tuba', 'C3:1.5 C3:.5 Ab3:2 | G3:2.5 Gb3:.5 Eb3:1', 1, dyn=[(1, .4), (3, .66)]); s.pad('vln2.trem vla.trem', 'Fm/C:2 Db/C:2', 'C4', 'C5', 3, 2, dyn=d); s.hit('scrape', 1.1, .5).beat('timp', 'C2', (0, 2), 2, 1, .4)
    # 1:06 snow, rot: his tune climbing step by step over a stamping bass
    s = p.section(2, t0=66.6, t1=71.4); d = [(0, .62), (2, .98)]; s.mel('trb horn', 'Eb4:1.5 Eb4:.5 Cb5:2 | Bb4:2.5 A4:.5 Gb4:1', 0, -12, dyn=d, add=.05).mel('trp', 'Eb4:1.5 Eb4:.5 Cb5:2 | Bb4:2.5 A4:.5 Gb4:1', 0, 0, dyn=d, add=-.1); c = 'Ebm:2 B/D#:2 | Ebm:2 F#m/C#:2'
    s.pad('vln1.trem vln2.trem vla.trem', c, 'C4', 'C6', 6, dyn=d, add=-.05); s.pad('choir trb2', c, 'G3', 'G5', 4, dyn=d, add=-.08); s.bass('cb tuba organ', c, 'C#1', dyn=d); s.beat('vc.spic', 'Eb3', ANVILS, 0, 2, d).beat('timp', 'Eb2', (0, 1, 1.5, 2, 3, 3.5), 0, 2, d, -.08).beat('anvil', 'C4', (0, 2), 0, 2, .55); s.run('vln1 vln2', 'G4', 'C6', 'C', 2, 3, .95).hit('swell', 2, 1, True).roll('G2', 1.5, .5, [(1.5, .4), (2, 1)])
    # 1:11 the Beast: a gallop in nine
    s = p.section(4, t0=71.4, t1=77.0, beats=3); d = [(0, 1), (3, .95), (4, .8)]; c = 'Cm:3 Eb:3 Ab:3 G:3'; wing = 'C4:.75 G3:.25 C4:.5 Eb4:1.5 | Eb4:.75 C4:.25 Eb4:.5 G4:1.5 | G4:.75 Eb4:.25 G4:.5 C5:1.5 | B4:3'
    s.mel('horn trb trp', wing, 0, dyn=d); s.figure('vln1 vln2', c, 'C5', (0, 1, 2, 3, 4, 5, 4, 3, 2, 1, 2, 1), .25, dyn=d, add=-.06); s.figure('vla.spic vc.spic', c, 'C3', (0, None, 1, 2, 2, 2), .25, dyn=d); s.pad('trb2', c, 'G2', 'G3', 3, dyn=d, add=-.1); s.bass('cb tuba', c, 'Eb1', dyn=d); s.pad('choir', c, 'C4', 'G5', 4, dyn=d); [s.hit('crash', b, .8 if b % 2 == 0 else .5).hit('drum', b, .85) for b in range(4)]; s.figure('timp', c, 'E2', (0, None, None, 0, None, 0, 0, None, 0, None, 0, 0), .25, dyn=d, add=-.1); s.hit('drum', 3.0, 1).hit('gong', 3.0, .8)
    # 1:17 the trees; then one player after another falls silent
    s = p.section(1, t0=77.0, t1=79.8); d = [(0, .6), (1, .7)]; s.pad('vln1.trem vln2.trem vla.trem', 'F#dim7:2 Fdim7:2', 'F#3', 'A5', 6, dyn=d); s.bass('cb organ', 'F#dim7:4', 'F#1', dyn=d); s.mel('bsn cl', 'F#3:1 A3:.5 G#3:.5 G3:1 F#3:1', 0, dyn=.55); s.hit('bow', 0, .7).hit('rub', 0, .7)
    s = p.section(4, t0=79.8, t1=90.4); d = [(0, .56), (1, .46), (2, .34), (3, .2), (4, .1)]
    s.mel('vln1', 'G4:1 C5:1.5 D5:.5 Eb5:1 | G5:2 F5:1 Eb5:1 | r:8', 0, dyn=d, add=.06).mel('vln2', 'r:8 | Ab4:1.5 G4:.5 F4:1 r:1 | r:4', 0, dyn=d, add=.06).mel('cl', 'r:12 | C5:1 B4:3', 0, dyn=.24); s.pad('vla vc', 'Cm:4 Cm/Eb:2 Bb:2 Fm/C:4 r:4', 'C3', 'G4', 4, dyn=d, add=-.08); s.pad('choir', 'Cm:4 Db/C:4 Cm:8', 'G3', 'Eb4', 3, dyn=[(0, .3), (3, .16), (4, .05)]); s.bass('cb', 'Cm:16', 'C2', dyn=[(0, .4), (4, .14)]).bass('organ', 'Cm:16', 'C1', dyn=[(0, .4), (4, .26)]); s.beat('timp', 'C2', (0, .5), 2, 2, .2)
    # 1:30 silence but for one low note; "He is back"; and then the blow
    s = p.section(1, t0=90.4, t1=93.0); s.bass('organ', 'Cm:4', 'C1', dyn=.2); s.hit('swell.short', 1, .8, True); s.roll('C2', .72, .28, [(.72, .1), (1, .9)])
    # 1:33 the hunt: their tune, quick, over a running bass, up a step each time
    s = p.section(8, t0=93.0, t1=108.2); d = [(0, .66), (3, .72), (5.5, .92), (6.2, .55), (7.2, .62), (8, .98)]; c = 'Cm:4 Cm/Eb:2 Bb:2 | Dm:4 Dm/F:2 C:2 | Em:4 | F#m:4 | G#dim7:4 | G7:4'
    s.hit('drum', 0, 1).hit('gong', 0, .8).hit('crash', 0, .7); s.figure('vc.spic cb.spic', c, 'C2', (0, 0, 1, 0, 2, 0, 1, 0), .5, dyn=d).figure('vla.spic vln1.spic', c, 'C4', (0, 2, 1, 2, 3, 2, 1, 2), .25, dyn=d, add=-.1)
    s.mel('horn', 'G3:1 C4:1.5 D4:.5 Eb4:1 | G4:2 F4:1 Eb4:1 | A3:1 D4:1.5 E4:.5 F4:1 | A4:2 G4:1 F4:1 | B3:1 E4:1.5 F#4:.5 G4:1 | C#4:1 F#4:1.5 G#4:.5 A4:1', 0, dyn=d, add=.05).mel('vln2 trp', 'A3:1 D4:1.5 E4:.5 F4:1 | A4:2 G4:1 F4:1 | B3:1 E4:1.5 F#4:.5 G4:1 | C#4:1 F#4:1.5 G#4:.5 A4:1', 2, 12, dyn=d, add=-.1)
    s.bass('cb', c, 'E1', dyn=d); s.pad('trb2', c, 'G2', 'G3', 3, dyn=d, add=-.14); s.beat('timp', 'C2', (0, 1.5, 2, 3), 0, 2, d, -.1).beat('timp', 'D2', (0, 1.5, 2, 3), 2, 2, d, -.08).beat('timp', 'E2', (0, .5, 1.5, 2, 2.5, 3), 4, 2, d, -.06); [s.hit('drum', b, .6).hit('crash', b, .4) for b in (2, 4, 5)]
    s.pad('vln2.trem vla.trem choir', 'G#dim7:4 G7:4', 'C4', 'G5', 5, 6, dyn=d); s.mel('trb tuba', 'C3:1.5 C3:.5 Ab3:2 | G3:4', 6, dyn=[(6, .6), (8, .95)]); s.hit('gong', 6, .6); s.roll('G2', 7, 1, [(7, .2), (8, 1)]).hit('swell', 8, 1, True).run('vln1', 'G4', 'C6', 'C', 8, 3, .9)
    # 1:48 the globe: everybody, both tunes together
    s = p.section(6, t0=108.2, t1=120.0); d = [(0, .98), (1.6, .8), (2.6, .9), (4, .98), (6, 1)]; c = 'Cm:2 Ab/C:2 | Cm:2.5 Ebm/Bb:1.5 | Bbm:2 Db/Ab:2 | Fm:4 | Ab:2 F#dim7:2 | G7b9/G:4'; hi = 'G4:1 C5:1.5 D5:.5 Eb5:1 | G5:2 Gb5:1 Eb5:1 | F5:1.5 Eb5:.5 Db5:2 | C5:1.5 Ab5:.5 G5:1 F5:1 | Eb5:2 C5:2 | B4:4'
    s.mel('trb horn', FORSAKEN + ' | Ab4:1.5 Ab4:.5 A4:2 | B4:4', 0, -12, dyn=d).mel('trp', FORSAKEN + ' | Ab4:1.5 Ab4:.5 A4:2 | B4:4', 0, dyn=d, add=-.05).mel('vln1 vln2', hi, 0, dyn=d).mel('vln1', hi, 0, 12, dyn=d, add=-.08); s.pad('vla.trem', c, 'C4', 'C5', 3, dyn=d); s.pad('trb2 horn', c, 'G2', 'G3', 3, dyn=d, add=-.1); s.pad('choir', c, 'C4', 'C6', 5, dyn=d); s.bass('tuba cb organ', c, 'F1', dyn=d)
    s.figure('harp', c, 'C3', (0, 2, 4, 6, 8, 7, 5, 3), .5, dyn=d); s.beat('vc.spic', 'C3', ANVILS, 0, 2, d); s.figure('timp', c, 'E2', (0, None, None, 0, 0, None, 0, None), .5, dyn=d, add=-.12); [s.hit('crash', b, .8).hit('drum', b, .9) for b in (0, 2, 4, 5)]; s.hit('gong', 0, .8).roll('G2', 5, 1, [(5, .5), (6, 1)]).hit('swell', 6, 1, True)
    # 2:00 cut dead. A low breath, the word, and what answers it
    s = p.section(2, t0=120.6, t1=124.2); s.bass('organ', 'Cm:8', 'C1', dyn=[(0, .3), (2, .5)]).bass('cb.trem', 'Cm:8', 'C2', dyn=[(0, .12), (1.2, .3), (2, .55)]); s.beat('timp', 'C2', (0, .5), 0, 2, .3); s.hit('rub', 0, .6).hit('swell.short', 2, .7, True)
    s = p.section(1, t0=124.2, t1=126.6); d = [(0, 1), (.5, .7), (1, .4)]; s.hit('gong', 0, 1).hit('drum', 0, 1).hit('crash', 0, .8); s.pad('horn trb trb2 trp', 'Bdim7/C:4', 'C3', 'C5', 6, dyn=d); s.pad('vln1.trem vln2.trem vla.trem choir', 'Bdim7/C:4', 'C4', 'C6', 6, dyn=d); s.bass('cb tuba organ', 'Bdim7/C:4', 'C2', dyn=d)
    # 2:06 the title: his tune's first four notes, and a bare C
    s = p.section(2, t0=126.6, t1=131.4); d = [(0, .95), (.8, .75), (1.2, .5), (2, .1)]; s.hit('drum', 0, 1).hit('gong', 0, .9).hit('crash', 0, .6); s.mel('trb tuba horn', 'C4:1.5 C4:.5 Ab4:2 | G4:4', 0, -12, dyn=d); s.pad('vln1 vln2 vla choir', 'Cm:2 Ab/C:2 C5:4', 'C4', 'C6', 5, dyn=d, add=-.06); s.bass('cb organ tuba', 'Cm:8', 'C2', dyn=d); s.roll('C2', 0, 1.5, d, -.15)
    return p


if __name__ == '__main__':
    p = write(); x = p.play(tail=2); n = int(LENGTH * o.FS); x = np.pad(x, ((0, max(0, n - len(x))), (0, 0)))[:n]; x = o.master(x, -16, ride=.15)
    def silent(a, b, c, e, to=0.):   # down between a and b, back up between c and e
        t = np.arange(n) / o.FS; return np.interp(t, [a, b, c, e], [1, to, to, 1])[:, None]
    x = x * silent(119.85, 120.05, 120.5, 120.7) * silent(89.2, 90.5, 92.0, 92.6, .12); f = int(1.2 * o.FS); x[-f:] *= np.linspace(1, 0, f)[:, None]; sf.write(sys.argv[1], x, o.FS, subtype='PCM_24'); print(p.levels); print('loudness every 6 s', [round(20 * np.log10(np.sqrt((x[i:i + 6 * o.FS] ** 2).mean()) + 1e-6)) for i in range(0, n, 6 * o.FS)])
