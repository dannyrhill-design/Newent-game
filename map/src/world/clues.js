/**
 * What the people in the pubs and the club can tell you. Four kinds, each with its own colour of question mark:
 * red for what is hidden, blue for the collectables and what they lead to, green for the puzzles, purple for anything at all.
 * Each line is `about: words`; an exclamation mark after the subject means that it is a plain one, the rest are riddles.
 * A subject that is done or found is left out (clues.js). Change the words here, then record them: tools/make_clues.py.
 */
export const KINDS = { red: { colour: 0xff2a1c, for: 'something hidden' }, blue: { colour: 0x2f8bff, for: 'the collectables' }, green: { colour: 0x2fe05a, for: 'the puzzles' }, purple: { colour: 0xb44bff, for: 'nothing in particular' } };

const LINES = {
  tavern: {
    red: [
      "eye: They sell eyes, you know, up in the Shambles. And one of 'em sees more than the pair you were born with.",
      "eye!: Here, go in the glass eye shop, in the Shambles, and pick up the eye. Then have a look at your map. You'll thank me.",
      "boots!: You know the boot shop in the Shambles? There's a pair in there that wants to run. Put them on, and you'll be faster for good.",
      "hat: One of them scarecrows has got a much finer hat than the rest. It shines, they say. If you've got the right eye.",
      "hat!: You want the scarecrow with the doll's head, out in the east field. Get a glass eye, and you can have the hat off him. The birds'll leave you be, then.",
      "doors: That coffin maker digs a lot deeper than any coffin needs. Now, why would he do that?",
      "grave!: There's a grave up at the birds of prey, right behind the last cages. Doesn't look like anything. Not till you've got a glass eye in.",
      "train: I put a token in one of them machines once, and a red one fell out. Had a clown on it. So I threw it on the fire. And it laughed.",
    ],
    blue: [
      "five!: Find five of the old treasures, and the onion fair wakes up again. Five, mind. Four's no good.",
      "ten: Five gets you a feast. But ten? Ten, and something with feathers starts taking an interest.",
      "eleven: It's eleven treasures, not ten. People always stop counting too soon.",
      "bird-bath-2!: Go past the scarecrow field. You'll want to turn back. Don't. There's a big stone shell out there, and the birds bathe in it.",
      "pergola-1: Out west, where nobody ploughs any more, there's an arch. Just an arch. No house or anything.",
      "statue-4!: There's a little stone fellow in the rough ground behind Church Street. Got a rude face on him. I like him.",
      "statue-3: I saw a cat in the long grass, between Culver Street and the lake. I said hello. Never moved a whisker.",
      "bird-bath-3!: Right up in the far corner, north and west, there's a stone like a mushroom. My grandad used to sit on it.",
    ],
    green: [
      "beast!: Have you met the Beast yet? You won't get anywhere till you have. He's down by the lake. Proper gentleman, he is.",
      "market!: That curtain maze, under the Market House? Just stand still. You'll see a finger, a pale one, and it shows you the way.",
      "library!: You can't leave two that quarrel on the bank together, can you? So, who do they both fight with? Take that one over first.",
      "surgery: You've got twelve capsules, and one's a wrong 'un. And you only get three goes on the scales. So don't waste the first.",
      "surgery!: Up at the health centre, put four on one side and four on the other. Leave the rest in the dish. Don't go fiddling about with one and one.",
      "club: That fortune teller only asks what you already know. You'd be daft to go looking for the answer.",
      "church!: That broken picture, in the church? Do the edges first. That's how my mum always did it.",
      "any: Every flower's got its own vase to go home to. Get the flower in your hand, and that's the puzzle beaten.",
    ],
    purple: [
      "fact: That thing in the lake's got a name, you know. It's Brenda. So mind your manners, and use it.",
      "fact: The church roof came down in sixteen seventy-four. All that snow on it. It was just after evensong, and nobody got a scratch.",
      "fact: You know who sent the oak for our church roof? King Charles the Second. Sixty tonnes of it! Decent of him.",
      "fact: We're in the Domesday Book, we are. Mind you, they spelled it wrong.",
      "fact: Every September they'd race to eat a raw onion. And I'll tell you what, the champions cried like everybody else.",
      "fact: Three hundred years I've been drinking here. And that door has never once been in the same place.",
      "fact: Never play cards with a goblin. We cheat, and then we sulk.",
      "fact: If a tree says titmouse to you, just say it back. It's only polite.",
    ],
  },
  roadhouse: {
    red: [
      "eye: The eye does not blink. It waits in a shop full of others that do not blink.",
      "eye!: Take the glass eye from the eye shop. When you wear it, the map will begin to ring.",
      "boots: There are shoes that remember running. They are standing very still, among other shoes.",
      "hat!: The scarecrow with the head of a doll wears a hat. The hat is glowing. The birds do not like it.",
      "doors: There is a room underneath the room. The man who makes the coffins has the doors.",
      "doors!: In the coffin maker's shop there are two great doors. They go down. He is down there too.",
      "grave: There is a stone where the owls sit. It says nothing. With another eye, it says everything.",
      "train: The clown is red. The train is patient. All eleven must come with you, or it will not stop.",
    ],
    blue: [
      "five: Five is the smell of onions, and music, and everybody dancing at once.",
      "ten: When you hear the second thunder, count your fingers. Then look up, for wings.",
      "eleven!: There are eleven. When you hold the eleventh, the sky will clap for you.",
      "venus: She has no arms. She is beyond the water, where the trees are talking about her.",
      "statue-1!: The lady with the veil stands at the edge of the forest. Do not ask to see her face.",
      "statue-2: Somebody is bathing in the woods over the lake. She has been bathing for a hundred years.",
      "bird-bath-1!: Cross the line where the train sings. On the other side there is a bath for birds.",
      "david: He has a sling on his shoulder and he is cold. Look for a hill below the Crofts.",
    ],
    green: [
      "beast: The one with the kind voice is by the water. Nothing opens until he has seen you.",
      "market: The curtains are blue. If you hurry, they are only curtains. If you wait, somebody points.",
      "library!: The middle one goes first. The middle one always goes first. It is a green room.",
      "surgery: There are twelve. One of them is lying. Four sit on the left. Four sit on the right. Four are watching.",
      "club!: The fortune teller is behind the yellow light. She laughs when you are wrong. The answer was in your head.",
      "church: The picture broke because somebody looked at it. Begin where it ends.",
      "church!: In the church, find the straight sides first. The middle will come when it is called.",
      "any: Five flowers. Five doors. I dreamed them in the wrong order, and it was the right order.",
    ],
    purple: [
      "fact: The lake dreams of a woman called Brenda. She has more arms than you.",
      "fact: There is an onion in my hand. It is telling me about nineteen seventy-one.",
      "fact: Three hundred and fifty years ago the snow sat down upon the church. The roof got out of its way.",
      "fact: We are inside a glass ball. Sometimes a hand picks us up. It is a very large hand.",
      "fact: The daffodils here are wild. They were wild before anybody was watching.",
      "fact: In the great book of the king, this town is written as Noent. No, went. It went.",
      "fact: The song you are hearing has not been sung yet.",
      "fact: My cards say you left a tap running. It is not your tap.",
    ],
  },
  gastro: {
    red: [
      "eye!: Oh, you have to go to that glass eye place in the Shambles. I got one. My map basically pings now.",
      "eye: Honestly? The best view in Newent isn't a place. It's an accessory.",
      "boots!: So there's this one pair in the boot shop, in the Shambles. You're ten per cent faster. No training plan, nothing.",
      "boots: This person jogged past me on Broad Street like I was standing still. In vintage boots! I was furious.",
      "hat: Okay, so scarecrows are having a moment. There's one hat out there that's literally glowing.",
      "doors!: You know the coffin maker's, in the Shambles? It's got these huge doors. And whatever's down there, it's not on the menu.",
      "grave!: Go right to the end at the birds of prey place, past the last cages. There's a grave. But you won't see it properly without the glass eye.",
      "train: Apparently there's a train that goes somewhere nobody's ever reviewed. You need, like, a really rare token.",
    ],
    blue: [
      "five!: Get five collectables and the Onion Fayre comes back. Full festival, big top, the lot.",
      "ten!: If you get ten collectables, it's birds of prey. And you don't even have to do the puzzles!",
      "eleven!: Everyone stops at ten. There are eleven. Just saying.",
      "pergola-2!: Oh, there's a gorgeous pergola behind Broad Street. You can't see it from the road. The light's perfect.",
      "statue-3!: There's a stone cat in the rough bit between Culver Street and the lake. He's got more followers than me!",
      "venus: Oh, she's a classic. No arms, amazing cheekbones, terrible postcode. She's way out past the lake, north and east.",
      "david!: There's this big marble guy on the hill below the Crofts. Not a stitch on. You'd think you couldn't miss him, but people do.",
      "any: If you're sticking to the road, you're in the wrong place. All the good stuff's off the path.",
    ],
    green: [
      "beast!: Have you met the Beast yet? He's at the lake. You have to say hi to him before any puzzle will open.",
      "market!: Okay, the curtain maze. Stop walking. Seriously, just stand there, and this ghostly finger shows you where to go.",
      "library: The river one, at the library? It's basically a dinner party. Who can't sit next to who?",
      "library!: At the library, there's one that upsets both the others. Take that one across first. It's easy after that.",
      "surgery!: So for the antidote, weigh four against four. If it balances, it's one of the other four. That's just science.",
      "club: The fortune teller at the Circle Club is so rude! But honestly, she never asks anything you don't know.",
      "church!: The picture in the church? It's just a jigsaw, with a timer. Do the edges first, then the colours.",
      "any: You finish a puzzle, you get a flower. And the five colours go really well together, actually.",
    ],
    purple: [
      "fact: The monster in the lake's called Brenda. She's lovely. Just don't swim with her.",
      "fact: We're in the Golden Triangle here. For daffodils! Not the other thing.",
      "fact: Foley Road used to say it was the biggest cul-de-sac in Europe. Can you imagine bin day?",
      "fact: You know the National Birds of Prey Centre was just up the road? Near Cliffords Mesne. Proper owls and everything.",
      "fact: The Onion Fayre's every September. They've got an onion eating contest. That's it, just an onion. No starter, no dessert.",
      "fact: The church roof fell in back in sixteen seventy-four, from all the snow. They had a new one up in about five years. Try getting a builder that quick now!",
      "fact: I'm getting moss. I'm getting grapefruit. A little bit of regret. It was nine pounds.",
      "fact: So I asked for sourdough, and the chef just stared at me. I think he was made of sourdough.",
    ],
  },
  glam: {
    red: [
      "eye!: Get yourself to the glass eye shop in the Shambles, sweetheart. Everything looks better with a new eye!",
      "eye: Bette Davis eyes? You only need the one, darling! It's glass, and it sees for miles.",
      "boots!: These boots are for dancing, but the ones in the Shambles boot shop are for running!",
      "hat!: There's a scarecrow in the east field with a doll's face, and honey, that hat! But you've got to have the glass eye in, or you won't see it glow.",
      "doors: Think this club goes deep? The coffin maker's got a basement with no last orders.",
      "grave: There's a stone by the bird cages that only lights up for certain people. Very exclusive.",
      "train!: Play the fruit machines, honey! If you get a red token with a clown on it, hang on to it. It's one in a hundred, and it's good for a train ride.",
      "train: Best night out I ever had? It left from Culver Street. I'd collected everything. And I mean everything.",
    ],
    blue: [
      "five!: Five collectables and there's a party in the big top! Everyone's invited!",
      "ten: Ten! And then you'll be flying, baby. I mean that. Actual flying.",
      "eleven: Turn it up to eleven! That's not a joke, that's a number you'll need.",
      "bird-bath-1!: There's a bird bath out past the railway line. I washed my hair in it after New Year.",
      "statue-1: She stood by the trees all night, in a veil. Best goth in town! Solid stone, mind you.",
      "statue-2!: There's a stone girl in the woods, on the far side of the lake. It's a long way round, but she's worth it.",
      "pergola-1!: There's a pergola way out in the west fields. Somebody got married there. Not me, before you ask!",
      "statue-4: He's short, he's stone, he's behind Church Street, and he still wouldn't dance with me.",
    ],
    green: [
      "beast!: You've got to meet the Beast first, down by the lake. He opens up the puzzles. And oh, can he dance!",
      "market!: Lost in the curtains at the Market House? Freeze! Like musical statues! Then follow the finger.",
      "library!: That river crossing, in the library? Take the troublemaker over first, the one in the middle. Then go back for the rest.",
      "surgery!: Twelve capsules? Four on one side, four on the other, and four on the table. And remember which side went down!",
      "surgery: One of those little capsules isn't the weight it says it is. Get them on the scales, darling, we've all had to.",
      "club!: The fortune teller's in the Circle Club, just over the road. Trust your first answer!",
      "church!: The picture's in bits, up at the church. Edges first, sweetheart! And don't watch the clock. It only makes it worse.",
      "any: Five puzzles, five flowers. Do them all and the lake puts on a show you won't believe.",
    ],
    purple: [
      "fact: The monster in the lake? Brenda! She was in here in nineteen eighty-four. Took up the whole bar.",
      "fact: My hair is forty per cent hairspray. Don't stand near me with a candle.",
      "fact: If you hear a tree say Chaka Khan, that's my tree. I taught it that.",
      "fact: They grow the biggest onions here, and give out prizes. I've seen one the size of a drum.",
      "fact: There were over five hundred people here when Edward the Sixth was king, did you know that? And no disco!",
      "fact: The Beast does a jig. Ask him how he is, and stand back.",
      "fact: It's bigger upstairs than down, and it's bigger inside than out. Don't think about it. Just dance!",
      "fact: King Charles the Second sent the oak for the church roof. Sixty tonnes of it! Now that's what I call a present.",
    ],
  },
};

/** Every line: { id, venue, kind, about, clear, says }. The id is also the name of its recordings: <id>-w.mp3 by a woman and <id>-m.mp3 by a man. */
export const CLUES = Object.entries(LINES).flatMap(([venue, kinds]) => Object.entries(kinds).flatMap(([kind, lines]) => lines.map((l, i) => { const [, about, clear, says] = l.match(/^([a-z0-9-]+)(!?): (.*)$/); return { id: `${venue}-${kind}-${i + 1}`, venue, kind, about, clear: !!clear, says }; })));

/** How likely each kind is at each place, of 1. The Black Dog knows what is hidden, the Red Lion collects, the club loves a puzzle, and the George is the George. */
export const ODDS = {
  tavern: { red: 0.4, blue: 0.2, green: 0.25, purple: 0.15 }, roadhouse: { red: 0.35, blue: 0.1, green: 0.15, purple: 0.4 },
  gastro: { red: 0.15, blue: 0.45, green: 0.2, purple: 0.2 }, glam: { red: 0.1, blue: 0.2, green: 0.45, purple: 0.25 },
};

/**
 * Who can speak at each place: the spots of regulars.js, or in the club the numbers in clubbers.js. Each has a woman's or a man's
 * voice, and how fast it is played, which makes it higher or deeper too: one pair of voices is a whole pub full of people.
 * Nobody who is singing, playing or asleep.
 */
export const SPEAKERS = {
  tavern: { 'side-1': ['m', 1.2], 'front-2': ['m', 1.12], bar: ['w', 0.97], 'long-3': ['w', 0.86], 'hearth-3': ['m', 0.88], keeper: ['m', 0.94] },
  roadhouse: { 'booth-3': ['m', 1.08], 'stool-2': ['w', 0.94], 'table-2': ['m', 0.98], corner: ['m', 0.9], curtain: ['w', 1.06] },
  gastro: { chef: ['m', 0.9], 'wall-3': ['w', 0.94], burner: ['w', 1.05], 'middle-3': ['m', 1.03], 'middle-4': ['w', 1] },
};
