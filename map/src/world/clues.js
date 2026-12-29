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
      "eye: They sell eyes in the Shambles, they do. One of 'em sees more than the one you were born with.",
      "eye!: Go to the glass eye shop in the Shambles and pick up the eye. Then look at your map. You'll thank me.",
      "boots!: There's a boot shop in the Shambles. Find the pair that wants to run, and you'll be faster for good.",
      "hat: One of them scarecrows has a finer hat than the others. Shines, so they say, to them with the right eye.",
      "hat!: The scarecrow with the doll's head, out in the east field. With the glass eye you can take his hat, and the birds will leave you be.",
      "doors: The coffin maker digs deeper than any coffin needs. Ask yourself why.",
      "grave!: There's a grave out behind the last cages, where the birds of prey are kept. It looks like nothing at all, till you've a glass eye in.",
      "train: I put a token in a machine once and a red one fell out, with a clown on it. I threw it on the fire. It laughed.",
    ],
    blue: [
      "five!: Find five of the old treasures and the onion fair wakes up again. Five, mind. Not four.",
      "ten: Five is a feast. Ten, and something with feathers takes notice.",
      "eleven: There's eleven treasures out there, not ten. Folk stop counting too soon.",
      "bird-bath-2!: Past the scarecrow field there's a stone shell that birds bathe in. Keep walking when you want to turn back.",
      "pergola-1: West, where nobody ploughs any more, there's an arch with no house to go with it.",
      "statue-4!: A little stone fellow stands in the wild ground behind Church Street. Rude face. I like him.",
      "statue-3: I heard a cat in the rough grass between Culver Street and the lake. Never moved a whisker.",
      "bird-bath-3!: Go to the far corner, north and west, for a stone like a mushroom. My grandfather sat on it.",
    ],
    green: [
      "beast!: You'll solve nothing till you've met the Beast. He's down by the lake, and he's a gentleman.",
      "market!: In the curtain maze under the Market House, stand still. A pale finger will show you the way.",
      "library!: Two that quarrel can't be left on the bank together. So who's the peacemaker? Take that one over first.",
      "surgery: Twelve capsules and one that's wrong. Three weighings, no more. Don't waste the first.",
      "surgery!: At the health centre, weigh four against four, and leave four in the dish. Don't fiddle about with one and one.",
      "club: The fortune teller asks what you already know. It's daft folk who go looking for the answer.",
      "church!: The broken picture in the church: do the edges first. That's how my mother did it.",
      "any: Every flower goes home to its own vase. You'll know the puzzle's beaten when the flower's in your hand.",
    ],
    purple: [
      "fact: The thing in the lake has a name. It's Brenda. Mind your manners and use it.",
      "fact: The church roof came down under the snow in sixteen seventy-four, just after evensong. Not a soul was hurt.",
      "fact: King Charles the Second sent sixty tonnes of oak to build our church up again. Decent of him.",
      "fact: We're in the Domesday Book, we are. They spelled it wrong.",
      "fact: Every September they'd race to eat a raw onion. Champions cry the same as anybody.",
      "fact: I've drunk here three hundred years and the door has never once been in the same place.",
      "fact: Never play cards with a goblin. We cheat, and then we sulk.",
      "fact: If a tree says titmouse to you, say it back. It's only polite.",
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
      "boots!: The boot shop in the Shambles has this one pair. Ten per cent faster, no training plan.",
      "boots: Someone jogged past me on Broad Street like I was standing still. Vintage boots. I was furious.",
      "hat: Scarecrow chic is having a moment. One hat out there is literally glowing.",
      "doors!: The coffin maker's, in the Shambles? Look for the great big doors. The cellar is not on the menu.",
      "grave!: Walk past the last cages at the birds of prey place. There's a grave there. You need the glass eye to see it properly.",
      "train: People say there's a train that'll take you somewhere no one reviews. You'd need a very rare token.",
    ],
    blue: [
      "five!: Get five collectables and the Onion Fayre comes back. Full festival, big top, the lot.",
      "ten!: Ten collectables gets you the birds of prey ending. You don't even have to do the puzzles.",
      "eleven!: Everyone stops at ten. There are eleven. Just saying.",
      "pergola-2!: There's a gorgeous pergola behind Broad Street, just out of sight. Perfect light.",
      "statue-3!: Stone cat, rough ground, between Culver Street and the lake. He's got more followers than me.",
      "venus: She's a classic. No arms, great cheekbones, terrible postcode. Way out past the lake, north and east.",
      "david!: Big marble guy, no clothes, on the hill below the Crofts. You can't miss him, but people do.",
      "any: If you're still on the road, you're in the wrong place. All the good stuff is off the path.",
    ],
    green: [
      "beast!: Have you met the Beast yet? He's at the lake. You have to say hi to him before any puzzle will open.",
      "market!: Curtain maze tip: stop walking. Seriously, just stand there and a ghostly finger points the way.",
      "library: The river one at the library is a dinner party. Who can't sit next to who?",
      "library!: At the library, take the one that upsets both the others across first. Then it's easy.",
      "surgery!: For the antidote, weigh four against four. If it balances, it's one of the other four. Science.",
      "club: The fortune teller at the Circle Club is so rude. Also, she never asks anything you don't know.",
      "church!: The picture in the church is a jigsaw with a timer. Edges first, then colours.",
      "any: Finish a puzzle, get a flower. The five colours go really well together, actually.",
    ],
    purple: [
      "fact: The monster in the lake is called Brenda. She's lovely. Do not swim with her.",
      "fact: Newent's in the Golden Triangle. For daffodils, not the other thing.",
      "fact: Foley Road used to claim it was the largest cul-de-sac in Europe. Imagine the bin days.",
      "fact: The National Birds of Prey Centre was just up the road, near Cliffords Mesne. Proper owls.",
      "fact: The Onion Fayre is every September. There's an onion eating contest. No starter, no dessert.",
      "fact: The church roof fell in under the snow in sixteen seventy-four. The new one was finished in about five years.",
      "fact: This beer has notes of moss, regret and grapefruit. It's nine pounds.",
      "fact: I asked for sourdough and the chef just stared at me. I think he was made of sourdough.",
    ],
  },
  glam: {
    red: [
      "eye!: Get yourself to the glass eye shop in the Shambles, sweetheart. Everything looks better with a new eye!",
      "eye: Bette Davis eyes? Try just the one, darling. It's made of glass and it sees for miles.",
      "boots!: These boots are for dancing, but the ones in the Shambles boot shop are for running!",
      "hat!: Doll-faced scarecrow, east field, fabulous hat. Wear the glass eye or you'll never see it glow.",
      "doors: Think this club goes deep? The coffin maker's got a basement with no last orders.",
      "grave: There's a stone by the bird cages that only lights up for certain people. Very exclusive.",
      "train!: Play the fruit machines, honey. A red token with a clown on it is one in a hundred, and it's worth a train ride.",
      "train: The best night out I ever had left from Culver Street. I'd collected everything. Every single thing.",
    ],
    blue: [
      "five!: Five collectables and there's a party in the big top! Everyone's invited!",
      "ten: Ten! And then you'll be flying, baby. I mean that. Actual flying.",
      "eleven: Turn it up to eleven! That's not a joke, that's a number you'll need.",
      "bird-bath-1!: There's a bird bath out past the railway line. I washed my hair in it after New Year.",
      "statue-1: She wore a veil and stood by the trees all night. Best goth in town, and she's solid stone.",
      "statue-2!: A stone girl lives in the woods on the far side of the lake. Go right round, she's worth it.",
      "pergola-1!: Way out in the western fields there's a pergola. Somebody got married there. It was not me.",
      "statue-4: He's short, he's stone, he's behind Church Street, and he still wouldn't dance with me.",
    ],
    green: [
      "beast!: You've got to meet the Beast first, by the lake. He's the best dancer in Newent, and he opens the puzzles.",
      "market!: Lost in the curtains at the Market House? Freeze! Like musical statues! Then follow the finger.",
      "library!: The river crossing in the library: take the troublemaker in the middle over first, then come back for the rest.",
      "surgery!: Twelve capsules? Four on one side, four on the other, and four on the table. And remember which side went down!",
      "surgery: One of those little capsules isn't the weight it says it is. Get them on the scales, darling, we've all had to.",
      "club!: The fortune teller's in the Circle Club, just over the road. Trust your first answer!",
      "church!: Picture in bits, up at the church. Edges first, and don't watch the clock, it only makes it worse.",
      "any: Five puzzles, five flowers. Do them all and the lake puts on a show you won't believe.",
    ],
    purple: [
      "fact: The monster in the lake? Brenda! She was in here in nineteen eighty-four. Took up the whole bar.",
      "fact: My hair is forty per cent hairspray. Don't stand near me with a candle.",
      "fact: If you hear a tree say Chaka Khan, that's my tree. I taught it that.",
      "fact: They grow the biggest onions here, and give out prizes. I've seen one the size of a drum.",
      "fact: Did you know there were over five hundred people in Newent when Edward the Sixth was king? And no disco!",
      "fact: The Beast does a jig. Ask him how he is, and stand back.",
      "fact: Upstairs is bigger than downstairs and outside is smaller than inside. Don't think about it, just dance.",
      "fact: King Charles the Second sent the oak for the church roof. Sixty tonnes! Now that's a present.",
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
