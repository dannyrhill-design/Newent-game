/**
 * Little things to touch in the shops of the Shambles, the pubs and Chamber 22. They are there
 * for the fun of it: nothing in the game changes, and nothing is kept. A bigger room has more
 * of them, and the puzzle rooms have none. No drawing code in here.
 *
 *   [x, y, z]  where, in the room's own metres, as in shopfits.json (0 is under the front wall's middle, -z goes in)
 *   size       how big the thing is, in metres from its middle
 *   does       what the screen says beside the key
 *   fx         what flies about, 'kind how' or 'kind how number', from build/touches.js; from: where it starts, if not at the thing itself
 *   sound      one of fx/touch-sounds.js
 *   stir       'swing' or 'turn': what hangs or turns in that shop does more of it for a while
 *   lamps      the room's lamps sink ('dim') or flare ('flare') and come back
 *   says       a line, for some of them
 */
const t = (at, size, does, o = {}) => ({ at, size, does, ...o });

export const TOUCHES = {
  apothecary: [
    t([3.45, 1.75, -5.2], 0.5, 'Tap a jar of dried leaves', { fx: 'leaves swirl 70', sound: 'glass' }),
    t([-3.45, 1.15, -3.0], 0.5, 'Unstop a coloured bottle', { fx: 'bubbles rise', sound: 'bubbles' }),
    t([0.35, 1.12, -5.05], 0.2, 'Turn the pestle', { fx: 'powder rise', sound: 'grind' }),
    t([0.6, 2.5, -3.35], 0.5, 'Stroke the crocodile', { stir: 'swing', sound: 'purr', says: 'It purrs.' }),
    t([-1.6, 1.4, -8.0], 0.6, 'Open the drawer marked with a moon', { fx: 'moths orbit', sound: 'drawer', says: 'So that is where they go by day.' }),
  ],
  birds: [
    t([-2.7, 1.15, -6.9], 0.4, 'Blow the dust off the dome', { fx: 'powder burst', sound: 'puff' }),
    t([3.35, 1.0, -4.4], 0.35, 'Stroke the bird on the bench', { fx: 'feathers swirl', sound: 'flutter', says: 'It is still warm.' }),
    t([0.3, 2.85, -3.3], 0.6, 'Whistle to the crows', { fx: 'crow feathers fall', sound: 'caw' }),
    t([-3.55, 0.7, -4.35], 0.5, 'Count the eggs in the nests', { sound: 'peck', says: 'There is one more than last time.' }),
    t([0, 0.95, -8.1], 0.6, 'Shake a jar of feathers', { fx: 'feathers rise', sound: 'flutter' }),
  ],
  books: [
    t([-1.35, 2.35, -5.9], 0.45, 'Coax the flying book down', { fx: 'pages fall', stir: 'swing', sound: 'pages' }),
    t([-1.35, 0.6, -3.6], 0.35, 'Pull out the bottom book', { fx: 'pages burst', sound: 'thud', says: 'The pile thinks about falling, and decides against it.' }),
    t([-3.7, 1.6, -5.5], 0.6, 'Run a finger along the spines', { fx: 'powder fall', sound: 'whisper' }),
    t([2.75, 0.8, -3.72], 0.4, 'Plump the cushion of the armchair', { fx: 'powder burst', sound: 'thud' }),
    t([3.0, 1.9, -4.55], 0.5, 'Tap the great toadstool', { fx: 'spores orbit', sound: 'drip' }),
    t([3.7, 1.5, -7.2], 0.5, 'Open a book of letters', { fx: 'letters swirl', sound: 'pages', says: 'The words were only resting there.' }),
  ],
  clocks: [
    t([0, 1.5, -7.6], 0.7, 'Push the great pendulum', { stir: 'swing', sound: 'gong' }),
    t([-3.6, 1.3, -4.5], 0.4, 'Open the tall clock', { fx: 'numbers swirl', sound: 'tick', says: 'The hours get out.' }),
    t([3.65, 2.0, -2.6], 0.5, 'Wake the cuckoo', { fx: 'feathers burst 16', sound: 'cuckoo' }),
    t([3.38, 0.95, -4.9], 0.35, 'Blow across the tiny wheels', { fx: 'cogs juggle', stir: 'turn', sound: 'tinkle' }),
    t([3.65, 1.7, -6.6], 0.5, 'Turn a clock back an hour', { lamps: 'dim', stir: 'turn', sound: 'tick', says: 'You have been here before.' }),
  ],
  butcher: [
    t([-2.75, 1.5, -4.35], 0.45, 'Push a hanging side', { stir: 'swing', sound: 'creak' }),
    t([1.5, 1.9, -6.3], 0.5, 'Rattle the string of sausages', { fx: 'sausages juggle', sound: 'boing', says: 'They have been practising.' }),
    t([-0.3, 0.88, -5.0], 0.35, 'Thump the chopping block', { fx: 'powder burst', sound: 'thud', lamps: 'dim' }),
    t([0.75, 1.55, -8.3], 0.45, 'Run a nail along the knives', { fx: 'sparks burst', sound: 'steel' }),
    t([0.3, 1.1, -3.3], 0.22, 'Press down the scales', { sound: 'tinkle', says: 'They show your weight. Exactly.' }),
  ],
  coffins: [
    t([6.85, 1.62, -5.4], 0.5, 'Pluck the longest saw', { fx: 'sparks fall', sound: 'saw' }),
    t([6.55, 0.95, -4.3], 0.35, 'Blow the shavings off the bench', { fx: 'shavings burst', sound: 'puff' }),
    t([-4.7, 1.3, -0.5], 0.4, 'Knock on a standing coffin', { sound: 'knock', says: 'You knock twice. It knocks three times.' }),
    t([3.2, 1.2, -0.5], 0.4, 'Try one for size', { sound: 'creak', lamps: 'dim', says: 'A perfect fit. They have your measurements somewhere.' }),
    t([-1.5, 2.55, -2.4], 0.5, 'Rock the little hanging coffin', { fx: 'petals fall', stir: 'swing', sound: 'lullaby' }),
    t([-2.6, 1.55, -8.4], 0.35, 'Breathe on a tall candle', { fx: 'smoke rise', lamps: 'dim', sound: 'puff' }),
    t([2.6, 1.55, -12.4], 0.35, 'Cup your hand round the flame', { fx: 'embers orbit', lamps: 'flare', sound: 'crackle' }),
    t([6.1, 1.6, -9.1], 0.7, 'Put your ear to the rack', { sound: 'whisper', says: 'They are talking about the weather.' }),
    t([-6.1, 1.6, -12.7], 0.7, 'Dust one of the lids', { fx: 'white moths rise', sound: 'flutter' }),
  ],
  eyes: [
    t([-1.35, 1.0, -3.2], 0.3, 'Rattle the jar of eyes', { fx: 'eyes juggle', sound: 'boing', says: 'They enjoy that.' }),
    t([0, 2.45, -2.9], 0.45, 'Blow on the hanging eyes', { stir: 'swing', fx: 'tears fall', sound: 'puff' }),
    t([-3.35, 1.7, -2.0], 0.5, 'Read the bottom line of the chart', { sound: 'whisper', says: 'It says LOOK BEHIND YOU. When you look back, it says TOO SLOW.' }),
    t([3.08, 0.95, -1.7], 0.35, 'Warm a rod of glass', { fx: 'sparks rise', sound: 'crackle' }),
    t([3.2, 1.5, -4.5], 0.5, 'Wink at the cabinet', { lamps: 'dim', sound: 'blink', says: 'The whole room winks back.' }),
  ],
  games: [
    t([1.42, 1.0, -7.2], 0.45, 'Lean on a chess piece', { sound: 'stone', says: 'It moves when it is ready.' }),
    t([3.15, 0.55, -1.35], 0.4, 'Kick the giant dice', { fx: 'dice juggle', sound: 'dice' }),
    t([4.2, 1.4, -4.6], 0.6, 'Open a box of cards', { fx: 'cards swirl 52', sound: 'pages' }),
    t([-4.15, 1.0, -2.4], 0.45, 'Spill the counters', { fx: 'counters burst', sound: 'dice' }),
    t([-4.15, 1.0, -6.2], 0.45, 'Lift the lid of an old box', { fx: 'confetti burst', sound: 'fanfare', says: 'Somebody has been waiting years for you to win that.' }),
    t([0, 1.7, -9.3], 0.6, 'Move a piece on the framed board', { sound: 'peck', lamps: 'dim', says: 'Somewhere on the floor, a pawn sighs.' }),
    t([-3.3, 0.6, -8.9], 0.45, 'Blow on the lucky die', { fx: 'stars rise', sound: 'puff' }),
  ],
  gifts: [
    t([-3.2, 1.9, -4.9], 0.6, 'Pluck a puppet\'s string', { stir: 'swing', sound: 'musicbox', says: 'All seven of them bow.' }),
    t([1.9, 1.2, -2.3], 0.45, 'Spin the postcards', { fx: 'pages swirl', stir: 'turn', sound: 'pages' }),
    t([3.5, 1.2, -4.6], 0.5, 'Shake all the little globes', { fx: 'snow fall', sound: 'tinkle' }),
    t([0.9, 1.2, -8.2], 0.6, 'Wind up the smallest cottage', { fx: 'notes rise', sound: 'musicbox' }),
    t([-1.75, 0.85, -2.2], 0.45, 'Rock the wooden horse', { fx: 'stars orbit', stir: 'swing', sound: 'gallop' }),
  ],
  mourning: [
    t([0, 2.4, -4.3], 0.5, 'Set the black chandelier ringing', { fx: 'jet fall', stir: 'swing', lamps: 'dim', sound: 'tinkle' }),
    t([0, 1.3, -8.1], 0.7, 'Pull out a yard of black ribbon', { fx: 'ribbons swirl', sound: 'pages', says: 'It goes on for rather longer than a yard.' }),
    t([3.5, 1.0, -4.5], 0.4, 'Open a silver locket', { sound: 'whisper', says: 'The little picture inside closes its eyes.' }),
    t([3.7, 2.15, -4.5], 0.45, 'Touch the wreath', { fx: 'dark petals fall', sound: 'puff' }),
    t([-0.6, 0.85, -5.35], 0.4, 'Offer somebody the chair', { sound: 'creak', says: 'Thank you, says nobody, and sits.' }),
  ],
  tallow: [
    t([-0.25, 1.25, -4.5], 0.42, 'Pinch out one flame', { fx: 'smoke rise', lamps: 'dim', sound: 'puff', says: 'All the others lean over to look.' }),
    t([-1.1, 2.3, -2.7], 0.5, 'Set the hanging candles swinging', { stir: 'swing', sound: 'tinkle' }),
    t([-3.55, 1.3, -4.6], 0.6, 'Blow along the shelf', { fx: 'sparks rise', lamps: 'flare', sound: 'crackle' }),
    t([3.25, 0.5, -5.9], 0.42, 'Warm your hands at the candles', { fx: 'embers orbit', sound: 'crackle' }),
    t([3.45, 1.35, -4.6], 0.35, 'Drop a wick in the scales', { sound: 'tinkle', says: 'It weighs as much as a small sin.' }),
  ],
  boots: [
    t([0, 1.9, -7.95], 0.7, 'Knock on the wall of wooden feet', { sound: 'march', says: 'They march on the spot, all out of step.' }),
    t([1.95, 1.3, -5.2], 0.7, 'Knock on the giant\'s boot', { fx: 'powder burst', sound: 'stone', says: 'Out in the hills, something hops.' }),
    t([0.1, 0.75, -4.0], 0.35, 'Tap with the little hammer', { fx: 'nails juggle', sound: 'hammer' }),
    t([3.4, 1.0, -3.1], 0.4, 'Unwind a reel of thread', { fx: 'threads swirl', sound: 'tinkle' }),
    t([-1.8, 2.3, -3.0], 0.5, 'Swing the hanging boots', { stir: 'swing', sound: 'march' }),
  ],
  roadhouse: [ // the George
    t([-1.5, 1.2, -0.5], 0.5, 'Thump the jukebox', { fx: 'notes rise', lamps: 'flare', sound: 'slowsong' }),
    t([-2, 2.1, -16.7], 0.45, 'Tap the microphone', { sound: 'mic', says: 'Your voice comes back a little before you speak.' }),
    t([5.3, 1.7, -17.4], 0.6, 'Draw back the red curtain an inch', { sound: 'whisper', says: 'Behind it there is a red curtain.' }),
    t([10.9, 1.3, -6.25], 0.35, 'Pull a pump', { fx: 'gold bubbles rise', sound: 'pour' }),
    t([10.8, 1.2, -11.2], 0.45, 'Slide a glass along the bar', { sound: 'slide', says: 'It stops exactly where it was going to.' }),
    t([-2.4, 0.85, -4.4], 0.35, 'Touch the little red lamp', { fx: 'moths orbit', lamps: 'dim', sound: 'buzz' }),
    t([0.4, 0.85, -5.6], 0.35, 'Lift the ashtray', { fx: 'smoke rise', sound: 'puff', says: 'The smoke was here before the cigarette.' }),
    t([7.4, 0.85, -2.6], 0.35, 'Turn over a card', { fx: 'cards swirl 30', sound: 'pages', says: 'It is the same card again.' }),
    t([-12, 0.85, -2.6], 0.4, 'Lift the lid off the pie', { fx: 'steam rise', sound: 'tinkle', says: 'Cherry. Still hot. There is one slice more than a whole one.' }),
    t([-12.85, 1.6, -13.4], 0.5, 'Knock on the log wall', { fx: 'feathers fall', sound: 'owl', says: 'An owl answers, from inside the log.' }),
    t([-6, 0.85, -8.7], 0.35, 'Stir a cup of black coffee', { fx: 'steam rise', sound: 'stir', says: 'It stirs back, the other way.' }),
  ],
  tavern: [ // the Black Dog
    t([1.2, 0.8, -14.7], 0.75, 'Throw a log on the fire', { fx: 'sparks burst 90', lamps: 'flare', sound: 'crackle' }),
    t([-0.1, 1.15, -14.2], 0.35, 'Stir the pot', { fx: 'steam rise', sound: 'bubbles', says: 'Turnip. It is always turnip.' }),
    t([-5.6, 0.85, -8.6], 0.4, 'Bang a tankard on the table', { fx: 'foam burst', sound: 'thud' }),
    t([1.6, 0.85, -4], 0.4, 'Rattle the bone dice', { fx: 'dice juggle', sound: 'dice', says: 'Three sixes. The house takes a step back.' }),
    t([1.2, 0.85, -8.2], 0.35, 'Break the loaf', { fx: 'crumbs burst', sound: 'crunch' }),
    t([6.9, 0.85, -9.3], 0.4, 'Blow across a candle', { fx: 'smoke rise', lamps: 'dim', sound: 'puff' }),
    t([8.0, 1.1, -4.6], 0.35, 'Thump the plank bar', { fx: 'coins juggle', sound: 'dice' }),
    t([1.5, 2.75, -5.6], 0.7, 'Reach up and turn the wheel of candles', { fx: 'embers fall', sound: 'creak', lamps: 'flare' }),
    t([-10.3, 2.0, -6.9], 0.8, 'Stroke the painted dog', { sound: 'growl', says: 'The paint wags.' }),
    t([-3.4, 2.85, -3.53], 0.5, 'Shake the hanging herbs', { fx: 'leaves fall', sound: 'pages' }),
    t([5.6, 0.5, -15.3], 0.55, 'Look behind the log pile', { sound: 'scurry', says: 'Two bright eyes look back, and ask for the door to be shut.' }),
    t([-2.2, 0.1, -6.4], 0.6, 'Kick the rushes on the floor', { fx: 'straw burst', sound: 'puff' }),
  ],
  gastro: [ // the Red Lion
    t([-9.9, 1.35, -6.9], 0.35, 'Pull a craft ale', { fx: 'gold bubbles rise', sound: 'pour', says: 'Notes of hedge, with a long finish.' }),
    t([-9.75, 1.2, -10.3], 0.4, 'Flip a beer mat', { fx: 'mats juggle', sound: 'pages' }),
    t([-7.6, 0.65, -0.75], 0.45, 'Open the door of the wood burner', { fx: 'sparks burst', lamps: 'flare', sound: 'crackle' }),
    t([10, 1.5, -14.5], 0.7, 'Pull out a dusty bottle', { fx: 'bubbles burst', sound: 'pop' }),
    t([2, 1.2, -0.6], 0.5, 'Water the plant', { fx: 'leaves swirl', sound: 'drip' }),
    t([1, 1.1, -13.1], 0.4, 'Ring the bell on the pass', { fx: 'steam rise', sound: 'service', says: 'Table nine, says a voice. There is no table nine.' }),
    t([12.35, 2.1, -13], 0.6, 'Rub a line off the menu', { fx: 'powder fall', sound: 'whisper', says: 'It writes itself back in. It is the soup.' }),
    t([-3.4, 0.88, -7.8], 0.4, 'Blow out the candle', { fx: 'smoke rise', lamps: 'dim', sound: 'puff' }),
    t([5.6, 0.88, -6.6], 0.4, 'Shake out a napkin', { fx: 'white moths swirl', sound: 'flutter', says: 'It was folded into a bird. It takes the hint.' }),
    t([4, 0.88, -10.4], 0.4, 'Grind some pepper', { fx: 'pepper burst', sound: 'grind' }),
    t([-1.2, 0.95, -10.8], 0.4, 'Run a finger round a wine glass', { sound: 'sing', says: 'Every glass in the room joins in.' }),
    t([12.35, 2.2, -6.6], 0.6, 'Feed the horse in the picture', { fx: 'straw fall', sound: 'gallop' }),
  ],
  glam: [ // Chamber 22
    t([0, 0.15, -16.9], 0.9, 'Stamp on the dance floor', { fx: 'confetti rise 90', lamps: 'flare', sound: 'kick' }),
    t([12.1, 1.2, -14.4], 0.4, 'Shake a cocktail', { fx: 'neon bubbles rise', sound: 'shake' }),
    t([-12.1, 1.2, -20.4], 0.4, 'Slide a glass down the bar', { sound: 'slide', says: 'Someone at the far end drinks it.' }),
    t([-11.4, 1.6, -25.8], 0.7, 'Run a hand through the glitter curtain', { fx: 'glitter fall', sound: 'tinkle' }),
    t([0, 0.95, -24.4], 0.7, 'Slap the edge of the stage', { fx: 'notes rise', lamps: 'flare', sound: 'riff' }),
    t([11.4, 1.5, -26.2], 0.6, 'Scratch the record', { sound: 'scratch', says: 'The disc jockey gives you a look over the top of the mirrored glasses.' }),
    t([-6.9, 0.8, -1.45], 0.45, 'Spin the ashtray', { fx: 'glitter orbit', sound: 'sing' }),
    t([6.9, 0.8, -1.45], 0.45, 'Spray the hairspray', { fx: 'smoke burst', sound: 'puff', says: 'Nothing in here will move again until 1994.' }),
    t([-6.35, 1.5, -15], 0.45, 'Knock on the steel pillar', { fx: 'sparks fall', sound: 'gong' }),
    t([-4, 4.6, -8.95], 0.5, 'Drop glitter over the rail', { fx: 'glitter fall 90', sound: 'tinkle', from: [-4, 4.6, -9.9] }),
    t([7.5, 4.8, -2.7], 0.5, 'Pop the champagne', { fx: 'gold bubbles burst', sound: 'pop' }),
    t([-3.6, 5.0, -1.05], 0.45, 'Turn the golden twist', { fx: 'stars rise', sound: 'fanfare' }),
  ],
};
