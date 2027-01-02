"""The film's clock, in seconds. Everything (shots, music, voices, sound) reads its times from here."""
FPS, LENGTH = 30, 132.
# when each narrated line begins (voices.py has the words; the ninth, "But he did not forget", comes before the seventh), and the Forsaken's word
SAID = [.8, 6.9, 13.0, 18.6, 22.5, 32.3, 49.5, 53.8, 39.2, 58.0, 79.8, 86.2, 90.7, 93.3, 97.6, 102.0, 108.5, 113.1, 117.1]
KNEEL = 122.9
# name, first second, last second
SHOTS = [
    ('01 the valley', 0, 6.6), ('02 the settlement', 6.6, 12.4), ('03 the dying crops', 12.4, 15.4), ('04 they knelt', 15.4, 18.2),
    ('05 torches', 18.2, 22.3), ('06 the great fire', 22.3, 25.6), ('07 five flowers', 25.6, 28.0), ('08 the effigy screams', 28.0, 32.0), ('09 the ground opens', 32.0, 38.6),
    ('12 the market', 38.6, 44.5), ('11 the bells', 44.5, 45.9), ('13 called home', 45.9, 49.3), ('10 the town grows', 49.3, 57.6),   # Danny's order, 31 December 2026
    ('14 the prosperous town', 57.6, 60.6), ('15 the cloaked figures', 60.6, 63.6), ('16 dusk', 63.6, 66.6), ('17 snow and decay', 66.6, 71.4), ('18 the beast flies in', 71.4, 74.4), ('19 the beast lands', 74.4, 77.0), ('20 the trees wake', 77.0, 79.8), ('21 people vanish', 79.8, 86.0), ('22 no one left', 86.0, 90.4), ('23 he is back', 90.4, 93.0),
    ('24 the stranger', 93.0, 97.4), ('25 fortune teller', 97.4, 98.6), ('26 river', 98.6, 99.6), ('27 antidote', 99.6, 100.5), ('28 picture', 100.5, 101.4), ('29 maze', 101.4, 102.3), ('30 the rose wakes', 102.3, 103.3), ('31 gold coin', 103.3, 104.1), ('32 the statue', 104.1, 104.9), ('33 beneath your feet', 104.9, 108.2),
    ('34 up from the square', 108.2, 113.0), ('35 the glass closes', 113.0, 120.0),
    ('36 kneel', 120.6, 126.2), ('37 title', 126.6, 132.0)]
