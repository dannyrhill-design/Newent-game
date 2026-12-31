<?php
/**
 * What index.php (the game asks and tells it) and admin.php (Danny's page) share: the settings there are, the puzzles there
 * are, and reading and writing totals.php and settings.php safely. Asked for by itself it says nothing.
 */
const SITES = ['thenewenthorror.uk', 'www.thenewenthorror.uk'];
const GUARD = "<?php http_response_code(404); exit; ?>\n"; // the first line of every file kept here, so that none can be read over the web
const TOTALS = __DIR__ . '/totals.php', SETTINGS = __DIR__ . '/settings.php', LOCK = __DIR__ . '/lock.php';
if (realpath($_SERVER['SCRIPT_FILENAME'] ?? '') === __FILE__) { http_response_code(404); exit; }

/** The ids are the game's own: PUZZLES in src/world/lobbies.js, and the food fight. */
const PUZZLES = ['market' => 'The curtain maze', 'library' => 'The river crossing', 'surgery' => 'The mislabelled antidote', 'club' => 'The fortune teller', 'church' => 'The broken picture', 'food' => 'The Food Fight'];
/** ENDINGS in src/world/wins.js. */
const ENDINGS = ['lake' => 'The lake', 'fair' => 'The Onion Fair', 'birds' => 'Birds of prey', 'full' => 'The globe shatters', 'journey' => 'The Train Journey'];
const BELOW = ['triumph' => 'The Triumph of the Forsaken', 'failure' => 'You have failed', 'left' => 'Left before the end'];

/** What can be changed: heading, name, its unit, the game's own value, the least, the most, and the step. The game holds the same limits. */
const RULES = [
    'mazeSeconds'    => ['Puzzles', 'Time to get through the curtain maze', 'seconds', 210, 30, 1800, 1],
    'pictureSeconds' => ['Puzzles', 'Time to mend the broken picture', 'seconds', 300, 30, 1800, 1],
    'riverTries'     => ['Puzzles', 'Attempts at the river crossing', 'attempts', 5, 1, 50, 1],
    'pillsTries'     => ['Puzzles', 'Attempts at the mislabelled antidote', 'attempts', 5, 1, 50, 1],
    'fortuneWrong'   => ['Puzzles', 'Wrong answers that lose to the fortune teller', 'answers', 3, 1, 20, 1],
    'coinOdds'       => ['Fruit machines', 'A gold coin comes up once in every', 'goes', 8, 1, 1000, 1],
    'redOdds'        => ['Fruit machines', 'The red clown token comes up once in every', 'goes', 100, 1, 10000, 1],
    'belowSeconds'   => ['Catacombs', 'Time allowed in the catacombs', 'seconds', 3600, 300, 14400, 1],
    'redOnion'       => ['Life', 'Life a red onion takes', 'points of 100', 10, 0, 100, 0.5],
    'raptor'         => ['Life', 'Life a bird of prey takes', 'points of 100', 5, 0, 100, 0.5],
    'scarecrow'      => ['Life', 'Life a scarecrow takes', 'points a second', 1, 0, 100, 0.1],
    'ebb'            => ['Life', 'Life that ebbs away by itself', 'points a minute', 1, 0, 100, 0.1],
    'greenOnion'     => ['Life', 'Life a green onion gives', 'points of 100', 10, 0, 100, 0.5],
];

/** One of our own sites? Others share this server. */
function ours(): bool { return in_array(strtolower(preg_replace('/:\d+$/', '', $_SERVER['HTTP_HOST'] ?? '')), SITES, true); }

/** Waits its turn. Held until the page is done. False if this folder can't be written in. */
function turn(bool $only_reading) { $l = @fopen(LOCK, 'c'); return $l && flock($l, $only_reading ? LOCK_SH : LOCK_EX) ? $l : false; }

/** What is in one of the files: null if there is none, false if it can't be made sense of (it is never quietly begun again). */
function kept(string $file): array|false|null { if (!is_file($file)) return null; $o = json_decode(substr((string) file_get_contents($file), strlen(GUARD)), true); return is_array($o) ? $o : false; }

/** Written beside the old file and then put in its place, so that a power cut can't leave half of one. */
function put(string $file, array $o): bool { $new = "$file.new.php"; return @file_put_contents($new, GUARD . json_encode($o)) !== false && rename($new, $file); }

/** Only the settings that there are, within their limits, and different from the game's own. */
function changed(array|false|null $o): array {
    $out = [];
    foreach (RULES as $id => [, , , $own, $least, $most, $step]) {
        $v = $o[$id] ?? null; if ((!is_int($v) && !is_float($v)) || !is_finite($v)) continue;
        $v = min($most, max($least, $v)); $v = is_int($step) ? (int) round($v) : round($v, 2);
        if ($v != $own) $out[$id] = $v;
    }
    return $out;
}

/**
 * Every cut scene that can be watched by itself, as the game lists them in play/scenes.json, each with what it is made of so far.
 * `$play` is the game's folder. Anything in the list that isn't a plain link into the game is left out. [] if there is no list.
 */
function scenes(string $play): array {
    $read = fn(string $f) => is_file("$play/$f") ? json_decode((string) file_get_contents("$play/$f"), true) : null;
    $films = ['./' => [], './catacombs.html' => is_array($below = $read('catacombs/films.json')) ? $below : []]; $out = [];
    foreach ($read('films/films.json')['films'] ?? [] as $k => $f) { $id = is_string($f) ? $f : (is_array($f) ? $f['name'] ?? $f['id'] ?? $k : $k); $films['./'][$id] = is_array($f) ? $f : []; } // there, a film is a name, or its name and more about it
    foreach (is_array($all = $read('scenes.json')) ? $all : [] as $s) {
        if (!is_array($s) || !is_string($s['name'] ?? null) || !is_string($s['page'] ?? null) || !preg_match('~^(\./|\./catacombs\.html)\?show=[a-z0-9-]+$~D', $s['page'], $m)) continue;
        $film = is_string($s['film'] ?? null) ? $films[$m[1]][$s['film']] ?? null : null; $text = fn(string $k) => is_string($s[$k] ?? null) ? $s[$k] : '';
        $out[$text('group') ?: 'Other'][] = ['name' => $s['name'], 'note' => $text('note'), 'page' => '/play/' . substr($s['page'], 2) . '&back=admin', 'is' => !is_array($film) ? 'Played by the game' : (empty($film['draft']) && empty($s['draft']) ? 'Finished film' : 'Draft film')];
    }
    return $out;
}
