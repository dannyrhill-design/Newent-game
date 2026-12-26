"""The music of the Newent Catacombs: an ominous orchestral piece of about ten minutes, in the manner of Wagner's Ring but with tunes of its own, made to go round for ever.

It is built, as the Ring is, from short tunes that stand for things and come back changed:
  THRONE     a hushed chorale for low brass: the seat he will return to
  FORSAKEN   a heavy, falling tune that leaps to a dark sixth and sinks through the wrong notes: the Forsaken
  BLOOD      a reaching, sliding phrase that never quite arrives: the vials
  SPEAR      a stepping descent in the bass: his will
  the anvils: those who work for him below
It begins and ends on the same low C. The end is made to lie over the beginning, so where it goes round there is no gap and no fresh start.

Usage: catacombs.py <folder to write music.mp3 and music.json to>"""
import json, subprocess, sys
import numpy as np, soundfile as sf
import orchestra as o
from score import Score

FORSAKEN, FORSAKEN_C = 'C4:1.5 C4:.5 Ab4:2 | G4:2.5 Gb4:.5 Eb4:1 | F4:1.5 Eb4:.5 Db4:2 | C4:4', 'Cm:2 Ab/C:2 | Cm:2.5 Ebm/Bb:1.5 | Bbm:2 Db/Ab:2 | Cm:4'
RISING, RISING_C = 'Eb4:1.5 Eb4:.5 Cb5:2 | Bb4:2.5 A4:.5 Gb4:1 | Ab4:1.5 G4:.5 F4:2 | G4:4', 'Ebm:2 B/D#:2 | Ebm:2.5 F#m/C#:1.5 | Fm/Ab:2 Dm7b5/Ab:2 | G:4'   # the same, a step darker, left open
BLOOD, BLOOD_C = 'G4:1 Eb5:2 D5:1 | Db5:2 C5:1 B4:1', 'Cm:3 Dm7b5/Ab:1 | Db/Ab:2 G7:2'
BLOOD_ON, BLOOD_ON_C = 'C5:3 D5:1 | Eb5:1.5 D5:.5 C5:1 Ab4:1 | G4:3 F#4:1 | G4:4 | Ab4:1.5 G4:.5 F4:1 D4:1 | C4:4', 'Cm:3 G/B:1 | Ab:4 | Cm/G:3 D7/F#:1 | G:4 | Fm:2 G7:2 | Cm:4'
THRONE, THRONE_C = 'E4:1.5 E4:.5 E4:1 F4:1 | G4:2 C5:2 | B4:1.5 A4:.5 G4:2 | A4:2 B4:2 | C5:3 D5:1 | E5:2 D5:2 | Eb5:2 D5:1 B4:1 | C5:4', 'C:4 | C:2 Am:2 | G:2 Em:2 | F:2 G:2 | Am:3 G/B:1 | C:2 G/B:2 | Ab:2 G:2 | C:4'
SPEAR = 'C4:1.5 Bb3:.5 Ab3:1.5 G3:.5 | F3:1.5 Eb3:.5 D3:1.5 C3:.5 | B2:4'
CALL = 'C3:1.5 G3:1.5 C4:3 Eb4:2 | G4:3 Ab4:1 G4:4'
ANVILS = (0, .75, 1, 2, 2.25, 2.5, 3)


def deep(s, last=False):
    """The bottom of everything: one low C, and horns climbing out of it one after another."""
    d = [(0, .16), (6, .3), (12, .42), (16, .3)]; harmony = 'Cm:16 Ab/C:8 Cm:8 | Ab/C:8 Cm:4 Fm/C:4 | Db/C:8 Cm:8'
    s.bass('organ', 'Cm:64', 'C1', dyn=.5); s.bass('cb', 'Cm:64', 'C2', dyn=d); s.pad('vc', harmony, 'C2', 'Eb3', 2, dyn=d, add=-.05); s.hit('rub', 1, .5).hit('rub', 9, .5)
    for bar, inst, add in ((3, 'horn', .08), (6, 'horn', .1), (8, 'horn', .12), (9, 'horn', .1)): s.mel(inst, CALL, bar, dyn=d, add=add)
    s.pad('vla.trem', harmony, 'G3', 'Eb4', 2, dyn=[(0, .03), (5, .05), (12, .34), (16, .25)]); s.pad('bsn cl', 'Ab/C:8 Cm:4 Fm/C:4 | Db/C:8 Cm:8', 'G3', 'Eb4', 2, bar=8, dyn=d)
    s.beat('timp', 'C2', (0, .5, 1), bar=7, dyn=.24).beat('timp', 'C2', (0, .5, 1), bar=11, dyn=.32).beat('timp', 'C2', (0, .5, 1), bar=15, dyn=.3)


def forsaken(s):
    """He is named for the first time, very low and very soft."""
    d = [(0, .3), (3, .4), (4, .33), (7, .46), (8, .4), (11, .5), (16, .3)]
    for bar, tune, chords, tr, inst in ((0, FORSAKEN, FORSAKEN_C, 0, 'trb tuba'), (4, RISING, RISING_C, 0, 'trb tuba'), (8, FORSAKEN, FORSAKEN_C, 6, 'horn bsn')):
        s.mel(inst, tune, bar, tr - 12, dyn=d, add=.06); s.pad('vc.trem vla.trem', chords, 'C3', 'C4', 3, bar, tr, dyn=d, add=-.08); s.bass('cb', chords, 'C2' if tr == 0 else 'F#1', bar, tr, dyn=d); s.pad('trb2', chords, 'F2', 'D3', 2, bar, tr, dyn=d, add=-.12)
    s.mel('cl', 'C#4:1 A4:2 G#4:1 | G4:2 F#4:1 E#4:1', 12, dyn=.34); s.mel('ob', 'E4:1 C5:2 B4:1 | Bb4:2 A4:1 G#4:1', 14, dyn=.36)   # the blood, heard far off
    s.pad('vla vc', 'F#m:3 G#m7b5/D:1 | G/D:2 C#7:2 | Am:3 Bm7b5/F:1 | Bb/F:2 G7/F:2', 'F#2', 'B3', 4, 12, dyn=.26); s.bass('cb', 'F#m:3 G#m7b5/D:1 | G/D:2 C#7:2 | Am:3 Bm7b5/F:1 | Bb/F:2 G7/G:2', 'F#1', 12, dyn=.3)
    for bar in (0, 4): s.beat('timp', 'C2', (0, 1.5), bar=bar, dyn=.4)
    s.roll('G2', 7, 1, [(7, .12), (7.9, .34)]).hit('gong', 0, .22).hit('gong', 8, .24).hit('scrape', 11.5, .5); s.beat('timp', 'F#2', (0, 1.5), bar=8, dyn=.4); s.roll('G2', 15, 1, [(15, .08), (16, .3)])


def walking(s):
    """Going on through the dark: plucked basses that never stop, and the blood's tune passed from cellos to clarinet to violins."""
    d = [(0, .32), (8, .4), (15, .45), (16, .5), (21, .66), (24, .4)]; tune, chords = BLOOD + ' | ' + BLOOD_ON, BLOOD_C + ' | ' + BLOOD_ON_C
    for bar, tr in ((0, 0), (8, 5), (16, 3)):
        s.figure('vc.pizz cb.pizz', chords, 'C2', (0, 2, 1, 3, 2, 4, 3, 1), .5, bar, tr, dyn=d, add=.08); s.bass('cb', chords, 'C2' if tr != 5 else 'F1', bar, tr, dyn=d, add=-.12)
    s.mel('vc', tune, 0, -12, dyn=d, add=.14); s.pad('vla.trem', chords, 'G3', 'G4', 2, 0, dyn=d, add=-.12); s.mel('bsn', 'Eb3:4 | F3:4 | Eb3:2 D3:2 | C3:4 | C3:2 A2:2 | B2:4 | Ab2:2 G2:2 | C3:4', 0, 12, dyn=d, add=-.05)
    s.mel('cl vla', tune, 8, -7, dyn=d, add=.12); s.pad('vln2.trem', chords, 'C4', 'C5', 2, 8, 5, dyn=d, add=-.14); s.pad('horn', chords, 'F3', 'D4', 2, 8, 5, dyn=d, add=-.12)
    s.mel('vln1', tune, 16, 3, dyn=d, add=.1).mel('vln2 ob', tune, 16, 3, dyn=d, add=.04).mel('vc', tune, 16, -9, dyn=d, add=.04); s.pad('horn', chords, 'Bb3', 'Gb4', 3, 16, 3, dyn=d, add=-.06); s.pad('vla.trem vc', chords, 'Eb3', 'Eb4', 3, 16, 3, dyn=d, add=-.05)
    s.mel('trb', 'Eb3:1.5 Eb3:.5 Cb4:2 | Bb3:4', 20, dyn=.42); s.roll('Bb2', 19, 2, [(19, .1), (21, .42)]).hit('swell', 21, .42, True); s.beat('timp', 'Eb2', (0, 1, 2, 3), 22, 2, dyn=[(22, .42), (24, .2)])


def souls(s):
    """The souls: voices without words, moving between keys that do not belong together."""
    first, second = 'Ebm:4 B/D#:4 Gm/D:4 Bb/D:4 Bbm/Db:4 Gb/Db:4 Ddim7:4 G7/D:4', 'Cm:4 Ab/C:4 Em/B:4 G/B:4 Gm/Bb:4 Eb/Bb:4 Bdim7:4 G7:4'; both = first + ' ' + second; d = [(0, .28), (4, .4), (7, .3), (8, .34), (13, .52), (16, .22)]
    s.pad('choir', both, 'Eb3', 'Eb5', 5, dyn=d, add=.1); s.bass('cb', both, 'G1', dyn=d, add=-.04).bass('organ', both, 'G1', dyn=.26); s.pad('vln1.trem', both, 'Bb4', 'Bb5', 2, dyn=d, add=-.14); s.pad('vla vc', both, 'G2', 'Bb3', 3, dyn=d, add=-.1)
    s.figure('harp', both, 'D2', (0, 2, 4, 6, 8, 7, 5, 3), .5, dyn=d, add=.06)
    s.mel('ob', 'G4:1 Eb5:2 D5:1 | C5:3 B4:1 | B4:1 G5:2 F#5:1 | D5:3 C5:1 | Bb4:1 G5:2 F5:1 | Eb5:3 D5:1 | Ab5:2 F5:1 D5:1 | B4:4', 8, dyn=d, add=.12, expect=8); s.mel('fl', 'r:4 | r:2 G5:2 | Bb5:4 | r:2 F5:2 | Bb5:4 | r:2 Db6:2 | Cb6:2 Ab5:2 | G5:4', 0, dyn=d, add=0, expect=8)
    s.hit('bow', 0, .5).hit('bow', 5, .5).hit('bow', 10, .5); s.mel('horn', 'C3:1.5 C3:.5 Ab3:2 | G3:4', 15 - 1, dyn=.3)


def forge(s):
    """The anvils. His tune climbs through four keys, each a step harder, and breaks off."""
    d = [(0, .36), (4, .46), (8, .56), (12, .68), (16, .8), (23, .98), (24, .98)]; keys = ((0, 'Cm', 'C'), (3, 'Ebm', 'Eb'), (6, 'F#m', 'F#'), (9, 'Am', 'A'))
    for i, (tr, _, root) in enumerate(keys):
        bar = 4 * i; low = {'C': 'C2', 'Eb': 'Eb2', 'F#': 'F#1', 'A': 'A1'}[root]
        s.beat('cb.spic', low, ANVILS, bar, 4, d, .05).beat('vc.spic', low[:-1] + str(int(low[-1]) + 1), ANVILS, bar, 4, d, .05).beat('timp', low[:-1] + ('2' if low[-1] == '1' else low[-1]), (0, 2), bar, 4, d, -.1)
        s.mel('trb tuba' if i < 2 else 'trb horn tuba', FORSAKEN, bar, tr - 12, dyn=d, add=.08)
        if i: s.pad('horn' if i < 3 else 'horn trp', FORSAKEN_C, 'G3', 'G4' if i < 3 else 'C5', 3, bar, tr, dyn=d, add=-.1)
        s.pad('vla.trem', FORSAKEN_C, 'C4', 'C5', 2, bar, tr, dyn=d, add=-.12)
        if i > 1: s.pad('vln1.trem vln2.trem', FORSAKEN_C, 'C5', 'C6', 3, bar, tr, dyn=d, add=-.1)
        s.beat('anvil', '', ANVILS, bar, 4, d, -.08)
    end = 'Fm/C:4 Db/C:4 Bdim7/C:4 Cm:4 | Ab:4 Fm/Ab:4 F#dim7/A:4 G7:4'
    s.pad('horn trp', end, 'G3', 'C5', 4, 16, dyn=d, add=-.04); s.pad('vln1.trem vln2.trem', end, 'C5', 'C6', 3, 16, dyn=d); s.pad('vla.trem', end, 'C4', 'C5', 3, 16, dyn=d); s.pad('trb2', end, 'C3', 'D4', 3, 16, dyn=d, add=-.04)
    s.mel('trb tuba cb vc', 'C3:1.5 Bb2:.5 Ab2:1.5 G2:.5 | F2:1.5 Eb2:.5 Db2:2 | r:2 D3:1 C3:1 | C3:4 | Ab2:1.5 G2:.5 F2:1.5 Eb2:.5 | F2:2 Ab2:2 | A2:2 C3:2 | G2:4', 16, dyn=d, add=.05, expect=8)
    s.beat('anvil', '', ANVILS, 16, 7, d, -.1).beat('vc.spic', 'C3', ANVILS, 16, 4, d).beat('timp', 'C2', (0, 2, 3), 16, 6, d, -.1); s.roll('G2', 22, 2, d, -.05)
    s.run('vln1 vln2', 'C4', 'C6', 'C', 20, 2, .7).run('vln1 vln2', 'G4', 'G6', 'C', 23, 2, .8).hit('swell', 23, .8, True).hit('crash', 16, .5).hit('crash', 23, .75).hit('gong', 24, .8).hit('drum', 23, .8).hit('drum', 24, .8)


def throne(s):
    """The empty throne: calm, grand and wrong. A key as far from home as there is."""
    d = [(0, .3), (5, .42), (8, .34), (13, .64), (15, .4), (16, .25)]
    s.mel('horn', THRONE, 0, 1 - 12, dyn=d, add=.06); s.pad('trb2 trb', THRONE_C, 'Ab2', 'Ab3', 3, 0, 1, dyn=d, add=-.06); s.bass('tuba', THRONE_C, 'F1', 0, 1, dyn=d)
    sad = THRONE_C.replace('Ab:2 G:2 | C:4', 'Ab:2 G:2 | Cm:4')
    s.mel('horn trp', THRONE, 8, 1 - 12, dyn=d, add=.03).mel('vln1', THRONE, 8, 1, dyn=d, add=-.02); s.pad('trb2 trb', sad, 'Ab2', 'Ab3', 3, 8, 1, dyn=d, add=-.04); s.bass('tuba cb', sad, 'F1', 8, 1, dyn=d); s.pad('choir', sad, 'Ab3', 'F5', 4, 8, 1, dyn=d, add=.05); s.pad('vla vc vln2', sad, 'Db3', 'Db5', 5, 8, 1, dyn=d, add=-.05)
    s.figure('harp', sad, 'Db2', (0, 2, 3, 4, 5, 6, 7, 8), .5, 8, 1, dyn=d, add=.1); s.beat('timp', 'Db2', (0, 1.5, 2), 7, 1, .28).beat('timp', 'Db2', (0, 1.5, 2), 15, 1, .3); s.roll('Ab2', 12, 1, [(12, .1), (13, .4)]).hit('swell', 13, .4, True)


def yearning(s):
    """The blood's phrase, over and over, each time from a higher step, and never coming to rest."""
    d = [(0, .3), (4, .4), (8, .52), (12, .68), (16, .86), (17, .9), (20, .72), (22, .8), (24, .98)]
    for i, tr in enumerate((1, 4, 6, 7, 9, 10, 11, 12)):
        bar = 2 * i; s.mel('vln1', BLOOD, bar, tr if i > 2 else tr - 12, dyn=d, add=.08); s.mel('vln2 vc' if i > 2 else 'vla', BLOOD, bar, tr - 12, dyn=d, add=.04); s.pad('horn', BLOOD_C, 'E3', 'G4', 3, bar, tr, dyn=d, add=-.1); s.pad('vla vc' if i <= 2 else 'vla.trem vla', BLOOD_C, 'G3' if i > 2 else 'E2', 'C5' if i > 2 else 'E4', 3, bar, tr, dyn=d, add=-.1); s.bass('cb', BLOOD_C, 'E1' if tr % 12 > 3 else 'C2', bar, tr, dyn=d)
        s.mel('ob cl' if i % 2 else 'cl', 'r:2 Ab4:1 F4:1 | F4:2 D4:1 F4:1', bar, tr if i < 6 else tr - 12, dyn=d, add=-.02)
        if i > 4: s.bass('trb2 tuba', BLOOD_C, 'C2', bar, tr, dyn=d, add=-.12)
    top, chords = 'Ab5:3 G5:1 | F5:3 Eb5:1 | Eb5:4 | D5:2 C5:2 | C5:4 | B4:4 | B4:4 | B4:4', 'Dm7b5/Ab:4 Db/Ab:4 Cm/G:8 F#dim7:4 G7:12'
    s.mel('vln1', top, 16, dyn=d, add=.05, expect=8).mel('vln2 vc', top, 16, -12, dyn=d); s.pad('horn trb2', chords, 'G3', 'Ab4', 4, 16, dyn=d, add=-.08); s.pad('vla.trem', chords, 'C4', 'C5', 3, 16, dyn=d, add=-.05); s.bass('cb tuba', chords, 'F1', 16, dyn=d, add=-.03); s.pad('choir', chords, 'C4', 'Ab5', 4, 16, dyn=d)
    s.mel('trp', 'G4:1.5 G4:.5 G4:2 | G4:1.5 G4:.5 G4:1 G4:1', 22, dyn=d, short=.9); s.roll('G2', 15, 1, [(15, .15), (16, .6)]).roll('G2', 21, 3, [(21, .15), (24, .85)]).hit('swell', 16, .6, True).hit('swell', 24, .9, True).hit('crash', 16, .5)


def full(s):
    """The whole orchestra gives his tune at last, then lets it fall."""
    d = [(0, 1), (11, .96), (12, .85), (16, .3)]
    for bar, tune, chords, tr in ((0, FORSAKEN, FORSAKEN_C, 0), (4, RISING, RISING_C, 0), (8, FORSAKEN, FORSAKEN_C, 0)):
        s.mel('horn trb', tune, bar, tr - 12, dyn=d); s.mel('trp', tune, bar, tr, dyn=d, add=-.12); s.pad('vln1.trem vln2.trem', chords, 'C5', 'Eb6', 4, bar, tr, dyn=d, add=-.03); s.pad('vla.trem', chords, 'C4', 'C5', 3, bar, tr, dyn=d); s.pad('trb2 horn', chords, 'G2', 'G3', 3, bar, tr, dyn=d, add=-.12); s.bass('tuba cb organ', chords, 'Bb1' if bar != 4 else 'E1', bar, tr, dyn=d); s.pad('choir', chords, 'C4', 'C6', 4, bar, tr, dyn=d, add=-.04)
        s.hit('crash', bar, .8).hit('drum', bar, .9).hit('drum', bar + .5, .6).beat('timp', 'C2', (0, 1.5, 2), bar, 2, d, -.1).roll('G2', bar + 3, 1, [(bar + 3, .3), (bar + 4, .7)])
    s.run('vln1 vln2', 'G4', 'Eb6', 'C', 4, 2, .8).run('vln1 vln2', 'G4', 'C6', 'C', 8, 2, .8).hit('gong', 0, .9).hit('gong', 12, .7)
    chords = 'Cm:4 Ab/C:4 Fm/C:4 Cm:4'; s.pad('horn trb2 vla', chords, 'G2', 'G4', 5, 12, dyn=d, add=-.1); s.pad('choir', chords, 'C4', 'C5', 3, 12, dyn=d); s.mel('trb tuba vc', SPEAR.replace('B2:4', 'C3:4'), 12, dyn=d); s.bass('cb', chords, 'C2', 12, dyn=d, add=-.1).bass('organ', chords, 'C1', 12, dyn=d, add=-.1); s.roll('C2', 12, 4, d, -.1)


def ashes(s):
    """What is left: the low C again, a few memories, and nothing."""
    d = [(0, .3), (5, .34), (10, .24), (16, .15)]; harmony = 'Cm:12 Ab/C:4 Db/C:8 Cm:8 Fm/C:4 Cm:28'
    s.bass('organ', 'Cm:64', 'C1', dyn=.5); s.bass('cb', 'Cm:64', 'C2', dyn=d); s.pad('vc', harmony, 'C2', 'Eb3', 2, dyn=d, add=-.05); s.pad('choir', harmony, 'G3', 'Eb4', 3, dyn=[(0, .34), (9, .26), (13, .05), (16, .03)])
    s.mel('cl', 'G3:1 Eb4:2 D4:1 | Db4:2 C4:1 B3:1 | C4:4', 2, dyn=.36); s.mel('horn', 'C3:1.5 C3:.5 Ab3:2 | G3:4', 8, dyn=.26); s.mel('bsn', 'G2:1 Eb3:2 D3:1 | Db3:2 C3:2', 10.5, 12, dyn=.24)
    s.beat('timp', 'C2', (0, .5, 1), 1, 1, .3).beat('timp', 'C2', (0, .5, 1), 5, 1, .26).beat('timp', 'C2', (0, .5, 1), 13, 1, .2); s.hit('gong', 0, .3).hit('rub', 7, .4)


def write():
    p = Score(7)
    deep(p.section(16, 56, 58)); forsaken(p.section(16, 58)); walking(p.section(24, 76, 76)); souls(p.section(16, 56)); forge(p.section(24, 86, 92)); p.end += 2.6
    throne(p.section(16, 60)); yearning(p.section(24, 62, 80)); full(p.section(16, 68, 60)); ashes(p.section(16, 58, 54)); return p


if __name__ == '__main__':
    out = sys.argv[1]; p = write(); loop = p.end - 4.5; x = o.master(p.play(tail=5), -20, ride=.42); fade = int(6 * o.FS); x[-fade:] *= np.cos(np.linspace(0, np.pi / 2, fade))[:, None]; x[:int(2 * o.FS)] *= np.linspace(0, 1, int(2 * o.FS))[:, None]
    sf.write(f'{out}/music.wav', x, o.FS, subtype='PCM_16'); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', f'{out}/music.wav', '-ar', '44100', '-b:a', '128k', f'{out}/music.mp3'], check=True)
    json.dump(dict(loop=round(loop, 2), length=round(len(x) / o.FS, 2)), open(f'{out}/music.json', 'w')); print('goes round at', round(loop, 1), 'of', round(len(x) / o.FS, 1), 's;', p.levels); print([round(s.t0, 1) for s in p.sections])
