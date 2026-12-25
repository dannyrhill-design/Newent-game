<?php
// Adds https://thenewenthorror.uk to an existing WordPress Multisite, with a
// front page that has a Play button. Run once inside the WordPress container:
//   php add-site.php /var/www/html MAIN-SITE-DOMAIN
// Changes nothing on the other sites. Safe to run again: it stops if the site is there.
if (PHP_SAPI !== 'cli') exit;
[, $wp_root, $main_site] = $argv;
$new_site = 'thenewenthorror.uk';
$_SERVER += ['HTTP_HOST' => $main_site, 'SERVER_NAME' => $main_site, 'REQUEST_URI' => '/', 'REQUEST_METHOD' => 'GET', 'SERVER_PROTOCOL' => 'HTTP/1.1'];
$_SERVER['HTTPS'] = 'on';
define('DISABLE_WP_CRON', true);
require "$wp_root/wp-load.php";
if (!is_multisite()) exit("Stopped: not a Multisite.\n");
if (domain_exists($new_site, '/')) exit("Already there: $new_site\n");
$admins = get_super_admins();
$owner = get_user_by('login', $admins[0]);
if (!$owner) exit("Stopped: no super admin found.\n");
$new_id = wp_insert_site(['domain' => $new_site, 'path' => '/', 'title' => 'The Newent Horror', 'user_id' => $owner->ID, 'network_id' => get_current_network_id()]);
if (is_wp_error($new_id)) exit('Stopped: ' . $new_id->get_error_message() . "\n");
switch_to_blog($new_id);
update_option('home', "https://$new_site");
update_option('siteurl', "https://$new_site");
$front = wp_insert_post(['post_type' => 'page', 'post_status' => 'publish', 'post_author' => $owner->ID, 'post_title' => 'The Newent Horror', 'post_content' =>
'<!-- wp:paragraph {"align":"center"} -->
<p class="has-text-align-center">Newent is trapped in eternal darkness. Solve the puzzles, seek the Beast, and save the town.</p>
<!-- /wp:paragraph -->

<!-- wp:buttons {"layout":{"type":"flex","justifyContent":"center"}} -->
<div class="wp-block-buttons"><!-- wp:button -->
<div class="wp-block-button"><a class="wp-block-button__link wp-element-button" href="/play/">Play</a></div>
<!-- /wp:button --></div>
<!-- /wp:buttons -->'], true);
if (is_wp_error($front)) echo 'The site is there, but not its page: ' . $front->get_error_message() . "\n";
else { update_option('show_on_front', 'page'); update_option('page_on_front', $front); }
echo "Added site $new_id, theme " . get_option('stylesheet') . "\n";
restore_current_blog();
foreach (get_sites() as $s) echo "$s->blog_id $s->domain$s->path " . get_blog_option($s->blog_id, 'home') . "\n";
