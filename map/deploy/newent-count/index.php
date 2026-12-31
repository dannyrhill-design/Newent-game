<?php
/**
 * How the games of The Newent Horror go, for everyone together. The About page shows the totals; admin.php shows the rest.
 *
 *   GET                              the four totals, and `settings`: the rules changed in admin.php, {} if none are
 *   POST what=games | entered        one more, and a ticket for that game
 *   POST what=endings | completed    one more, in exchange for the ticket; `endings` may say which with id=
 *   POST what=tried, ticket, id, how=won|lost|quit, seconds, go       one go at a puzzle; `go` is which one it was in that game
 *   POST what=below, ticket, how=triumph|failure|left, seconds        time spent in the catacombs since it was last told
 *
 * `tried` takes the ticket of `games` and `below` that of `entered`, and neither uses it up.
 *
 * Nothing about the players is kept: no addresses, names, cookies or times of visits. So that the totals are hard to push up,
 * an end can only be counted for a beginning counted some minutes before, once each, and there is a most for any hour and for any game.
 *
 * It lives beside WordPress in a folder of its own, /newent-count/, which the web server must be able to write in.
 * It is not under /play/, where Cloudflare keeps copies and updates replace everything. The totals are in totals.php here,
 * and the settings in settings.php. To start again from nothing, delete totals.php.
 */
require __DIR__ . '/store.php';
const BEGINS = ['games', 'entered'];
const ENDS = ['endings' => ['games', 120], 'completed' => ['entered', 300]]; // which ticket each takes, and the fewest seconds since it was given
const TELLS = ['tried' => ['games', 7200], 'below' => ['entered', 14400]];    // which ticket each shows, and the most seconds it can tell of
const MOST = 300;                // of each beginning, in an hour
const MANY = 6000;               // of `tried` and of `below`, in an hour
const EACH = 200;                // of those, for one game
const KEEP = 90 * 86400;         // a ticket can be used for this long

function answer(int $code, array $body): never {
    http_response_code($code);
    header('Content-Type: application/json');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    exit(json_encode($body));
}
function keep(array $all): void { if (!put(TOTALS, $all)) answer(503, ['error' => 'cannot write here']); }

if (!ours()) answer(404, ['error' => 'not here']); // other sites share this server
$method = $_SERVER['REQUEST_METHOD'];
if ($method !== 'GET' && $method !== 'POST') answer(405, ['error' => 'GET or POST']);

['what' => $what, 'ticket' => $ticket, 'id' => $id, 'how' => $how, 'seconds' => $seconds, 'go' => $go] = $_POST + ['what' => '', 'ticket' => '', 'id' => '', 'how' => '', 'seconds' => '', 'go' => ''];
if ($method === 'POST') {
    if (!in_array(parse_url($_SERVER['HTTP_ORIGIN'] ?? '', PHP_URL_HOST), SITES, true)) answer(403, ['error' => 'only from the game']);
    foreach ([$what, $ticket, $id, $how, $seconds, $go] as $s) if (!is_string($s)) answer(400, ['error' => 'what?']);
    $number = fn(string $s, int $least, int $most) => preg_match('/^\d{1,6}$/', $s) && $s >= $least ? min($most, (int) $s) : null;
    $known = match ($what) {
        'games', 'entered', 'completed' => true,
        'endings' => $id === '' || isset(ENDINGS[$id]), // the game told only that there was one until version 2
        'tried' => isset(PUZZLES[$id]) && in_array($how, ['won', 'lost', 'quit'], true) && ($seconds = $number($seconds, 0, TELLS['tried'][1])) !== null && ($go = $number($go, 1, 1000)) !== null,
        'below' => isset(BELOW[$how]) && ($seconds = $number($seconds, 0, TELLS['below'][1])) !== null,
        default => false,
    };
    if (!$known) answer(400, ['error' => 'what?']);
}

$lock = turn($method === 'GET' && is_file(TOTALS));
if (!$lock) answer(503, ['error' => 'cannot write here']);
$all = kept(TOTALS);
if ($all === null) {
    $all = ['totals' => ['games' => 0, 'endings' => 0, 'entered' => 0, 'completed' => 0], 'since' => gmdate('Y-m-d'), 'secret' => bin2hex(random_bytes(32)), 'hour' => 0, 'begun' => [], 'used' => []];
    keep($all);
}
if (!$all || !isset($all['totals'], $all['secret'])) answer(503, ['error' => 'the totals cannot be read']); // never begun again by itself

if ($method === 'GET') answer(200, $all['totals'] + ['since' => $all['since'], 'settings' => (object) changed(kept(SETTINGS))]);

$now = time();
$sign = fn(string $s) => substr(hash_hmac('sha256', $s, $all['secret']), 0, 32);
/** Which game a ticket is, if it is a real one of the right kind and neither too young nor too old. */
$shown = function (string $of, int $least) use ($ticket, $now, $sign): array {
    if (!preg_match('/^([a-z]+)\.(\d{1,12})\.([0-9a-f]{16})\.([0-9a-f]{32})$/', $ticket, $t) || !hash_equals($sign("$t[1].$t[2].$t[3]"), $t[4]) || $t[1] !== $of) answer(403, ['error' => 'no ticket']);
    if ($now - $t[2] < $least || $now - $t[2] > KEEP) answer(403, ['error' => 'too soon or too late']);
    return [$t[3], (int) $t[2]];
};
$hour = intdiv($now, 3600);
if ($all['hour'] !== $hour) { $all['hour'] = $hour; $all['begun'] = []; }
$count = function (int $most) use (&$all, $what): void { if (($all['begun'][$what] ?? 0) >= $most) answer(429, ['error' => 'enough for this hour']); $all['begun'][$what] = ($all['begun'][$what] ?? 0) + 1; };
/** Adds to a number somewhere in what admin.php shows, making it if it isn't there. */
$add = function (int $n, string ...$path) use (&$all): void { $at = &$all['more']; foreach ($path as $p) $at = &$at[$p]; $at = ($at ?? 0) + $n; };
$young = fn(int $given) => $now - $given <= KEEP;

if (isset(ENDS[$what])) {
    [$game, $given] = $shown(...ENDS[$what]);
    if (isset($all['used'][$game])) answer(409, ['error' => 'counted already']);
    $all['used'] = array_filter($all['used'], $young);
    $all['used'][$game] = $given;
    $all['totals'][$what]++;
    if ($what === 'endings') $add(1, 'endings', $id ?: 'unknown');
} elseif (isset(TELLS[$what])) {
    [$game, $given] = $shown(TELLS[$what][0], 0);
    if ($seconds > $now - $given + 60) answer(403, ['error' => 'longer than the game']);
    $all['told'] = array_filter($all['told'] ?? [], fn($g) => $young($g[0]));
    if (($all['told'][$game][1] ?? 0) >= EACH) answer(429, ['error' => 'enough for this game']);
    $count(MANY);
    $all['told'][$game] = [$given, ($all['told'][$game][1] ?? 0) + 1];
    $all['more']['since'] ??= gmdate('Y-m-d');
    if ($what === 'below') { $add(1, 'below', $how); $add($seconds, 'below', 'seconds'); }
    else { $add(1, 'puzzles', $id, $how); $add($seconds, 'puzzles', $id, "{$how}Seconds"); if ($how === 'won') $add($go, 'puzzles', $id, 'goes'); }
} else {
    $count(MOST);
    $all['totals'][$what]++;
    $new = "$what.$now." . bin2hex(random_bytes(8));
    $ticket = "$new." . $sign($new);
}
keep($all);
answer(200, $all['totals'] + (in_array($what, BEGINS, true) ? ['ticket' => $ticket] : []));
