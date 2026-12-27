<?php
/**
 * How many games of The Newent Horror have been played, by everyone. The game's About page shows it.
 *
 *   GET                              the four totals, as JSON
 *   POST what=games | entered        one more, and a ticket for that game
 *   POST what=endings | completed    one more, in exchange for the ticket
 *
 * Nothing about the players is kept: no addresses, names, cookies or times of visits. So that the totals are hard to push up,
 * an end can only be counted for a beginning counted some minutes before, once each, and there is a most for any hour.
 *
 * It lives beside WordPress in a folder of its own, /newent-count/, which the web server must be able to write in.
 * It is not under /play/, where Cloudflare keeps copies and updates replace everything. The totals are in totals.php here:
 * its first line keeps it from being read over the web. To start again from nothing, delete that file.
 */
const SITES = ['thenewenthorror.uk', 'www.thenewenthorror.uk'];
const BEGINS = ['games', 'entered'];
const ENDS = ['endings' => ['games', 120], 'completed' => ['entered', 300]]; // which ticket each takes, and the fewest seconds since it was given
const MOST = 300;                // of each beginning, in an hour
const KEEP = 90 * 86400;         // a ticket can be used for this long
const GUARD = "<?php http_response_code(404); exit; ?>\n";

function answer(int $code, array $body): never {
    http_response_code($code);
    header('Content-Type: application/json');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    exit(json_encode($body));
}

$host = strtolower(preg_replace('/:\d+$/', '', $_SERVER['HTTP_HOST'] ?? ''));
if (!in_array($host, SITES, true)) answer(404, ['error' => 'not here']); // other sites share this server
$method = $_SERVER['REQUEST_METHOD'];
if ($method !== 'GET' && $method !== 'POST') answer(405, ['error' => 'GET or POST']);

$what = $_POST['what'] ?? '';
$ticket = $_POST['ticket'] ?? '';
if ($method === 'POST') {
    if (!in_array(parse_url($_SERVER['HTTP_ORIGIN'] ?? '', PHP_URL_HOST), SITES, true)) answer(403, ['error' => 'only from the game']);
    if (!is_string($what) || !is_string($ticket) || !(in_array($what, BEGINS, true) || isset(ENDS[$what]))) answer(400, ['error' => 'what?']);
}

$file = __DIR__ . '/totals.php';
$lock = @fopen(__DIR__ . '/lock.php', 'c');
if (!$lock || !flock($lock, $method === 'GET' && is_file($file) ? LOCK_SH : LOCK_EX)) answer(503, ['error' => 'cannot write here']);

/** Written beside the old file and then put in its place, so that a power cut can't leave half of one. */
function keep(string $file, array $all): void {
    $new = "$file.new.php";
    if (@file_put_contents($new, GUARD . json_encode($all)) === false || !rename($new, $file)) answer(503, ['error' => 'cannot write here']);
}

if (is_file($file)) {
    $all = json_decode(substr((string) file_get_contents($file), strlen(GUARD)), true);
    if (!is_array($all) || !isset($all['totals'], $all['secret'])) answer(503, ['error' => 'the totals cannot be read']); // never begun again by itself
} else {
    $all = ['totals' => ['games' => 0, 'endings' => 0, 'entered' => 0, 'completed' => 0], 'since' => gmdate('Y-m-d'), 'secret' => bin2hex(random_bytes(32)), 'hour' => 0, 'begun' => [], 'used' => []];
    keep($file, $all);
}

if ($method === 'GET') answer(200, $all['totals'] + ['since' => $all['since']]);

$now = time();
$sign = fn(string $s) => substr(hash_hmac('sha256', $s, $all['secret']), 0, 32);

if (isset(ENDS[$what])) {
    [$of, $least] = ENDS[$what];
    if (!preg_match('/^([a-z]+)\.(\d{1,12})\.([0-9a-f]{16})\.([0-9a-f]{32})$/', $ticket, $t) || !hash_equals($sign("$t[1].$t[2].$t[3]"), $t[4]) || $t[1] !== $of) answer(403, ['error' => 'no ticket']);
    if ($now - $t[2] < $least || $now - $t[2] > KEEP) answer(403, ['error' => 'too soon or too late']);
    if (isset($all['used'][$t[3]])) answer(409, ['error' => 'counted already']);
    $all['used'] = array_filter($all['used'], fn($given) => $now - $given <= KEEP);
    $all['used'][$t[3]] = (int) $t[2];
    $all['totals'][$what]++;
    keep($file, $all);
    answer(200, $all['totals']);
}

$hour = intdiv($now, 3600);
if ($all['hour'] !== $hour) { $all['hour'] = $hour; $all['begun'] = []; }
if (($all['begun'][$what] ?? 0) >= MOST) answer(429, ['error' => 'enough for this hour']);
$all['begun'][$what] = ($all['begun'][$what] ?? 0) + 1;
$all['totals'][$what]++;
keep($file, $all);
$new = "$what.$now." . bin2hex(random_bytes(8));
answer(200, $all['totals'] + ['ticket' => "$new." . $sign($new)]);
