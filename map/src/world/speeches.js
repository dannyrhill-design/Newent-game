/**
 * Everything the Beast says when you walk up to him. Written by tools/pack_speeches.py; change the lines in beast/voice/speak.py.
 * `open` is for the first meeting and `ask` for every one after it. The rest are answers, see src/answers.js: where- a puzzle
 * still to do, and `done` when there is none; find- something still to be collected; hidden- what else there is; how-are-you, before he dances.
 * clip: the movement in models/beast-face. sound: in models/beast-face/voice. length: seconds. words: captions as [from, text].
 */
export const SPEECHES = {
  'open': [
    { clip: 'say_open', sound: 'open.json', length: 7.8, words: [[0.72, "Solve the puzzles!"], [2.19, "Save Newent!"], [3.74, "The puzzles are open!"], [5.38, "GO!"], [6.7, ""]] },
  ],
  'ask': [
    { clip: 'say_ask', sound: 'ask.json', length: 5.3, words: [[0.65, "Hello again!"], [1.71, "You may ask me one question."], [4.44, ""]] },
  ],
  'where-market': [
    { clip: 'say_where_market', sound: 'where-market.json', length: 8.767, words: [[0.68, "The Market House, behind blue curtains!"], [3.58, "When you are lost, stand still, and a finger will show you."], [7.93, ""]] },
  ],
  'where-library': [
    { clip: 'say_where_library', sound: 'where-library.json', length: 8.767, words: [[0.68, "The library, behind green curtains!"], [3.54, "The one in the middle makes all the trouble."], [5.99, "Take it first!"], [7.91, ""]] },
  ],
  'where-surgery': [
    { clip: 'say_where_surgery', sound: 'where-surgery.json', length: 7.967, words: [[0.68, "The doctor, behind purple curtains!"], [3.38, "Do not weigh them all at once."], [5.05, "Four against four!"], [7.11, ""]] },
  ],
  'where-club': [
    { clip: 'say_where_club', sound: 'where-club.json', length: 8.867, words: [[0.68, "The Circle Club, behind yellow curtains!"], [3.63, "She has the questions."], [5.51, "The answers are in your head!"], [8.03, ""]] },
  ],
  'where-church': [
    { clip: 'say_where_church', sound: 'where-church.json', length: 8.767, words: [[0.68, "Saint Mary's Church, behind gold curtains!"], [4.06, "I am in pieces."], [5.27, "Find my edges first!"], [7.91, ""]] },
  ],
  'find-david': [
    { clip: 'say_find_david', sound: 'find-david.json', length: 6.8, words: [[0.72, "A giant, a very long way from Florence."], [3.72, "He must be freezing!"], [5.94, ""]] },
  ],
  'find-venus': [
    { clip: 'say_find_venus', sound: 'find-venus.json', length: 5.433, words: [[0.68, "She is beautiful."], [1.96, "But she will never wave back!"], [4.6, ""]] },
  ],
  'find-pergola-1': [
    { clip: 'say_find_pergola_1', sound: 'find-pergola-1.json', length: 6.1, words: [[0.68, "It was a roof, once."], [2.49, "Now the ivy is holding it up!"], [5.24, ""]] },
  ],
  'find-pergola-2': [
    { clip: 'say_find_pergola_2', sound: 'find-pergola-2.json', length: 5.867, words: [[0.78, "Eight friends stood in a ring."], [2.9, "One of them fell over!"], [5.01, ""]] },
  ],
  'find-statue-1': [
    { clip: 'say_find_statue_1', sound: 'find-statue-1.json', length: 7.1, words: [[0.68, "She has a crown, a book, and a chain."], [3.67, "But nobody has seen her face."], [6.26, ""]] },
  ],
  'find-statue-2': [
    { clip: 'say_find_statue_2', sound: 'find-statue-2.json', length: 5.467, words: [[0.72, "Shh!"], [1.27, "She is listening."], [2.49, "She heard you coming."], [4.61, ""]] },
  ],
  'find-statue-3': [
    { clip: 'say_find_statue_3', sound: 'find-statue-3.json', length: 5.6, words: [[0.72, "It has nine lives, and every one of them is stone."], [4.74, ""]] },
  ],
  'find-statue-4': [
    { clip: 'say_find_statue_4', sound: 'find-statue-4.json', length: 5.767, words: [[0.72, "A little man, with a little light."], [2.73, "He never sleeps!"], [4.92, ""]] },
  ],
  'find-bird-bath-1': [
    { clip: 'say_find_bird_bath_1', sound: 'find-bird-bath-1.json', length: 5.967, words: [[0.72, "A bath for very small guests."], [2.99, "They stopped coming."], [5.11, ""]] },
  ],
  'find-bird-bath-2': [
    { clip: 'say_find_bird_bath_2', sound: 'find-bird-bath-2.json', length: 4.433, words: [[0.72, "A shell, that has never heard the sea."], [3.6, ""]] },
  ],
  'find-bird-bath-3': [
    { clip: 'say_find_bird_bath_3', sound: 'find-bird-bath-3.json', length: 5.8, words: [[0.68, "Once it kept out the rats."], [2.71, "Now it waits for wings."], [4.95, ""]] },
  ],
  'find-all': [
    { clip: 'say_find_all', sound: 'find-all.json', length: 5.067, words: [[0.72, "You have found them all!"], [2.17, "Every single one!"], [4.21, ""]] },
  ],
  'hidden-grave': [
    { clip: 'say_hidden_grave', sound: 'hidden-grave.json', length: 7.9, words: [[0.68, "There are always hidden things."], [2.84, "Somebody is lying very still, under a red stone."], [7.06, ""]] },
  ],
  'hidden-doors': [
    { clip: 'say_hidden_doors', sound: 'hidden-doors.json', length: 7.633, words: [[0.68, "There are always hidden things."], [2.78, "Not every door goes out."], [4.54, "Some of them go down."], [6.79, ""]] },
  ],
  'hidden-token': [
    { clip: 'say_hidden_token', sound: 'hidden-token.json', length: 7.467, words: [[0.68, "There are always hidden things."], [2.81, "Something red is laughing, inside the machines."], [6.61, ""]] },
  ],
  'hidden-none': [
    { clip: 'say_hidden_none', sound: 'hidden-none.json', length: 6.167, words: [[0.68, "There are always hidden things."], [2.54, "But you have seen what I have seen!"], [5.33, ""]] },
  ],
  'how-are-you': [
    { clip: 'say_how_are_you', sound: 'how-are-you.json', length: 6.2, words: [[0.65, "How am I?"], [1.42, "I am happy!"], [2.49, "So happy, that I have to dance!"], [5.35, ""]] },
  ],
  'done': [
    { clip: 'say_done', sound: 'done.json', length: 6.933, words: [[0.72, "You did it!"], [1.45, "The flowers are alive, and Newent is saved!"], [4.61, "Thank you!"], [6.08, ""]] },
  ],
};

/** The caption `t` seconds into a speech. */
export const caption = (speech, t) => speech.words.findLast(([from]) => t >= from)?.[1] ?? '';
