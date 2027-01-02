<?php
/**
 * Danny's own page: how the games go, every cut scene to watch, and the rules that can be changed. https://thenewenthorror.uk/newent-count/admin.php
 *
 * It uses WordPress's own sign-in, so there is no password here: only an administrator of the whole network gets in.
 * Nothing links to it and search engines are told to leave it out. The settings go in settings.php beside this file;
 * the game asks for them when it opens, so a change reaches players the next time they load the page.
 */
require __DIR__ . '/store.php';
if (!ours()) { http_response_code(404); exit; }
define('DONOTCACHEPAGE', true);
require dirname(__DIR__) . '/wp-load.php';
nocache_headers();
header('X-Robots-Tag: noindex, nofollow'); header('X-Frame-Options: DENY'); header('Referrer-Policy: same-origin');
header("Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'");
if (!is_user_logged_in()) auth_redirect();
if (!current_user_can('manage_network')) wp_die('This page is only for the owner of the site.', 'Not for you', ['response' => 403]);

const HERE = '/newent-count/admin.php';
$wrong = [];
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    check_admin_referer('newent-settings');
    $new = [];
    foreach (RULES as $id => [, $name, , $own, $least, $most, $step]) {
        $s = trim((string) wp_unslash(is_string($_POST[$id] ?? '') ? $_POST[$id] ?? '' : '?')); if ($s === '') continue; // left empty: the game's own
        if (!is_numeric($s) || $s < $least || $s > $most || (is_int($step) && (float) $s != floor((float) $s))) { $wrong[$id] = $s; continue; }
        $new[$id] = is_int($step) ? (int) $s : (float) $s;
    }
    if (!$wrong) { $lock = turn(false); if ($lock && put(SETTINGS, changed($new))) { flock($lock, LOCK_UN); header('Location: ' . HERE . '?saved=1', true, 303); exit; } $wrong['*'] = ''; }
}
$lock = turn(true); $all = $lock ? kept(TOTALS) : false; $now = $lock ? changed(kept(SETTINGS)) : []; if ($lock) flock($lock, LOCK_UN);
$t = ($all['totals'] ?? []) + ['games' => 0, 'endings' => 0, 'entered' => 0, 'completed' => 0]; $more = $all['more'] ?? [];

$e = fn($s) => htmlspecialchars((string) $s, ENT_QUOTES);
$n = fn($v) => number_format((float) $v);
$of = fn($a, $b) => $b > 0 ? round(100 * $a / $b) . '%' : 'None yet';
$span = function ($s): string { $s = (int) round($s); return $s < 60 ? "$s s" : ($s < 3600 ? intdiv($s, 60) . ' min ' . $s % 60 . ' s' : intdiv($s, 3600) . ' h ' . intdiv($s % 3600, 60) . ' min'); };
$each = fn($sum, $many) => $many > 0 ? $sum / $many : null;
$day = fn($d) => $d ? date('j F Y', strtotime($d)) : '';
$scenes = scenes(dirname(__DIR__) . '/play');
$below = ($more['below'] ?? []) + ['triumph' => 0, 'failure' => 0, 'left' => 0, 'seconds' => 0];
?>
<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow">
<title>The Newent Horror: figures and settings</title>
<style>
:root{color-scheme:dark}*{box-sizing:border-box}
body{margin:0 auto;max-width:60rem;padding:1.5rem 1.1rem 4rem;background:#0c1015;color:#e6dfcf;font:1rem/1.5 system-ui,sans-serif}
h1,h2,h3{font-family:Georgia,serif;font-weight:400;line-height:1.2;text-wrap:balance}h1{font-size:2rem;margin:0}h2{font-size:1.5rem;margin:2.6rem 0 .8rem}h3{font-size:1.15rem;margin:1.6rem 0 .3rem}
p{margin:.4rem 0;color:#b9b2a3;max-width:42rem}a{color:#d9b56a}
dl{display:grid;grid-template-columns:repeat(auto-fit,minmax(10rem,1fr));gap:1rem 1.5rem;margin:1.2rem 0}dt{color:#b9b2a3;font-size:.9rem}dd{margin:0;font-size:1.8rem;font-variant-numeric:tabular-nums}
.wide{overflow-x:auto}table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums}th,td{text-align:right;padding:.5rem .6rem;border-bottom:1px solid #2b323a;white-space:nowrap}th:first-child,td:first-child{text-align:left}thead th{color:#b9b2a3;font-weight:400;font-size:.9rem}tbody th{font-weight:400}
.rule{display:grid;grid-template-columns:1fr 7rem 8rem;gap:.2rem 1rem;align-items:center;padding:.55rem 0;border-bottom:1px solid #2b323a}.rule small{color:#b9b2a3}
input{width:100%;min-height:2.6rem;padding:.4rem .6rem;border:1px solid #5a626b;border-radius:4px;background:#151b22;color:inherit;font:inherit;text-align:right}input[aria-invalid]{border-color:#ff8f7d}
.scenes{list-style:none;margin:.6rem 0 0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(16rem,1fr));gap:.7rem}.scenes a{display:grid;gap:.15rem;align-content:start;height:100%;padding:.8rem 1rem;border:1px solid #5a626b;border-radius:4px;color:inherit;text-decoration:none}.scenes a:hover{background:#1b232b}.scenes b{font-weight:600}.scenes span,.scenes small{color:#b9b2a3}.scenes span{font-size:.95rem}
button{margin-top:1.4rem;min-height:2.8rem;padding:0 1.6rem;border:0;border-radius:4px;background:#d9b56a;color:#14100a;font:inherit;font-weight:600;cursor:pointer}:focus-visible{outline:2px solid #fff;outline-offset:2px}
.said{margin:1.2rem 0;padding:.7rem 1rem;border-radius:4px;background:#1d3324;color:#d8f0dd}.said.bad{background:#40201b;color:#ffd9d1}
@media(max-width:34rem){.rule{grid-template-columns:1fr 7rem}.rule small{grid-column:1/-1}}
</style>
</head>
<body>
<h1>The Newent Horror</h1>
<p>Figures and settings. Only you can see this page. <a href="/play/">Open the game</a></p>
<?php if (isset($_GET['saved'])): ?><p class="said" role="status">Saved. Players get the new rules the next time they open the game.</p><?php endif ?>
<?php if (isset($wrong['*'])): ?><p class="said bad" role="alert">The settings could not be written on the server, so nothing changed.</p>
<?php elseif ($wrong): ?><p class="said bad" role="alert">Nothing was saved. <?= $e(implode(' ', array_map(fn($id) => RULES[$id][1] . ' must be from ' . RULES[$id][4] . ' to ' . RULES[$id][5] . (is_int(RULES[$id][6]) ? ', a whole number.' : '.'), array_keys($wrong)))) ?></p><?php endif ?>

<h2>Games</h2>
<?php if (!$all): ?><p><?= $all === null ? 'No game has been counted yet.' : 'The totals can’t be read just now. They have not been changed.' ?></p><?php else: ?>
<p>Counted since <?= $e($day($all['since'] ?? '')) ?>.</p>
<dl><div><dt>Games played</dt><dd><?= $n($t['games']) ?></dd></div><div><dt>Games won</dt><dd><?= $n($t['endings']) ?></dd></div><div><dt>Success</dt><dd><?= $of($t['endings'], $t['games']) ?></dd></div></dl>

<h2>Endings seen</h2>
<div class="wide"><table><thead><tr><th scope="col">Ending</th><th scope="col">Times seen</th></tr></thead><tbody>
<?php foreach (ENDINGS as $id => $name): ?><tr><th scope="row"><?= $e($name) ?></th><td><?= $n($more['endings'][$id] ?? 0) ?></td></tr>
<?php endforeach; $rest = $t['endings'] - array_sum(array_intersect_key($more['endings'] ?? [], ENDINGS)); if ($rest > 0): ?><tr><th scope="row">Before version 2, which one wasn’t recorded</th><td><?= $n($rest) ?></td></tr><?php endif ?>
</tbody></table></div>

<h2>Puzzles</h2>
<p><?= isset($more['since']) ? 'Counted since ' . $e($day($more['since'])) . '. ' : 'Nothing counted yet. ' ?>Success is wins out of wins and losses. The average time and attempts are those of players who solved it.</p>
<div class="wide"><table><thead><tr><th scope="col">Puzzle</th><th scope="col">Won</th><th scope="col">Lost</th><th scope="col">Given up</th><th scope="col">Success</th><th scope="col">Average time</th><th scope="col">Average attempts</th></tr></thead><tbody>
<?php foreach (PUZZLES as $id => $name): $p = ($more['puzzles'][$id] ?? []) + ['won' => 0, 'lost' => 0, 'quit' => 0, 'wonSeconds' => 0, 'goes' => 0]; $s = $each($p['wonSeconds'], $p['won']); $g = $each($p['goes'], $p['won']); ?>
<tr><th scope="row"><?= $e($name) ?></th><td><?= $n($p['won']) ?></td><td><?= $n($p['lost']) ?></td><td><?= $n($p['quit']) ?></td><td><?= $of($p['won'], $p['won'] + $p['lost']) ?></td><td><?= $s === null ? 'None yet' : $span($s) ?></td><td><?= $g === null ? 'None yet' : number_format($g, 1) ?></td></tr>
<?php endforeach ?></tbody></table></div>

<h2>Catacombs</h2>
<dl><div><dt>Times entered</dt><dd><?= $n($t['entered']) ?></dd></div><div><dt>Triumphs</dt><dd><?= $n($t['completed']) ?></dd></div><div><dt>Failures</dt><dd><?= $n($below['failure']) ?></dd></div><div><dt>Success</dt><dd><?= $of($t['completed'], $t['completed'] + $below['failure']) ?></dd></div><div><dt>Time spent, all players</dt><dd><?= $span($below['seconds']) ?></dd></div><div><dt>Average for each entry</dt><dd><?= $t['entered'] && $below['seconds'] ? $span($below['seconds'] / $t['entered']) : 'None yet' ?></dd></div></dl>
<p>Failures and time are counted from version 2. Someone who closes the browser suddenly may be missed.</p>
<?php endif ?>

<?php if ($scenes): ?><h2 id="scenes">Cut scenes</h2>
<p>Watch any of them without playing. Your saved game stays as it is and nothing is counted. Scenes played by the game take a moment to load.</p>
<?php foreach ($scenes as $in => $list): ?><h3><?= $e($in) ?></h3>
<ul class="scenes"><?php foreach ($list as $s): ?><li><a href="<?= $e($s['page']) ?>"><b><?= $e($s['name']) ?></b><?php if ($s['note'] !== ''): ?><span><?= $e($s['note']) ?></span><?php endif ?><small><?= $e($s['is']) ?></small></a></li><?php endforeach ?></ul>
<?php endforeach; endif ?>

<h2>Settings</h2>
<p>These change the live game for everyone. Leave a box empty to use the game’s own value.</p>
<form method="post" action="<?= HERE ?>"><?php wp_nonce_field('newent-settings') ?>
<?php $group = ''; foreach (RULES as $id => [$in, $name, $unit, $own, $least, $most, $step]): if ($in !== $group): $group = $in; ?><h3><?= $e($in) ?></h3><?php endif ?>
<div class="rule"><label for="<?= $id ?>"><?= $e($name) ?></label><input id="<?= $id ?>" name="<?= $id ?>" type="number" inputmode="decimal" min="<?= $least ?>" max="<?= $most ?>" step="<?= $step ?>" placeholder="<?= $own ?>" value="<?= $e($wrong ? wp_unslash(is_string($_POST[$id] ?? '') ? $_POST[$id] ?? '' : '') : $now[$id] ?? '') ?>" aria-describedby="<?= $id ?>-own"<?= isset($wrong[$id]) ? ' aria-invalid="true"' : '' ?>><small id="<?= $id ?>-own"><?= $e($unit) ?>, normally <?= $own ?></small></div>
<?php endforeach ?>
<button>Save the settings</button></form>
</body>
</html>
