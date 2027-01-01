/**
 * Keeps only the nearby town in memory. Each job is a patch with a middle, a
 * radius and a `make` generator that builds it in small steps, so walking never
 * waits on a whole street being raised at once.
 */
import { handOver, still } from './build/batch.js';

const SPARE = 55; // metres past its reach before a patch is thrown away

export class Stream {
  constructor(scene) { this.scene = scene; this.jobs = []; this.queue = []; this.live = new Set(); }

  /** `from`: hidden when nearer than this, where a finer patch takes over. `make()` yields as it goes and returns a list of objects; one with a `userData.reach` of its own is hidden sooner. `gone()` is told when they are removed. */
  add({ x, z, radius, reach, from = -Infinity, make, gone }) { this.jobs.push({ x, z, radius, reach, from, make, gone, state: 'idle', objects: null, run: null }); }

  /** Decide what is wanted, wanted soon, or no longer wanted around (x, z). */
  update(x, z) {
    const queue = [];
    for (const j of this.jobs) {
      const d = Math.hypot(j.x - x, j.z - z) - j.radius; j.d = d;
      if (j.state === 'ready') { if (d > j.reach + SPARE) this.drop(j); else for (const o of j.objects) o.visible = d < Math.min(j.reach, o.userData.reach ?? Infinity) && d >= j.from; }
      else if (d < j.reach + 14) queue.push(j); else if (j.run) { j.run = null; j.state = 'idle'; }
    }
    this.queue = queue.sort((a, b) => b.d - a.d);
  }

  step(j) {
    if (!j.run) { j.run = j.make(); j.state = 'building'; }
    const { done, value } = j.run.next(); if (!done) return false;
    j.run = null; j.state = 'ready'; j.objects = (value || []).filter(Boolean);
    for (const o of j.objects) { o.visible = j.d < Math.min(j.reach, o.userData.reach ?? Infinity) && j.d >= j.from; this.scene.add(handOver(o)); if (o.userData.tick) o.updateMatrixWorld(true); else still(o); }
    this.live.add(j); return true;
  }

  /** Build for about `ms` milliseconds. Returns how many patches are still to do. */
  work(ms) {
    const end = performance.now() + ms;
    while (this.queue.length && performance.now() < end) if (this.step(this.queue[this.queue.length - 1])) this.queue.pop();
    return this.queue.length;
  }

  drop(j) {
    for (const o of j.objects) { this.scene.remove(o); o.traverse((q) => { if (q.userData.own === 'instances') q.dispose(); else if (q.userData.own) q.geometry.dispose(); }); }
    j.objects = null; j.state = 'idle'; this.live.delete(j); j.gone?.();
  }

  /** The graphics card has lost everything (a phone does that to a page left in the background), and our own copies are gone too: build it all again. */
  again(x, z) { for (const j of [...this.live]) this.drop(j); this.update(x, z); }

  tick(t) { for (const j of this.live) for (const o of j.objects) if (o.visible) o.userData.tick?.(t); }
}
