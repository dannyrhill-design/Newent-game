"""The music of the catacombs' two films, cut to their times: the Triumph of the Forsaken (4:50) and the failure (0:48), which dies away with the last words, and the longer
failure still to be filmed, fall (1:46).
It uses the tunes of catacombs.py: here FORSAKEN comes in the major at last. The times are those of the thread that makes the films.
Usage: films.py <folder to write triumph.wav, failure.wav, fall.wav and smash.wav to> [only these names]"""
import sys
import numpy as np, soundfile as sf
import orchestra as o
from catacombs import ANVILS, BLOOD, BLOOD_C, FORSAKEN, FORSAKEN_C, RISING, RISING_C, THRONE, THRONE_C
from score import Score

GLORY, GLORY_C = 'C4:1.5 C4:.5 A4:2 | G4:2.5 A4:.5 B4:1 | C5:1.5 B4:.5 A4:2 | G4:4', 'C:2 F/C:2 | C:2.5 G/B:1.5 | Am:2 F:2 | C/G:2 G:2'   # FORSAKEN, crowned
HEAD, HEAD_C = 'C4:1.5 C4:.5 A4:2 | G4:4', 'C:2 F/C:2 | C:4'


def tutti(s, tune, chords, bar, bars, tr=0, dyn=.95, choir=True, gallop=True, low='E1'):
    """Everybody: the tune in the brass, the chords above and below it, and the strings on fire."""
    s.mel('horn trb', tune, bar, tr - 12, dyn=dyn).mel('trp', tune, bar, tr, dyn=dyn, add=-.06).mel('vln1', tune, bar, tr + 12, dyn=dyn, add=-.02); s.pad('trb2 horn', chords, 'G2', 'G3', 3, bar, tr, dyn=dyn, add=-.12); s.pad('vln2.trem vla.trem', chords, 'C4', 'C6', 5, bar, tr, dyn=dyn, add=-.02)
    s.bass('tuba cb', chords, low, bar, tr, dyn=dyn).bass('organ', chords, 'E1', bar, tr, dyn=dyn, add=-.1); s.figure('vc.spic vla.spic', chords, 'C3', (0, 2, 3, 4, 5, 4, 3, 2), .5, bar, tr, dyn=dyn); s.figure('harp', chords, 'C3', (0, 2, 4, 6, 8, 7, 5, 3), .5, bar, tr, dyn=dyn)
    if choir: s.pad('choir', chords, 'C4', 'C6', 5, bar, tr, dyn=dyn)
    if gallop: s.figure('horn.short trb.short', chords, 'C3', (0, None, None, 0, 1, None, None, 1), .25, bar, tr, dyn=dyn, add=-.1)
    s.hit('crash', bar, .85).hit('drum', bar, .9); s.figure('timp', chords, 'E2', (0, None, None, 0, 0, None, 0, None), .5, bar, tr, dyn=dyn, add=-.1)


def triumph():
    p = Score(21)
    # seven statues turn to gold: seven calls, five seconds apart, each in a higher key and with more players
    s = p.section(14, t0=0, t1=35); d = [(0, .4), (6, .58), (14, .92)]
    for i, tr in enumerate((1, 3, 4, 6, 8, 9, 11)):
        bar = 2 * i; s.mel(('horn', 'horn', 'trb', 'horn trb', 'horn trb', 'horn', 'horn')[i], HEAD, bar, tr - 12, dyn=d, add=.06); s.pad('vln1.trem', HEAD_C, 'C5', 'C6', 2, bar, tr, dyn=d, add=-.1); s.pad('vln2.trem vla.trem', HEAD_C, 'G3', 'C5', 3, bar, tr, dyn=d, add=-.12); s.pad('vc trb2', HEAD_C, 'C3', 'C4', 3, bar, tr, dyn=d, add=-.12); s.bass('cb tuba' if i > 1 else 'cb', HEAD_C, 'F1', bar, tr, dyn=d)
        s.figure('harp', HEAD_C, 'C3', (0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 9, 8, 7, 6, 5), .25, bar, tr, dyn=d, add=.1); s.hit('crash', bar, .3 + .07 * i).hit('drum', bar, .3 + .07 * i)
        if i > 2: s.mel('trp', HEAD, bar, tr, dyn=d, add=-.04)
        if i > 1: s.pad('choir', HEAD_C, 'C4', 'C5' if i < 5 else 'G5', 4, bar, tr, dyn=d)
        s.mel('fl', 'r:2 C6:1 F6:1 | E6:4', bar, tr if tr < 6 else tr - 12, dyn=d)
    s.roll('F#2', 12, 2, [(12, .2), (14, .7)]).hit('swell', 14, .7, True)
    # seven vials in a ring, turning; at 47 s they break
    s = p.section(5, t0=35, t1=47); d = [(0, .3), (4, .55), (5, .7)]
    s.mel('vc cl', BLOOD, 0, -8, dyn=d, add=.1).mel('vln1 ob', BLOOD, 2, -1, dyn=d, add=.1); s.pad('vla.trem vln2.trem', BLOOD_C, 'E3', 'E5', 4, 0, 4, dyn=d, add=-.1).pad('vla.trem vln2.trem', BLOOD_C, 'E3', 'E5', 4, 2, 11, dyn=d, add=-.1); s.bass('cb', BLOOD_C, 'E1', 0, 4, dyn=d).bass('cb', BLOOD_C, 'E1', 2, 11, dyn=d)
    s.figure('harp', BLOOD_C, 'E3', (0, 2, 4, 6, 7, 5, 3, 1), .25, 0, 4, dyn=d, add=.1).figure('harp', BLOOD_C, 'E3', (0, 2, 4, 6, 7, 5, 3, 1), .25, 2, 11, dyn=d, add=.1); s.pad('vln1.trem vln2.trem vla.trem horn choir', 'F#dim7:4', 'C4', 'C6', 5, 4, dyn=d); s.bass('cb trb2', 'F#dim7:4', 'F#1', 4, dyn=d); s.hit('swell.short', 5, .7, True)
    # the blood runs together and gathers itself
    s = p.section(5, t0=47, t1=60); d = [(0, .3), (1, .34), (3, .55), (5, .98)]; c = 'G7:4 Ab:4 F#dim7/G:4 Cm/G:4 G7b9/G:4'
    s.hit('crash', 0, .7).hit('gong', 0, .5); s.figure('vc.spic cb.spic', c, 'G2', (0, 1, 2, 1, 3, 2, 1, 2), .25, dyn=d); s.pad('vla.trem vln2.trem', c, 'G3', 'G5', 4, dyn=d, add=-.05); s.pad('horn trb2', c, 'G2', 'G4', 4, dyn=d, add=-.08); s.bass('cb organ', 'G7:20', 'G1', dyn=d); s.pad('choir', 'F#dim7/G:4 Cm/G:4 G7b9/G:4', 'C4', 'G5', 4, 2, dyn=d)
    s.mel('trb tuba', 'G2:4 | Ab2:4 | A2:2 C3:2 | C3:2 Eb3:2 | F3:2 Ab3:1 B3:1', 0, dyn=d); s.run('vln1 vln2', 'G3', 'G5', 'C', 4, 4, .5).run('vln1 vln2', 'G4', 'C6', 'C', 5, 3, .9).roll('G2', 1, 4, d, -.05).hit('swell', 5, .95, True)
    # the column
    s = p.section(8, t0=60, t1=80); s.hit('gong', 0, 1).hit('drum', 0, 1); tutti(s, GLORY, GLORY_C, 0, 4, 0, .98); tutti(s, GLORY.replace('G4:4', 'Ab4:4'), GLORY_C.replace('C/G:2 G:2', 'Fm:4'), 4, 4, 0, [(4, .95), (7, .95), (8, .55)]); s.hit('swell', 4, .8, True)
    # night over Newent
    s = p.section(3, t0=80, t1=92); d = [(0, .3), (3, .24)]; c = 'Cm:4 Ab/C:4 Db/C:4'; s.bass('cb', c, 'C2', dyn=d).bass('organ', 'Cm:12', 'C1', dyn=.5); s.pad('choir', c, 'G3', 'Eb4', 3, dyn=d); s.pad('vc.trem', c, 'C3', 'Ab3', 2, dyn=d, add=-.05); s.mel('cl', 'r:2 G3:.5 Eb4:1 D4:.5 | Db4:2 C4:2 | r:4', 0, dyn=.4); s.beat('timp', 'C2', (0, .5, 1), 1, 1, .3).hit('bow', 0, .5)
    # the Market House falls in
    s = p.section(4, t0=92, t1=108); d = [(0, 1), (.6, .85), (1.4, .4), (2, .28), (4, .4)]; c = 'Bdim7/C:4 Cm:4 Ab/C:4 G7/D:4'
    s.pad('horn trb trb2 trp', 'Bdim7/C:4', 'C3', 'C5', 5, dyn=d); s.pad('vln1.trem vln2.trem vla.trem', c, 'C4', 'C6', 5, dyn=d, add=-.05); s.bass('cb tuba', c, 'C2', dyn=d).bass('organ', 'Cm:16', 'C1', dyn=.8); s.hit('gong', 0, 1).hit('drum', 0, 1).hit('crash', 0, 1).roll('C2', 0, 2, d).roll('G2', 3, 1, [(3, .1), (4, .4)]); s.mel('trb tuba', 'C2:1.5 C2:.5 Ab2:2 | G2:4', 2, 0, dyn=.42)
    # he climbs out, and stands
    s = p.section(12, t0=108, t1=142); d = [(0, .36), (4, .55), (8, .78), (12, 1)]
    for bar, tr, low, name in ((0, 0, 'C2', 'Cm'), (4, 3, 'Eb2', 'Ebm'), (8, 6, 'F#1', 'F#m')):
        s.mel('trb tuba' if bar < 8 else 'trb horn', FORSAKEN, bar, tr - 12, dyn=d, add=.06); s.pad('horn' if bar < 8 else 'horn trp', FORSAKEN_C, 'G3', 'C5' if bar else 'G4', 3, bar, tr, dyn=d, add=-.1); s.pad('vla.trem vln2.trem', FORSAKEN_C, 'C4', 'C5' if bar < 8 else 'C6', 4, bar, tr, dyn=d, add=-.08); s.bass('cb', FORSAKEN_C, 'E1', bar, tr, dyn=d); s.beat('vc.spic', low, ANVILS, bar, 4, d).beat('timp', low[:-1] + '2', (0, 1.5, 2), bar, 4, d, -.1); s.hit('drum', bar, .5 + bar * .04)
        if bar > 3: s.mel('trp', FORSAKEN, bar, tr, dyn=d, add=-.1); s.pad('choir', FORSAKEN_C, 'C4', 'C6', 4, bar, tr, dyn=d)
    s.run('vln1', 'G3', 'G4', 'C', 4, 2, .5).run('vln1 vln2', 'G4', 'G5', 'C', 8, 2, .7).run('vln1 vln2', 'G4', 'C6', 'C', 12, 4, .95).roll('G2', 11, 1, [(11, .5), (12, 1)]).hit('swell', 12, 1, True)
    # his arm goes up; the chord stands while he roars
    s = p.section(4, t0=142, t1=152); d = [(0, 1), (.5, .9), (1.2, .5), (3, .42), (4, .55)]; s.hit('gong', 0, 1).hit('drum', 0, 1).hit('crash', 0, 1)
    s.pad('horn trb trp', 'C:16', 'G3', 'E5', 5, dyn=d); s.pad('choir vln1.trem vln2.trem vla.trem', 'C:16', 'C4', 'G6', 7, dyn=d); s.bass('tuba cb', 'C:16', 'C2', dyn=d).bass('organ', 'C:16', 'C1', dyn=.9).roll('C2', 0, 4, d, -.1)
    # the fire runs from his hands
    s = p.section(6, t0=152, t1=170); d = [(0, .5), (6, .95)]; c = 'C:4 Eb:4 F#:4 A:4 Ab:4 G7:4'
    s.figure('vln1.spic', c, 'C5', (0, 1, 2, 3, 4, 3, 2, 1), .25, dyn=d); s.figure('vla.spic', c, 'C4', (0, 1, 2, 3, 4, 3, 2, 1), .25, dyn=d); s.pad('vln2.trem', c, 'C5', 'C6', 3, dyn=d); s.pad('horn trb2', c, 'G2', 'G4', 5, dyn=d, add=-.05); s.pad('choir', c, 'C4', 'G5', 4, dyn=d); s.bass('cb tuba organ', c, 'Eb1', dyn=d)
    for bar, tr in ((0, 0), (1, 3), (2, 6), (3, 9)): s.mel('trp', 'C4:1.5 C4:.5 G4:2', bar, tr, dyn=d); s.hit('crash', bar, .4 + bar * .08)
    s.mel('trp horn', 'Eb4:1.5 Eb4:.5 C4:2 | D4:1 F4:1 G4:2', 4, dyn=d); s.roll('G2', 4, 2, [(4, .2), (6, .9)]).hit('swell', 6, 1, True); s.run('vln2', 'G4', 'G5', 'C', 6, 2, .9)
    # the town burns
    s = p.section(20, t0=170, t1=224); d = [(0, 1), (8, .95), (16, 1), (20, 1)]; s.hit('gong', 0, 1); tutti(s, THRONE, THRONE_C, 0, 8, 0, d); tutti(s, GLORY, GLORY_C, 8, 4, 3, d); tutti(s, FORSAKEN, FORSAKEN_C, 12, 4, 0, d); tutti(s, GLORY.replace('G4:4', 'C5:4'), GLORY_C.replace('C/G:2 G:2', 'C:4'), 16, 4, 0, d)
    s.run('vln2', 'G4', 'G5', 'C', 8, 2, .9).run('vln2', 'G4', 'C6', 'C', 16, 4, .95).roll('C2', 19, 1, d).hit('swell', 16, .9, True).hit('drum', 4, .9).hit('crash', 4, .7).hit('crash', 6, .7).hit('crash', 14, .7).hit('crash', 18, .8).hit('crash', 19, .9)
    # black, and the words
    s = p.section(15, t0=224, t1=286); d = [(0, .9), (.4, .45), (1.5, .26), (3, .2), (15, .16)]; c = 'Cm:16 Ab/C:8 Cm:8 Fm/C:8 Cm:20'
    s.hit('gong', 0, .9).hit('drum', 0, .9); s.bass('cb', 'Cm:60', 'C2', dyn=d).bass('organ', 'Cm:60', 'C1', dyn=[(0, .7), (3, .45), (15, .4)]); s.pad('vc trb2', 'Cm:4', 'C3', 'C4', 3, dyn=d); s.pad('vc choir', c, 'C3', 'Eb4', 3, dyn=d, add=-.03); s.mel('cl', 'G3:1 Eb4:2 D4:1 | Db4:2 C4:2', 12.5, dyn=.2)
    return p


def failure():
    p = Score(22); s = p.section(4, t0=0, t1=16); d = .97; s.hit('gong', 0, 1)   # the statues crumble
    s.mel('trb horn', FORSAKEN, 0, -12, dyn=d).mel('trp', FORSAKEN, 0, dyn=d, add=-.06).mel('vln1', FORSAKEN, 0, 12, dyn=d); s.pad('trb2 horn', FORSAKEN_C, 'G2', 'G3', 3, dyn=d, add=-.1); s.pad('vln2.trem vla.trem choir', FORSAKEN_C, 'C4', 'C6', 5, dyn=d); s.bass('tuba cb', FORSAKEN_C, 'Bb1', dyn=d).bass('organ', FORSAKEN_C, 'E1', dyn=.9); s.beat('vc.spic', 'C3', ANVILS, 0, 3, d).beat('timp', 'C2', (0, .5, 1, 1.5, 2, 2.5, 3, 3.5), 0, 4, d, -.1)
    for bar in range(4): s.hit('crash', bar, .8).hit('drum', bar, .95).hit('drum', bar + .5, .7)
    s.run('vln2', 'G4', 'G5', 'C', 2, 2, .9).roll('G2', 3, 1, [(3, .5), (4, 1)]).hit('swell', 4, .9, True)
    s = p.section(6, t0=16, t1=34, bpm1=None); d = [(0, .92), (5, .96), (6, 1)]   # everything falls, a half step at a time
    c = 'Cm:2 Bm:2 Bbm:2 Am:2 Abm:2 Gm:2 F#m:2 Fm:2 Em:2 Ebm:2'; s.pad('vln2.trem vla.trem', c, 'C4', 'C6', 5, dyn=d); s.pad('choir horn trb2', c, 'G3', 'G5', 4, dyn=d, add=-.03); s.bass('cb tuba organ', c, 'Eb1', dyn=d)
    for i in range(10): s.mel('trb', 'C4:.75 G3:.25 Eb4:1', i / 2, -i, dyn=d).mel('trp', 'C5:.75 G4:.25 Eb5:1', i / 2, -i, dyn=d).mel('vln1', 'Eb6:.5 C6:.5 G5:.5 Eb5:.5', i / 2, -i, dyn=d); s.hit('drum', i / 2, .9); s.hit('crash', i / 2, .6) if i % 2 == 0 else None; s.put('timp', 48 - i, i * 2, 1, .95)
    s.pad('vln1.trem vln2.trem vla.trem', 'Bdim7/C:4', 'C4', 'C7', 8, 5, dyn=d); s.pad('horn trb trb2 trp choir', 'Bdim7/C:4', 'C3', 'F5', 7, 5, dyn=d); s.bass('cb tuba organ', 'Bdim7/C:4', 'C2', 5, dyn=d).roll('C2', 5, 1, [(5, .7), (6, 1)]).hit('swell', 6, 1, True).hit('gong', 5, 1).hit('crash', 5, 1)
    dark(p, 34); return p


def fall():
    """The longer failure, 1:46: the hour runs out, seven statues burst, a race through falling tunnels, he rises and is dragged down, the pit, dawn above, and the words."""
    p = Score(23); s = p.section(3, t0=0, t1=9); d = [(0, .16), (2, .4), (3, .8)]   # the last grain falls; the candles go out room by room
    for b in range(9): s.hit('anvil', b / 3, .18 + .05 * b)
    s.pad('vln1.trem vln2.trem', 'Cm:4 | Ab/C:4 | Bdim7/C:4', 'C4', 'C6', 4, dyn=d); s.pad('choir', 'Cm:4 | Ab/C:4 | Bdim7/C:4', 'C3', 'C5', 4, dyn=d, add=-.05); s.bass('cb organ', 'Cm:4 | Ab/C:4 | Bdim7/C:4', 'C2', dyn=d); s.mel('vc', 'C4:1.5 C4:.5 Ab4:2 | G4:2.5 Gb4:.5 Eb4:1 | D4:4', 0, -12, dyn=d, add=.1); s.roll('C2', 1, 2, [(1, .2), (3, 1)]).hit('swell', 3, .95, True)
    at = 9.; CALL = 'C4:.75 C4:.25 Ab4:2 G4:1'   # the seven statues, each sooner and higher than the last
    for i, long in enumerate((4.2, 3.8, 3.4, 3.1, 2.8, 2.5, 2.2)):
        s = p.section(1, t0=at, t1=at + long); d = .78 + .03 * i; s.hit('gong', 0, .7 + .04 * i).hit('crash', 0, .8).hit('drum', 0, .95).hit('drum', .5, .8).hit('drum', .75, .85); s.mel('trb horn', CALL, 0, i - 12, dyn=d).pad('trb2 horn', 'Cm:1 Ab/C:2 Cm/G:1', 'G2', 'G3', 3, tr=i, dyn=d, add=-.1); s.pad('vln2.trem vla.trem choir', 'Cm:1 Ab/C:2 Cm/G:1', 'C4', 'C6', 5, tr=i, dyn=d)
        s.bass('tuba cb organ', 'Cm:1 Ab/C:2 Cm/G:1', 'C2', tr=i, dyn=d)
        if i > 1: s.mel('trp', CALL, 0, i, dyn=d, add=-.06).mel('vln1', CALL, 0, i + 12, dyn=d)
        at += long
    s = p.section(8, t0=31, t1=47); d = [(0, .78), (4, .88), (8, 1)]   # the race: strings at a gallop, and the souls set free above them
    c = 'Cm:3 Dm7b5/Ab:1 | Db/Ab:2 G7:2 | Cm:3 G/B:1 | Ab:4 | Cm/G:3 D7/F#:1 | G:4 | Fm:2 G7:2 | G7:4'; s.figure('vc.spic vla.spic', c, 'C3', (0, 2, 3, 4, 5, 4, 3, 2), .5, dyn=d); s.figure('horn.short trb.short', c, 'C3', (0, None, None, 0, 1, None, None, 1), .25, dyn=d, add=-.12); s.figure('timp', c, 'E2', (0, None, 0, 0, None, 0, 0, None), .5, dyn=d, add=-.12); s.bass('cb tuba', c, 'E1', dyn=d)
    souls = 'G4:1 Eb5:2 D5:1 | Db5:2 C5:1 B4:1 | C5:3 D5:1 | Eb5:1.5 D5:.5 C5:1 Ab4:1 | G4:3 F#4:1 | G4:4 | Ab4:1.5 G4:.5 F4:1 D4:1 | G4:4'; s.mel('vln1', souls, 0, 12, dyn=d).mel('trp horn', souls, 0, 0, dyn=d, add=-.12); s.pad('choir vln2.trem', c, 'C4', 'C6', 5, dyn=d)
    for b in range(8): s.hit('drum', b, .8).hit('crash', b, .55)
    s.hit('swell', 8, 1, True)
    s = p.section(6, t0=47, t1=59, bpm1=None)   # he stands up from his throne: his own tune as it should have been, in the major, with everybody
    tutti(s, GLORY + ' | C4:1.5 C4:.5 A4:2 | G4:4', GLORY_C + ' | C:2 F/C:2 | C:4', 0, 6, dyn=.97)
    for b in range(6): s.hit('gong' if b == 0 else 'crash', b, .9)
    s = p.section(4, t0=59, t1=70); d = [(0, 1), (2, .9), (3, .7), (4, .4)]   # the souls pull him down, and he is ash
    c = 'Abm:2 Gm:2 | F#m:2 Fm:2 | Em:2 Ebm:2 | Bdim7/C:4'; s.mel('trb horn', 'C4:1.5 C4:.5 Ab4:2 | G4:2.5 Gb4:.5 Eb4:1 | F4:1.5 Eb4:.5 Db4:2 | C4:4', 0, -12, dyn=d); s.pad('vln1.trem vln2.trem vla.trem choir', c, 'C4', 'C7', 7, dyn=d); s.pad('trb2', c, 'G2', 'G3', 3, dyn=d, add=-.1); s.bass('cb tuba organ', c, 'Eb1', dyn=d)
    for b in range(3): s.hit('drum', b, .95).hit('drum', b + .5, .8).hit('crash', b, .8)
    s.roll('C2', 3, 1, [(3, .3), (4, 1)]).hit('swell', 4, 1, True)
    s = p.section(6, t0=70, t1=82); d = [(0, .95), (5, 1), (6, 1)]   # ring by ring into the pit
    c = 'Cm:2 Bm:2 Bbm:2 Am:2 Abm:2 Gm:2 F#m:2 Fm:2 Em:2 Ebm:2 Bdim7/C:4'; s.pad('vln2.trem vla.trem', c, 'C4', 'C6', 5, dyn=d); s.pad('choir horn trb2', c, 'G3', 'G5', 4, dyn=d, add=-.03); s.bass('cb tuba organ', c, 'Eb1', dyn=d)
    for i in range(10): s.mel('trb', 'C4:.75 G3:.25 Eb4:1', i / 2, -i, dyn=d).mel('trp', 'C5:.75 G4:.25 Eb5:1', i / 2, -i, dyn=d).mel('vln1', 'Eb6:.5 C6:.5 G5:.5 Eb5:.5', i / 2, -i, dyn=d); s.hit('drum', i / 2, .95); s.hit('crash', i / 2, .7)
    s.roll('C2', 5, 1, [(5, .7), (6, 1)]).hit('gong', 5, 1).hit('crash', 5, 1)
    s = p.section(3, t0=82.4, t1=92); d = [(0, .2), (1.5, .36), (3, .22)]   # Newent at dawn, knowing nothing of it
    s.pad('vln1 vln2 vla', 'C:4 | F/C:2 G/B:2 | C:4', 'G4', 'G6', 5, dyn=d); s.mel('horn', 'G3:1 C4:2 D4:1 | E4:1.5 D4:.5 C4:1 B3:1 | C4:4', 0, 0, dyn=d, add=.1); s.figure('harp', 'C:4 | F/C:2 G/B:2 | C:4', 'C4', (0, 1, 2, 3, 4, 3, 2, 1), .5, dyn=d)
    dark(p, 92); return p


def dark(p, t):
    """The last blow falls in the dark, and his tune dies away under the words."""
    s = p.section(3, t0=t, t1=t + 12); d = [(0, .9), (.35, .4), (1, .34), (2, .3), (3, .12)]
    s.hit('gong', 0, 1).hit('crash', 0, .9).hit('drum', 0, 1); s.pad('vln1.trem vln2.trem vla.trem choir', 'Cm:4 | Bbm:2 Db/Ab:2 | Cm:4', 'C3', 'G5', 5, dyn=d, add=-.04); s.pad('trb2 horn', 'Cm:4', 'C3', 'G4', 4, dyn=d); s.bass('cb tuba organ', 'Cm:4 | Bbm:2 Db/Ab:2 | Cm:4', 'C2', dyn=d)
    s.mel('horn vc', 'C4:1.5 C4:.5 Ab4:2 | F4:1.5 Eb4:.5 Db4:2 | C4:4', 0, -12, dyn=[(0, .6), (1, .5), (2, .42), (3, .15)]); s.roll('C2', 0, 3, [(0, .7), (.5, .3), (2, .25), (3, .08)])


SMASH = 13.4


def smash():
    """The last scene of the Triumph, 27 s (Danny, 1 January 2027): the globe burns on his table, his hand lifts it, at SMASH it breaks, he laughs over the fanfare; then silence, and "Where next?"."""
    p = Score(24); s = p.section(3, t0=0, t1=6.); d = [(0, .34), (2, .5), (3, .66)]   # far horns, one above the other, over a held C
    s.bass('cb organ', 'C:12', 'C1', dyn=d).pad('vc.trem vla.trem', 'C:4 F/C:4 G7/C:4', 'C3', 'G4', 4, dyn=d, add=-.05); s.roll('C2', 0, 3, d, -.18)
    s.mel('horn', 'C4:1.5 G3:.5 C4:.75 E4:.25 G4:1 | A4:1.5 F4:.5 A4:.75 C5:.25 A4:1 | G4:1 D4:.75 G4:.25 B4:1 D5:1', 0, -12, dyn=d, add=.1).mel('trb', 'r:2 C4:.75 E4:.25 G4:1 | r:2 F4:.75 A4:.25 C5:1 | r:1 G4:.75 B4:.25 D5:2', 0, -12, dyn=d)
    s = p.section(3, t0=6., t1=SMASH); d = [(0, .6), (2, .84), (3, 1)]   # up it goes: the calls come closer together and climb
    c = 'Am:2 Am/G:2 | F:2 F#dim7:2 | G7:4'; s.figure('vln1.spic vla.spic', c, 'C4', (0, 2, 4, 5, 4, 2, 1, 2), .25, dyn=d); s.pad('vln2.trem choir', c, 'C4', 'G5', 5, dyn=d, add=-.05); s.pad('trb2 horn', c, 'G2', 'G4', 4, dyn=d, add=-.08); s.bass('cb tuba organ', c, 'F1', dyn=d)
    s.mel('trp', 'E4:.75 A4:.25 C5:1 E4:.75 A4:.25 C5:1 | F4:.75 A4:.25 C5:1 F#4:.75 A4:.25 Eb5:1 | G4:.5 B4:.5 D5:.5 F5:.5 G5:2', 0, dyn=d).mel('horn trb', 'A3:2 C4:2 | C4:2 Eb4:2 | D4:2 F4:2', 0, -12, dyn=d, add=.05)
    for b in range(2): s.hit('crash', b, .45 + .15 * b).hit('drum', b, .6 + .15 * b)
    s.roll('G2', 1, 2, [(1, .3), (3, 1)]).hit('swell', 3, 1, True)
    s = p.section(3.25, t0=SMASH, t1=20.6); s.hit('gong', 0, 1)   # glass, water and fire over the table: his tune, crowned, and one last chord
    tutti(s, 'C4:1.5 C4:.5 A4:2 | G4:1.5 A4:.5 B4:2 | C5:3.5 r:.5', 'C:2 F/C:2 | C:2 G/B:2 | C:3.5 r:.5', 0, 3, 0, 1.)
    s.mel('trp', 'C4:.75 E4:.25 G4:.5 C5:.5 E5:1.5', 2, 0, dyn=1.); s.hit('crash', 1, .8).hit('crash', 2, 1).hit('drum', 2, 1).roll('C2', 2, .9, 1.)
    s.pad('trp horn trb choir vln1 vln2 vla', 'C:1', 'C3', 'G6', 7, 3, dyn=1.).bass('tuba cb organ', 'C:1', 'C1', 3, dyn=1.).hit('crash', 3, 1).hit('drum', 3, 1).hit('gong', 3, .9); return p


def fade(x, a, b): i, j = int(a * o.FS), int(b * o.FS); x[i:j] *= np.cos(np.linspace(0, np.pi / 2, j - i))[:, None]; x[j:] = 0; return x


if __name__ == '__main__':
    out = sys.argv[1]
    only = sys.argv[2:]
    for name, make, long, cut in (('triumph', triumph, 290, (281, 286)), ('failure', failure, 48, (42.2, 46)), ('fall', fall, 106, (100.2, 104)), ('smash', smash, 27, (20.9, 22.2))):
        if only and name not in only: continue
        p = make(); x = p.play(tail=max(0, long - p.end)); x = np.pad(x, ((0, max(0, int(long * o.FS) - len(x))), (0, 0)))[:int(long * o.FS)]; x = fade(o.master(x, -15), *cut); sf.write(f'{out}/{name}.wav', x, o.FS, subtype='PCM_24'); print(name, len(x) / o.FS, 's', p.levels)
