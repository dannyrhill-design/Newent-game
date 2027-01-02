# The Newent Horror: game design document

| | |
|---|---|
| **Game** | The Newent Horror (Danny's name, 25 December 2026; "Welcome To Newent" before that; package name `newent-after-dark`, also called "Newent After Dark" in the credits) |
| **Kind** | First-person exploration and puzzles in a web browser |
| **Version described** | 2.3.0, 1 January 2027 |
| **Status** | **Live**, at [thenewenthorror.uk](https://thenewenthorror.uk/play/). The game is complete from beginning to end: the town, five puzzles, five endings, the catacombs below with two endings of their own, and the Food Fight. Films made beforehand will take the place of the game's own cut scenes one at a time, as they are finished |

This document describes the game **as it stands**. Anything that is not in the game yet is marked **Planned** or **In progress**. Where this document and the code disagree, the code is right and this document needs correcting.

The pictures are from the game itself, taken between 23 December 2026 and 1 January 2027.

![The opening: the town in a snow globe](pictures/snow-globe-opening.jpg)

## Contents

1. [The game in brief](#1-the-game-in-brief)
2. [What is built and what is not](#2-what-is-built-and-what-is-not)
3. [A visit to Newent, as it plays today](#3-a-visit-to-newent-as-it-plays-today)
4. [Design aims](#4-design-aims)
5. [Player, controls and screens](#5-player-controls-and-screens)
6. [The world](#6-the-world)
7. [Characters and creatures](#7-characters-and-creatures)
8. [Doing things: actions, finds and progress](#8-doing-things-actions-finds-and-progress)
9. [The arcade machines](#9-the-arcade-machines)
10. [Look: light, weather and picture](#10-look-light-weather-and-picture)
11. [Music and sound](#11-music-and-sound)
12. [Technology](#12-technology)
13. [How the code is organised](#13-how-the-code-is-organised)
14. [Coding decisions and why they were made](#14-coding-decisions-and-why-they-were-made)
15. [Speed and picture quality](#15-speed-and-picture-quality)
16. [Asset register](#16-asset-register)
17. [How the assets are made](#17-how-the-assets-are-made)
18. [Sources, licences and credits](#18-sources-licences-and-credits)
19. [Testing](#19-testing)
20. [Building and hosting](#20-building-and-hosting)
21. [History of design decisions](#21-history-of-design-decisions)
22. [Known gaps and risks](#22-known-gaps-and-risks)
23. [What it took to build](#23-what-it-took-to-build)
24. [Keeping this document up to date](#24-keeping-this-document-up-to-date)

---

## 1. The game in brief

Newent is a real market town in Gloucestershire. In the game it is night, it is snowing, and everyone has gone. You walk its real streets, go into its buildings, and find that not everything has left: trees with faces whisper nonsense, scarecrows come closer when you look away, a train that is partly alive circles the town, through a station that never existed, and something very large lives in the lake.

**The town is shut inside a snow globe, and that is its curse.** The game opens with the globe closing over it, and anyone who walks far enough meets the glass.

The one friendly face belongs to the **Beast of Newent**, a seven-foot, winged, pig-headed creature who strolls round the lake and waves. Walk up to him and he tells you what the game is about: *"Listen, the puzzles are open now. Solve the puzzles, and save Newent. Go on, off you go!"*

| | |
|---|---|
| **View** | First person |
| **Players** | One |
| **Runs on** | A desktop web browser with WebGL 2. There are touch controls for phones and tablets |
| **Mood** | Haunted, beautiful and slightly absurd. Uneasy, but never cruel: the town drains life slowly, and a few things take it faster, but there is always a way to get it back. The last scene is pure joy |
| **Goal** | Find the Beast, solve five puzzles, win a gold coin, let the Beast ferry you to the door in the lake, and step into the light. After that, Newent is sunny and clean |
| **Size of the world** | A circle 510 metres across: about 20 hectares of town, woods and lake |

The names of streets, shops and public buildings are real. The ruin is not: nothing in the game shows the real condition of any building or business in Newent.

### The story behind it

One story runs under both games. **The Forsaken** lies in the red clay beneath Newent, older than the stars, asleep. The snow globe and the endless winter are his dream, and the town has gone dark inside it. The Newent Horror is told from the side of the good: its narrator never bows to him, and its refrain is *"Do not kneel"*. He is resisted and sent back to sleep, never killed, so the catacombs below, which tell the same story from his side, can still follow. What the narrator says, and when, is in `map/src/narration.json`:

| Where | Words |
|---|---|
| The film of a new game | This was Newent: a small town, and a merry one. But in the clay beneath it lay something older than the stars. The Forsaken. He dreamed of glass, and of winter without end. And Newent went dark, inside the dream. |
| The lake ending | The five flowers are awake, and their roots go deep. Far below, the Forsaken felt them close about him, and for the first time in all his ages, he was afraid. He isn't dead. Things like him don't die. But he's asleep, and today belongs to Newent. |
| The Onion Fayre ending | He wanted Newent to forget. A town that forgets itself is easily swallowed. But you went out into the dark, and brought back the lovely things, one by one, and the town remembered its own name. So let them dance. Far below, the Forsaken can hear the music, and he can't bear it. |
| The ending at the birds of prey centre | See what the dark has made of the last train. It left Newent long ago, and it never found its way out. Round and round it goes, along the edge of his dream, looking for a door. Down it goes, under the Onion Fayre, as close to him as any rails dare run. But tonight there's a passenger on board who knows where one is. The Forsaken learned every road and every name. But he dreams with his face in the clay, and he forgot about the sky. The birds didn't. They've been waiting to show you. |
| The ending for doing everything | You did all that could be done. Five flowers wake, and their roots close over the Forsaken like a fist. His watchers in the fields let go, and now they're only straw, and wings. The music he silenced is playing again. And the names he'd learned are called from door to door, by the people who own them. There's the glass he dreamed around you. Look how thin it is. The dream is broken. And if, some winter's night, you feel the ground listening, do not kneel. |

## 2. What is built and what is not

| Part | State |
|---|---|
| Town centre, side streets, forest, lake, glass wall | Built |
| Snow globe opening, straight into the game, menu, settings, pause, Restart | Built |
| Cut scenes as films made beforehand | The game can play them. **In progress**: they are being rendered in Unreal, the trailer first, and until each is ready the game's own scene is seen |
| "How to play", an old document read aloud | Built |
| Round map, with the places moved to fit inside it | Built |
| Nine buildings to go into, each with a door of its own style | Built. Five of them lead to a puzzle |
| The Shambles maze and the Living Forest | Built |
| Twelve shops in the Shambles to go into | Built, each with a space bar action. They are ready for puzzles |
| The great doorway in the Coffin Maker | Built. A blank wall at first, a ghost of itself to somebody with the glass eye, and real once the grave of the Vile One has been read |
| The Newent Catacombs, a second game below the first | Built, but for its two ending films |
| The Newent Kebab House, and the way through its wall | Built |
| The Food Fight | Built |
| Portraits behind the four bars | Built |
| The Forsaken behind your reflection in the glass | Built |
| Counts for the owner, and settings that change without a new version | Built |
| Three pubs, bigger inside than out, with their customers and people who know things | Built |
| Onion Fayre, Birds of Prey Centre, scarecrow fields, circular railway and Culver Street Station | Built |
| The town in sunshine, clean and mended, once it is saved | Built |
| Birds of prey that dive at the player | Built |
| Spoken announcement of the quest, during the opening flight | Built |
| The Beast: strolling, waving, close-up with 27 speeches, and a dance | Built |
| Lake orbs, tentacle | Built |
| Eleven hidden finds to collect | Built. Any five of them bring up the big top at the Onion Fayre |
| Snow, mist, moonlight, reflections | Built |
| Generated music for 13 areas and the Red Room, pub bands, the last scene's tune, effects, tree whispers | Built |
| Mini map that marks the rooms and finds you have found, and a dot for a hidden find within 10 metres | Built |
| Arcade machines | Built: one in each pub, each with a full game of its own |
| Game tokens | Built: thirty about the town, needed to play any machine |
| Teleporting to anywhere on the map for five tokens, and one more each time after | Built |
| Fruit machines and gold coins | Built: one machine in each pub. A gold coin is the fare to the door in the lake |
| Life, shown as a portrait that decays, onions and game over | Built |
| Space bar actions | Built. They collect the finds, start the machines, do one thing in each shop, and work the bell and the ferry |
| Finding the Beast to open the puzzles, and going back to him with one question at a time | Built |
| Five curtained lobbies with flowers that come back to life, and the curtain maze | Built |
| The four puzzles played at a table: library, health centre, Circle Club, church | Built. The fortune teller asks her questions aloud |
| The door in the lake, the ferry and the Red Room, once all five are solved | Built |
| The final scene, when you step into the light | Built |
| The big top at the Onion Fayre, once five finds are collected, and a last scene of its own | Built |
| The doorway in the town, once all five puzzles are solved and ten finds collected, and the last scene that breaks the globe | Built |
| The Train Journey: the bell, the conductor, the train that comes and the seat in it | Built. The film of the ride is still to be rendered; until then the game shows a lap from the air, then a ghost train at a great modern fair (`fx/new-fair.js`) |
| On-screen joystick and buttons for phones | Built |

## 3. A visit to Newent, as it plays today

**How it happened.** The front page shows the snow globe, with **Start**. Pressing it plays the intro, with its music. It begins with Newent in full daylight, whole and in blossom, with fields and hills all round and no globe. A ring of light goes round the town and the glass grows up out of it, the country beyond crumbles away, and there is the town in a globe on a table. Then the snow and the ruin creep in from the rim until the middle has gone too, and the view goes straight on down into the town. It takes 20 seconds and can be skipped, and a narrator tells the story over it, with captions. **Restart**, and **Start again** after Game Over, are new games too, so they play it again. A game already begun has **Continue** in place of **New game**, and goes in without it.

**The globe.** There is no start page: as soon as the game has loaded it begins. You see a snow globe on a wooden stand in a dark room, with NEWENT on a brass plate and snow falling inside. Look closely and the model under the glass is the whole game world. The title, "The Newent Horror", is in thorny letters, and under it: "The town and its lake, some time after everyone left." From there the view drops through the glass and down into a street. On the way a deep, echoing voice says: *"Do not kneel to the Forsaken. Solve the puzzles, and save Newent from eternal darkness. Seek the Beast. He can help."* It is a different street every time.

**The streets.** You stand on snow-covered tarmac under a dim moon. Terraces of brick, plaster and timber lean over you with real shop names above boarded or broken windows. Ivy climbs the walls, roofs have holes in them, a street lamp flickers, a telephone box glows. Your boots creak in the snow, wind moves over the roofs, and a felt piano plays a few slow notes that never quite repeat. Now and then, for a few seconds, somebody seems to be standing at the upper window of the Market House.

![The Market House](pictures/market-house.jpg)

**The Market House and the church.** The old Market House stands on its oak posts, with one candle burning upstairs. Wooden steps lead up to its door, and through it, where a council chamber ought to be, is a square room hung with blue curtains, with a zigzag floor and dead sunflowers in a vase. At St Mary's you go in through the tower, and the church you expect is not there: it is a soft, bendy Sistine Chapel as if van Gogh had painted it in a fever. The walls lean and breathe, the paint creeps along its own swirls, a river of night sky runs up the aisle, and at the far end an inflatable octopus the size of a room sits over the gold curtain and follows you with its eyes. Outside, the bell strikes when it feels like it. Each time you enter somewhere new the screen says its name and "It's on your map now", and a small lit door appears on the mini map.

![St Mary's Church](pictures/st-marys.jpg)

**The pubs.** The door of the George looks ordinary. Beyond it is a roadhouse with log walls and red velvet, a singer in blue satin, a dreamlike band, and a man in a cream suit whose smile goes on too long. The Black Dog is a tavern of about 1500, with rushes on the floor, orcs and hobbits at the trestles, and a fire you could park a car in. The Red Lion is a fashionable gastropub where someone is photographing their burger. All three are far larger than the buildings they are in, and each has an arcade machine glowing in a corner. Press the space bar in front of it and you are playing.

**The Shambles.** Behind Church Street is a knot of lanes with houses so tilted that they almost touch overhead. The signs offer a coffin maker, a bone setter, a bird stuffer. Twelve of the shops are open: push the door and you are among glass eyes that follow you, or candles by the hundred, or black gowns that have turned round since you last looked. It is easy to get lost.

**The forest.** Between the church and the lake the trees have faces. Their eyes open and follow you. As you pass, mouths open, old wood groans, and voices that seem to have been played backwards whisper "Titmouse", "Smell my socks", "The soup is watching".

![The Living Forest](pictures/living-forest.jpg)

**The lake.** The trees give way to reeds and black water. Pale lights drift along the banks and green and orange ones over the lake. They go out with a chime if they touch anything, and come back somewhere else. The Beast is out for a walk, with a few of the lights dancing round him. He stops, turns and waves. Go right up to him and the mist closes in, his face fills the screen, and he speaks; then he has gone, and is somewhere else by the lake. Narrow paths lead off to clearings in the evergreens where a candle burns in front of a statue of David, or a ruined temple, or a stone cat. Press the space bar and it joins your collection. If you stay by the water, sooner or later it begins to bubble.

**Mind your face.** A portrait hangs in the corner, in an old gilt frame. It is you, and it is not well: the longer you stay out, the paler it gets, until the skin goes and the bone shows. The green onions in the street do you good, the red ones that glow are poison, and the Beast puts you right altogether. Near a scarecrow the edges of the picture redden and a heart begins to beat. At the Birds of Prey Centre a cry overhead means it is time to step aside.

**The kebab shop.** At the end of Cheapside is a shuttered brick shop that you will have passed without a second look. Some way into the game somebody close by says "Nom nom nom", and when you look again its neon is lit and the door is open. Inside it is bright and warm, and the man behind the counter is almost closing. Have a kebab, and you are as good as new. Have the chicken burger, say no to salad, and he looks at you with new respect. "Ahhh, a contender! We have been expecting you." He waves a hand at the bare wall on your right. Something on the other side of it has a blade.

![The Newent Kebab House](pictures/kebab-house.jpg)

**The edges.** In a field north of the lake a rotting carousel turns by itself to a broken organ. On the north bank fourteen owls turn their heads to keep watching you. Among the houses to the east there are scarecrows on poles, and when you look back one of the poles is empty. Just inside the glass a railway runs all the way round the town, and dives under the Onion Fayre. At Culver Street, the only station, a lamp is lit beside an armchair and red curtains hang from ribs. The rails begin to sing, and something with bone legs, a face and a round mouth full of teeth goes through without stopping.

**The glass.** The world is a circle, 510 m across, with the Market House south-west of its middle. Keep walking in any direction and the mist thins to a wall of curved glass. There is a knock as you touch it. "Glass. The whole town is under it." Someone in a coat and hat is reflected there. At first the reflection moves as you do.

**And then?** Find the Beast, and the puzzles are open. Five buildings hide a curtain, blue, green, purple, yellow or gold, and behind each is a lobby with a vase of dead flowers and a door to a puzzle. Solve it and the flowers come back to life in front of you. Fail, or give up, and you wake somewhere else in town.

**The way out.** With all five flowers lit, go back to the lake. The water heaves and a great stone door comes up in the middle of it. A bell has appeared on the jetty. Ring it, and the Beast himself comes out through the door, punting a ferry. He wants to see a gold coin, so there is a reason to have played those fruit machines. Then he poles you across, through the red curtain, into a red room where one light falls on the middle of the floor.

**The other way out.** Collect five of the hidden finds before the puzzles are done, and a big top goes up in the snow beyond the Onion Fayre. Walk in between its curtains, and there is the red room again, with a different last scene behind the light.

**Or do it all.** With the flowers lit and ten finds collected, neither of those opens. A stone doorway comes up out of the street instead, somewhere in town, under a column of light. Behind it is the red room, and behind the light Newent comes back to life a place at a time, until the glass over it breaks.

**Into the light.** After the lake, everything goes white, and then it is a spring day. You are floating up over the lake with butterflies, hummingbirds and cherry blossom all round you, and there is Newent in the sunshine, whole again. The sun sets, the windows light up, and fireworks burst over the roofs. **"You saved Newent."**

## 4. Design aims

1. **A real place, made strange.** Streets, building positions, ground heights and names are real. The haunting is laid over the top.
2. **Uneasy, not cruel.** Things watch, follow and pass through the player, and most of them do no harm. Time takes life, but slowly: a visit can last an hour and a half with no help at all. Beyond that only red onions, scarecrows and diving birds of prey take it. The first two can be walked round, and a dive can be dodged.
3. **Funny as well as eerie.** The trees talk about cold custard. The monster is glad to see you.
4. **Things happen when you are not looking.** Scarecrows, the figure in the mist, the reflection and the owls all depend on where the player looks.
5. **The gloom is there to be lifted.** The whole game is dark, so that one minute of daylight, colour and music at the end feels earned.
6. **Always something close by.** The map was cut down twice so that no walk goes through nothing.
7. **Never the same twice.** The start, the weather, the music, the orbs, the Beast's walk and the tentacle all vary, but the town itself is exactly the same on every visit so that people can learn it.
8. **As realistic as the browser allows.** Photo-scanned surfaces, real light and shadow, and models detailed enough to look at closely.
9. **Comfortable to play.** Flicker can be turned off, the last scene is gentler for those who ask, the Beast's lines and the opening announcement are captioned, and the flight into the globe becomes a plain fade for people whose computer asks for less motion.

## 5. Player, controls and screens

### The player

| | |
|---|---|
| Speed | One speed, 5.6 metres a second. There is no run, jump, crouch or torch |
| Eye height | 1.66 m, with a very slight bob at each step |
| Body | An upright cylinder of 0.3 m radius and 1.75 m height. It steps up kerbs and stairs by itself |
| View | 68 degrees tall, or 82 on an upright phone screen |
| Life | 100 at most. See [Life and game over](#life-and-game-over) |
| Carries | Game tokens, gold coins and the finds collected |
| Score | None, apart from the best scores on the arcade machines |

### Controls

| Keys | Does |
|---|---|
| **W A S D** or the arrow keys | Walk |
| **Mouse** | Look. If the browser won't hold the mouse, hold the button and drag |
| **Space** | Do what the screen says, when you are looking at something you can use |
| **C** | Collection |
| **M** | Bigger map |
| **T** | Teleport, with enough game tokens: five the first time, one more each time after |
| **Q** | Quit a puzzle. It asks first |
| **Esc** or **P** | Pause |
| **Space** or **Enter** during the opening flight, and also **Escape** during the intro | Skip it |
| **Space** or **Enter** once the last words are up | Back to the front page |

**On a phone or tablet** a joystick waits in the bottom left corner. Push it up to walk and to a side to turn, so one thumb is enough. A small waver of the thumb does not turn you, and a gentle push turns you gently; **Look speed** in the menu makes it all quicker or slower. The view comes back level by itself as you walk. A thumb put down beside the joystick brings it along. A finger anywhere else looks round, and both work at once. Walk into a post, a wall corner or a tree and you are turned gently round it; walk nearly at a doorway and you are lined up with it. **One-thumb walking** in the menu can be switched off, and then the joystick steps sideways instead of turning. What can be done appears as a button at the bottom right, under the other thumb. The map is in the top right corner: a tap makes it big, and walking on folds it away. Beside it, ☰ stops the game and opens the menu, where the **Collection** is. A puzzle has a **Quit** button, and a tap skips the opening flight. The arcade machines get a joystick and named buttons, and the fruit machines a button for each reel. It all works with the phone upright or sideways.

### Screens

- **The menu.** The game goes straight in when it has loaded, by way of the film of a new game or the flight into the globe. Only where the browser allows no sound before a key is pressed does the menu wait for one. After that it is what you see when you pause. It has the title, **Start** (**Return to game** if one has been begun, or when paused), **Restart** unless there is nothing to restart, **How to play**, **About the game**, the player's name, and three settings: Image settings, Volume and Brightness.
- **The player's name.** Jeff, unless another is typed, of up to 16 letters. It hangs under the portrait and is used at game over. It stays in the browser.
- **More options.** A second page of the menu: the endings left to find, once one has been seen, **Collection** with how many have been found, the other settings, key list, sources and credits.
- **About the game.** Who made it, a contact address, the version and its date, on the website how many games have been played by everyone, links to the wiki, thanks to DJ T-Rex for the food fight music, everything the game is made with, and the privacy note: no cookies, no personal data, and a box to turn even the anonymous counting off.
- **The Food Fight** has a screen of its own: the clock, five faces with points and rounds won, crosshairs and what is in your hands.
- **How to play.** A button on the front page and the pause menu unrolls an ancient parchment: the goal, the controls (for keys or for touch, whichever the player has), the Beast, the puzzles, the finds, tokens and gold, staying alive, and that there are five endings, without giving them away. An old wizard reads it aloud in about three minutes, and each word lights up as he says it, with the page moving along. It can be paused, begun again, or read from any word by clicking on it. It is illustrated with engravings made from pictures of the game. The game stands still and silent meanwhile.
- **The flight in.** From the globe to the street takes about ten seconds. The announcement begins with it, with its words shown as a caption, and ends over the street. It can be skipped, and the voice then carries on over the street. Opening the menu, starting over or meeting the Beast ends it.
- **In the game.** The portrait that shows how much life is left, with a row of five flowers by it once the puzzles are open, grey until each is solved; the round mini map with the name of the street, the count of tokens and gold coins under it once there are any, short notes at the bottom, and the space bar prompt when there is one.
- **Collection.** A picture, name and line for each find collected, and an empty frame for each one still hidden. The town waits while it is open. **C** or Escape closes it.
- **In a puzzle.** The time left, if there is a limit, and a way to quit. The question before quitting covers the screen and stops the clock.
- **Close-up.** The Beast's face, with a caption.
- **Arcade.** A machine's screen fills the window until Escape.
- **The last scene.** Nothing but the view, until "You saved Newent" and a small line that says how to go back.
- **Credits.** A page of its own, [`credits.html`](../map/public/credits.html).

### Settings

| Setting | Choices | At first |
|---|---|---|
| Steady lights | On or off. Stops lamps flickering, and makes [the last scene](#the-ending) gentler | Off, or on if the computer asks for reduced motion |
| Image settings | Mobile or Desktop. Mobile is the Low quality with lighter snow. There is no weather setting of its own | Desktop, or Mobile on touch screens |
| Desktop detail (under More options) | Standard, High, Ultra. Standard is the Medium quality | Standard |
| Volume, Music | Sliders | 80% and 70% |
| Look speed, Brightness | Sliders | 1 |
| One-thumb walking (touch screens only) | On or off. On, the joystick turns you; off, it steps sideways | On |
| Reverse looking around (touch screens only) | On or off. On, the view turns against the drag | Off |
| Joystick on the right (touch screens only) | On or off. On, the joystick and buttons change sides, in town and on the pub machines | Off |

### Mini map

Round, see-through, north at the top, 230 m across. **M** opens the whole round town with names. It shows the player as an arrow, the Beast as a small pair of green-yellow wings (with a pointer at the rim when he is further off), every building the player has been inside as a lit doorway, a find still hidden as a small pale blue dot once you are within 10 metres of it, every find collected as a small pale gem, the flower of each puzzle solved in place of its building's doorway, the game tokens lying about as small gold dots, and, once they are there, the door in the lake and the ferry bell in red. A beating green marker shows, for a short while, a collectable [the Beast](#what-he-says) has told of.

![The bigger map, taken when life was still a bar](pictures/round-map.jpg)

### What is remembered

A player's progress and name are kept in their own browser and are not sent anywhere. The website counts for everyone together: games played, endings seen and which, catacombs entered and completed, how each puzzle went (won, lost, given up, in how many seconds and at which go), time spent below, and how the Food Fight ended. Four totals are on the About page, and the rest only on the owner's page. Only totals are stored, and nothing about the players. The player can turn counting off, and then nothing is sent. If the counter can't be reached, or the game is played anywhere else, nothing is counted or shown and the game is the same. The rules are in `map/src/counter.js` and `map/deploy/newent-count/index.php`.

| Stored as | Holds |
|---|---|
| `newent` | Settings |
| `newent-found` | The rooms the player has been inside |
| `newent-doings` | Things the player has, finds collected, and actions already done |
| `newent-life` | How much life the player has, and which rules have been explained |
| `newent-puzzles` | Whether the Beast has opened the puzzles, which are solved, whether the door has risen from the lake, and whether Newent has been saved |
| `newent-purse` | How many game tokens, gold coins and red tokens the player has, and how often they have teleported |
| `newent-count` | Whether this game has been counted on the website, and the ticket that lets its ending count |
| `newent-tuning` | The last numbers the owner's page gave, see below |
| `newent-kebab` | Whether the kebab shop has served you in this game |
| `newent-arcade-…` | The best scores on each arcade machine |

**Restart** forgets the rooms, collection, actions, tokens, gold coins and puzzles solved, picks a new street and plays the intro. If Newent had been saved, it is dark, snowy and ruined again. If anything would be lost it says what, and asks first. Settings, the player's name and arcade scores are kept.

**Numbers the owner can change.** The owner's page on the website can change some of the game's numbers for everyone without a new version: time for the maze and the church picture, tries at the other puzzles, the odds of a gold and a red token, the time allowed below, and what onions, birds, scarecrows and time do to life. Each has a least and a most, so a slip can't leave a game that nobody can play. They are in `LIMITS` in `map/src/tuning.js`.

## 6. The world

![Map of the game](pictures/map.svg)

*Drawn from the game's own data. North is at the top.* © OpenStreetMap contributors and Microsoft building footprints through Overture Maps (ODbL). Contains OS data © Crown copyright and database right 2026.

| | Place | | Place |
|---|---|---|---|
| 1 | The Market House | 10 | Holts Health Centre |
| 2 | St Mary's Church | 11 | The Living Forest |
| 3 | The George Hotel | 12 | Newent Lake |
| 4 | The Black Dog | 13 | The Onion Fayre |
| 5 | The Red Lion | 14 | The Birds of Prey Centre |
| 6 | The Shambles | 15 | Scarecrows at The Butts |
| 7 | Chamber 22 | 16 | Scarecrows at The Crofts |
| 8 | Newent Library | 17 | Culver Street Station |
| 9 | The Circle Club | | |

### The round map

The real Newent is long and thin. The world inside the globe is a circle of 255 m radius, so the survey is taken apart and put back together to fit it:

- **The middle of town stays exactly where it is.** Everything is measured from the Market House.
- **The lake** is lifted out with its banks, turned by about 25 degrees and set down along the north of the town, close behind the forest.
- **The scarecrow fields** are moved in from the far end of Court Road, and the railway runs in a ring just inside the glass, 1.5 km round, under the Onion Fayre by a tunnel and over the streets by level crossings.
- **Left out:** streets that led only to more streets (Foley Road, Onslow Road and Hills View), and the printing works at the edge.
- **New paths** are laid across the joins, so that every place can be walked to.

The circle, the moved pieces and the joining paths are all in `map/src/world/arrange.js`.

### What is real

| Real | A best guess or an invention |
|---|---|
| The centre's streets and paths, and the shape of the lake | Where the lake lies, and the paths that join it to the town |
| Ground heights | Where each shop front starts and stops |
| Where buildings stand and how big they are | The look of nearly every house outside the centre |
| Street, shop and public building names | Gardens, fences, trees, cars and lamps |
| Fronts in the centre, redrawn from about a hundred public photographs | All of the decay |
| Listed buildings, following their listing descriptions | The Shambles maze, the pub interiors, the haunted places |

### The town

- **The centre**, on Church Street, Broad Street, High Street and Culver Street, is laid out by hand: 106 building fronts, each with its own storeys, walls, roof, windows, doors, colours and sign.
- **The rest**, about 130 more buildings, is worked out from mapped outlines. A set of "looks" (tile-hung, buff brick, council, red brick, modern, boarded) is chosen street by street, and known buildings have their own settings.
- **Abandonment** covers all of it: boarded and smashed windows, ivy, torn roofs, burnt-out houses, an odd light left on, overgrown gardens, telegraph wires, bin bags, prams, dead hanging baskets, 14 cars and 53 street lamps that burn, flicker or are dead.

### Nine buildings to go into

Five of them hide the way to a [puzzle](#the-five-puzzles).

| Room | Inside |
|---|---|
| **The Market House** | Open below on oak posts. Steps up to a door that leads straight to the blue lobby. The council chamber behind it, with its horseshoe of tables and one candle, can now only be seen through the windows |
| **St Mary's Church** | Outside, the real church. Inside, a soft, bending Sistine Chapel in the manner of van Gogh: painted vault with the Creation of Adam, prophets and sibyls, the Last Judgment on the west wall, starry chancel and south chapel, with pews, organ, pulpit, font, stands of candles, the tomb of a knight and lady, and the foot of a Saxon cross. The altar is an inflatable octopus over the way to the puzzle. See [The chapel in St Mary's](#the-chapel-in-st-marys) |
| **The Circle Club** | A bar, the last nine pins of a skittle alley, and seven stools in a ring round a candle, with an eighth place left empty |
| **Chamber 22** | The former United Reformed Church of 1846. Inside, far bigger than the building, is a night club after Prince's Glam Slam in Minneapolis as it was about 1990; see [The club in Chamber 22](#the-club-in-chamber-22) |
| **Newent Library** | A reading room with bookcases, one of them fallen, a counter with a date stamp, a children's corner, dead computers and one book left open |
| **Holts Health Centre** | Waiting room, reception, consulting rooms, a wheelchair left where it stopped, and chairs set out for a talk nobody gave |
| **The George Hotel** | See below |
| **The Black Dog** | See below |
| **The Red Lion** | See below |

### Doors that suit the place

Each of the nine has a street door made for what is behind it. It stands shut, so that it can be seen, and opens by itself as the player comes near.

| Place | Door |
|---|---|
| The Black Dog | Wide forged oak of about 1500, with a barred spyhole and a dog's head for a knocker |
| The Red Lion | Thin black steel and glass over red lacquer, with a long brass handle |
| The George Hotel | Buttoned red leather with a round window, under red neon |
| St Mary's Church | Two great oak leaves under the pointed arch, with scrolled ironwork |
| Chamber 22 | Black lacquer with green light through long slots, and a brass 2 on each leaf |
| Newent Library | A bookcase that opens in the middle |
| Holts Health Centre | Frosted glass with a green cross that parts as it slides |
| The Circle Club | Bottle green, and everything on it is a circle |
| The Market House | Carved and panelled oak with a great iron lock |

![The nine doors](pictures/themed-doors.jpg)

### The three pubs

Each is bigger inside than out, with its own light and music that ignore the night outside. You step through the real door in the street, the picture dips to black for about a quarter of a second, and you are in.

| | The George Hotel | The Black Dog | The Red Lion |
|---|---|---|---|
| **Idea** | A dream-like roadhouse, after Twin Peaks: The Return | A tavern of about 1500 | A present-day gastropub |
| **Room** | 26 × 21 m, 6.6 m high | 21 × 16 m, 6.2 m high | 25 × 15 m, 3.7 m high |
| **Inside** | Log walls, red velvet stage and curtain, booths, jukebox, neon reading THE GEORGE BAR | Heavy timber, rushes, trestle tables, casks, candle wheels, hams, a five-metre fireplace | Oak, marble, brass and copper, open kitchen, wine wall, wood burner, laid tables |
| **Lamps** | 27 | 11, most of them firelight | 26 |
| **Music** | Slow dream pop with a singer | Dances and slow lute pieces | A lounge trio |
| **Customers** | 10 | 9 | 9 |

![The George](pictures/george.jpg)
![The Black Dog](pictures/black-dog.jpg)
![The Red Lion](pictures/red-lion.jpg)

Behind each bar, and in Chamber 22, hangs a large portrait: Diane Abbott in the Black Dog, David Lynch in the George, Danny Dyer in the Red Lion and Prince in Chamber 22. They are freely licensed photographs from Wikimedia Commons, framed and coloured to suit the room, with the faces left as they are. The credits name each photographer. Files: `map/public/portrait/bars/`, `map/src/build/portraits.js`.

![David Lynch over the bar of the George](pictures/george-portrait.jpg)

### The chapel in St Mary's

![The nave, the octopus, the ceiling and the west wall](pictures/chapel.jpg)

The brief: the inside of the church as a psychedelic van Gogh reading of the Sistine Chapel, in a soft and bendy room, with an altar that is an inflatable but unsettling sea octopus, realistic and psychedelic at once.

- **The room** is built straight and then bent: nothing moves at your feet, where the walls you bump into are, and more and more does towards the vault. It stays inside the real church, which a test checks.
- **The paint** is laid stroke by stroke by `chapel/`, along the edges of the picture and round the eddies of a night sky. In the game it creeps, changes colour slowly, and the walls breathe. "Steady lights" in the menu stops all of that.
- **The octopus** has welded seams, a valve with its stopper in, two rows of suckers down each arm, and spots that open and close in waves. Its eyes follow you and blink. The two arms beside the curtain are solid; the way between them is clear.
- **The Gold Lobby** and the picture puzzle behind the curtain are as they were.

### The club in Chamber 22

![The dance floor of the club](pictures/club-purple.jpg)

Asked for on 25 December: the inside should resemble Prince's Glam Slam club in the early 1990s, full of the people who were his fans in the 80s and early 90s, with music to suit. It follows what people who were there remember of the Minneapolis club ([prince.org](https://prince.org/msg/7/416720), [The Current](https://www.thecurrent.org/feature/2019/04/18/sharon-smith-akinsanya-on-glam-slam)): one great dark room with steel pillars, a stage, a balcony all round, painted walls, beds to lie on and a booth kept for one guest. The diamond velvet, the wall of screens and the glittering mesh come from memories of its sister club in Los Angeles.

| Part | What is there |
|---|---|
| Room | 30 by 30 metres and 8.4 high, 740 metres above the town. Stairs to the balcony on the left as you come in |
| Light | 26 lamps; moving beams, a mirror ball and a wall of screens that follow the beat of the music |
| People | 60 at most: 25 dancers who change step every sixteen beats, others at the bars, in the booths and along the balcony, three bartenders, a DJ, a singer, a guitarist and a keytar player. On Low picture quality 14 dance |
| Purple | Since version 2.0, at the owner's wish: purple rain in lights behind the stage, a purple motorcycle, doves, a cloud-shaped guitar, neon after song titles, and two press photographs of Prince behind the bars |
| Left out on purpose | A made-up likeness of any real person, his symbol, and the Minneapolis club's name and logo. The sign says CHAMBER 22, and nobody sits in the roped-off booth |

The club is solid where you would expect: people can be walked round but not through, and a lane is left open from the door to the stage. Files: `src/build/club.js` (room), `src/fx/club.js` (lights, screens, walls), `src/world/clubbers.js` (who stands where), `src/build/clubbers.js` (loads and moves them).

### The Shambles

It stands where the real one does, between Church Street and Court Lane. No public photograph of the real lanes could be found, so this is an invented maze after the Shambles in York: 31 leaning houses, lanes about two metres wide, four rooms bridging overhead and twelve lanterns. There are three ways in, from Church Street through a timbered passage, from the west, and from Court Lane. Some signs carry the names of real units there; the rest are invented trades. Every sign belongs to a shop you can enter; the other houses are shut or boarded up. A small mission chapel and a dead glasshouse are hidden in it.

![The Shambles](pictures/shambles.jpg)

#### The twelve shops

Each has a street door that shows its trade, a room a little bigger than its house (the Coffin Maker is a great deal bigger), and something to do with the space bar.

| Shop | Inside | Space bar |
|---|---|---|
| Toadstools Bookshop | walls of books, toadstools growing out of them, a toadstool lamp | Read the open book |
| The Clock Mender | dozens of clocks, a case of watches, a great clockwork turning on the back wall | Listen to the watches |
| The Butcher | white tiles, carcasses on rails, a pig's head on the counter | Look the pig in the eye |
| The Apothecary | hundreds of bottles, a jar of leeches, a crocodile under the ceiling | Tap on the leech jar |
| The Coffin Maker | a hall far bigger than its house: a workshop at the front, coffins racked up both walls, one on trestles whose lid lifts, and at the end a great bronze doorway | Lift the lid; Try the great doors |
| Glass Eyes | two hundred eyes that follow you, and one very large one | Stare back |
| The Museum of Board Games | a floor that is a chessboard, with pieces as tall as you, and a spirit board | Put a finger on the planchette |
| The Bird Stuffer | owls and crows under glass domes | Tap on the glass |
| The Tallow Chandler | walls of lit candles and a vat of tallow | Dip a wick in the vat |
| Mourning Wear | black gowns with nobody in them, which turn to face you when you look away | Lift the veil |
| Crafts and Gifts | snow globes, puppets, and a great globe with a town in it | Shake the snow globe |
| The Cordwainer | shelves of boots, a wall of lasts, and one boot for a giant | Try on the boots |

![The shops' doors](pictures/shambles-shop-doors.jpg)

![Inside the shops](pictures/shambles-shops.jpg)

#### The great doorway

At the end of the Coffin Maker stands a doorway after Rodin's *The Gates of Hell*, about six metres wide and nine tall, some 1.4 times the size of the real one. Figures fall and climb over both doors and the posts beside them. The Thinker sits above, under a row of heads, and three Shades stand on top. Firelight shows through the crack between the doors. The shop is 14 by 18.5 metres and 11.5 high, so that the doorway towers over you.

It is the way down to the catacombs. At first there is only a blank stone wall there. Once you have the glass eye you see a pale, shivering ghost of the doorway, and the lift's assistant says from behind it: "You are almost ready. Find the resting place. The owls are not what they seem." It is there in full, and opens, once you have read the red gravestone behind the last cages of the birds of prey centre, "The Vile One", which warns you to resist. Without the glass eye the stone is blank and does nothing. With it the words glow, and a voice booms "He sees you" before the warning. Until then something on the other side tries them too. They open on an old brass lift, and its assistant tells you what going down means. **Stay Above** shuts the doors again; **Continue Below** takes you straight down into the second game, with no page in between.

#### The Newent Catacombs and The Triumph of the Forsaken

Below you are on the other side: you serve the Forsaken, and have one hour to find seven vials of blood in eighty rooms. There is no health and nothing else to collect. The rooms lie in a rough circle, new in every game, each with two doors or more, some joined by tunnels. They come in 24 styles of seven kinds: French palaces, old churches, painted rooms, glasshouses, an English manor, children's play rooms and water rooms, one of each kind hiding a vial, and never within five rooms of where you begin. There a statue of Him points towards it. The map shows only what you have seen: a vial's room is red, and green once you have it. Souls wander the rooms, and those with a question mark over their heads tell you where to look. All seven vials bring the triumph; an hour gone brings the failure. Both then return you to the town.

How it is built: [`catacombs/README.md`](../catacombs/README.md).

![The Coffin Maker and the great doorway](pictures/coffin-maker-gates.jpg)

### The Living Forest

Between the church and the lake, following the mapped paths. 99 of its trees have faces and 50 of those move. There are five kinds of face: a scowler, a wailer, a grinner, an old one and a howler. Eyes open and follow the player, mouths open and shut over 7.5 seconds when the player is within 5 to 17 metres, and when a tree whispers its lips move with the words.

### Newent Lake

The mapped outline and paths, with a wandering water's edge, mud, small beaches, reeds, lilies, leaning alders, willows and tall dark conifers. There is a timber landing, fishing decks, a fountain, a stage with a balustrade, rowing boats (one sunk), picnic tables, notice boards and lifebelts. The player cannot wade in. Of the 157 **orbs**, 85 are pale and keep to the banks, 36 are green and 36 orange over the water.

![Finds round the lake](pictures/lake-and-finds.jpg)

### Eleven hidden finds

They are spread over the whole town, so that looking for them means exploring it: only three are by the lake or in the forest, and the rest are off the streets in every direction. Several are lit by a candle. **Any five are enough** for the ending at the Onion Fayre, and any ten for the ending for doing everything. Those on plinths have a blank panel, meant for an inscription or a clue.

| Find | Id in the code | What the collection says |
|---|---|---|
| David, full size (5.17 m) on a plinth | `david` | Full height, on his plinth, a very long way from Florence. |
| Venus de Milo, full size (2.04 m) on a plinth | `venus` | She lost her arms long before she came here. |
| Timber pergola | `pergola-1` | Half fallen, and still holding up its ivy. |
| Stone temple, ruined | `pergola-2` | A ring of columns under an iron dome. One has come down. |
| Veiled figure | `statue-1` | A crown, a book and a chain. No face to be seen. |
| Nymph | `statue-2` | She heard something, and has been listening ever since. |
| Stone cat | `statue-3` | It was facing the other way a moment ago. |
| Gnome with a lantern | `statue-4` | Somebody still lights his lantern. |
| Bird bath | `bird-bath-1` | The birds stopped coming. |
| Shell bird bath | `bird-bath-2` | A stone shell, with the sea nowhere near. |
| Staddle stone bird bath | `bird-bath-3` | It once kept rats out of a grain store. |

**Collecting.** Look at any part of a find from close by and the screen offers "Collect David", or "Collect the bird bath". The space bar adds it, with a chime and a note such as "David. That is 1. Press C to see your collection." The thing itself stays where it stands, so a puzzle can still use it. The fifth says that you have enough and that there are more to find. The tenth, with every puzzle solved, opens the ending for doing everything. The last says that there are no more. How many have been collected is shown as a number by itself, never as so many out of so many.

![The collection](pictures/collection.jpg)

They stand well apart and at least 25 metres from any road, so that finding them means leaving the streets. The fifth one found brings a low rumble of thunder, the tenth a great clap, and the eleventh thunder and lightning that roar for a few seconds.

### Things to wear

| What | Where | What it does |
| --- | --- | --- |
| Glass eye | The glass eye shop in the Shambles | Finds show on the map from 30 metres instead of ten, with a ping as each appears; the hat below glows and can be taken; the red gravestone can be read |
| Boots | The boot shop in the Shambles | You walk 10% faster |
| Hat | On the doll-headed scarecrow in the eastern field | Birds leave you alone |

They are kept until you start over, and are listed in the collection. The eye and the hat also show on the life portrait. The rules are in `map/src/wearables.js`.

### Little things to touch

Every shop in the Shambles, every pub and the club has things that do something small and change nothing: 112 in all, 5 to 9 in a shop and 11 or 12 in the larger rooms. None are in the puzzle rooms. They are listed in `map/src/world/touches.js`.

### The Newent Kebab House

The brick building at the end of Cheapside. Its name and place come from public listings; everything else about it is made up.

| When | What |
|---|---|
| At first | Shut: shutter down, lights off |
| The puzzles are open and at least one find is collected | Somebody near you says "Nom nom nom". The neon comes on and the door opens |
| At the counter | "We're almost closing. What you would like?" Four choices: three dishes picked at random from twelve, and always the chicken burger and chips |
| Any of the three | Full life |
| The burger | "Salad?" Yes: full life. No: "Ahhh, a contender! We have been expecting you." |
| The wall | You are seen from behind, at the counter. He points to the beige wall on your right: "Look to your right, my friend. To the wall. It has been waiting for you." A blade comes through from the other side, three quarters of the way up, and cuts down. The wall stretches like skin, its edges go red and raw, and veins push out under it |
| The tunnel | The wound tears open, folds back and lets out what was backed up behind it: fluid and meat. Behind it is a tunnel of flesh, 5 metres long, with lidless eyes on stalks that follow you, and the static of an old television at its end. You walk in, every step squelches, the static bends, and you are through |
| Skipping | Space or a tap, twice |
| Afterwards | Shut for the rest of that game. One order in each game; Restart gives another |

The brief was to be disgusting and off-putting, in the manner of 1980s body horror. It copies nothing from any film, and it is a wound in a wall and nothing else: it must not look like any part of a person but skin, eyes and meat. The scene takes 33 seconds and the game itself plays it. Files: `src/world/kebab.js` (rules, times and the camera), `src/build/kebab.js` (shop), `src/fx/wound.js` (wall, tunnel and their sounds), `src/fx/back-view.js` (you from behind, and his arm).

![The wall is cut, tears open, and the tunnel behind it](pictures/kebab-wall.jpg)

### Four haunted places

**The Onion Fayre**, in the field north of the lake, sprawling over it rather than set out in rows: stalls about the carousel on one side of the old path, more round a hollow on the other, and winding ways between them in the endings (`LANES` in `src/world/bustle.js`). An arch, stalls, a fallen marquee, a helter-skelter, a showman's wagon, a giant onion, and a carousel that turns by itself, sometimes stops, and sometimes runs backwards.

![The Onion Fayre](pictures/onion-fayre.jpg)

**The Birds of Prey Centre**, ruined, on the north bank. Fourteen owls of five kinds (barn, tawny, eagle, snowy and grey), nine on perches and five in cages. Above and around them are 32 birds of prey of six kinds (kestrel, peregrine, goshawk, buzzard, red kite and golden eagle), some sitting on the roofs, benches and posts and some circling. Now and then one dives at the player, until [the eagle](#the-ending-at-the-birds-of-prey-centre) has risen.

![An owl at the Birds of Prey Centre](pictures/owls.jpg)

![A golden eagle diving](pictures/bird-diving.jpg)

**The scarecrow fields.** Four at The Butts, four at The Crofts and two strays elsewhere in the streets, each with a candle lantern at the foot of its pole, and crows that fly up.

![A scarecrow that has moved](pictures/scarecrow.jpg)

**Culver Street Station.** The only station on the line, half a waiting room out of a David Lynch dream and half the inside of something in the manner of H. R. Giger. A roof of ribs hangs from a backbone, with ringed hoses and stretched skin between; under it are red velvet curtains, a black and white zigzag floor, two armchairs, a standard lamp, a television showing only snow, a red telephone, a ticket window in a pod, and a clock that runs backwards. The station itself is invented. The line is drawn on the maps, dotted where it is underground.

![The ghost train](pictures/ghost-train.jpg)

### The glass

The edge of the world is a wall of glass that curves over into a dome. **Do not stare.** Look at your reflection for a minute without touching anything, and something rises behind it. The Forsaken takes you by the shoulder and pulls you down through burning ground, and the game is over.

![Something behind you](pictures/forsaken-at-the-glass.jpg)

The glass gives back a faint, wavering reflection of the streets and of the player as a figure in a coat and hat. For the first few seconds the figure is nearly right. Then it slides through six ways of being wrong: stretched, rippling, melting, big-headed, wrung like a cloth, and two of you.

## 7. Characters and creatures

### The Beast of Newent

![The Beast, close up](pictures/beast-close-up.jpg)

Seven feet tall and heavily muscled, with matted, oily, black-brown fur, a head like a slaughtered pig's with human eyes, clawed hands and feet, and moth-like wings that open and close gently.

| Behaviour | Detail |
|---|---|
| Walks | The lake paths on two feet, at 1.07 m/s, choosing a way at each fork |
| Rests | Every 22 to 50 seconds he stops and looks about |
| Notices you | Within 17 m and in plain sight. He turns and waves; once you have met he may wave as he walks. His eyes follow you |
| Company | Up to three orbs at a time circle him for 11 to 20 seconds each, then drift off so others can have a turn |
| Speaks | Within 2.7 m: mist, then his face for about 7 seconds, then he is somewhere else by the lake. The first time he opens the puzzles. After that he answers one question, and is gone for half a minute: see [below](#what-he-says). Every meeting gives back all your life |
| Ferries | Once the door has risen, the bell on the jetty brings him with the ferry. See [The ending](#the-ending) |

#### What he says

| When | Words |
|---|---|
| **The first meeting** | "Oh! There you are. I was starting to think nobody would come. Listen, the puzzles are open now. Solve the puzzles, and save Newent. Go on, off you go!" |
| **Every meeting after that**, one of three | "Oh, it's you again! Good. Go on then, ask me something. Just the one, mind."<br>"Back already? I was only watching the fish. So, what would you like to know?"<br>"Ah, hello you. I was hoping you'd come by. What's on your mind?" |
| **Where is a puzzle?** Market House | "Hmm, have you tried the Market House? Look for the blue curtains. And if you get lost in there, just stand still for a moment. A finger will show you the way." |
| **Where is a puzzle?** Library | "There's one in the library, behind the green curtains. It's the one in the middle that makes all the trouble, so I'd take that one first." |
| **Where is a puzzle?** Health centre | "Well, you could try the doctor's. Purple curtains, you can't miss them. Oh, and don't weigh them all at once. Start with four against four." |
| **Where is a puzzle?** Circle Club | "Ah, the Circle Club! It's behind the yellow curtains. She'll ask you a few things, but don't worry. You know more than you think." |
| **Where is a puzzle?** Church | "Try Saint Mary's Church, behind the gold curtains. It's a picture of me, actually, all in pieces. I'd start with the edges." |
| All five solved | "You did it! You really did it! The flowers are alive, and Newent is saved. Oh, thank you. Thank you!" |
| **Where is a collectable?** David | "Oh, I like this one. He's a giant, and he's a very long way from Florence. He must be freezing!" |
| **Where is a collectable?** Venus de Milo | "She's beautiful, isn't she? I wave to her every morning. She never waves back." |
| **Where is a collectable?** Timber pergola | "You know, that used to be a roof. I think it's only the ivy holding it up now." |
| **Where is a collectable?** Stone temple | "There were eight friends, standing in a ring. Then one of them fell over, and nobody's helped him up yet." |
| **Where is a collectable?** Veiled figure | "She's got a crown, and a book, and a chain. But do you know, I've never once seen her face." |
| **Where is a collectable?** Nymph | "Shh, keep your voice down. She's listening. I think she heard you coming." |
| **Where is a collectable?** Stone cat | "They say it's got nine lives. Well, every one of them has turned to stone, poor thing." |
| **Where is a collectable?** Gnome | "Look for a little man with a little light. I don't think he ever sleeps, you know." |
| **Where is a collectable?** Bird bath | "It's a bath, but only for very small guests. They don't come any more. I do miss the splashing." |
| **Where is a collectable?** Shell bird bath | "It's a shell. Funny, isn't it? It's never even heard the sea." |
| **Where is a collectable?** Staddle stone bird bath | "That one used to keep the rats out. Now it just sits there, waiting for the birds." |
| All collected | "But you've found them all! Every single one. I couldn't have done that, and I live here." |
| **Are there hidden things?** The red gravestone | "Oh, there's always something hidden. Between you and me, somebody's lying very still under a red stone." |
| **Are there hidden things?** The way down to the catacombs | "Well, not every door around here takes you out, you know. Some of them go down." |
| **Are there hidden things?** The red token | "Have you listened to those machines? There's something red inside them, and it's laughing." |
| **Are there hidden things?** All three known | "There's always something hidden. But honestly? I think you've seen everything I've seen." |
| **How are you?** | "Me? Nobody ever asks me that! I'm happy. I'm really happy. Actually, hold on, I've got to dance!" Then he dances |

**One question each time.** Once the puzzles are open his face waits beside four questions, chosen with the number keys, the arrows, the mouse or a finger. He answers the one, and vanishes. For half a minute he is nowhere, not even on the map, and then he is somewhere else by the lake. That rations the answers. He only speaks of what is still to be done or found, and never gives the same answer twice running if there is another. Saying nothing costs the same half a minute.

**The green marker.** After a line about a collectable there is a ping, and the map opens by itself with a green marker beating where the thing is hidden. The map closes after five seconds; the marker stays on the small map for fifteen more, or until the thing is collected.

**The dance.** Seventeen seconds of 1990s eurodance, on the end of a jetty on his own lake at night, with two tentacles that dance along behind him: step and touch, the running man, hands in the air while she sings, down and down with rolling arms when the drums drop out, then jumping with a fist in the air and once round, and a finger at the sky. The steps are in `beast/src/jig.py`, the track, made up for the game, comes from `map/tools/make_eurodance.py`, and the picture follows the music (`map/src/fx/jig-tune.js`). Since version 2.5 it is a film, `beast-jig`, in step with that music; the game's own dance is seen where the film can't be, and in saved Newent, where the sun shines on the lake.

![The four questions, and the jig](pictures/ask-the-beast.jpg)

If a curtain is moved or changes colour, or a find is moved or replaced, its line has to be recorded again.

His model also has movements the map does not use yet: dropping to all fours, prowling, charging and screaming.

### The creatures and presences

| Who | What they do | Rules |
|---|---|---|
| **The thing in the lake** | One arm, sometimes only the tip, now and then two or three together, comes up out of deep water, sways or slaps the surface, and sinks | Only while the player is within 42 m of the lake. First after 16 to 42 seconds, then every 45 to 150. Bubbles for 2.6 seconds first. Back under within 10 seconds |
| **Scarecrows** | Come nearer while nobody can see them, and freeze in a new pose | Stop 1.75 m away. Never go more than 42 m from their pole. Go home when you leave. Take 1 life a second from a player within 4 m |
| **Birds of prey** | Sit, circle, change places, call, and one at a time dive at the player | The first dive comes 5 to 9 seconds after arriving, then one every 7 to 14 seconds. A cry gives at least 1.6 seconds' warning. For the last 0.6 seconds the bird no longer follows, so stepping aside dodges it. No dives inside the hut or away from the centre |
| **Owls** | Turn their heads to keep watching you, blink and hoot | Heads turn up to 135 degrees |
| **Crows** | Fly up when you come close and drift back later | |
| **The ghost train** | An engine and two carriages, all of bone, hide and hoses. The engine has a pale face over a lamprey's mouth, and walks its wheels round with bone legs. The passengers press at the skin of the carriages from inside. The last one has a tail with a sting | Circles the town for ever, just inside the glass. The rails sing before it comes. Never stops, but for [one ending](#the-ending-at-the-birds-of-prey-centre). Goes straight through the player, who feels a chill. |
| **The figure at the window** | Stands at the Market House window for a few seconds when the moon is out | Gone if you come within 6 m |
| **The figure in the mist** | Stands 15 to 28 m away. After you have seen it and looked away, it is gone, and turns up elsewhere | Vanishes with a whisper if you come within 9 m |
| **Orbs** | Hover, amble and dart like fireflies | Go out on touching anything, and return 2.5 to 6 m away within about two seconds. They keep clear of the door and the ferry |

### The pubs' customers

Twenty-eight figures, each with its own model and its own looping movement. They glance up at a player who comes within about 3.4 m, except for the hobbit who is asleep.

| The George Hotel | The Black Dog | The Red Lion |
|---|---|---|
| Singer in midnight-blue satin | Huge orc in feathers with a tankard | Tattooed bartender with a cocktail shaker |
| Silver-haired guitarist | Hobbit with a long clay pipe | Craft beer fan with a red beard |
| Keyboard player in dark red | Dwarf in mail telling a story | Man with a bun, scrolling his phone |
| Drummer in dark glasses | Orc woman with dreadlocks | A couple: one tells the story |
| Man in a cream suit, smiling too long | Old hobbit nodding off | and the other laughs over her wine |
| Lady on a telephone whose cord is cut | Bald landlord polishing a tankard | Freelancer with laptop and headphones |
| Bandaged man drinking milk by straw | Hobbit lass raising her mug | Someone photographing a burger |
| Man in green who weeps, then laughs | Hooded stranger | Someone eating a salad |
| Woman dancing slowly by herself | Minstrel with a lute | Waiter with a tray |
| Very tall barman, listening | | |

They are original characters and not likenesses of real people or film characters.

### People with something to tell

Five more people sit in each pub, and the club's floor is fuller. Each time you come in, nobody to three of those who can speak have a glowing question mark over them, never two of the same colour. Ask one, and all the marks go out until you have been outside and half a minute has passed, there or anywhere else.

| Colour | About | Where it is likeliest |
| --- | --- | --- |
| Red | What is hidden: the catacombs, the Train Journey, what can be worn | The Black Dog |
| Blue | The collectables, and the endings they lead to | The Red Lion |
| Green | The puzzles; only "find the Beast" until he has been found | Chamber 22 |
| Purple | A fact, or nonsense | The George |

There are 128 lines, 32 for each place, some plain and some riddles, each recorded by a woman and a man in a manner that suits the place. Nobody speaks of what you have already done. Words: `map/src/world/clues.js`; rules: `map/src/clues.js`; recording: `map/tools/make_clues.py`.

## 8. Doing things: actions, finds and progress

### The action system

The player looks at something near enough to touch, the screen shows **Space** and what it will do, and pressing it does it. The collection, the machines, the shops and the ferry all work this way. Each is one entry in the code:

```js
actions.add({ id: 'boots', at: { x, y, z }, does: 'Put on the boots', gives: 'boots', once: true, says: 'They fit.' });
actions.add({ id: 'marsh-gate', at, does: 'Open the gate', needs: 'boots', refuses: 'Not in these shoes.', run: () => gate.open() });
```

(Both are examples from the code's own notes. Neither is in the game.)

| Field | Meaning |
|---|---|
| `at`, `size`, `reach` | Where the thing is, how big it is (0.4 m), and how near you must be to its edge (1.9 m) |
| `does` | The words beside the key |
| `when` | A test that must pass before it is offered |
| `needs`, `refuses` | What you must have first, and what is said if you don't |
| `gives`, `takes` | What you gain or lose |
| `says`, `run` | A line to show, and the work to do |
| `once` | It can only be done one time |

If two things are in reach, the one nearer the middle of the view wins. Walls block it.

### Life and game over

The player has life, from 100 at the start of a game down to nothing. No number is shown. Instead a portrait hangs at the top left in an old gilt frame with an onion on top: a head in the red scarf that the reflection in the glass wears. At 100 it is well. As life goes it pales, its eyes cloud and sink, its hair falls out and its flesh is eaten away, and at nothing it is a bare skull. It is drawn in eleven stages, each fading into the next, so every point lost shows a little. Below 30 the frame glows red. Whenever life is draining a red light shimmers round it, faster near a scarecrow, and it goes out as you step indoors. It flares red when a red onion or a bird hurts you, and green whenever something does you good, even at full life.

![The portrait, from 100 life down to none](pictures/portrait-stages.jpg)

| What | Life | How it works |
|---|---|---|
| **Time** | -1 a minute | Out of doors only. Nothing is lost in any building, in the puzzle lobbies, the curtain maze and the puzzles, on the ferry or in the Red Room. Nothing is lost while the game is paused, or at an arcade or fruit machine |
| **Red onion** | -10 | Poison. Walk into one and it bursts. 48 are out at once, only where there is room to walk round them |
| **Green onion** | +10 | Walk into one. 48 are out at once, as many as the red ones, and each glows green on the ground around it. At full life it is left standing for later |
| **Bird of prey** | -5 | When a diving bird strikes. Loose feathers, a thump of wings and a red flash |
| **Scarecrow** | -1 a second | Within 4 m of any scarecrow, however many there are. The edges of the picture redden, and industrial drums come into the music, busier the less life there is. With the music off, a heart beats |
| **The Beast** | +50 | Given when his close-up ends |

![A red onion and a green onion, with the portrait at 45 life](pictures/life-and-onions.jpg)

Onions lie along the streets, paths and haunted places, in new spots on every visit. One that is used up is replaced somewhere else, after 60 seconds for a red one and 75 for a green one, and never within 45 m of the player. None lies within 12 m of where the player starts. Indoors nothing takes life. The first time each danger is met, a short line explains it.

At nothing the screen says **Game Over** and what did it. **Start again** does the same as Restart: rooms, finds, tokens, gold coins and solved puzzles are forgotten, and the player begins somewhere new with 100 life. All the numbers are in `RULES` in `map/src/life.js`.

When life runs out you are seen lying face down in the snow. The Forsaken's hand breaks out of the ground, closes round you and drags you under, and his voice says "You are mine!" If you had the hat, it is left behind, and the last words are yours, from under the snow: "My hat!" Then comes the game over screen. The scene is `map/src/fx/taken.js`, takes 13 seconds and can be skipped.

### Progress today

- **Rooms found** are remembered and shown on the map: nine to find.
- **Finds collected** are remembered, shown in the collection and marked on the map: eleven to find, five needed for one ending, ten for another, and all eleven with the red token for a third (`map/src/world/wins.js`).
- **Items.** Each find collected counts as something the player has, so an action can ask for it, for example with `needs: 'find-david'`. Nothing asks for one yet.
- **Tokens and gold coins** are counted under the mini map.
- **Puzzles solved** are remembered, and shown as flowers on the screen and the map: five to solve. The fifth brings up [the door in the lake](#the-ending).

### The five puzzles

**How it begins.** Every puzzle door is shut until the player has found the Beast once. He says *"Solve the puzzles, and save Newent. Go on, off you go!"* The lobbies can be found before that, but their puzzle doors only answer that he must be found first. This replaces the first idea, from the start of the project, of finding the Beast without being seen by him.

**The lobbies.** Behind each curtain is the same square room, 9 m a side and far bigger than there is space for: curtains on all four walls, a zigzag floor, two tall brass lamps, and a square Victorian table with a vase of dead flowers. One door says "Leave the lobby" and goes back to the building. The other says "Enter the puzzle".

| Where | Finding the curtain | Colour | Flowers | Puzzle | State |
|---|---|---|---|---|---|
| **The Market House** | Up the steps and through the door | Blue | Sunflowers | The curtain maze | Built |
| **Newent Library** | Past the bookcases, on the end wall | Green | Carnations of many colours | A river crossing, 5 attempts | Built |
| **Holts Health Centre** | In the last treatment room | Purple | Roses | Twelve pills and a balance, 5 attempts | Built |
| **The Circle Club** | On the back wall, behind the stools | Yellow | Tulips of many colours | A fortune teller's trivia | Built |
| **St Mary's Church** | Behind the altar, under the great window | Gold | Daffodils | A picture cut into 25 squares, 5 by 5, 5 minutes | Built |

![The purple lobby, the curtain maze, and flowers coming to life](pictures/lobbies-and-maze.jpg)

**The curtain maze.** A simple maze of blue curtains, in the manner of the hedge maze at Hampton Court: three lanes, about 2 m wide, one inside another round an open middle, with a choice of left or right at once. Both get there; right is shorter. There are six places with a choice to make and two blind ends. Lanes only stop at corners: no curtain hangs across a straight walkway, and a test keeps it so. It is a drawing of our own, not a copy of the real plan. Living sunflowers stand in the middle, about 55 m from the start by the shortest way.

**The ghostly finger.** Stand still for 3 seconds where lanes meet, or at the start, and a pale, see-through hand comes out of the air in front of you with one long finger pointing the way to the sunflowers. Looking about does not disturb it, and it stays in view as you turn. Take a step and it fades. It can be called as often as you like and costs only the time spent waiting. It is worked out in code from bones up (`src/build/hand.js`), with nothing to download.

The player has 3 and a half minutes, the owner's choice. Pretend newcomers have been timed at the game's own walking pace, half of them on a joystick and none of them helped by the finger: somebody who knows the way needs 12 to 24 seconds, ten newcomers took from 0:32 to 3:57, and of 300 about 85 in 100 were there within 3:30. `node tools/walk_maze.mjs` in `map/` walks them again. The clock turns red for the last 30 seconds, with a heartbeat for the last 10.

**Winning** takes the player back to the lobby, where the lights sink, sparks rise from the vase, and the dead stems straighten and open into full bloom. Then the flower lights up in the row on the screen and appears on the mini map. A solved puzzle stays solved, and can be played again.

**Failing or quitting** puts the player out on a street at random, at least 40 m from the building, to walk back and try again. Q quits, after asking "Leave the puzzle?". In the maze Escape pauses the game as usual, and the clock with it.

**Start over and Game Over** forget which puzzles are solved and shut the doors again.

### Five ways to save Newent

| Ending | Open when | Status |
|---|---|---|
| **The lake** | All five puzzles are solved, and fewer than ten finds collected | Built, below |
| **The Onion Fayre** | Five finds or more are collected, and puzzles are left | Built, [below](#the-ending-at-the-onion-fayre) |
| **Everything** | All five puzzles are solved, and ten finds collected | Built, [below](#the-ending-for-doing-everything) |
| **The birds of prey centre** | Ten finds or more are collected, and puzzles are left | Built, [below](#the-ending-at-the-birds-of-prey-centre) |
| **The Train Journey** | All eleven finds are collected and there is a red token in the purse, whatever the puzzles. It comes before all the others | Built, but for its film, [below](#the-train-journey) |

A game has one ending. Once it has been seen, none of the others opens until the player begins again. [The front page](#searching-for-the-other-endings) then says how many are left and offers to search for them. If the door is already up in the lake when the tenth find is collected, it goes down again and the third ending takes its place; a crossing already begun is finished. Until an ending is in the game, the player is given the best that is. The rule is in `map/src/world/wins.js`.

During an ending everything is taken off the screen: in the Red Room only the way to walk and the action prompt are left, and in the last scene only the last words.

### The ending

![The Beast on his ferry, the door in the lake, and the Red Room](pictures/ending.jpg)

1. **The door.** Once this ending is open, and the next time the player is within about 60 m of the middle of the lake, a stone door ten metres high rises out of the water, streaming and grinding. Five glowing flowers over it stand for the five puzzles. It stays up from then on.
2. **The bell.** As it settles, a bell on a post comes up beside the end of the nearest jetty. The action key rings it. It is made easy to find:
   - from the moment the fifth puzzle is solved, a gold bell with rings spreading from it shows on the map, at the rim if the lake is out of view. The door is a red dot;
   - a column of golden light stands over it, seen above the trees and across the lake, with sparks drifting up;
   - it sounds by itself every seven or eight seconds, louder as the player comes nearer, and is heard up to 190 m away;
   - a line on the screen says to follow the gold bell, and another, near the jetty, says what the bell is for.

   All of this stops when it is rung, and does not come back once Newent is saved.
3. **The ferry.** The leaves of the door swing open and the Beast comes out through the red curtain behind them, standing at the back of a long flat boat and pushing it along with a pole. He takes about a quarter of a minute to reach the jetty. If the player walks more than 32 m away he goes home, and can be rung for again.
4. **The coin.** Aboard, the player can look about but not walk. Asked to go to the door, the Beast holds out his hand unless there is a gold coin in the purse. The coin is shown, not spent.
5. **The Red Room.** Red curtains on every side, a zigzag floor, two black chairs, the Venus, and one light falling from above on the middle of the floor. A gap in the curtains behind leads back to the ferry, which takes the player ashore again.
6. **The light.** Stepping into it turns everything white, and the last scene begins.

The door, the jetty and the ferry's course are worked out from the shape of the lake, so they follow the map if it changes. The rules are in `map/src/world/ending.js`. The ending has to be played for: the published game has no button that opens it. (A page for looking at the endings, `map/public/endings.html`, shows only the last scene, and nothing links to it.) Only while working on the code, under `npm run dev`, does `?ending` at the end of the address begin by the jetty with the door up, the puzzles solved and a coin in the purse. `?fair` and `?full` start with what the other two endings ask for. Nothing done there is kept.

![The last scene: the lake and the town by day, then the fireworks and the words](pictures/finale.jpg)

**The last scene** lasts a little over a minute, and nothing has to be pressed. Its mood is joy, the opposite of the rest of the game. Wherever an ending shows the lake, what lived at the bottom of it stands up out of the water and waves (`map/src/fx/jolly.js`), and wherever one shows the field of the Onion Fayre from the air, the fair is there and full.

| Seconds | What happens |
|---|---|
| 0 to 3 | The white clears. The player hangs just above the lake in full daylight. The orbs all round turn into butterflies |
| 3 to 28 | A slow rise and a slow turn over the lake, the trees in leaf and in pink and white blossom, to the whole town under a blue sky. Butterflies, hummingbirds and cherry blossom fill the air |
| 28 to 44 | The sun goes down, with a look to the west. Street lamps and windows come on, and the butterflies glow like the orbs they were |
| 44 | The first firework bursts, on the first beat of the big tune. From then on they go up all over town, and light the roofs and the lake |
| 62 | "You saved Newent" fades in. The fireworks and the music go on behind it for as long as the player likes |
| 66 | Space, Enter, a click or a tap goes back to the front page, which opens on the saved town. Everything found and solved is kept |

With Steady lights on, or if the computer asks for reduced motion, the turn is smaller, the fireworks are fewer and come one at a time, and their light on the town is softer. Stopping the game stops the scene and its sound, and going back out goes on from there. On Low quality there are fewer creatures, petals, trees and sparks, and the lake reflects only the sky.

The times are in `map/src/world/finale.js`, and the music is written to them: a test fails if the two stop agreeing.

### The ending at the Onion Fayre

![The big top, the fair full of people, and the lamps at dusk](pictures/fair-ending.jpg)

1. **The big top.** Once this ending is open, and the next time the player comes within about 75 m of it, a red and white circus tent is hauled up in the snow just beyond the far arch of the fayre. A column of golden light stands over it, a steam organ is heard from it every so often, louder as the player comes nearer, and a striped tent with rings spreading from it shows on the map. A line on the screen says that something is going on at the Onion Fayre, once from afar and once close by.
2. **The way in.** The curtains of its porch draw apart as the player comes near, on a glimpse of red drapes and a zigzag floor. Walking in leads to the same Red Room as the door in the lake. A gap in the curtains leads out to the fayre again.
3. **The light.** Stepping into it takes the big top away, and the last scene begins on the grass where it stood.

| Seconds | What happens |
|---|---|
| 0 to 3 | The white clears. It is a bright day, and twelve dancers go round a maypole, winding its ribbons, with people clapping all round |
| 3 to 22 | Round the dancers and up over the arch. The whole fair is mended and painted. A brass band plays, giant vegetables are judged, there are a tug of war, Morris dancers, a juggler, an onion eating contest and people on stilts, a hot-air balloon like an onion hangs over it all, and llamas in woven blankets, bells and tassels are led about and made a fuss of (`map/src/world/bustle.js`, `map/src/build/bustle.js`, `map/src/build/llamas.js`). People buy and sell at the stalls, throw hoops, sit and talk, and ride the carousel, the big wheel, the swing boats and the helter-skelter |
| 22 to 48 | The view rises and turns with the fair in the middle of it, until the lake and the town beyond come into sight |
| 48 to 58 | The sun goes down. Bulbs come on all over the stalls and rides |
| 58 | The first firework |
| 76 | "You saved Newent" |
| 80 | Space, Enter, a click or a tap goes back to the front page, and the town is saved as after the lake |

The rules of the big top are in `map/src/world/way.js`, which any ending can use for a way in that rises out of the ground, and the times and the flight in `map/src/world/fair-finale.js`. The fair with its people is one piece, `map/src/build/celebration.js`, so that another scene can show it too. On Low quality there are fewer people and lighter models.

### The ending at the birds of prey centre

![The eagle rising, the train at the halt, the ride over the roofs, the eagle ahead, flying with the birds, and the fireworks](pictures/birds-ending.jpg)

1. **The eagle.** When the tenth find is collected and there are puzzles left to do, the ground shakes, and a building shaped like an eagle with its wings outstretched rises at the centre: 23 m high and about 40 m across, feathered in two thousand plates of bronze and oak, on a round stone tower with its doors shut. It takes 14 seconds, wherever the player is, and it is marked on the map. From then on the birds of prey do no harm.
2. **The train.** The ghost train is heard braking. The screen and the narrator say "The train has stopped at Culver Street. Find it." It hurries round to Culver Street Station and waits there, whistling every 17 seconds. After a minute and a half of looking it is shown on the map.
3. **Aboard.** "Climb on to its back" begins the last scene.

| Seconds | What happens |
|---|---|
| 0 to 13 | A close look at the train as it stands breathing at the platform: along its side past the passengers' faces, round to its own face, and up to its mouth. It roars |
| 13 to 63 | From the engine's back: a whole lap of the town on its own rails, through the tunnel under the fayre, slowly at first and at 68 m/s (150 mph) by the end, then up on to rails of light over the rooftops. The eagle goes by once on the way. At the second sight of it the train leaves the rails and runs into its breast |
| 63 to 66 | White, and out of the top of it into a blue sky in a cloud of feathers |
| 66 to 93 | Flying over the lake and the town with fourteen eagles, kites, buzzards, goshawks, peregrines and kestrels |
| 93 to 104 | The sun goes down, the lamps come on, and you come to rest behind the eagle with the town beyond it |
| 103 on | Night and fireworks, as after the lake |
| 121 | "You saved Newent" |
| 125 | Space, Enter, a click or a tap goes on |

With Steady lights on, the ride does not shake or lean, the view widens less, and the crash is a slow fade to white. The rules, the course and the times are in `map/src/world/birds.js`.

### The ending for doing everything

![The doorway, a flower opening, scarecrows bursting into butterflies, the fair, Church Street, and the globe breaking](pictures/full-ending.jpg)

1. **The doorway.** Once this ending is open, a stone doorway chooses a place for itself: an open stretch of a named street, at least 45 m from the player, where it can be walked up to and does not block the way. It is a different place each game. A line on the screen names the street, a red dot shows it on the map, and a column of golden light stands over it. It comes up out of the road as the player gets near, with the five flowers over its arch.
2. **The way in.** Its doors swing open on a red curtain. Behind it is the same Red Room, and a gap in the curtains leads out to the street again.
3. **The light.** Stepping into it begins the last scene.

| Seconds | What happens |
|---|---|
| 0 to 15 | The five puzzle lobbies, three seconds each. The dead flowers lift their heads and open |
| 15 to 29 | The scarecrow fields at The Butts and The Crofts. The sun comes up, the snow draws back across the grass, the trees come into leaf, and one after another the scarecrows burst into small flocks of butterflies |
| 29 to 43 | The Onion Fayre thaws. The ruined rides become the mended ones as the sunshine reaches them, and people run in to dance round the maypole, ride and play |
| 43 to 59 | Church Street. Snow slides from the roofs, boards and ivy go, shop signs and awnings come back, and people come out of the doors until the street is full |
| 59 to 70 | From close over the roofs back to the whole globe, with the town inside it in full sunshine and people in its streets. Then the glass cracks, three times |
| 70 | It shatters. The dark room round it goes, butterflies stream out, and there is open country in every direction |
| 75.5 | "You saved Newent" |
| 79 | Space, Enter, a click or a tap goes back to the front page, and the town is saved as after the lake |

Each change of scene is hidden in a short white flash; with Steady lights on, or if the computer asks for reduced motion, the camera moves less. On a phone held upright the scarecrows are filmed from another side, so that they stand one behind another. On Low quality there are fewer people, butterflies and leaves.

The places are the real ones from the game, not copies. The thaw is a circle that spreads over the ground: inside it every material shows its clean, sunny side, and things that belong only to the ruin or only to the mended town go or come as it passes. The times, the camera and the paths of the people are in `map/src/world/revival.js`, the doorway's rules in `map/src/world/doorway.js`.

### The Train Journey

Only for whoever has [the red token](#the-red-token) and every one of the eleven finds. The token is not spent.

1. **The bell.** At Culver Street a bell hangs from a post on the platform, and beside it stands a conductor with a wooden face, a peaked cap and a lantern. A line on the screen says that somebody is waiting at the station, and the bell is on the map.
2. **The train.** Ring, and it comes in from the dark, slowly, and stops. The conductor opens the door of the first carriage and holds it.
3. **The seat.** Go in, and you sit down on red plush, facing the door. It shuts, and the light goes.
4. **The film.** From there a film takes over: once round the town as if seen from a drone, into the tunnel, and out through swing doors into daylight, on a carriage of a travelling ghost train at a crowded Onion Fayre. It is still to be rendered. Until then the game shows the lap from the air, the dark, and a great modern fair drawn by the game itself (`map/src/world/new-fair.js`, `map/src/build/new-fair.js`):
   - **The castle** the ghost train lives in (`map/src/build/castle.js`), after Neuschwanstein and Hohenschwangau: white stone and steep slate cones, a red gatehouse, an ochre wing with battlements, and a sheet ghost as big as a house looking over the gate. Its line is a ring. You come out of the left arch and stop at the platform; riders get off, others get on, and the cars go round and in again by the right arch, four of them on one timetable.
   - **The rides**: a great wheel, chairs on a tower, a drop tower, dodgems, a waltzer and an octopus. There is no roller coaster.
   - **The crowd**: nearly six hundred people, about half as many on a phone.
5. **The last words.** "The world famous Newent Onion Fayre once again spread joy to all who went. Some say the ghost train was the best they have ever ridden, and very few said it took them somewhere strange. Somewhere *strange*." The last two words are a sentence of their own. Then "You saved Newent".

The rules are in `map/src/world/journey.js`, the conductor and the bell in `map/src/build/conductor.js`, the inside of the carriage in `map/src/build/creature.js`, and what is shown until there is a film in `map/src/fx/journey.js`.

### Searching for the other endings

After any ending the front page says how many of the five have been found and asks "Do you want to search for them?" It never says what they are. **Not now** leaves the saved town as it is. **Yes, search** begins a new game: puzzles solved, finds, tokens and coins are kept, what can be worn must be found again, and Newent goes back into the dark. Once the player is in the street, the narrator says what was done last time and what to do now:

| Last time | What he says first | Then sends them after |
|---|---|---|
| The lake | The puzzles were solved, but you did not find the lost things. | The fair, the birds, everything, the train |
| The Onion Fayre | You found the lost things, but the puzzles were left undone. | The lake, the birds, everything, the train |
| The birds of prey centre | Ten lost things were found, but the puzzles were never solved. | The lake, everything, the fair, the train |
| Everything | You did everything there was to do. But there are other ways out of the dark. | The lake, the fair, the birds, the train |
| The Train Journey | You took the last train, and came home again. | The lake, the fair, the birds, everything |

It is the first in the row that has not been seen. For the lake he says "You need to do the puzzles. All five of them." When all five have been found, More options says so and asks nothing. Which have been seen is kept apart from the game, so Restart does not forget it. The rules are in `map/src/world/endings.js`.

### The town once it is saved

![The square, the lake, the High Street, the fayre, the forest and the churchyard in sunshine](pictures/saved-town.jpg)

From the moment "You saved Newent" has been read, the whole town is in bright sunshine and clean, on every visit until the player chooses Restart.

| | Before | Once saved |
|---|---|---|
| **Sky and air** | Night, moonlight, mist and snow | A summer's day: sun, blue sky, a few clouds, clear air with only the blue of distance. No snow |
| **Buildings** | Broken and boarded windows, holes in roofs, grime, crooked signs | Whole windows with curtains, mended roofs, clean walls, straight signs, bright doors, striped awnings, flowers in pots, baskets and boxes |
| **Streets and rooms** | Rubbish, cracks, dead leaves, fallen furniture | Swept, mended and put straight |
| **Land and lake** | Bare trees, dead grass, dark water | Leaves and cherry blossom, mown grass with daisies and spring flowers, clear blue water |
| **Fayre, birds, railway** | Rotten stalls, a fallen marquee, cages with holes | The whole fair painted and put up again (`places/fair`), fresh boards |
| **People** | Nobody | Some 750 townspeople in every street, by the lake, in the Shambles and at the fair, of whom the nearest 40 (phones) to 160 are shown. Those within about 30 metres turn to you and wave, some cheering or clapping, and those close by say thank you, one at a time, aloud and in words over their heads. They step out of your way |
| **Life** | A portrait that decays | None: no portrait, no onions, nothing lost, and no game over. It is full again after Start over |
| **In the air** | Glowing orbs, snow | Butterflies, hummingbirds and blossom |
| **Trees with faces** | Watch and whisper | Look contented, and are silent |
| **Threats** | Time, red onions, scarecrows that move and drain life, birds that dive | None, and time costs nothing. The scarecrows stand still and the birds only fly |
| **Also gone** | The tentacle, dark figures, howls, groans and creaks, the opening announcement | |
| **Sound** | Lonely music, wind | A bright piece of its own in the streets and fields, birdsong and a soft breeze |

The Beast still strolls and waves, the carousel turns, the train passes, and the pubs, shops, puzzles, tokens and machines are as they were. The lobbies, the Red Room and the pubs keep their own light, and the glass wall stands where it did, with hills to be seen in it. The front page shows the globe in daylight.

A town is built one way or the other as the page opens, so the last scene and Restart open the page afresh. The rule is in `map/src/world/saved.js`. It too has to be earned. For looking at the endings alone there is a page that nothing in the game links to, `map/public/endings.html`, which keeps and counts nothing.

### The four table puzzles

![The river crossing, the mislabelled antidote, the fortune teller and the broken picture](pictures/table-puzzles.jpg)

Each is played at a table in a curtained room with a zigzag floor. The view walks up to the table, the game begins, and it ends with a win or a failure. The town is not drawn meanwhile.

| | Library | Holts Health Centre | Circle Club | St Mary's |
|---|---|---|---|---|
| **Puzzle** | The river crossing | The mislabelled antidote | The fortune teller | The broken picture |
| **Curtains** | Green | Purple | Yellow | Gold |
| **What you do** | Row a wolf, a goat and a cabbage over, one at a time. The wolf eats the goat and the goat eats the cabbage if left alone | Find which of twelve capsules is too heavy or too light, and which way, with three weighings on a balance | Answer Madame Vesper's questions, five answers to each | Swap 25 pieces, two at a time, to put back a picture of the Beast holding flowers |
| **You win with** | All three across | The right capsule and the right way | Five right | Every piece in place |
| **You fail with** | Five attempts used | Five attempts used | Three wrong | 5 minutes gone |
| **Controls** | Click a passenger, then row | Drag, or click a capsule and then a pan. The numbers below keep notes | Click, or keys 1 to 5 | Click two pieces |

- The river can be crossed in seven trips. The odd capsule can always be found in three weighings. Both are tested.
- A wrong answer about the capsules is told truthfully, and the next attempt has a fresh dozen.
- There are 200 general knowledge questions. None comes round again until all have been asked, or the page is loaded again. Each names the page its answer was checked against, in `map/src/puzzles/questions.js`.
- No piece of the picture starts in its place. A piece in its place loses its dark edge, and a small copy of the finished picture hangs beside the frame.
- Madame Vesper asks each question aloud, in an English voice of about middle age. Her lips follow the sounds, her brows and head follow the stressed words, and the view leans in while she speaks. You can answer before she has finished. The question before leaving makes her wait.
- At a right answer she claps her hands and cheers. At a wrong one she throws back her head, lifts her hands and cackles, her shoulders shaking with each laugh. There are three cheers and three cackles, used in turn. What she tells you about the answer stays as words on the screen, where the question was.
- One candle is lit for each right answer to Madame Vesper, and one card is turned for each wrong one.

### Hooks for more puzzles (Planned)

| Hook | What it makes possible |
|---|---|
| Nine rooms, each known by name to the code | A puzzle that knows which room you are in |
| Eleven finds with ids and blank plaques | Inscriptions, clues, doors that open only to someone with the right find |
| The empty eighth place in the Circle Club | A place to fill |
| Scarecrow poles, signal, carousel, organ, church bell | Things to set right |
| Tree whispers | Clues in the nonsense ("Follow the goose", "The daffodils know") |

These are only possibilities the world allows.

## 9. The arcade machines

One machine stands in a corner of each pub, its screen showing the game playing itself. Look at it, press the space bar, and the game fills the window. Escape goes back to the pub. The three are original games in the manner of late-1980s arcade machines. Their titles, characters, levels, pictures and tunes were made for this project, and nothing is taken from any other game.

![Moonskin, Blades of May Hill and Coastline Fever](pictures/arcade-games.jpg)

| | Moonskin | Blades of May Hill | Coastline Fever |
|---|---|---|---|
| **Pub** | The George | The Black Dog | The Red Lion |
| **Kind** | Side-on fighting | Fantasy fighting across a deep street | Driving against the clock |
| **Story** | The Moon Thief has stolen the moon | The Barrow King is awake under May Hill, and his raiders have come for the harvest and the gold | An open car, a dog, and a road that keeps forking |
| **What you do** | Hit the white hares and take three moonstones to become a beast | Fight as one of three heroes, use flasks for magic, and ride Brock the badger | Choose a tune, beat the clock and pick a way at four forks |
| **Choices** | A boar, an owl or a stag, one for each level | Edda the smith (might, fire), Osric the reeve (even, storm), Tib the hob (speed and magic, leaf) | Fifteen stretches of country and five endings |
| **Levels** | The Churchyard, The Living Wood, The Drowned Town | The Village, May Hill, The Barrow | From Brine Beach, by way of places such as Red Canyon, to the end of the road |
| **Guardians** | Mother of the Marsh, the Pale Queen, the Moon Thief | Grub the Ogre, the Stone Knights, the Barrow King | None |

Moonskin and Blades of May Hill are fights with lives to lose. That is inside the arcade games only, and has no effect on the town.

**Shared by all three.** A title screen, a demonstration played by the machine, "Continue?" with a countdown, three letters for a name, and a table of best scores kept in the browser. The screen is 384 × 288 dots with picture-tube lines. The clock always runs at 60 steps a second, so a game plays alike on every computer. Tunes and noises come from a small sound chip written for the machines. While a game is open the town stops being drawn, and its sound drops to 8%.

| Button | Keys | Moonskin | Blades of May Hill | Coastline Fever |
|---|---|---|---|---|
| Move | Arrow keys or W A S D | Move | Move | Steer |
| A | Z, J or Space | Punch | Strike | Accelerate |
| B | X or K | Kick | Jump | Brake |
| C | C or L | Jump | Magic | Change gear |
| Start | Enter | | | |
| Pause | P | | | |
| Leave | Escape | | | |

On a touch screen the same buttons are beside the picture, named for what they do in that game, with **Start** and **Leave**.

How hard a game is can be changed at the top of its file: `FOES`, `HEROES` and `LEVELS` in `moonskin.js` and `blades.js`, and `STRETCH` and `LAND` in `coastline.js`. The [arcade README](../arcade/README.md) has the rest.

### Game tokens

Every game on every machine in the pubs takes one token, and so does carrying on after losing an arcade game. The machine shows how many are left. Thirty tokens hang just off the ground about the town: along roads and paths, on the open grounds and in the Shambles. They are brass, turn slowly and give a little light. Walking into one picks it up. Ninety seconds later another appears somewhere else, at least 45 m from the player. They are placed by rule, somewhere new on each visit, so they follow the map when it changes. Trying a machine without a token says where to find one.

![Tokens in the town and on the map, the machines in the three pubs, and Harvest Gold being played](pictures/tokens-and-fruit-machines.jpg)

### Teleporting

The first jump takes five tokens, and each one after takes one more than the last: five, six, seven and so on. **Restart** puts it back to five. With enough tokens a **Teleport** button showing the price appears under the mini map, and **T** does the same. The whole round town fills the screen, with everything the bigger map shows, and the town waits. A ring marks where the player would come down, with the name of the street. A click goes there and takes the tokens. On a touch screen the ring follows the finger and the jump is made on letting go; sliding off the map first changes nothing. The arrow keys and Enter work too. **Cancel**, Escape or **T** closes it and costs nothing.

The player comes down on a road or path if there is one within 7 m of the place chosen, or else on the nearest open ground: never in a wall, in the lake, or in a yard with no way out. A click on a building leads to the street by it, not inside. Teleporting works from inside pubs, shops and lobbies, but not in a puzzle, in the maze, on the ferry, in the Red Room, or while meeting the Beast. With too few tokens **T** says what it takes and how many there are.

A jump takes a little over four seconds. The tokens paid come out as a turning wheel while gold dust winds up round the player and the town twists; where they meet, a hole opens on a tunnel of gold and blue light; then the new place opens from the middle, and the player comes down into it in a ring of dust. The health, the map and the buttons are hidden meanwhile, and nothing can be walked into. With **Steady lights** on, or a device set to reduce motion, it is a plain fade instead.

### Fruit machines and gold coins

A fruit machine stands beside each arcade machine: **Midnight Reels** in the George, **Harvest Gold** in the Black Dog and **Lemon Twist** in the Red Lion. A token buys three spins. Between spins the arrow keys hold reels, and now and then the last spin is followed by a nudge that wins. Three alike on the middle line wins a **gold coin**. One go in eight wins, by chance and however it is played: it is settled when the token goes in. The player can win more than one coin, and they are kept: the Beast wants to see one before he will ferry the player to the door in the lake.

| Button | Keys |
|---|---|
| Spin | Enter, Space, Z or J |
| Hold the first, second or third reel | Left, Down or Right arrow |
| Leave | Escape |

On a touch screen: **Spin**, **Reel 1**, **Reel 2**, **Reel 3** and **Leave**.

#### The red token

One go in a hundred, whatever the reels say, something else falls out: a red token with the ghost of a clown on it and a spiral on the back. The machine closes, and the token turns in the dark, close up, to a music box, while the narrator asks "What's this? Where can this be used?" It is counted under the mini map in red, and forgotten by Restart. With all eleven finds it brings a conductor to the station: see [The Train Journey](#the-train-journey). The odds are `RED` in `map/src/arcade/reels.js`, the token is `map/src/build/red-token.js` and the close-up `map/src/fx/keepsake.js`.

### The Food Fight

A game inside the game, reached through the kebab shop. Everything in it is drawn like a Japanese cartoon: flat colours, inked edges, big eyes.

![The Food Fight with the lights down](pictures/food-fight.jpg)

**The hall** is a banqueting hall in white and gold, with tables of food all round and things to hide behind in the middle: banquet tables thrown on their sides, with their cloths hanging off and the dinner on the floor, a glass swan, a piano. From the painted ceiling hangs a chandelier that is half Louis XIV and half blown glass, with disco lights and mirror balls inside it. When a round starts the daylight goes and it turns into a club, with "The Taste" and "Minky Music" in laser light on the walls. The balconies are empty but for the DJ: a crowd danced and cheered there until version 2.2, and the work of its noise made the sound stutter on phones. On a throne at the far end sits the Forsaken as a cartoon would have him, clapping in time with the music. He laughs when somebody is hit, and laughs loudest when a round is over. He takes no side, but it is worth hitting him: see below. The music is a long track by DJ T-Rex, begun at a different place each time.

**The welcome.** The static clears on a turn round the hall, then the four, the Forsaken laughing. A booming, cheerful voice says "Hey gang! Please welcome DJ T-Rex!!", he throws both arms up, his record starts, and the camera swoops down to where you stand. 12 seconds; space or a tap, twice, skips it.

**DJ T-Rex** is a real person, who made the music and has agreed to be drawn. Dark sunglasses with orange mirrored lenses (no maker's mark on them), very short dark hair, stubble, a white suit with black lapels, gold headphones round his neck. His left arm is a man's. His right is a tyrannosaur's, 24 inches from shoulder to claw, which is his own joke about an injured arm and is to be drawn as the coolest thing about him. He works two turntables, a mixer and a computer with a golden footprint on its lid, on the balcony over the throne, all through the match, and now and then points at the roof.

![DJ T-Rex at his decks](pictures/dj-t-rex.jpg)

**The rules.** Five of you, each for yourself. Food appears on the tables; run up to it and it is in your hand, two at most. The space bar or a click throws it at the crosshairs. A hit is a point, and whoever is hit falls down for two seconds and has something to say about it, in a speech bubble and not aloud: twelve lines each, none repeated until all have been used. Tables stop food. A table left empty for four seconds fills again. A round is three minutes, most points win it, a drawn round counts for nobody, and three rounds win the game. If nobody has won three after five rounds, the Forsaken has had enough. He stops the music in the middle of the winner's pose, calls sudden death and tells DJ T-Rex what to do: a claw on the flashing red button, and a record kept for this starts as it is pressed. After a countdown from ten the sixth round begins on the record's drop, under lights gone mad, and whoever wins it wins everything. When it is over the crowd roars, the record fades under it, and only then is the winner named. It can't be drawn. If it is level when the time is up, it goes on until somebody is in front. For fifteen seconds between rounds the winner shows off. Life and the usual screen are put away meanwhile.

**Hitting the Forsaken.** Once a round, food that hits him, whoever threw it, changes the rules until the round is over. One of ten, at random, and none comes twice until all have been. Its name stays under the clock. In `twists.js`.

| Change | What it does |
|---|---|
| Ricochet | A hit bounces on to whoever is nearest: a point for each, two in all |
| Heavy food | Flies at half the speed |
| Hot food | Vanishes from your hand if it isn't thrown within five seconds |
| Strobe | The lights pulse for ten seconds, about once a second |
| Giant food | Three times the size, and easier to hit with |
| Custard floor | Nobody can stop or turn quickly |
| Sugar rush | Everybody runs half as fast again |
| The Forsaken joins in | He throws at everybody. He scores nothing |
| Get the leader | Hitting whoever is in front is worth three points |
| Rubber food | Bounces off walls, floor and furniture, up to three times |

**Flashing lights.** The menu warns of them before the game begins. The strobe is kept slow because flashing three times a second or more can bring on seizures. With Steady lights on, the strobe is a dim light that does not change, and the white flashes in the Food Fight are almost gone.

**Sound.** All sound but the record and the voices is made while you listen. During the Food Fight the town's own wind, music and echoes are disconnected altogether (`rest` in `fx/audio.js`), not just turned down.

**On a phone or tablet** it all goes slower, because thumbs are slower: the four and the flying food at 65% of their speed, you at 80%. The clock, the music and the two seconds on the floor do not change, so a round is still three minutes. A round Throw button appears while there is food in your hand, and only then. A throw that is nearly right is helped onto its target. `TOUCH` in `rules.js`.

| | Speed | Range | Aim | |
|---|---|---|---|---|
| **You** | 5.6 m/s, 10% more in the boots | 20 m | Yours | |
| **Bad Horse** | 5.6 | 15 m | Bad | A tall man with a horse's head |
| **Liver Lips** | 2.5 | 8 m | Good | A small man, most of him mouth |
| **The Event** | 7.2 | 10 m | Very good | A disco superstar on roller skates. Slow to stop, and can only throw standing still |
| **Blobber** | 1.35 | 20 m | Very good | Enormous, in thigh boots. Throws food at food coming his way, and stops 85 in 100 |

The four are fair: they see only what is in front of them and not behind a table, and throw at each other as readily as at you. In twelve trial matches a fairly good player won eight.

**The end.** Win, lose or leave, you are outside the shut shop with full life.

Files, in `map/src/foodfight/`: `rules.js` (the match, no drawing), `twists.js` (what the Forsaken changes), `hall.js` (the plan), `room.js`, `people.js`, `forsaken.js`, `trex.js`, `dj.js` (him and his decks), `food.js`, `mess.js` (what is drawn), `welcome.js` (the welcome's times and camera), `toon.js`, `ink.js` (the cartoon look), `board.js` (the screen), `sounds.js`, `says.js` (the words). `food-lab.html` shows it alone while working on it and is not part of the built game.

## 10. Look: light, weather and picture

- **Palette.** Cold blue moonlight and grey mist against small warm lights: lamps, candles, windows. Green and orange belong to the lake. The pubs break the rule on purpose.
- **Moon.** One light that casts real shadows, dimmed by drifting cloud.
- **Lamps.** Every lamp, candle and orb is known to the game, but only the nearest few (3 to 12, depending on quality) are real lights at any moment. Each fades before it gives up its turn, so nothing blinks off.
- **Mist.** Real volume, not a flat fade. It pools in low ground, drifts, glows round lamps and shows shafts of moonlight between buildings.
- **Snow.** Small flakes sway and tumble, and stop at roofs so that none fall indoors. Snow lies on the ground, roofs and ledges, deepens while it falls and slowly thins.
- **Weather.** It follows the image settings: Mobile gets fewer flakes and lighter falls than Desktop. Snowy spells of 60 to 150 seconds alternate with clear ones of 25 to 70, at random. There is no rain, lightning or thunder; both were tried and taken out.
- **Water.** The lake reflects the real scene, with ripples, scum, floating leaves and a shallow edge.
- **The last scene** turns all of this round: blue sky, sunshine, green and blossom pink, strong colour and hardly any grain. Then a sunset, and a warm night lit by windows and fireworks.
- **Finish.** Film-like tone, glow round bright things, slightly drained colour, dark corners and fine grain. A "dread" effect drains colour further for moments that should feel wrong, such as the train passing through you or the figure in the mist standing close.
- **Type.** The titles and headings, in the town and the catacombs, are in Pirata One, a modern take on blackletter. "How to play" keeps the old faces of its parchment. Everything else is a plain book serif in bone white on near-black.

## 11. Music and sound

### Music

**The menu** has a piece of its own, slow, ominous and industrial: a hum, a piano with one wrong note, a torn bass, a drum like a steel door, and a long guitar. The owner asked for Nine Inch Nails filtered through David Bowie; it is an original piece, made by `map/tools/make_menu_music.py`. It fades out as the game begins. Browsers allow no sound before the first press, so until then the menu has a button, "Turn the music on", and a press anywhere does the same.

In the town the music is composed as you walk, in the manner Brian Eno described for "Music for Airports": a few single notes and short phrases, each going round on a loop of its own length, so they keep meeting in new ways and never repeat. Each area has its own mood. As you walk from one street to another they fade across each other over a few seconds, and since every street mood uses only the notes of F major, any two sound right together.

| Mood | Where | Sound |
|---|---|---|
| Square | Centre, Market House | Felt piano |
| Church | St Mary's, library, health centre | Wordless choir and organ |
| Lake | Lake and forest | Lapping water, drops, ripples, glass, deep slow notes |
| Homes | Residential streets | Soft pads and reed tunes |
| Railway | Culver Street side | Hum, struck and bowed metal |
| Fields | Open ground | Drones and air |
| Fayre | Onion Fayre | Musical box |
| Birds | Birds of Prey Centre | Hollow pipes and air |
| Scarecrows | The Butts and The Crofts | Dry lute, bowed wire |
| Club | Circle Club | Worn electric piano |
| Glam | Chamber 22 | Fast, tight early 80s funk, original songs, with a beat the lamps follow |
| Day | The streets, railway, fields, fayre, birds and scarecrows, once Newent is saved | A bright piece of its own |
| Red Room | The Red Room | Unhurried double bass, brushes, and something behind the curtains |
| George | The George | Dream pop, 60 to 70 beats a minute |
| Black Dog | The Black Dog | Dances at 100 to 116 beats a minute, and slow lute at 72 to 84 |
| Red Lion | The Red Lion | Lounge trio, 86 to 98 beats a minute |

The three pub bands write a new song each time, with verses and choruses, and start when you walk in.

Inside a pub the player hears only its band and what is in the room, such as footsteps and the fire. The town and its music are shut out at the door. On leaving, the band is gone within about a second and the street's music comes back gently.

**The last scene has a tune of its own**, in F major like the streets. Scraps of it are heard in the daylight as if from far off, it gathers as the sun goes down, and it is played in full from the first firework. After that it goes round for as long as the player stays. Birdsong, a breeze, humming wings and the bangs of the fireworks, late by their distance, are heard beside it.

The music sinks while the Beast speaks, during the opening announcement, and under the narrator.

### Effects

Wind and distant howls, creaks, footsteps that change on stone, wood and snow, the church bell every 70 to 160 seconds, chiming orbs, knuckles on glass, a rising chord as dead flowers bloom, a low gong when time runs out, groaning trees, the tavern fire, owls, crows, straw rustling behind you, the train and its bell, the carousel's broken waltz, everything the thing in the lake does, and the stone door, the bell, the ferry pole and the curtains of the ending.

### Voices

Only seven voices in the game are recordings, and all of them are synthetic speech made for it:

- **The opening announcement.** A low, slow English voice with a whisper close behind it. The echo of a vast room swells up before each sentence and hangs on after it, and each sentence comes back three times, further off and duller.
- **The narrator.** The same low voice as the announcement, nearer and with less echo so that long sentences stay clear. He tells the story over the film of a new game and over the daylight of each ending. In the endings his words are written on the screen only if the sound is off.
- **The old wizard.** He reads "How to play": a mix of two English voices, deep and slow, with the slight quaver of age and no echo, so that every word is clear.
- **Madame Vesper.** Her two hundred questions, spoken by a mix of two English voices, slowed a little so that she sounds lower and older. She also has three cheers, with clapping, and three cackles. The cackles are built from her own "ha" and the claps from noise; none is a recording of a person.
- **The Beast.** 25 lines: one to open the puzzles, one to ask for a question, 22 answers, and one of thanks, all reshaped into a big, happy, monstrous voice.
- **The townspeople.** 22 lines of thanks from women, men and children, heard in the streets once Newent is saved. The children are grown-up voices played faster and higher.
- **The trees.** 23 recordings of 20 phrases. The echo of a large room swells up *before* each phrase and stops dead with the last word, like the Black Lodge in Twin Peaks. Whispers come from the tree itself, are quiet, carry about 18 m at most, are heard more often from behind, and are sometimes passed from tree to tree. At most two speak at once.

| Heard most | The rest |
|---|---|
| Titmouse · Chaka Khan · Smell my socks (each in two voices) | Come closer · We see you · Save Newent · Look behind you · This way · Hush now · Cold custard · My elbow is singing · Who buttered the moon? · Onions · Mind the badger · The daffodils know · The soup is watching · Wet trousers · Follow the goose · Pickled eggs · Not today |

## 12. Technology

| Part | Choice |
|---|---|
| Drawing | [Three.js](https://threejs.org) 0.188, on WebGL 2 |
| Language | Plain JavaScript modules. No framework and no TypeScript |
| Build tool | Vite 8.4 |
| Sound | The browser's own Web Audio, with no sound library |
| Physics | Written for the game |
| Saving | The browser's local storage |
| Server | None needed beyond something that hands out files |
| Tests | Node's built-in test runner |
| Models | Blender 5.3, run from Python scripts, with no hand modelling |
| Town data | Python with numpy, Pillow and shapely |
| Voices | Kokoro-82M speech, reshaped in Python |

The finished game depends on Three.js and one small decoder, meshoptimizer, which unpacks the shops' models.

### How a frame is drawn

1. The lake's mirror image and the glass wall's reflection, each at most every other frame and only when near.
2. The town, with brightness kept at full range (high dynamic range) and edges smoothed.
3. Mist, marched through at half size using the depth of the picture, 3D noise and the moon's view of the streets, then blended back without halos round edges.
4. Glow round bright things.
5. The finish: tone, colour, corners, grain and any fade.

The globe, the Beast's close-up and the last scene are separate worlds. While one of them is showing, the town is not drawn, and there is no mist.

### How the town gets on screen

The map file is read, ground and streets are shaped, and buildings are planned. Nothing distant is built. The survey is first rearranged to fit the circle. The town is divided into patches, and a queue builds those near the player in slices of about 3.5 milliseconds a frame, so walking never waits for a street. Patches are thrown away 55 m after they go out of range. Trees come in three versions: whole, plainer, and flat pictures. Large models are fetched only when the player is close.

### Collision and sight

Solid things are boxes, ramps and floors filed in 8 m squares, so only a handful are checked at a time. The same data answers "can this be seen from here?", which the Beast, scarecrows, space bar and mist figure all rely on.

### Coordinates

Metres, with x to the east, z to the south and y up. The origin is the Market House (51.9303, −2.4049).

## 13. How the code is organised

| Folder | Holds |
|---|---|
| [`map/`](../map/) | The game |
| `map/src/world/` | Data and behaviour, with no drawing: ground, streets, collision, the lake, the Beast, orbs, scarecrows, and which part of town has which music |
| `map/src/build/` | Turns that into shapes: houses, church, pubs, plants, street clutter |
| `map/src/fx/` | Materials, sky, snow, water, mist, light, music and sound |
| `map/src/puzzles/` | The four table puzzles. `index.js` opens one; the `-rules.js` files hold the rules, with no drawing |
| `map/src/foodfight/` | The Food Fight |
| `map/src/arcade/` | The arcade machines' games, with their pictures in `art/` |
| `map/src/main.js` | Joins everything together and runs each frame |
| `map/public/` | Models, textures, town data, voices, credits |
| `map/tests/` | Automatic tests |
| `map/tools/` | Scripts that prepare data, models and voices |
| `map/map-extracts/` | The open map data the town is made from |
| `map/deploy/` | Hosting on a Proxmox server |
| [`beast/`](../beast/), [`tentacle/`](../tentacle/), [`statues/`](../statues/), [`people/`](../people/), [`areas/`](../areas/), [`arcade/`](../arcade/), [`onions/`](../onions/), [`portrait/`](../portrait/), [`shops/`](../shops/), [`puzzles/`](../puzzles/), [`ending/`](../ending/) | The scripts for each family of models |

The game is about 26,000 lines of JavaScript across its source, tests and tools, and the scripts that make its models and sounds are another 18,000 of Python. The [map README](../map/README.md) explains each file.

### Where to change things

| To change | Look in |
|---|---|
| The size of the circle, and what is moved or left out | `CIRCLE`, `LAKE`, `GONE` and `JOINS` in `src/world/arrange.js` |
| The street doors of the nine places | `STYLES` in `src/build/doors.js` |
| What takes and gives life | `RULES` in `src/life.js`; where time costs nothing is `sheltered` in `src/main.js` |
| How often birds of prey dive | `DIVE` in `src/world/raptors.js` |
| How many tokens and onions are out, and how soon they return | `new Pickups` in `src/main.js`; where they may lie is in `src/world/pickups.js` |
| A fruit machine's odds | `ODDS` in `src/arcade/reels.js` |
| The twelve shops | `src/world/shops.js`; the rooms are made in [`shops/`](../shops/) |
| What the Beast says | `beast/voice/speak.py`, then `tools/pack_speeches.py`, then `beast/src/bake.py lines` for his face. What can be asked is in `src/answers.js` |
| A shop front in the centre | `TERRACES` in `src/world/layout.js` |
| How a street of houses looks | `LOOKS`, `STREET_LOOK` and `KNOWN` in `src/world/town.js` |
| The five lobbies, their colours and where their curtains hang | `PUZZLES` and `entrances` in `src/world/lobbies.js`; how they look is in `src/build/lobbies.js` |
| The maze and its time limit | `src/world/maze.js` |
| What winning, failing and quitting a puzzle do | `src/trials.js`; what is remembered is in `src/quest.js` |
| Something the space bar does | `actions.add` in `src/main.js`; how it works is in `src/actions.js` |
| The hidden finds, and what is said of them | `FINDS` and `HIDDEN` in `src/world/lakeside.js`; collecting is in `src/collection.js` |
| The Beast's walk | `src/world/beast.js` |
| The door in the lake, the bell, the ferry and the Red Room | the numbers at the top of `src/world/ending.js`; how they look is in `src/build/ending.js` and `src/build/redroom.js` |
| How the bell calls the player | `CALL` in `src/world/ending.js`; its light is `src/fx/beacon.js` |
| The last scene | its times, flight and fireworks in `src/world/finale.js`; the picture in `src/fx/finale.js`, the creatures and petals in `src/fx/flyers.js`, the sparks in `src/fx/fireworks.js`, the sounds in `src/fx/finale-sounds.js` and `src/fx/finale-music.js` |
| The ending for doing everything | where the doorway may stand: `GATE` in `src/world/doorway.js`; times, camera, people: `src/world/revival.js`; the picture: `src/fx/revival.js`; the thaw: `src/fx/thaw.js` and `turning` in `src/fx/materials.js`; the breaking glass: `src/fx/shards.js` |
| The ending at the Onion Fayre | where the big top stands: `GREEN` in `src/world/grounds.js`; how it rises and lets you in: `src/world/way.js` and `src/build/bigtop.js`; its last scene: `src/world/fair-finale.js` and `src/fx/fair-finale.js`; who does what at the fair: `gather` in `src/build/celebration.js` |
| The saved town | whether it is saved: `src/world/saved.js`. Its sun and sky are in `src/fx/sky.js`, its restored fair in `areas/src/fair.py`, its new boards in `src/build/mended.js`; elsewhere look for `SAVED`, `either(ruined, saved)` and `worn(...)` |
| What the trees say | the top of `tools/make_whispers.py` |
| When the tentacle comes | `src/world/deep.js` |
| Which haunted places are open | `OPEN` in `src/world/grounds.js` |
| Who is where in the club | `CLUBBERS` in `src/world/clubbers.js` |
| Who sits where in the pubs | `CAST` and `SPOTS` in `src/world/regulars.js` |
| The intro of a new game | its times in `src/world/film.js`; the picture is `look(rot, globe)` in `src/fx/title.js` |
| Cut scenes made beforehand | made in `cutscenes/`; played by `src/reels.js`, laid over the game's own scene and in step with it; `public/films/films.json` lists which there are and where. One that is not listed, late or broken leaves the game's scene to be seen |
| The newest version | `src/newest.js`, written into the head of each built page by `vite.config.js`: it asks the website for `version.json` when the page opens, when you come back to it, and every quarter of an hour. An old copy is changed for the new one before you begin; once you play, the menu offers "Load the new version" and nothing is forced. Without a connection you play on |
| What the narrator says in the film and the endings, and when | `src/narration.json`; after changing words, run `tools/make_narration.py` |
| The opening announcement | `LINES`, the voice and the echo at the top of `tools/make_opening.py`; how it plays is in `src/fx/opening.js` |
| The fortune teller's questions | `src/puzzles/questions.js`, then record them with `puzzles/voice/speak.py` |
| Her cheers, claps and cackles | `puzzles/voice/replies.py`. When each clap and laugh comes is in `timing.json` beside it; remake her with `people/src/fortune.py` after changing that |
| How her mouth looks for each sound | `SHAPES` in `src/puzzles/lips.js` |
| A table puzzle's attempts or time | `TRIES`, `SECONDS`, `WIN` and `LOSE` in `src/puzzles/`. To try one alone, `npm run dev` and open `/puzzle-lab.html?id=library` |
| An area's music | `src/fx/score.js`; pub songs in `src/fx/songs.js` |
| Picture quality levels | `QUALITY` in `src/main.js` |
| Walking speed | `SPEED` in `src/player.js` |
| How fast the joystick turns, and the way round obstacles | `TURN`, `SPIN`, `LEVEL` and `DRAG` in `src/player.js`; `src/guide.js` |
| The joystick and touch buttons | `src/stick.js`; the arcade's are in `src/arcade/buttons.js` |

## 14. Coding decisions and why they were made

| Decision | Why |
|---|---|
| **A browser game in Three.js, not Unreal** | Anyone can open a link. Unreal's web export was still experimental in December 2026, without its best detail system and with a 4 GB memory limit |
| **World rules kept apart from drawing** | The Beast, scarecrows, train and collisions can be tested in seconds without a screen, and puzzles can use them directly |
| **The town is generated by code, not modelled** | Over 200 buildings with different fronts from a small data file. Any street can be changed by editing a line |
| **A repeatable random generator** | The same seed always makes the same town, so players can learn it and tests can rely on it |
| **Build near the player, throw away behind** | A whole detailed town would not fit in memory or start quickly |
| **Merge shapes by material** | A street becomes a few drawing calls instead of thousands |
| **A few real lights shared among all lamps** | Hundreds of real lights would be far too slow |
| **Rooms bigger than their buildings stand high above the town** | Pubs from 300 m up, shops from 420 m, puzzle lobbies and the maze from 800 m, and the Red Room at 1,000 m. Up there nothing overlaps, no moonlight reaches them, and each can have its own light |
| **Pub lamps worked out inside the materials** | Up to 28 lamps in a room without slowing the streets |
| **Music and effects made by code** | It never repeats, blends by position, needs no licences and downloads nothing |
| **Models packed as text (`.json`), with the shape data inside** | Some simple web hosts refuse model files. This works anywhere, at the cost of being about a third bigger |
| **Models are squeezed when the site is built** | It takes about a fifth off the whole site, which matters because the online copy may hold only 256 MB and 512 files. The shops' models use meshoptimizer, in its plain JavaScript form because WebAssembly may be blocked where the game is hosted |
| **The real town is rearranged to fit a circle** | A snow globe is round, and nothing in it should be a long walk through empty ground |
| **Things to pick up are placed by rule** | Tokens and onions follow the map when it changes, and always land where there is room |
| **A puzzle's rules are kept apart from its picture** | It can be proved that each one can be solved, in moments and without a screen |
| **A puzzle at a table is a small world of its own** | The town stops being drawn, so the table can be detailed even on a slow computer |
| **The last scene is a world of its own** | The town is built in small patches for a walk in the dark, and could never be seen whole from the air. This one is a lighter model of all of it, in daylight, made from the same data, and it adds almost nothing to the download |
| **Models made by scripts** | Every model can be remade or adjusted, and the changes show in the repository |
| **The tentacle, people, finds and places have near and far versions** | Close-up detail where it matters, and a tenth or so of the triangles where it doesn't |
| **The Beast's and Madame Vesper's lips follow the sound's clock** | Mouth and voice can never drift apart |
| **Paths always win** | Walls, trees, fences and statues are all checked against the paths, after early versions blocked some |
| **One walking speed and no torch** | Simpler, and the lights already in the world matter more |
| **The edge of the map is part of the story** | A glass wall explains why you can't go on, where an invisible one wouldn't |
| **Progress stays in the browser** | No accounts and no personal data. The website keeps four totals and nothing else |
| **No microphone or camera, ever** | The server settings refuse both, and a test checks that nothing asks |

## 15. Speed and picture quality

| | Low | Medium | High | Ultra |
|---|---|---|---|---|
| Picture size, at most | 0.75× | 1× | 1.5× | 2×, and never under 1.5× |
| Edge smoothing (samples) | none | 2 | 4 | 8 |
| Mist steps | 14 | 22 | 32 | 48 |
| Moon shadow map | 2048 | 4096 | 4096 | 8192 |
| Snowflakes | 5,000 | 12,000 | 20,000 | 36,000 |
| Plants | 50% | 80% | 100% | 140% |
| Real lamps at once | 3 | 5 | 6 | 12 |
| Town drawn to | 125 m | 170 m | 210 m | 240 m |
| Lake / glass reflection | none | 896 / 768 | 1280 / 1152 | 2048 / 2048 |

On all but Ultra the picture shrinks a little when the game drops under 42 frames a second and grows back above 57. Ultra never does, and suggests High if it falls below 24. On the front page Mobile is Low, and Desktop is Medium unless Desktop detail says High or Ultra. Adding `?q=low`, `medium`, `high` or `ultra` to the address forces a level.

**What it costs.** Figures noted while the areas were being built: an ordinary street view was 1.1 to 1.6 million triangles in 650 to 900 drawing calls. The heaviest views, in the forest, Church Street and the Market Square, reach about 2.2 to 2.5 million triangles and up to 1,800 calls.

**Not counted since:** the shops, the lobbies, the birds of prey, the onions and the Red Room. The last scene drew up to about 1.25 million triangles in about 55 calls on Medium.

**What is not known.** These were counted in a test browser without a graphics card. The first scene ran smoothly on the owner's computer, but the current game's speed has not been measured on real machines, and Ultra has not been tried on a strong card.

## 16. Asset register

Everything below is in [`map/public/`](../map/public/). The built game is 432 MB in about 900 files. The arcade games' pictures are the exception: they are in `map/src/arcade/art/`. Players download it in pieces as they get near things, not all at once.

### Models

| Asset | Folder in `models/` | Triangles, near / far | Size | Made by |
|---|---|---|---|---|
| The Beast, 62 bones, 13 movements | `beast` | 60,619 | 11.0 MB | This project |
| The Beast's talking face, 26 movements | `beast-face` | 86,642 | 14.8 MB with voice | This project |
| The twelve shops of the Shambles, their doors and windows | `shops` | 33,000 to 186,000 a shop | 20.8 MB, 13.4 MB once built | This project |
| Three red onions, two green | `onions` | 9,000 / 1,100 to 1,300 each | 8.1 MB | This project |
| Tentacle, 30 bones, 5 movements | `tentacle` | 60,132 / 4,716 | 5.1 MB | This project |
| 28 pub customers, 63 bones and 1 loop each | `people` | 31,914 to 60,312 / under 5,000 | 73.3 MB | This project, on MakeHuman bodies |
| Onion Fayre | `places/fayre` | 318,495 in all | 23.9 MB | This project |
| Onion Fair restored, with big top, maypole, big wheel and swing boats | `places/fair` | 348,734 in all | 17.6 MB, 8.3 MB once built | This project |
| Birds of Prey Centre | `places/mews` | 122,506 in all | 15.5 MB | This project |
| Birds of prey, six kinds | `places/raptors` | 9,400 each near, about 630 to 870 far | 6.6 MB | This project |
| Scarecrows and crow | `places/scarecrows` | 228,265 in all | 18.4 MB | This project |
| Ghost train | `src/build/creature.js` | Made by code | None | This project |
| Railway and Culver Street Station | `src/build/railway.js` | Made by code | None | This project |
| David | `finds` | 110,000 / 10,998 | 59.5 MB for all eleven finds | Scan the World, adapted |
| Venus de Milo | `finds` | 80,000 / 8,000 | | Scan the World, adapted |
| Timber pergola | `finds` | 30,784 / 4,600 | | This project |
| Stone temple | `finds` | 30,536 / 3,519 | | This project |
| Veiled figure | `finds` | 25,655 / 2,585 | | Poly Haven, adapted |
| Gnome with a lantern | `finds` | 23,086 / 2,308 | | Poly Haven, adapted |
| Nymph | `finds` | 22,838 / 2,300 | | Three D Scans, adapted |
| Three bird baths | `finds` | about 16,090 / 1,640 each | | This project |
| Stone cat | `finds` | 13,750 / 1,395 | | Poly Haven, adapted |
| Fallen branches | `dry_branches_medium_01` | 16,803 | 3.4 MB | Poly Haven |
| Covered car | `covered_car` | 6,296 | 2.5 MB | Poly Haven |
| Fern | `fern_02` | 6,232 | 1.2 MB | Poly Haven |
| Street lamp | `street_lamp_01` | 5,367 | 2.5 MB | Poly Haven |
| Three arcade cabinets | `arcade` | 4,674 to 5,358 / 3,734 to 4,018 each | 2.0 MB | This project |
| Three fruit machines | `arcade` | 2,716 / 2,512 each | 1.7 MB | This project |
| Fortune teller, 4 movements | `puzzles` | 38,438 | 8.1 MB for the whole folder with her voice, 7.0 MB once built | This project, on a MakeHuman body |
| Wolf, goat, cabbage, ferryman, face and boat | `puzzles` | up to 16,000 each | | This project |
| The door in the lake, with the ferry bell, the ferry and its pole | `ending` | 53,900 / 5,000 for the door, 15,400 for the rest | 5.0 MB | This project |
| Old tyre | `old_tyre` | 2,880 | 2.3 MB | Poly Haven |

"In all" counts every object in the file, near and far versions together. Everything else you see, including houses, church, pub interiors, trees, faces, plants, boats, snow globe, reflection and the whole of the last scene, is made by the game's own code as it runs and has no file.

### Textures

Thirteen photo-scanned surfaces from Poly Haven in `tex/`, 9.4 MB. Each has a colour, a normal and a shading picture in WebP.

| Used for | Names |
|---|---|
| Ground | `asphalt_02`, `concrete_pavement`, `floor_pattern_02`, `forest_leaves_03` |
| Walls | `red_bricks_04`, `whitewashed_brick`, `stone_brick_wall_001`, `beige_wall_002`, `concrete_wall_006` |
| Timber | `medieval_wood`, `old_planks_02` |
| Roofs | `clay_roof_tiles_03`, `grey_roof_01` |

Five paintings in `tex/chapel/`, 4.4 MB, cover the inside of St Mary's and are fetched only when you come near it. They begin from public domain works in the Metropolitan Museum's open collection and from figures posed on MakeHuman bodies, all CC0.

Shop signs, inn signs, posters, other paintings, neon, leaves and bark are painted in code.

### Data, voices and lettering

| Asset | File | Size |
|---|---|---|
| Town survey: ground heights, roads, paths, brooks, lakes, 2,820 building outlines, street names | `data/world.json` | 1.25 MB |
| Arcade and fruit machine pictures: characters, backgrounds, titles, reels, lettering | `src/arcade/art/` | 1.8 MB |
| Collection pictures, one for each find | `finds/` | 0.6 MB |
| Tree whispers | `sounds/whispers.json` | 1.0 MB |
| Food fight music, by DJ T-Rex | `foodfight/trex.mp3`, sent in pieces as it plays, so the web server must allow parts of a file to be asked for | 54 MB |
| Voices of the kebab shop and the Food Fight | `sounds/kebab/`, `foodfight/voices/` | 0.5 MB |
| Portraits behind the bars | `portrait/bars/` | small |
| Opening announcement, with the time of each sentence | `sounds/opening.json` | 0.2 MB |
| Narrator, a file for the film and for each ending | `sounds/narration-*.json` | 1.1 MB |
| Madame Vesper's voice, 200 questions, and the times of every sound | `models/puzzles/voice/` | 4.2 MB |
| Her three cheers with clapping, and three cackles | `models/puzzles/voice/replies.json` | 143 KB |
| The Beast's voice, 25 lines | `models/beast-face/voice/` | 1.7 MB |
| Lettering of the titles and headings (Pirata One) | `src/title.woff2`, used through `src/title.css`; a copy for the credits page | small |

The survey covers a 2 km square with a height every 4 m. Only the part inside the glass is used.

## 17. How the assets are made

| Asset | Remade by | Notes |
|---|---|---|
| Town data | `python tools/build_data.py map-extracts public/data/world.json`, from `map/` | Reads the extracts and terrain tiles in the repository |
| Beast | `beast/all.sh`, then `beast/src/export.py`; face with `beast/face.sh` | Sculpted by code; fur, claws, wings and skeleton included |
| Opening announcement | `map/tools/make_opening.py` | Uses the same speech models as the tree whispers |
| Narrator | `map/tools/make_narration.py` | The same |
| "How to play": voice, then parchment and engravings | `map/tools/make_howto.py`, `map/tools/draw_howto.py` | The voice must be made again when `map/src/howto.json` changes |
| Madame Vesper's questions | `python3 puzzles/voice/speak.py <folder with the voice models>` | Must be run again for any question that is changed: she stays silent for words she has not recorded, and a test fails |
| Her cheers, claps and cackles | `python3 puzzles/voice/replies.py <folder with the voice models>` | Her hands and shoulders move by the same `timing.json` |
| The Beast's speeches | `beast/voice/speak.py`, then `map/tools/pack_speeches.py` | Also writes the captions. `beast/src/bake.py` then adds the movements to the finished face, without Blender |
| The Beast's dance | `python3 beast/src/bake.py jig map/public/models/beast/beast.json` | The steps are in `beast/src/jig.py` |
| The paintings inside St Mary's | `chapel/all.sh` | Needs `people/get-data.sh` first. The room's shape is in `map/src/build/chapel.js`, the octopus in `map/src/build/octopus.js` |
| The church puzzle's picture | `beast/src/puzzle_picture.py` | |
| Tentacle | `tentacle/all.sh` | |
| The Beast's ferry movements | `python3 beast/src/punt.py`, then `map/tools/add_moves.py` | Added to the finished model, bone by bone. The pole's course is in both `punt.py` and `map/src/build/ending.js`, and must match |
| Door, bell and ferry | `ending/all.sh` | About ten seconds |
| Finds | Scripts in `statues/src/` | The original scans must be downloaded first |
| Pub customers | `people/get-data.sh`, then `people/all.sh` | About two minutes for all 28 |
| Haunted places | `areas/all.sh` | Uses Blender's cloth simulation. Not yet run from a clean start |
| Birds of prey | `areas/src/raptors.py` | Drawn a quarter larger than life in the game |
| Onions | `onions/all.sh` | About a minute |
| The life portrait and its frame | `portrait/all.sh` | About eight minutes, once `people/get-data.sh` has been run |
| The twelve shops | `shops/all.sh` | A few minutes. It packs them for the game as well |
| Fruit machines | `arcade/src/fruit.py` | |
| River crossing figures | `python3 figures.py` in `puzzles/src/` | Carved from solid shapes in code |
| Fortune teller | `python3 fortune.py` in `people/src/` | |
| Arcade cabinets and pictures | `arcade/all.sh` | Figures are shaped and posed in 3D, then photographed small to make the flat pictures |
| Voices of the kebab shop and the Food Fight | `map/tools/make_kebab.py <folder with the voice models>` | The shop, the hall, the fighters and the food are made by code |
| Tree whispers | `map/tools/make_whispers.py` | Speech is reversed, given a room's echo, and reversed back |

Finished models are packed for the game with `map/tools/pack_beast.py` and `map/tools/pack_finds.py`. For the creatures, statues and haunted places, a very detailed shape is made first, its fine detail is baked into pictures, and those are put on a lighter shape.

**Not in the repository** because of their size or terms: full Blender files, original statue scans, preview films, and business listings containing contact details.

## 18. Sources, licences and credits

The full list, with every photograph used for reference, is in [`credits.html`](../map/public/credits.html) and is linked from the front page. It must stay there.

| Source | Used for | Terms |
|---|---|---|
| OpenStreetMap and Microsoft footprints, through Overture Maps | Buildings, streets, names | Open Database Licence. Credit needed |
| Ordnance Survey OpenMap Local | Missing buildings and streets | Open Government Licence v3.0. Credit needed |
| Environment Agency lidar, through Terrain Tiles | Ground heights | Open Government Licence v3.0. Credit needed |
| Overture places | Public building names | CDLA-Permissive-2.0 |
| Council shop survey 2025, conservation appraisal, listing entries | Shop names, how buildings look | Reference |
| Geograph photographs | How fronts and the lake look | CC BY-SA 2.0. Looked at only; no photograph is in the game |
| Pub, hotel and venue web pages | Rooms | Looked at only |
| Scan the World | David and Venus de Milo | **CC BY-SA 4.0. Credit needed, and our versions carry the same licence** |
| Three D Scans | Nymph | No copyright |
| Wikimedia Commons | The portraits behind the bars | CC BY 3.0, CC BY-SA 4.0 and public domain; each is named in the credits |
| DJ T-Rex | Food fight music | Used by the wish of its maker. Named on the About page |
| Poly Haven | Textures and models | CC0 |
| MakeHuman and its community | Bodies, some clothes and hair, for the pub customers, arcade characters, fortune teller and life portrait, and the bronze figures of the great doorway | CC0 |
| BodyParts3D, © The Database Center for Life Science | The skull inside the life portrait, fitted to the head and coloured | CC BY 4.0 |
| Pirata One, Rye, Sancreek, Smokum, Cabin, IM Fell English, Press Start 2P, Metal Mania, Uncial Antiqua, Yellowtail, UnifrakturCook | Lettering | SIL Open Font Licence |
| Wikipedia | Checking the answers to the fortune teller's questions | Facts only; no text is copied |
| Three.js | Drawing | MIT |
| meshoptimizer | Unpacking the shops' models | MIT |
| Kokoro-82M | Voices | Apache 2.0 |

- **Google Street View and Google's 3D tiles are not used.** Their terms don't allow building from them.
- **Names.** The George's neon does not use the Roadhouse's name. The arcade games are originals with their own titles.
- **Licence for the game itself: none, by the owner's choice** (24 December 2026). All rights are reserved. The code can be read on GitHub but not reused. The game is made for fun and not to be sold. The choice can be changed for later versions.
- **Parts made by others keep their own licences**, as listed above. The David and Venus de Milo models stay under CC BY-SA 4.0, so anyone may reuse those two with credit and on the same terms.

## 19. Testing

`npm test` in `map/` runs 397 automatic tests in about half a minute. All of them passed on 1 January 2027.

| Covers | Examples |
|---|---|
| Walking | Every street can be reached; walls hold; every room can be entered and left; nobody can wade into the lake or leave through the glass |
| Placing | Nothing stands in a road or on a path; every find can be reached; the Shambles can be walked through |
| Behaviour | The Beast waves and speaks once; scarecrows never move in view; owls never turn too far; the train has an engine and two carriages and never stops, except when an ending calls it; the tentacle is gone in ten seconds |
| Weather | Snow and clear spells both come; no lightning remains |
| Music | Moods add up and never jump; any two share a scale; every pub song is new |
| Whispers and actions | Never more than two voices; actions are offered only in sight and in reach |
| Collection | Every find can be reached and collected once, is remembered, and is forgotten by Start over |
| Life | Each rule gives or takes the right amount, once; time takes 1 a minute; the Beast gives back all of it; it never passes 100; the game ends once at nothing; it is remembered |
| Birds of prey | There is always a warning, never two dives at once, stepping aside works, and nobody is hunted under a roof |
| Doors and shops | Each place has one door; every shop has its own room, door, window and model |
| Speeches | Every line has its movement, voice and captions; there is an answer for every puzzle and every find; answers are only about what is still to do; he takes one question and is then gone for half a minute; the dance is as long as its track; the opening announcement says the right words and lets the music back once |
| Joystick | It pushes the way the thumb goes and no further than all the way; eight ways on an arcade machine; pushed to the side it turns you |
| Way round obstacles | A post, a corner and a doorway missed by a little are all got past; a wall ahead of you never spins you about while something can be done there |
| Arcade | Every tune keeps time; machines work without sound; a fruit machine pays about one go in three |
| Puzzles | The whole maze can be walked and no curtain walked through; every lobby can be entered and left; shut until the Beast has spoken; won, failed and quit each lead where they should; what is solved is remembered |
| Tokens | They lie all over town on open ground, come back elsewhere out of sight, and are kept until Start over |
| Table puzzles | Each can be solved; the scale tells the truth; 200 different questions with five different answers each; no piece starts in place |
| The ending | The door comes only when all five are solved, and once; the bell calls until it is rung, and never after Newent is saved; the ferry meets the jetty and misses the bank; no coin, no crossing; the Red Room can be entered and left |
| The last scene | The flight never jumps, sinks or spins; the town is in view by day and for the first firework; music and fireworks keep the same clock; fewer fireworks with Steady lights |
| The big top | The green it stands on is level, clear and inside the glass; it comes only when its ending is open; nobody walks through its sides; the Red Room can be entered and left; its last scene never jumps or spins and keeps the fair in view |
| The Train Journey | Only with the red token and every find, and then before any other ending; the train comes in slowly and stops at its mark; no way in without it; the way to the seat never jumps; the lap ends at the tunnel |
| The doorway and its last scene | The doorway stands where it can be reached, somewhere else each time, and nobody walks through its sides; the scenes come in order with every change hidden; the camera is never in a wall; the glass is cut into pieces with none missing |
| The saved town | It comes only with the last scene, is remembered, and Restart ends it; the fine day stays fine; the bright music takes the place of the lonely |
| The kebab shop and the Food Fight | It opens only when it may; every order leads where it should, once a game; the four see, throw, fall, skate and defend as the rules say; tables stop food; rounds and matches end as they should |
| Privacy | Nothing can ask for a microphone or camera |

Adding `?test` to the address gives developers a `window.newent` object for looking at the running game.

**Not covered by tests:** how things look, how things sound, and how fast the game runs. These need a person. Most of the sound has been checked only by its numbers.

## 20. Building and hosting

    cd map
    npm install
    npm run dev       # work on it
    npm test          # run the tests
    npm run build     # writes the finished site to dist/

The result is a plain folder of files. It can go on any web server, in any sub-folder. The build also squeezes the models and ties the shops' pictures into one file. The built site is 432 MB in about 900 files. It is live at [thenewenthorror.uk](https://thenewenthorror.uk/play/). The web server must allow parts of a file to be asked for (range requests), or the food fight music can't start in the middle.

It is served from the owner's own Proxmox server. How to set up such a server is in [`map/deploy/README.md`](../map/deploy/README.md).

## 21. History of design decisions

| When | Decision |
|---|---|
| **22 December 2026** | A walkable Newent in the browser from public data: realistic, abandoned, haunted. Gaps may be filled with haunted-looking assets |
| | Market House scene first, then the centre, then the whole town |
| | The Beast designed. Later made more muscular, furry and oily |
| | A later phase planned: find the hidden Beast without being seen |
| **23 December** | All code kept in GitHub |
| | Lake orbs. See-through mini map. First rooms to enter |
| | The Beast becomes friendly: strolls, waves, has orbs for company |
| | His close-up and line, "Solve the puzzles, save Newent!" |
| | Random starting street. Rain replaced by snow |
| | Generated ambient music that changes by area |
| | Library and Chamber 22 opened. Walls cleared off paths |
| | Lake rebuilt with dense planting and hidden finds. Lightning removed |
| | Map made smaller and more detailed. One speed, no torch |
| | The tentacle, later limited to ten seconds |
| | The town is inside a snow globe |
| | Ultra quality. Fronts redrawn from photographs. Pubs and surgery opened |
| **24 December** | The Shambles, the Living Forest, and pubs bigger inside than out |
| | Pub music and 28 customers |
| | "The Newent Horror" title (first "Welcome To Newent") and Start over |
| | Tree whispers made backwards and stranger |
| | Onion Fayre, Birds of Prey Centre, scarecrows and ghost halt. The Foley Road and Onslow Road estates taken out so that places sit closer together |
| | Space bar actions, and arcade machines with original games |
| | The Beast must be found once to switch the puzzles on, and gives hints after that. This replaces finding him unseen |
| | Finds can be collected. No threats for now |
| | No licence: all rights reserved |
| | Only pub music in pubs, a faster fade on leaving, quieter whispers |
| | The map becomes a circle, with places moved and turned to fit. Doors made to suit what is behind them |
| | Machines need game tokens, found about the town. Fruit machines pay gold coins, for later in the game |
| | Life: red onions take 10, green ones give 10, scarecrows take 1 a second, the Beast gives 50. Game over at nothing. This replaces having no threats |
| | Twelve shops in the Shambles made explorable |
| | Five puzzles, each behind a curtained lobby with dead flowers that revive. The Beast opens them, and hints at the ones left. Failing or quitting sends the player to a random street |
| | Birds of prey at the centre: 32 of them, and a dive that strikes takes 5 life |
| | Five main puzzles specified. Four are played at tables: river crossing, twelve capsules, trivia, and a swapped picture (first 90 seconds, then 2 minutes 30) |
| | A joystick on the screen for phones, and touch buttons for the arcade and fruit machines |
| | Menu options to reverse the touch controls: the way a drag turns the view, and the side the joystick is on |
| | Simpler walking on a phone: the joystick turns as well as walks, you are steered round what you bump into and through doorways, and fewer buttons are on the screen |
| | Calmer touch controls: the joystick and a dragging finger turn the view a third to a half less, and small wavers of the thumb do nothing |
| | A voice announces the quest during the opening flight |
| | The game opens with the town in daylight, the globe closing over it and the ruin coming in |
| | The finds are spread all over the town, and any five are enough |
| | Madame Vesper asks her questions aloud, with a face that moves to the words |
| | She claps and cheers at a right answer, and cackles at a wrong one |
| | The church picture is cut 5 by 5 instead of 10 by 10, in the same time |
| | An ending: a door rises from the lake, a bell calls the Beast's ferry, and with a gold coin he takes you to the Red Room |
| | Its last scene: up over the town in daylight, then night, fireworks and "You saved Newent" |
| | Once saved, Newent is clean and in bright sunshine. This replaces leaving the town as dark as before |
| | The bell on the jetty made easier to find: a golden light, tolling, a bell on the map, and words that point the way |
| **25 December** | The ending and the saved town can only be reached by playing: the buttons and addresses that opened them are gone. The curtain maze allows 3 and a half minutes. Later the same day it became a simpler maze, with no curtain across a straight walkway, and a ghostly finger that points the way |
| | The church picture allows 5 minutes instead of 2 minutes 30 |
| | Life is a portrait that decays to a skull, in place of a bar. Red onions are gone; time takes 1 life a minute instead, except in the puzzle rooms and the puzzles. The Beast gives back all your life at every meeting, in place of 50 |
| | There are to be three endings, one to a game, and nothing but the picture is on the screen while one is shown |
| | The second of them: five finds bring up a big top at the Onion Fayre, and its last scene is the fair full of people |
| | The third: everything done brings up a doorway in the town, and its last scene brings Newent back a place at a time and breaks the globe |
| | "How to play": an ancient document read along by an old wizard |
| | The hidden finds show on the mini map as pale blue dots, so that they are easier to find |
| | Red onions are back as poison, still taking 10. The rest of the new life rules stay |
| | Teleporting: five game tokens take you anywhere on the map |
| | The inside of the church is a soft, psychedelic van Gogh Sistine Chapel, with an inflatable octopus for an altar. The gallery, hymn boards and hanging cross are gone |
| **26 December** | The map shows a hidden find only from within 10 metres. The ending for doing everything takes all five puzzles and ten finds, instead of five |
| | Green onions are as many as the red ones, half as big again, and glow, because they were too easy to miss |
| | Once Newent is saved there is no health system, and the streets are full of people who wave and thank you |
| | Teleporting gets an animation, and each jump costs one token more than the last |
| | A doorway after Rodin's *Gates of Hell* in the Coffin Maker, for catacombs to come. The shop becomes a hall, bigger inside than out, so that the doorway is imposing |
| | The Newent Catacombs: a second game below the first, reached by a lift behind the great doorway. A page of its own, so that neither game holds the other in memory |
| | The opening and the endings are told as one cosmic horror story with the catacombs, from the side of those who resist the Forsaken. The film and the three endings get a narrator |
| **27 December** | A cleaner front page, with everything else under More options. Mobile or Desktop replaces the four picture qualities and the weather setting. The titles in a modern gothic face. An About page, with totals for everyone who plays on the website. The railway round the town, and the red token. Version 1.9.0: four questions for the Beast, his jig, and the Train Journey ending |

| **29 December** | Things to wear: glass eye, boots and hat. People in the pubs who know things, 128 clues in four colours. The hand out of the ground at game over. Version 1.10.0 |
| **31 December** | Version 2.0. The Newent Kebab House, its door, and the Food Fight |
| | No start page: the game begins at once. A name for the player, Jeff at first |
| | The way to the catacombs is seen only with the glass eye, and opens after the grave. Agreeing to go down leads straight there |
| | Portraits behind the four bars. Chamber 22 far more like Prince |
| | The Forsaken behind the player's reflection |
| | Looking for another ending keeps puzzles solved and finds collected |
| | A page for the owner with counts and settings; no cookies; counting can be turned off |
| **1 January 2027** | Version 2.1. The kebab shop rebuilt inside and out. The way into the Food Fight is cut through its wall. A welcome to the Food Fight, and DJ T-Rex in person |
| **1 January 2027** | Version 2.2. The Food Fight without spectators, with smoother sound, ten changes of rules and sudden death. A warning of flashing lights on the menu |
| | Status "Live". Films go in one at a time, and the game does not wait for them |
| | The endings made fuller: a castle for the ghost train, its line a ring; dodgems, a waltzer and an octopus in place of the roller coaster; the Onion Fayre crowded in every ending, with llamas; an arm that waves from the lake. The catacombs' failure fades to black before its words, which come one at a time |
| | The game checks that it is the newest version, and fetches the newest if it isn't |
| **1 January 2027** | Version 2.3. A new opening film that tells the story before you go into the globe. A replay of the best shots once the Food Fight is won, with its own piece of DJ T-Rex's record: the drop comes as the first shot hits. The Beast dances to eurodance, on a jetty on his lake, with two tentacles. A last word from the player for whoever dies with the hat on |
| | The Onion Fayre sprawls over its field, in the town and in every ending, instead of standing along a street. The Forsaken has a voice and a laugh of his own. All spoken lines are told, not read out, and the Beast's are new |
| | Pub people with a clue come back after half a minute. Memory on phones cut by more than half, and the town's sound made lighter |
| **2 January 2027** | Version 2.4. Sudden death in the Food Fight is called by the Forsaken and begun by DJ T-Rex, with its own record, lights and crowd. Music for the menu. Drums in the music while a scarecrow drinks your life |
| | Version 2.5. The Beast's dance is a film that looks like real life |

**Tried and removed:** rain, lightning, a torch, running, and the outlying estates.

## 22. Known gaps and risks

### Still to decide

- Whether each find should be for something of its own, beyond counting towards five or ten.
- Whether Game Over should go on forgetting everything found, as it does now, or only cost the player something smaller.
- Whether the mini map should show the Beast before he has been found.

### Gaps and risks

| Gap | Effect |
|---|---|
| Speed on real computers is not known for the current game | Heavy views may stutter on ordinary laptops |
| Sound is mostly unheard by its makers | Levels and balance may need work |
| 432 MB of files once built | A player fetches about 14 MB before the first step and about 44 MB in the first 20 seconds, then more as they walk. Slow over a poor connection |
| The Food Fight has not been tried on a real phone or graphics card, nor heard by ear by its makers | Both need a person |
| The cut scenes are still the game's own | Films will replace them one at a time |
| The Stop button is hidden during the last scene | On a phone it cannot be paused |
| The ending has not been tried on a real phone, nor its sounds and music listened to by ear | Both need a person |
| The saved town has not been seen on a real phone or graphics card, nor its music heard by ear | Both need a person |
| Progress is kept in one browser | Clearing the browser's data loses it |
| No photographs were found of the health centre, the insides of the club and library, or the Shambles lanes | Those are invented |
| The Shambles and forest are easy to get lost in | Intended, but puzzles there will need landmarks |
| Real business names appear in a ruined town | The credits say the ruin is invented. That note should stay |

## 23. What it took to build

Counted on 31 December 2026 for version 2.0.

**The work**

| What | How much |
|---|---|
| Time | 10 days, 22 to 31 December 2026 |
| AI tokens | About 1.94 billion, counted in the evening of 1 January 2027, nearly all of it rereading. Sessions on the owner's own computers are not counted |
| Code | About 46,700 lines: 26,300 JavaScript, 18,400 Python, 1,900 other |
| Commits | About 440 |
| Automatic tests | 385 |

**Disk space**

| What | Size |
|---|---|
| The built game | 432 MB in about 900 files: models 274 MB, food fight 55 MB (nearly all music), catacombs 44 MB, code with the arcade pictures 25 MB, sounds 14 MB, surfaces 14 MB |
| The game's code as sent to a player | 2.46 MB, 0.84 MB squeezed |
| Before the first step | About 14 MB |
| The repository's files | About 680 MB in 1,900 files |
| Working files of the films | About 422 GB, on the computer that renders them |

**Models:** about 170 files, 6 million triangles, 170 movements. An ordinary street is 1.1 to 1.6 million triangles a frame; the Food Fight is about 430,000 to 450,000, and takes about a second to build.

**The films.** They are made on one home computer: a six-core processor, 48 GB of memory and an NVIDIA RTX 3060 with 12 GB, with Unreal 5.9 (Lumen light, MetaHuman people) and Blender 5.3.

| What | How much |
|---|---|
| Trailer | 37 shots, 2 minutes 12 seconds, 30 pictures a second, 3,960 pictures. First complete HD cut on 30 December; not final |
| One picture, middle value | HD 2.3 seconds, 2K 3.1, 4K 5.7. The slowest 4K picture took 53 |
| Time on the graphics card, 29 to 31 December | 33.7 hours in 326 finished jobs. Failed tries and the older Blender films are not counted |
| A 4K trial | 24 shots, 1,998 pictures, 6.3 hours, using 9.9 to 11.96 of the card's 12 GB |
| The town for the films | 102 detailed houses, 2,269 plainer ones and 10 km of real hills |

## 24. Keeping this document up to date

Change this document in the same pull request as the game whenever a place, character, control, setting, asset or rule changes. In particular:

- the version and commit at the top, and the number of tests in [section 19](#19-testing),
- the table in [section 2](#2-what-is-built-and-what-is-not),
- the [asset register](#16-asset-register) when a model, texture or sound is added,
- the [history](#21-history-of-design-decisions) when something is decided or dropped.
