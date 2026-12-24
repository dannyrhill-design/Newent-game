/**
 * Everything the Beast says when you walk up to him. Written by tools/pack_speeches.py; change the lines in beast/voice/speak.py.
 * `open` is for the first meeting, the five places are hints to the puzzle there, `done` is for when all are solved.
 * clip: the movement in models/beast-face. sound: in models/beast-face/voice. length: seconds. words: captions as [from, text].
 */
export const SPEECHES = {
  open: [
    { clip: 'say_open', sound: 'open.json', length: 7.8, words: [[0.72, "Solve the puzzles!"], [2.19, "Save Newent!"], [3.74, "The puzzles are open!"], [5.38, "GO!"], [6.7, ""]] },
  ],
  market: [
    { clip: 'say_market_1', sound: 'market-1.json', length: 7.033, words: [[0.72, "Try the Market House!"], [2.46, "Up the wooden steps, and look for blue curtains."], [6.2, ""]] },
    { clip: 'say_market_2', sound: 'market-2.json', length: 7.367, words: [[0.72, "An old house on tall wooden legs!"], [3.28, "Something blue is waiting inside."], [6.52, ""]] },
  ],
  library: [
    { clip: 'say_library_1', sound: 'library-1.json', length: 8.067, words: [[0.75, "Shh!"], [1.29, "Go to the library."], [3.17, "Walk past all the books, and find the green curtain."], [7.2, ""]] },
    { clip: 'say_library_2', sound: 'library-2.json', length: 8.0, words: [[0.68, "Somewhere quiet, full of stories!"], [3.35, "Look beyond the last bookcase, for something green."], [7.16, ""]] },
  ],
  surgery: [
    { clip: 'say_surgery_1', sound: 'surgery-1.json', length: 8.133, words: [[0.65, "Feeling poorly?"], [2.07, "Visit the doctor!"], [3.65, "Go to the very last room, and look for purple."], [7.3, ""]] },
    { clip: 'say_surgery_2', sound: 'surgery-2.json', length: 7.433, words: [[0.68, "Twelve little pills need your help!"], [3.19, "Something purple hangs in the treatment room."], [6.58, ""]] },
  ],
  club: [
    { clip: 'say_club_1', sound: 'club-1.json', length: 6.967, words: [[0.72, "Go to the Circle Club!"], [2.58, "Look behind the stools, for yellow curtains."], [6.1, ""]] },
    { clip: 'say_club_2', sound: 'club-2.json', length: 7.367, words: [[0.68, "A fortune teller is waiting for you!"], [3.21, "Find the back wall of the Circle Club."], [6.52, ""]] },
  ],
  church: [
    { clip: 'say_church_1', sound: 'church-1.json', length: 6.633, words: [[0.72, "Go to Saint Mary's Church!"], [2.84, "Look behind the altar, for gold."], [5.78, ""]] },
    { clip: 'say_church_2', sound: 'church-2.json', length: 7.167, words: [[0.68, "Can you hear the bells?"], [2.19, "Something golden hides under the great window."], [6.31, ""]] },
  ],
  done: [
    { clip: 'say_done', sound: 'done.json', length: 6.933, words: [[0.72, "You did it!"], [1.45, "The flowers are alive, and Newent is saved!"], [4.61, "Thank you!"], [6.08, ""]] },
  ],
};

/** The caption `t` seconds into a speech. */
export const caption = (speech, t) => speech.words.findLast(([from]) => t >= from)?.[1] ?? '';
