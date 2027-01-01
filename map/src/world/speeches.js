/**
 * Everything the Beast says when you walk up to him. Written by tools/pack_speeches.py; change the lines in beast/voice/speak.py.
 * `open` is for the first meeting and `ask` for every one after it. The rest are answers, see src/answers.js: where- a puzzle
 * still to do, and `done` when there is none; find- something still to be collected; hidden- what else there is; how-are-you, before he dances.
 * clip: the movement in models/beast-face. sound: in models/beast-face/voice. length: seconds. words: captions as [from, text].
 */
export const SPEECHES = {
  'open': [
    { clip: 'say_open', sound: 'open.json', length: 10.767, words: [[0.69, "Oh!"], [0.87, "There you are."], [1.59, "I was starting to think nobody would come."], [3.93, "Listen, the puzzles are open now."], [5.85, "Solve the puzzles, and save Newent."], [7.94, "Go on, off you go!"], [9.9, ""]] },
  ],
  'ask': [
    { clip: 'say_ask', sound: 'ask.json', length: 6.467, words: [[0.69, "Oh, it's you again!"], [1.8, "Good."], [2.1, "Go on then, ask me something."], [3.8, "Just the one, mind."], [5.62, ""]] },
    { clip: 'say_ask_2', sound: 'ask-2.json', length: 6.333, words: [[0.63, "Back already?"], [1.36, "I was only watching the fish."], [3.08, "So, what would you like to know?"], [5.48, ""]] },
    { clip: 'say_ask_3', sound: 'ask-3.json', length: 5.567, words: [[0.71, "Ah, hello you."], [1.49, "I was hoping you'd come by."], [3.0, "What's on your mind?"], [4.71, ""]] },
  ],
  'where-market': [
    { clip: 'say_where_market', sound: 'where-market.json', length: 10.633, words: [[0.6, "Hmm, have you tried the Market House?"], [2.66, "Look for the blue curtains."], [4.26, "And if you get lost in there, just stand still for a moment."], [7.28, "A finger will show you the way."], [9.77, ""]] },
  ],
  'where-library': [
    { clip: 'say_where_library', sound: 'where-library.json', length: 9.3, words: [[0.63, "There's one in the library, behind the green curtains."], [3.86, "It's the one in the middle that makes all the trouble, so I'd take that one first."], [8.46, ""]] },
  ],
  'where-surgery': [
    { clip: 'say_where_surgery', sound: 'where-surgery.json', length: 9.367, words: [[0.63, "Well, you could try the doctor's."], [2.34, "Purple curtains, you can't miss them."], [4.61, "Oh, and don't weigh them all at once."], [6.27, "Start with four against four."], [8.51, ""]] },
  ],
  'where-club': [
    { clip: 'say_where_club', sound: 'where-club.json', length: 9.033, words: [[0.71, "Ah, the Circle Club!"], [2.02, "It's behind the yellow curtains."], [4.1, "She'll ask you a few things, but don't worry."], [6.26, "You know more than you think."], [8.18, ""]] },
  ],
  'where-church': [
    { clip: 'say_where_church', sound: 'where-church.json', length: 9.533, words: [[0.66, "Try Saint Mary's Church, behind the gold curtains."], [3.94, "It's a picture of me, actually, all in pieces."], [6.69, "I'd start with the edges."], [8.67, ""]] },
  ],
  'find-david': [
    { clip: 'say_find_david', sound: 'find-david.json', length: 7.733, words: [[0.71, "Oh, I like this one."], [2.0, "He's a giant, and he's a very long way from Florence."], [4.99, "He must be freezing!"], [6.88, ""]] },
  ],
  'find-venus': [
    { clip: 'say_find_venus', sound: 'find-venus.json', length: 6.7, words: [[0.63, "She's beautiful, isn't she?"], [2.39, "I wave to her every morning."], [3.84, "She never waves back."], [5.83, ""]] },
  ],
  'find-pergola-1': [
    { clip: 'say_find_pergola_1', sound: 'find-pergola-1.json', length: 6.733, words: [[0.66, "You know, that used to be a roof."], [2.58, "I think it's only the ivy holding it up now."], [5.88, ""]] },
  ],
  'find-pergola-2': [
    { clip: 'say_find_pergola_2', sound: 'find-pergola-2.json', length: 7.9, words: [[0.63, "There were eight friends, standing in a ring."], [3.22, "Then one of them fell over, and nobody's helped him up yet."], [7.04, ""]] },
  ],
  'find-statue-1': [
    { clip: 'say_find_statue_1', sound: 'find-statue-1.json', length: 6.8, words: [[0.63, "She's got a crown, and a book, and a chain."], [3.14, "But do you know, I've never once seen her face."], [5.95, ""]] },
  ],
  'find-statue-2': [
    { clip: 'say_find_statue_2', sound: 'find-statue-2.json', length: 6.3, words: [[0.66, "Shh, keep your voice down."], [2.32, "She's listening."], [3.44, "I think she heard you coming."], [5.46, ""]] },
  ],
  'find-statue-3': [
    { clip: 'say_find_statue_3', sound: 'find-statue-3.json', length: 6.9, words: [[0.63, "They say it's got nine lives."], [2.5, "Well, every one of them has turned to stone, poor thing."], [6.05, ""]] },
  ],
  'find-statue-4': [
    { clip: 'say_find_statue_4', sound: 'find-statue-4.json', length: 6.567, words: [[0.69, "Look for a little man with a little light."], [2.85, "I don't think he ever sleeps, you know."], [5.71, ""]] },
  ],
  'find-bird-bath-1': [
    { clip: 'say_find_bird_bath_1', sound: 'find-bird-bath-1.json', length: 7.367, words: [[0.63, "It's a bath, but only for very small guests."], [3.33, "They don't come any more."], [4.45, "I do miss the splashing."], [6.5, ""]] },
  ],
  'find-bird-bath-2': [
    { clip: 'say_find_bird_bath_2', sound: 'find-bird-bath-2.json', length: 5.667, words: [[0.66, "It's a shell."], [1.38, "Funny, isn't it?"], [2.74, "It's never even heard the sea."], [4.82, ""]] },
  ],
  'find-bird-bath-3': [
    { clip: 'say_find_bird_bath_3', sound: 'find-bird-bath-3.json', length: 6.7, words: [[0.66, "That one used to keep the rats out."], [2.69, "Now it just sits there, waiting for the birds."], [5.84, ""]] },
  ],
  'find-all': [
    { clip: 'say_find_all', sound: 'find-all.json', length: 6.7, words: [[0.6, "But you've found them all!"], [1.86, "Every single one."], [3.22, "I couldn't have done that, and I live here."], [5.86, ""]] },
  ],
  'hidden-grave': [
    { clip: 'say_hidden_grave', sound: 'hidden-grave.json', length: 7.833, words: [[0.71, "Oh, there's always something hidden."], [2.63, "Between you and me, somebody's lying very still under a red stone."], [6.99, ""]] },
  ],
  'hidden-doors': [
    { clip: 'say_hidden_doors', sound: 'hidden-doors.json', length: 6.4, words: [[0.63, "Well, not every door around here takes you out, you know."], [3.68, "Some of them go down."], [5.55, ""]] },
  ],
  'hidden-token': [
    { clip: 'say_hidden_token', sound: 'hidden-token.json', length: 6.8, words: [[0.58, "Have you listened to those machines?"], [2.66, "There's something red inside them, and it's laughing."], [5.95, ""]] },
  ],
  'hidden-none': [
    { clip: 'say_hidden_none', sound: 'hidden-none.json', length: 6.7, words: [[0.63, "There's always something hidden."], [2.31, "But honestly?"], [3.28, "I think you've seen everything I've seen."], [5.86, ""]] },
  ],
  'how-are-you': [
    { clip: 'say_how_are_you', sound: 'how-are-you.json', length: 8.267, words: [[0.66, "Me?"], [0.9, "Nobody ever asks me that!"], [2.55, "I'm happy."], [3.32, "I'm really happy."], [4.76, "Actually, hold on, I've got to dance!"], [7.4, ""]] },
  ],
  'done': [
    { clip: 'say_done', sound: 'done.json', length: 7.767, words: [[0.66, "You did it!"], [1.22, "You really did it!"], [2.36, "The flowers are alive, and Newent is saved."], [4.9, "Oh, thank you."], [5.57, "Thank you!"], [6.89, ""]] },
  ],
};

/** The caption `t` seconds into a speech. */
export const caption = (speech, t) => speech.words.findLast(([from]) => t >= from)?.[1] ?? '';
