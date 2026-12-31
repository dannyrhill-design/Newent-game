"""How the music is written down: a Score holds sections, and a section holds melodies, chords, figures and strokes, all counted in bars and beats.

Notes are written "C4:1.5 Ab4:.5 r:2 | ..." (name, octave, beats; r is a rest; bar lines are only for the eye) and chords "Cm:4 Ab/C:2 G7:2"."""
import itertools, multiprocessing, re
import numpy as np
import orchestra as o

KINDS = {'': (0, 4, 7), 'm': (0, 3, 7), 'dim': (0, 3, 6), 'dim7': (0, 3, 6, 9), 'm7b5': (0, 3, 6, 10), '7': (0, 4, 7, 10), 'm7': (0, 3, 7, 10), 'maj7': (0, 4, 7, 11), '7b9': (4, 7, 10, 1), 'aug': (0, 4, 8), 'sus4': (0, 5, 7), 'm6': (0, 3, 7, 9), '5': (0, 7)}


def tones(name, tr=0):
    """The notes of a chord, 0 to 11, and its bass note."""
    m = re.fullmatch(r'([A-G][#b]?)([^/]*)(?:/([A-G][#b]?))?', name); root = o.note(m[1] + '4') % 12
    return sorted({(root + k + tr) % 12 for k in KINDS[m[2]]}), ((o.note(m[3] + '4') if m[3] else root) + tr) % 12


def parse(text):
    out = []; at = 0.
    for w in text.replace('|', ' ').split(): name, beats = w.split(':'); out.append((at, float(beats), name)); at += float(beats)
    return out, at


class Section:
    def __init__(self, score, start, bars, t0, t1=None, bpm=60, bpm1=None, beats=4):
        """Lasts `bars` bars. Its speed is given by bpm (moving to bpm1), or by the seconds t0 and t1 it must begin and end at."""
        self.score, self.bars, self.beats, self.t0 = score, bars, beats, t0; n = int(bars * beats * 16); b = bpm if t1 is None else bars * beats * 60 / (t1 - t0); e = bpm1 or b
        self.grid = t0 + np.r_[0, np.cumsum(60 / np.linspace(b, e, n) / 16)]; self.t1 = float(self.grid[-1])
        if t1 is not None: self.grid = t0 + (self.grid - t0) * (t1 - t0) / (self.t1 - t0); self.t1 = t1

    def time(self, beat):
        g = self.grid; last = g[-1] - g[-2]; return float(np.interp(beat * 16, np.arange(len(g)), g) + max(0, beat * 16 - len(g) + 1) * last)

    def loud(self, dyn, beat, add=0):
        """dyn is one loudness, or a curve [(bar, loudness), ...] through the section."""
        if isinstance(dyn, (int, float)): return float(np.clip(dyn + add, .03, 1))
        x, y = zip(*dyn); return float(np.clip(np.interp(beat / self.beats, x, y) + add, .03, 1))

    def put(self, inst, m, beat, beats, dyn, add=0, legato=False, accent=0.):
        t = self.time(beat); self.score.notes.append((inst, m, t, self.time(beat + beats) - t, (min(1, self.loud(dyn, beat, add) + accent), self.loud(dyn, beat + beats * .98, add)), legato))

    def mel(self, inst, text, bar=0, tr=0, dyn=.5, add=0, legato=True, expect=None, short=1.):
        """A melody, for one instrument or several in unison ("horn trb"). A phrase leans a little on its longer notes."""
        notes, total = parse(text); assert expect is None or abs(total - expect * self.beats) < 1e-6, (text, total)
        for one in inst.split():
            for i, (at, beats, name) in enumerate(notes):
                if name != 'r': self.put(one, o.note(name) + tr, bar * self.beats + at, beats * short, dyn, add + (.04 if beats >= 1.5 else 0), legato and i > 0 and short == 1)
        return self

    def pad(self, inst, text, lo, hi, n=4, bar=0, tr=0, dyn=.4, add=0, top=None):
        """Chords, each voice moving as little as it can to the next one; a note that two chords share is held."""
        lo, hi = o.note(lo), o.note(hi); chords, _ = parse(text); held = {}; before = None; runs = []
        for at, beats, name in chords:
            if name == 'r': runs += [(m, s, at) for m, s in held.items()]; held = {}; continue
            pcs, _ = tones(name, tr); pool = [m for m in range(lo, hi + 1) if m % 12 in pcs]; best = None
            for v in itertools.combinations(pool, min(n, len(pool))):
                cost = 6 * (len(pcs) - len({m % 12 for m in v})) + sum(3 for a, b in zip(v, v[1:]) if b - a < 3) + sum(1.5 for a, b in zip(v, v[1:]) if b - a > 9)
                cost += sum(abs(a - b) + .25 * abs(a - b) ** 1.5 for a, b in zip(v, before)) * .5 if before else abs(np.mean(v) - (lo + hi) / 2) * .8
                if best is None or cost < best[0]: best = (cost, v)
            before = best[1]
            for m in [m for m in held if m not in before]: runs.append((m, held.pop(m), at))
            for m in before: held.setdefault(m, at)
        end = chords[-1][0] + chords[-1][1]; runs += [(m, s, end) for m, s in held.items()]
        for one in inst.split():
            low, high = o.REACH.get(one.split('.')[0], (0, 127))
            for m, s, e in runs:
                if not low <= m <= high: continue
                for a in np.arange(s, e, 16): self.put(one, m, bar * self.beats + a, min(16, e - a), dyn, add, legato=True)   # no player holds a note for ever
        return self

    def bass(self, inst, text, lo, bar=0, tr=0, dyn=.4, add=0):
        lo = o.note(lo); chords, _ = parse(text); runs = []
        for at, beats, name in chords:
            if name == 'r': continue
            m = lo + (tones(name, tr)[1] - lo) % 12
            if runs and runs[-1][0] == m and abs(runs[-1][2] - at) < 1e-6 and at - runs[-1][1] < 16: runs[-1][2] = at + beats
            else: runs.append([m, at, at + beats])
        for one in inst.split():
            for m, s, e in runs: self.put(one, m, bar * self.beats + s, e - s, dyn, add, legato=True)
        return self

    def figure(self, inst, text, lo, steps, each, bar=0, tr=0, dyn=.4, add=0, long=1., lean=.08, bass=True):
        """A figure over chords: steps are places in the chord, counted up from its lowest note at or above lo (0 is the bass note); None is a rest."""
        lo = o.note(lo); chords, _ = parse(text)
        for at, beats, name in chords:
            if name == 'r': continue
            pcs, low = tones(name, tr); base = lo + ((low if bass else pcs[0]) - lo) % 12; ladder = [base] + [m for m in range(base + 1, base + 60) if m % 12 in pcs]
            for i in range(int(round(beats / each))):
                s = steps[int(round((at / each) + i)) % len(steps)]
                if s is not None:
                    for one in inst.split(): self.put(one, ladder[s], bar * self.beats + at + i * each, each * long, dyn, add, accent=lean if i % max(1, round(1 / each)) == 0 else 0)
        return self

    def beat(self, inst, name, rhythm, bar=0, bars=1, dyn=.5, add=0, long=.4):
        """One note, or one stroke, in a rhythm (beats within the bar, louder on the first)."""
        for b in range(bars):
            for i, r in enumerate(rhythm):
                at = (bar + b) * self.beats + r
                if inst in o.PERC: self.score.strokes.append((inst, self.time(at), self.loud(dyn, at, add - (.1 if i else 0)), False))
                else: self.put(inst, o.note(name), at, long, dyn, add - (.08 if i else 0))
        return self

    def hit(self, name, bar, dyn=.6, peak=False): self.score.strokes.append((name, self.time(bar * self.beats), dyn, peak)); return self

    def roll(self, name, bar, bars, dyn, add=0):
        """A roll on the timpani: about thirteen strokes a second, never quite even."""
        t0, t1 = self.time(bar * self.beats), self.time((bar + bars) * self.beats); t = t0; rng = self.score.rng; m = o.note(name)
        while t < t1: at = (bar + bars * (t - t0) / (t1 - t0)) * self.beats; d = self.loud(dyn, at, add) * .72 * rng.uniform(.88, 1.08); self.score.notes.append(('timp', m, t, .1, (d, d), False)); t += .077 * rng.uniform(.9, 1.1)
        return self

    def run(self, inst, first, last, scale, bar, beats, dyn, add=0):
        """A rush up or down a scale, arriving on `last` at the given bar."""
        a, b = o.note(first), o.note(last); pcs = {(o.note(scale + '4') + k) % 12 for k in (0, 2, 3, 5, 7, 8, 11)}; notes = [m for m in (range(a, b) if b > a else range(a, b, -1)) if m % 12 in pcs]; each = beats / len(notes)
        for one in inst.split():
            for i, m in enumerate(notes): self.put(one, m, bar * self.beats - beats + i * each, each, dyn, add, legato=True)
        return self


class Score:
    def __init__(self, seed=1): self.notes, self.strokes, self.end, self.rng, self.sections = [], [], 0., np.random.default_rng(seed), []

    def section(self, bars, bpm=60, bpm1=None, t0=None, t1=None, beats=4, gap=0.):
        s = Section(self, 0, bars, self.end + gap if t0 is None else t0, t1, bpm, bpm1, beats); self.end = s.t1; self.sections.append(s); return s

    def play(self, tail=6., wet=.62, seconds=2.9):
        """Every group of players is recorded on its own, four groups at a time, then all are seated in the hall."""
        groups = {}; n = int((self.end + tail) * o.FS)
        for e in self.notes: groups.setdefault(re.sub(r'\..*|(?<=trb)2', '', e[0]), []).append(e)
        if self.strokes: groups['perc'] = self.strokes
        for name in {e[0] for e in self.notes}: o.bank(name)
        jobs = sorted(((g, e, n, i) for i, (g, e) in enumerate(sorted(groups.items()))), key=lambda j: -len(j[1]))
        with multiprocessing.get_context('fork').Pool(4) as pool: stems = dict(pool.imap_unordered(record, jobs, chunksize=1))
        self.levels = {g: round(20 * np.log10(np.sqrt((s ** 2).mean()) + 1e-9), 1) for g, s in stems.items()}; return o.mix(stems, wet, seconds)


def record(job):
    group, events, n, seed = job; out = np.zeros((n, 2)); rng = np.random.default_rng(seed + 100)
    for e in events:
        if group == 'perc': o.strike(out, e[0], e[1], e[2], rng, e[3])
        else: o.sound(out, *e[:5], rng, e[5])
    return group, out.astype(np.float32)
