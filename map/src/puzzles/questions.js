/**
 * Madame Vesper's questions: 200 of them, five answers each, the right one always written first (the game shuffles them).
 * They are grouped by the page every answer in the group was checked against. Nothing here should go out of date:
 * no records, prices, populations or people in office.
 */
const W = 'https://en.wikipedia.org/wiki/';
export const BANK = [
  { from: `${W}List_of_national_capitals`, ask: [
    ['What is the capital of Australia?', 'Canberra', 'Sydney', 'Melbourne', 'Perth', 'Brisbane'],
    ['What is the capital of Canada?', 'Ottawa', 'Toronto', 'Vancouver', 'Montreal', 'Calgary'],
    ['What is the capital of Turkey?', 'Ankara', 'Istanbul', 'Izmir', 'Antalya', 'Bursa'],
    ['What is the capital of Brazil?', 'Brasília', 'Rio de Janeiro', 'São Paulo', 'Salvador', 'Recife'],
    ['What is the capital of New Zealand?', 'Wellington', 'Auckland', 'Christchurch', 'Dunedin', 'Hamilton'],
    ['What is the capital of Morocco?', 'Rabat', 'Casablanca', 'Marrakesh', 'Fez', 'Tangier'],
    ['What is the capital of Vietnam?', 'Hanoi', 'Ho Chi Minh City', 'Da Nang', 'Hue', 'Haiphong'],
    ['What is the capital of Pakistan?', 'Islamabad', 'Karachi', 'Lahore', 'Peshawar', 'Quetta'],
    ['Reykjavik is the capital of which country?', 'Iceland', 'Finland', 'Norway', 'Estonia', 'Greenland'],
    ['Nairobi is the capital of which country?', 'Kenya', 'Uganda', 'Tanzania', 'Ethiopia', 'Ghana'],
    ['Lima is the capital of which country?', 'Peru', 'Chile', 'Ecuador', 'Bolivia', 'Colombia'],
    ['Ulaanbaatar is the capital of which country?', 'Mongolia', 'Nepal', 'Bhutan', 'Kazakhstan', 'Uzbekistan'],
  ] },
  { from: `${W}List_of_chemical_elements`, ask: [
    ['Which element has the symbol Au?', 'Gold', 'Silver', 'Aluminium', 'Argon', 'Arsenic'],
    ['Which element has the symbol Fe?', 'Iron', 'Fluorine', 'Lead', 'Francium', 'Tin'],
    ['Which element has the symbol Pb?', 'Lead', 'Phosphorus', 'Platinum', 'Plutonium', 'Tin'],
    ['Which element has the symbol Na?', 'Sodium', 'Nitrogen', 'Nickel', 'Neon', 'Zinc'],
    ['Which element has the symbol K?', 'Potassium', 'Krypton', 'Calcium', 'Cobalt', 'Copper'],
    ['Which element has the symbol Ag?', 'Silver', 'Gold', 'Argon', 'Mercury', 'Magnesium'],
    ['Which element has the symbol W?', 'Tungsten', 'Titanium', 'Zinc', 'Tin', 'Uranium'],
    ['Which element has the symbol Hg?', 'Mercury', 'Hydrogen', 'Helium', 'Magnesium', 'Silver'],
    ['Which element is number 1 in the periodic table?', 'Hydrogen', 'Helium', 'Oxygen', 'Carbon', 'Lithium'],
    ['Which element is number 6 in the periodic table?', 'Carbon', 'Oxygen', 'Nitrogen', 'Sulphur', 'Iron'],
  ] },
  { from: `${W}Solar_System`, ask: [
    ['Which is the largest planet in the Solar System?', 'Jupiter', 'Saturn', 'Neptune', 'Uranus', 'Earth'],
    ['Which planet is closest to the Sun?', 'Mercury', 'Venus', 'Mars', 'Earth', 'Jupiter'],
    ['Which is the smallest planet in the Solar System?', 'Mercury', 'Mars', 'Venus', 'Earth', 'Neptune'],
    ['Which planet is farthest from the Sun?', 'Neptune', 'Uranus', 'Saturn', 'Jupiter', 'Mars'],
    ['Titan is a moon of which planet?', 'Saturn', 'Jupiter', 'Uranus', 'Mars', 'Neptune'],
    ['Phobos and Deimos are the moons of which planet?', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'],
    ['Triton is the largest moon of which planet?', 'Neptune', 'Saturn', 'Jupiter', 'Uranus', 'Mars'],
    ['Between which two planets is the main asteroid belt?', 'Mars and Jupiter', 'Earth and Mars', 'Jupiter and Saturn', 'Venus and Earth', 'Saturn and Uranus'],
    ['Which planet is tipped over on its side as it goes round the Sun?', 'Uranus', 'Neptune', 'Mars', 'Venus', 'Jupiter'],
  ] },
  { from: `${W}Wives_of_Henry_VIII`, ask: [
    ['Who was the first wife of Henry VIII?', 'Catherine of Aragon', 'Anne Boleyn', 'Jane Seymour', 'Anne of Cleves', 'Catherine Howard'],
    ['Which wife of Henry VIII was the mother of Elizabeth I?', 'Anne Boleyn', 'Jane Seymour', 'Catherine of Aragon', 'Catherine Parr', 'Anne of Cleves'],
    ['Which wife of Henry VIII was the mother of Edward VI?', 'Jane Seymour', 'Anne Boleyn', 'Catherine Howard', 'Anne of Cleves', 'Catherine Parr'],
    ['Who was the sixth and last wife of Henry VIII?', 'Catherine Parr', 'Catherine Howard', 'Anne of Cleves', 'Jane Seymour', 'Catherine of Aragon'],
  ] },
  { from: `${W}Seven_Wonders_of_the_Ancient_World`, ask: [
    ['Which of the Seven Wonders of the Ancient World is still standing?', 'The Great Pyramid of Giza', 'The Colossus of Rhodes', 'The Hanging Gardens', 'The Temple of Artemis', 'The Lighthouse of Alexandria'],
    ['The Colossus was a giant statue in which place?', 'Rhodes', 'Athens', 'Crete', 'Sparta', 'Troy'],
    ['In which city was the most famous lighthouse of the ancient world?', 'Alexandria', 'Rome', 'Carthage', 'Athens', 'Babylon'],
    ['A giant statue of which god was a Wonder of the Ancient World?', 'Zeus', 'Poseidon', 'Apollo', 'Ares', 'Hermes'],
  ] },
  { from: `${W}Twelve_Olympians`, ask: [
    ['Who was the Greek god of the sea?', 'Poseidon', 'Zeus', 'Hermes', 'Apollo', 'Ares'],
    ['Who was the Greek god of war?', 'Ares', 'Hermes', 'Apollo', 'Poseidon', 'Dionysus'],
    ['Who was the messenger of the Greek gods?', 'Hermes', 'Apollo', 'Hephaestus', 'Ares', 'Dionysus'],
    ['Who was the Greek goddess of wisdom?', 'Athena', 'Aphrodite', 'Hera', 'Demeter', 'Artemis'],
    ['Who was the Greek god of wine?', 'Dionysus', 'Apollo', 'Hermes', 'Zeus', 'Hephaestus'],
    ['Who was the Greek goddess of the hunt?', 'Artemis', 'Athena', 'Hera', 'Aphrodite', 'Hestia'],
    ['Which Greek god was the blacksmith of the gods?', 'Hephaestus', 'Ares', 'Hermes', 'Poseidon', 'Apollo'],
    ['What did the Romans call Aphrodite?', 'Venus', 'Juno', 'Diana', 'Minerva', 'Ceres'],
    ['What did the Romans call Zeus?', 'Jupiter', 'Mars', 'Neptune', 'Vulcan', 'Mercury'],
  ] },
  { from: `${W}Human_skeleton`, ask: [
    ['About how many bones are in an adult human skeleton?', '206', '106', '156', '306', '356'],
  ] },
  { from: `${W}List_of_Shakespearean_characters_(A–K)`, ask: [
    ['Which Shakespeare play has a king with a daughter called Cordelia?', 'King Lear', 'Macbeth', 'Hamlet', 'The Tempest', 'Othello'],
    ['Beatrice and Benedick argue their way into love in which Shakespeare play?', 'Much Ado About Nothing', 'Twelfth Night', 'As You Like It', 'The Comedy of Errors', 'Romeo and Juliet'],
    ['The ghost of Banquo appears in which Shakespeare play?', 'Macbeth', 'Hamlet', 'Richard III', 'Julius Caesar', 'The Tempest'],
    ['Bottom, who is given a donkey\'s head, is in which Shakespeare play?', 'A Midsummer Night\'s Dream', 'Twelfth Night', 'The Tempest', 'As You Like It', 'The Winter\'s Tale'],
  ] },
  { from: `${W}List_of_Shakespearean_characters_(L–Z)`, ask: [
    ['Prospero is a magician in which Shakespeare play?', 'The Tempest', 'Hamlet', 'Macbeth', 'Twelfth Night', 'King Lear'],
    ['Ophelia is a character in which Shakespeare play?', 'Hamlet', 'Othello', 'Macbeth', 'King Lear', 'Romeo and Juliet'],
    ['Which Shakespeare play has the steward Malvolio, tricked by a letter?', 'Twelfth Night', 'The Tempest', 'Hamlet', 'Macbeth', 'Henry V'],
  ] },
  { from: `${W}Glossary_of_music_terminology`, ask: [
    ['In music, what does "allegro" tell a player to do?', 'Play fast', 'Play slowly', 'Play softly', 'Play loudly', 'Stop'],
    ['In music, what does "forte" mean?', 'Loud', 'Quiet', 'Fast', 'Slow', 'Smooth'],
    ['In music, what does "adagio" mean?', 'Slowly', 'Quickly', 'Loudly', 'Quietly', 'Sharply'],
    ['In music, what happens in a "crescendo"?', 'It gets louder', 'It gets quieter', 'It gets faster', 'It gets slower', 'It stops'],
    ['A violinist who plays "pizzicato" does what to the strings?', 'Plucks them', 'Taps them', 'Loosens them', 'Bows them hard', 'Leaves them alone'],
    ['What does it mean to sing "a cappella"?', 'Without instruments', 'Very high', 'In a church choir', 'Without words', 'As a duet'],
    ['In music, what does "piano" mean as an instruction?', 'Softly', 'Loudly', 'Quickly', 'Sadly', 'Again'],
  ] },
  { from: `${W}International_System_of_Units`, ask: [
    ['What is measured in newtons?', 'Force', 'Energy', 'Power', 'Pressure', 'Speed'],
    ['What is measured in watts?', 'Power', 'Force', 'Voltage', 'Weight', 'Pressure'],
    ['What is measured in pascals?', 'Pressure', 'Power', 'Brightness', 'Temperature', 'Force'],
    ['What is measured in hertz?', 'Frequency', 'Loudness', 'Length', 'Mass', 'Energy'],
    ['What is measured in ohms?', 'Electrical resistance', 'Electric current', 'Voltage', 'Magnetism', 'Power'],
    ['What is measured in amperes?', 'Electric current', 'Voltage', 'Electrical resistance', 'Power', 'Frequency'],
    ['What is measured in joules?', 'Energy', 'Force', 'Pressure', 'Power', 'Time'],
    ['Which of these is a unit of temperature?', 'Kelvin', 'Candela', 'Mole', 'Tesla', 'Farad'],
  ] },
  { from: `${W}Roman_numerals`, ask: [
    ['What number is the Roman numeral L?', '50', '5', '10', '100', '500'],
    ['What number is the Roman numeral D?', '500', '50', '100', '1,000', '5'],
    ['What number is the Roman numeral M?', '1,000', '100', '500', '50', '10'],
    ['How is 9 usually written in Roman numerals?', 'IX', 'XI', 'VIV', 'IIX', 'NI'],
  ] },
  { from: `${W}List_of_phobias`, ask: [
    ['What is arachnophobia the fear of?', 'Spiders', 'Snakes', 'Heights', 'The dark', 'Birds'],
    ['What is acrophobia the fear of?', 'Heights', 'Spiders', 'Acrobats', 'Open water', 'Crowds'],
    ['What is ornithophobia the fear of?', 'Birds', 'Horses', 'Ornaments', 'Oranges', 'Insects'],
    ['What is claustrophobia the fear of?', 'Small, closed spaces', 'Father Christmas', 'Clouds', 'Clowns', 'Cats'],
    ['What is triskaidekaphobia the fear of?', 'The number 13', 'Triangles', 'Thursdays', 'Tricycles', 'Tridents'],
    ['What is coulrophobia the fear of?', 'Clowns', 'Colours', 'Cold', 'Coal', 'Scarecrows'],
  ] },
  { from: `${W}List_of_circulating_currencies`, ask: [
    ['What is the currency of Japan?', 'Yen', 'Won', 'Yuan', 'Dong', 'Baht'],
    ['What is the currency of India?', 'Rupee', 'Rial', 'Taka', 'Baht', 'Ringgit'],
    ['What is the currency of Poland?', 'Złoty', 'Euro', 'Koruna', 'Forint', 'Leu'],
    ['What is the currency of South Africa?', 'Rand', 'Shilling', 'Naira', 'Pula', 'Dinar'],
    ['What is the currency of Thailand?', 'Baht', 'Dong', 'Kip', 'Rupiah', 'Peso'],
    ['What is the currency of Switzerland?', 'Franc', 'Euro', 'Mark', 'Krone', 'Guilder'],
    ['What is the currency of Mexico?', 'Peso', 'Real', 'Dollar', 'Sol', 'Bolívar'],
    ['What is the currency of South Korea?', 'Won', 'Yen', 'Yuan', 'Baht', 'Ringgit'],
  ] },
  { from: `${W}List_of_animal_names`, ask: [
    ['What is a young swan called?', 'Cygnet', 'Gosling', 'Squab', 'Eyas', 'Poult'],
    ['What is a young hare called?', 'Leveret', 'Kit', 'Fawn', 'Pup', 'Joey'],
    ['What is a female fox called?', 'Vixen', 'Sow', 'Jill', 'Doe', 'Bitch'],
    ['What is a male swan called?', 'Cob', 'Drake', 'Gander', 'Stag', 'Pen'],
    ['What is a group of lions called?', 'A pride', 'A pack', 'A herd', 'A murder', 'A gaggle'],
    ['Which birds gather in a "murder"?', 'Crows', 'Owls', 'Geese', 'Swans', 'Larks'],
    ['What is a young kangaroo called?', 'Joey', 'Cub', 'Kid', 'Calf', 'Leveret'],
    ['What is a female sheep called?', 'Ewe', 'Ram', 'Nanny', 'Mare', 'Heifer'],
  ] },
  { from: `${W}Wedding_anniversary`, ask: [
    ['Which wedding anniversary is 25 years?', 'Silver', 'Gold', 'Ruby', 'Pearl', 'China'],
    ['Which wedding anniversary is 50 years?', 'Gold', 'Silver', 'Diamond', 'Ruby', 'Sapphire'],
    ['Which wedding anniversary is 40 years?', 'Ruby', 'Pearl', 'Emerald', 'Gold', 'Coral'],
    ['Which wedding anniversary is 60 years?', 'Diamond', 'Gold', 'Platinum', 'Emerald', 'Pearl'],
  ] },
  { from: `${W}Birthstone`, ask: [
    ['Which is the birthstone for January?', 'Garnet', 'Diamond', 'Emerald', 'Opal', 'Topaz'],
    ['Which is the birthstone for February?', 'Amethyst', 'Ruby', 'Sapphire', 'Garnet', 'Pearl'],
    ['Which is the birthstone for May?', 'Emerald', 'Amethyst', 'Diamond', 'Topaz', 'Garnet'],
    ['Which is the birthstone for September?', 'Sapphire', 'Emerald', 'Ruby', 'Opal', 'Amethyst'],
  ] },
  { from: `${W}Rules_of_chess`, ask: [
    ['How many squares are there on a chessboard?', '64', '36', '48', '81', '100'],
    ['How many pawns does each player start a game of chess with?', '8', '6', '10', '12', '16'],
    ['Which chess piece can only move diagonally?', 'The bishop', 'The rook', 'The knight', 'The king', 'The queen'],
    ['Which chess piece can jump over the others?', 'The knight', 'The queen', 'The rook', 'The bishop', 'The king'],
    ['Which two chess pieces move together in castling?', 'King and rook', 'King and queen', 'Queen and rook', 'Bishop and knight', 'King and bishop'],
  ] },
  { from: `${W}Timeline_of_historic_inventions`, ask: [
    ['Who made the first successful smallpox vaccine?', 'Edward Jenner', 'Alexander Fleming', 'Louis Pasteur', 'Joseph Lister', 'Robert Koch'],
  ] },
  { from: `${W}Apollo_11`, ask: [
    ['Who was the first person to walk on the Moon?', 'Neil Armstrong', 'Buzz Aldrin', 'Michael Collins', 'Yuri Gagarin', 'John Glenn'],
    ['In which year did people first land on the Moon?', '1969', '1959', '1965', '1972', '1975'],
    ['Which Apollo 11 astronaut stayed in orbit while the others landed on the Moon?', 'Michael Collins', 'Buzz Aldrin', 'Neil Armstrong', 'Jim Lovell', 'Alan Shepard'],
    ['What was the name of the Apollo 11 lunar lander?', 'Eagle', 'Falcon', 'Columbia', 'Discovery', 'Beagle'],
  ] },
  { from: `${W}Geography_of_the_United_Kingdom`, ask: [
    ['Which is the longest river in the United Kingdom?', 'Severn', 'Thames', 'Trent', 'Tay', 'Mersey'],
    ['Which is the highest mountain in the United Kingdom?', 'Ben Nevis', 'Snowdon', 'Scafell Pike', 'Slieve Donard', 'Helvellyn'],
    ['Which is the highest mountain in England?', 'Scafell Pike', 'Ben Nevis', 'Helvellyn', 'Snowdon', 'Kinder Scout'],
    ['Which is the largest lake in the United Kingdom by area?', 'Lough Neagh', 'Loch Ness', 'Windermere', 'Loch Lomond', 'Bala Lake'],
  ] },
  { from: `${W}List_of_best-selling_books`, ask: [
    ['Who wrote "The Hobbit"?', 'J. R. R. Tolkien', 'C. S. Lewis', 'Terry Pratchett', 'Lewis Carroll', 'Philip Pullman'],
    ['Who wrote "And Then There Were None"?', 'Agatha Christie', 'Arthur Conan Doyle', 'Dorothy L. Sayers', 'Ian Fleming', 'Daphne du Maurier'],
    ['Who wrote "The Tale of Peter Rabbit"?', 'Beatrix Potter', 'Enid Blyton', 'A. A. Milne', 'Kenneth Grahame', 'Anna Sewell'],
    ['Who wrote "Black Beauty"?', 'Anna Sewell', 'Beatrix Potter', 'Jane Austen', 'Emily Brontë', 'Mary Shelley'],
    ['Who wrote "Watership Down"?', 'Richard Adams', 'George Orwell', 'Kenneth Grahame', 'Roald Dahl', 'Michael Morpurgo'],
    ['Who wrote "The Very Hungry Caterpillar"?', 'Eric Carle', 'Dr. Seuss', 'Raymond Briggs', 'Quentin Blake', 'Roger Hargreaves'],
    ['Who wrote "Charlotte\'s Web"?', 'E. B. White', 'E. Nesbit', 'Roald Dahl', 'Dr. Seuss', 'Astrid Lindgren'],
  ] },
  { from: `${W}List_of_Dickensian_characters`, ask: [
    ['In which Dickens story is Ebenezer Scrooge visited by ghosts?', 'A Christmas Carol', 'Oliver Twist', 'Bleak House', 'Hard Times', 'Little Dorrit'],
    ['Miss Havisham is a character in which Dickens novel?', 'Great Expectations', 'David Copperfield', 'Bleak House', 'Little Dorrit', 'Nicholas Nickleby'],
    ['Fagin and his gang of thieves are in which Dickens novel?', 'Oliver Twist', 'Hard Times', 'Great Expectations', 'A Tale of Two Cities', 'Barnaby Rudge'],
    ['The creepy clerk Uriah Heep is in which Dickens novel?', 'David Copperfield', 'Oliver Twist', 'Bleak House', 'The Pickwick Papers', 'Great Expectations'],
    ['Who was Scrooge\'s dead business partner?', 'Jacob Marley', 'Bob Cratchit', 'Bill Sikes', 'Joe Gargery', 'Mr Micawber'],
  ] },
  { from: `${W}New_7_Wonders_of_the_World`, ask: [
    ['In which country is Machu Picchu?', 'Peru', 'Mexico', 'Bolivia', 'Chile', 'Guatemala'],
    ['In which country is the ancient city of Petra?', 'Jordan', 'Egypt', 'Syria', 'Turkey', 'Greece'],
    ['In which Indian city is the Taj Mahal?', 'Agra', 'Delhi', 'Mumbai', 'Jaipur', 'Kolkata'],
    ['In which country is Chichen Itza?', 'Mexico', 'Peru', 'Brazil', 'Cuba', 'Colombia'],
    ['Which city has the statue of Christ the Redeemer above it?', 'Rio de Janeiro', 'Lisbon', 'Buenos Aires', 'Madrid', 'São Paulo'],
    ['In which city is the Colosseum?', 'Rome', 'Athens', 'Naples', 'Florence', 'Istanbul'],
    ['In which country is Angkor Wat?', 'Cambodia', 'Thailand', 'Vietnam', 'Myanmar', 'Laos'],
    ['In which country is the Alhambra?', 'Spain', 'Morocco', 'Portugal', 'Italy', 'Turkey'],
    ['The giant stone figures called moai are on which island?', 'Easter Island', 'Tasmania', 'Madagascar', 'Crete', 'Iceland'],
  ] },
  { from: `${W}Polygon`, ask: [
    ['How many sides does a heptagon have?', '7', '5', '6', '8', '9'],
    ['How many sides does an octagon have?', '8', '6', '7', '9', '10'],
    ['How many sides does a dodecagon have?', '12', '10', '11', '20', '22'],
    ['Which shape has nine sides?', 'Nonagon', 'Hexagon', 'Octagon', 'Decagon', 'Pentagon'],
  ] },
  { from: `${W}The_Starry_Night`, ask: [
    ['Who painted "The Starry Night"?', 'Vincent van Gogh', 'Claude Monet', 'Pablo Picasso', 'Edvard Munch', 'Salvador Dalí'],
  ] },
  { from: `${W}The_Scream`, ask: [
    ['Who made the picture known as "The Scream"?', 'Edvard Munch', 'Vincent van Gogh', 'Francisco Goya', 'Gustav Klimt', 'Paul Klee'],
  ] },
  { from: `${W}Girl_with_a_Pearl_Earring`, ask: [
    ['Who painted "Girl with a Pearl Earring"?', 'Johannes Vermeer', 'Rembrandt', 'Jan van Eyck', 'Peter Paul Rubens', 'Titian'],
  ] },
  { from: `${W}Guernica_(Picasso)`, ask: [
    ['Who painted "Guernica"?', 'Pablo Picasso', 'Salvador Dalí', 'Joan Miró', 'Henri Matisse', 'Francisco Goya'],
  ] },
  { from: `${W}Mona_Lisa`, ask: [
    ['Who painted the "Mona Lisa"?', 'Leonardo da Vinci', 'Michelangelo', 'Raphael', 'Sandro Botticelli', 'Caravaggio'],
    ['In which museum does the "Mona Lisa" hang?', 'The Louvre', 'The Prado', 'The Uffizi', 'The British Museum', 'The National Gallery'],
  ] },
  { from: `${W}List_of_Greek_mythological_creatures`, ask: [
    ['How many eyes does a Cyclops have?', 'One', 'None', 'Three', 'Four', 'A hundred'],
    ['What was the Minotaur?', 'Half man, half bull', 'Half man, half horse', 'Half man, half goat', 'Half lion, half eagle', 'Half woman, half bird'],
    ['What did Medusa have for hair?', 'Snakes', 'Seaweed', 'Feathers', 'Flames', 'Thorns'],
    ['What kind of creature was Pegasus?', 'A winged horse', 'A giant snake', 'A three-headed dog', 'A one-eyed giant', 'A talking owl'],
    ['Which three-headed dog guarded the Greek underworld?', 'Cerberus', 'Argos', 'Fenrir', 'Chimera', 'Hydra'],
    ['A centaur is part human and part which animal?', 'Horse', 'Bull', 'Lion', 'Fish', 'Goat'],
  ] },
  { from: `${W}Mohs_scale`, ask: [
    ['Which mineral is number 10, the hardest, on the Mohs scale?', 'Diamond', 'Quartz', 'Topaz', 'Talc', 'Gypsum'],
    ['Which mineral is number 1, the softest, on the Mohs scale?', 'Talc', 'Gypsum', 'Quartz', 'Calcite', 'Diamond'],
  ] },
  { from: `${W}Beaufort_scale`, ask: [
    ['What does the Beaufort scale measure?', 'Wind', 'Earthquakes', 'Rainfall', 'Temperature', 'Tides'],
    ['On the Beaufort scale, what is force 12?', 'Hurricane force', 'Calm', 'Light breeze', 'Gale', 'Fresh breeze'],
  ] },
  { from: `${W}List_of_dips`, ask: [
    ['What is the main ingredient of guacamole?', 'Avocado', 'Chickpeas', 'Aubergine', 'Cucumber', 'Peas'],
    ['What is hummus made from?', 'Chickpeas', 'Avocado', 'Aubergine', 'Lentils', 'Walnuts'],
  ] },
  { from: `${W}Rules_of_snooker`, ask: [
    ['In snooker, how many points is the black ball worth?', '7', '5', '6', '8', '10'],
    ['In snooker, how many red balls are there at the start of a frame?', '15', '10', '12', '16', '21'],
    ['In snooker, which ball is worth 2 points?', 'Yellow', 'Green', 'Brown', 'Blue', 'Pink'],
  ] },
  { from: `${W}Par_(score)`, ask: [
    ['In golf, what is one stroke under par called?', 'A birdie', 'A bogey', 'An eagle', 'A mulligan', 'An albatross'],
    ['In golf, what is one stroke over par called?', 'A bogey', 'A birdie', 'An eagle', 'A bunker', 'A caddie'],
  ] },
  { from: `${W}Tennis_scoring_system`, ask: [
    ['In tennis, what word is used for a score of zero?', 'Love', 'Nil', 'Duck', 'Blank', 'Deuce'],
    ['In tennis, what is a score of 40-40 called?', 'Deuce', 'Love', 'Advantage', 'Let', 'Break'],
  ] },
  { from: `${W}Timeline_of_English_history`, ask: [
    ['In which year was the Battle of Hastings?', '1066', '966', '1166', '1215', '1314'],
    ['In which year did the Great Fire of London start?', '1666', '1566', '1605', '1688', '1766'],
    ['In which year was the Gunpowder Plot?', '1605', '1505', '1588', '1642', '1705'],
    ['In which year was Magna Carta sealed?', '1215', '1066', '1315', '1415', '1485'],
    ['In which year did the Spanish Armada sail against England?', '1588', '1488', '1538', '1605', '1688'],
  ] },
  { from: `${W}Zodiac`, ask: [
    ['Which sign of the zodiac is the fish?', 'Pisces', 'Aquarius', 'Cancer', 'Libra', 'Aries'],
    ['Which sign of the zodiac is the scales?', 'Libra', 'Gemini', 'Virgo', 'Taurus', 'Leo'],
    ['Which sign of the zodiac is the bull?', 'Taurus', 'Aries', 'Capricorn', 'Leo', 'Scorpio'],
    ['Which sign of the zodiac is the crab?', 'Cancer', 'Scorpio', 'Pisces', 'Capricorn', 'Virgo'],
    ['Which sign of the zodiac is the twins?', 'Gemini', 'Libra', 'Virgo', 'Aquarius', 'Sagittarius'],
  ] },
  { from: `${W}Spider`, ask: [
    ['How many legs does a spider have?', '8', '4', '6', '10', '12'],
  ] },
  { from: `${W}Insect`, ask: [
    ['How many legs does an adult insect have?', '6', '4', '8', '10', '12'],
  ] },
  { from: `${W}Frankenstein`, ask: [
    ['Who wrote "Frankenstein"?', 'Mary Shelley', 'Bram Stoker', 'Edgar Allan Poe', 'Emily Brontë', 'H. G. Wells'],
  ] },
  { from: `${W}Dracula`, ask: [
    ['Who wrote "Dracula"?', 'Bram Stoker', 'Mary Shelley', 'Robert Louis Stevenson', 'Oscar Wilde', 'M. R. James'],
  ] },
  { from: `${W}On_the_Origin_of_Species`, ask: [
    ['Who wrote "On the Origin of Species"?', 'Charles Darwin', 'Isaac Newton', 'Gregor Mendel', 'Thomas Huxley', 'David Attenborough'],
  ] },
  { from: `${W}Netball`, ask: [
    ['How many players from each team are on court in netball?', '7', '5', '6', '9', '11'],
  ] },
  { from: `${W}Cricket`, ask: [
    ['How many players are there in a cricket team?', '11', '9', '10', '13', '15'],
  ] },
  { from: `${W}Rainbow`, ask: [
    ['Which colour is on the outer edge of an ordinary single rainbow?', 'Red', 'Violet', 'Blue', 'Green', 'Yellow'],
  ] },
  { from: `${W}Venus`, ask: [
    ['Which is the hottest planet in the Solar System?', 'Venus', 'Mercury', 'Mars', 'Jupiter', 'Saturn'],
  ] },
  { from: `${W}Hanging_Gardens_of_Babylon`, ask: [
    ['The Hanging Gardens were said to be in which city?', 'Babylon', 'Memphis', 'Thebes', 'Jerusalem', 'Rome'],
  ] },
  { from: `${W}Femur`, ask: [
    ['Which is the longest bone in the human body?', 'The femur', 'The humerus', 'The tibia', 'The fibula', 'The radius'],
  ] },
  { from: `${W}Stapes`, ask: [
    ['The stapes, one of the smallest bones in the body, is where?', 'In the ear', 'In the nose', 'In the hand', 'In the foot', 'In the neck'],
  ] },
  { from: `${W}Patella`, ask: [
    ['What is the common name for the patella?', 'Kneecap', 'Collarbone', 'Shoulder blade', 'Shin bone', 'Jawbone'],
  ] },
  { from: `${W}Clavicle`, ask: [
    ['What is the common name for the clavicle?', 'Collarbone', 'Breastbone', 'Kneecap', 'Thigh bone', 'Tailbone'],
  ] },
  { from: `${W}Scapula`, ask: [
    ['What is the common name for the scapula?', 'Shoulder blade', 'Collarbone', 'Heel bone', 'Cheekbone', 'Shin bone'],
  ] },
  { from: `${W}The_Lion,_the_Witch_and_the_Wardrobe`, ask: [
    ['Who wrote "The Lion, the Witch and the Wardrobe"?', 'C. S. Lewis', 'J. R. R. Tolkien', 'Enid Blyton', 'Roald Dahl', 'E. Nesbit'],
  ] },
  { from: `${W}Othello`, ask: [
    ['Iago is the villain of which Shakespeare play?', 'Othello', 'Hamlet', 'Macbeth', 'King Lear', 'Julius Caesar'],
  ] },
  { from: `${W}Shylock`, ask: [
    ['Shylock is a moneylender in which Shakespeare play?', 'The Merchant of Venice', 'Othello', 'Romeo and Juliet', 'Measure for Measure', 'Julius Caesar'],
  ] },
  { from: `${W}Alfred_Nobel`, ask: [
    ['Who invented dynamite?', 'Alfred Nobel', 'Isaac Newton', 'James Watt', 'Guy Fawkes', 'Louis Pasteur'],
  ] },
  { from: `${W}World_Wide_Web`, ask: [
    ['Who invented the World Wide Web?', 'Tim Berners-Lee', 'Bill Gates', 'Steve Jobs', 'Alan Turing', 'Charles Babbage'],
  ] },
  { from: `${W}Wright_brothers`, ask: [
    ['Which brothers made the first powered aeroplane flight, in 1903?', 'The Wright brothers', 'The Montgolfier brothers', 'The Lumière brothers', 'The Grimm brothers', 'The Marx brothers'],
  ] },
];
/** Every question as { ask, right, wrong: [4], from }. */
export const QUESTIONS = BANK.flatMap(({ from, ask }) => ask.map(([q, right, ...wrong]) => ({ ask: q, right, wrong, from })));
