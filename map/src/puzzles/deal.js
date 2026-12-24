import { QUESTIONS } from './questions.js';

const asked = new Set(); // not again until they have all been asked, however often you visit

/** Any question not yet asked, its five answers in any order: { n: its number, ask, answers, right: which }. */
export function draw(random = Math.random) {
  if (asked.size >= QUESTIONS.length) asked.clear(); const left = QUESTIONS.map((_, i) => i).filter((i) => !asked.has(i)), i = left[Math.floor(random() * left.length)], q = QUESTIONS[i]; asked.add(i);
  const answers = [q.right, ...q.wrong]; for (let k = answers.length - 1; k > 0; k--) { const j = Math.floor(random() * (k + 1)); [answers[k], answers[j]] = [answers[j], answers[k]]; } return { n: i, ask: q.ask, answers, right: answers.indexOf(q.right) };
}
