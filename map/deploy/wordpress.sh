#!/bin/sh
# Puts the game inside an existing WordPress, at https://DOMAIN/play/, and
# connects the domain through an existing Cloudflare Tunnel.
#
# Run as root on the Proxmox host, with newent-site.zip in the same folder:
#
#   sh wordpress.sh find              look only: where WordPress and the tunnel are
#   sh wordpress.sh put 1NN           copy the game into container 1NN (also updates it)
#   sh wordpress.sh address 1NN       tell that WordPress its address is https://DOMAIN
#                                     (never on a Multisite: it would move every site)
#   sh wordpress.sh tunnel 1NN URL    in the cloudflared container 1NN, send DOMAIN to URL
#
# If WordPress is in a virtual machine (VM), or not on Proxmox at all, copy both
# files there and leave the number out, for example: sh wordpress.sh put
#
# Settings it changes are copied first; it says where.
# If more than one WordPress is found, choose with WP=/path/to/wordpress.
set -eu
DOMAIN=${DOMAIN:-thenewenthorror.uk}
WP=${WP:-}
ZIP=newent-site.zip
MARK=.newent-game

say() { printf '%s\n' "$*"; }
die() { printf 'Stopped: %s\n' "$*" >&2; exit 1; }
here=$(cd "$(dirname "$0")" && pwd)
me=$here/$(basename "$0")

# ---------------------------------------------------------------- on this machine

# every folder that holds a WordPress, one a line
wordpresses() {
    if [ -n "$WP" ]; then say "$WP"; return; fi
    find / \( -path /proc -o -path /sys -o -path /dev -o -path /run -o -path '*/overlay2' -o -path '*/containerd' -o -path '*/node_modules' \) -prune \
        -o -name wp-settings.php -type f -print 2>/dev/null | sed 's,/wp-settings\.php$,,'
}

one_wordpress() {
    found=$(wordpresses)
    [ -n "$found" ] || die "no WordPress found here."
    [ "$(say "$found" | wc -l)" = 1 ] || die "more than one WordPress here. Run it again with WP=/path in front, using one of:
$found"
    [ -f "$found/wp-settings.php" ] || die "$found is not a WordPress folder."
    say "$found"
}

# wp-config.php may sit one folder above WordPress
config_of() {
    if [ -f "$1/wp-config.php" ]; then say "$1/wp-config.php"
    elif [ -f "$(dirname "$1")/wp-config.php" ]; then say "$(dirname "$1")/wp-config.php"; fi
}

# asks WordPress for its own address without starting its plugins or theme
ADDRESS='define("SHORTINIT", true); require $argv[1]."/wp-load.php"; echo defined("WP_HOME") ? WP_HOME : $wpdb->get_var("SELECT option_value FROM $wpdb->options WHERE option_name=\"home\"");'

find_here() {
    for w in $(wordpresses); do
        say "  WordPress: $w"
        if command -v php >/dev/null; then
            say "    its address: $(php -r "$ADDRESS" "$w" 2>/dev/null || say 'could not read it')"
        fi
        [ -e "$w/play" ] && say "    has a play folder already"
    done
    if command -v docker >/dev/null; then
        docker ps --format '{{.Names}} {{.Image}} {{.Ports}}' 2>/dev/null | grep -Ei 'wordpress|cloudflared' | sed 's/^/  Docker: /' || true
        for c in $(docker ps --format '{{.Names}} {{.Image}}' 2>/dev/null | awk 'tolower($0) ~ /wordpress/ { print $1 }'); do
            say "    address of $c: $(docker exec "$c" php -r "$ADDRESS" /var/www/html 2>/dev/null || say 'could not read it')"
        done
    fi
    for f in /etc/cloudflared/config.yml /root/.cloudflared/config.yml; do
        if [ -f "$f" ]; then
            say "  Cloudflare Tunnel: $f"
            grep -E '^ *(- )?(tunnel|hostname|service):' "$f" | sed 's/^/    /'
        fi
    done
    if [ -f /etc/systemd/system/cloudflared.service ] && grep -q -- '--token' /etc/systemd/system/cloudflared.service; then
        say "  Cloudflare Tunnel run from the Cloudflare dashboard"
    fi
}

unpack() {
    if command -v unzip >/dev/null; then unzip -q "$1" -d "$2"
    elif command -v python3 >/dev/null; then python3 -m zipfile -e "$1" "$2"
    elif command -v apt-get >/dev/null; then apt-get install -y -q unzip >/dev/null 2>&1 || { apt-get update -q && apt-get install -y -q unzip; } >/dev/null; unzip -q "$1" -d "$2"
    elif command -v apk >/dev/null; then apk add -q unzip; unzip -q "$1" -d "$2"
    else die "please install unzip here first."; fi
}

page() {
    if command -v curl >/dev/null; then curl -s -m 5 -H "Host: $DOMAIN" -H 'X-Forwarded-Proto: https' "$1"
    elif command -v wget >/dev/null; then wget -q -T 5 -O - --header "Host: $DOMAIN" --header 'X-Forwarded-Proto: https' "$1"; fi 2>/dev/null || true
}

# finds the port that serves the game, so the tunnel can be pointed at it
check_served() {
    ip=$(hostname -I 2>/dev/null | awk '{print $1}')
    command -v curl >/dev/null || command -v wget >/dev/null || { say "The game is in place. I can't test it from here: neither curl nor wget is installed."; return; }
    ports=$( { ss -ltnH 2>/dev/null || netstat -ltn 2>/dev/null; } | awk '{print $4}' | sed -n 's/.*:\([0-9][0-9]*\)$/\1/p' | sort -un)
    for port in ${ports:-80 8080}; do
        case $port in 22|25|443|3306|5432|6379) continue;; esac
        if page "http://127.0.0.1:$port/play/index.html" | grep -q '<title>The Newent Horror'; then
            say "The game answers at http://$ip:$port/play/"
            say "Address for the tunnel: http://$ip:$port"
            page "http://127.0.0.1:$port/play/" | grep -q '<title>The Newent Horror' ||
                say "But only with index.html on the end, so link to /play/index.html, or add index.html to this web server's index setting."
            return
        fi
    done
    say "The game is in place, but no web server here answered with it. Send Claude this message."
}

put_here() {
    [ -f "$here/$ZIP" ] || die "$ZIP is not next to this script."
    w=$(one_wordpress)
    if [ -e "$w/play" ] && [ ! -f "$w/play/$MARK" ]; then
        die "$w/play exists and isn't the game. Nothing was changed."
    fi
    free=$(df -Pk "$w" | awk 'NR==2 {print int($4/1024)}')
    [ "$free" -ge 400 ] || die "only $free MB free there. The game needs 400 MB."
    # new files go in beside the old ones, then swap, so visitors never meet half a game
    new=$w/.newent-new; old=$w/.newent-old
    rm -rf "$new" "$old"
    mkdir "$new"
    trap 'rm -rf "$new"' EXIT
    unpack "$here/$ZIP" "$new"
    site=$new/newent/site
    [ -f "$site/index.html" ] || die "$ZIP doesn't hold the game."
    date > "$site/$MARK"
    # Apache only; nginx ignores this file. Other sites that share this WordPress
    # folder don't get the game.
    cat > "$site/.htaccess" <<HT
DirectoryIndex index.html
<IfModule mod_rewrite.c>
RewriteEngine On
RewriteCond %{HTTP_HOST} !^(www\\.)?$(say "$DOMAIN" | sed 's/\./\\./g')(:[0-9]+)?\$ [NC]
RewriteRule ^ - [R=404,L]
</IfModule>
<IfModule mod_expires.c>
ExpiresActive On
ExpiresDefault "access"
</IfModule>
<IfModule mod_headers.c>
Header set Cache-Control "no-cache"
Header set Permissions-Policy "microphone=(), camera=()"
</IfModule>
<IfModule mod_deflate.c>
AddOutputFilterByType DEFLATE application/json
</IfModule>
HT
    chown -R "$(stat -c %u:%g "$w/wp-content")" "$site"
    chmod -R u+rwX,go+rX "$site"
    if [ -e "$w/play" ]; then mv "$w/play" "$old"; fi
    mv "$site" "$w/play"
    rm -rf "$old"
    say "The game is in $w/play"
    check_served
}

address_here() {
    w=$(one_wordpress)
    c=$(config_of "$w")
    [ -n "$c" ] || die "can't find wp-config.php for $w."
    ! grep -Eq "^[^#/*]*define\( *['\"]MULTISITE['\"]" "$c" || die "this WordPress runs several sites. Add https://$DOMAIN to it as a new site instead. Nothing was changed."
    if grep -q "newent: address" "$c"; then say "Already done: $c"; return; fi
    if grep -Eq "^[^#/*]*define\( *['\"]WP_(HOME|SITEURL)['\"]" "$c"; then
        die "$c already sets WP_HOME or WP_SITEURL. Change those lines to https://$DOMAIN by hand. Nothing was changed."
    fi
    head -n 1 "$c" | grep -q '^<?php[[:space:]]*$' || die "$c doesn't start the usual way. Nothing was changed."
    # kept out of the web folder: it holds the database password
    keep=/root/wp-config.before-newent.php
    cp "$c" "$keep"
    chmod 600 "$keep"
    # written back into the same file, which keeps its owner and permissions
    {
        say '<?php'
        say "// newent: address. Visitors use https; Cloudflare's tunnel passes that on in a header."
        say "if ((\$_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https') { \$_SERVER['HTTPS'] = 'on'; }"
        say "define('WP_HOME', 'https://$DOMAIN');"
        say "define('WP_SITEURL', 'https://$DOMAIN');"
        tail -n +2 "$keep"
    } > "$c"
    say "WordPress now uses https://$DOMAIN. The old settings are in $keep on this machine."
}

tunnel_here() {
    url=${1:-}
    case $url in http://*|https://*) ;; *) die "give the address WordPress answers on, such as http://192.0.2.10:80";; esac
    c=/etc/cloudflared/config.yml
    [ -f "$c" ] || die "no $c here."
    id=$(sed -n 's/^tunnel: *//p' "$c" | tr -d "\"' ")
    if grep -Eq "hostname: *[\"']?$DOMAIN[\"']? *$" "$c"; then
        say "$DOMAIN is already in $c. Nothing was changed."
    else
        grep -Eq '^ *- service: *http_status:404' "$c" || die "can't find the last rule (http_status:404) in $c. Nothing was changed."
        cp -p "$c" "$c.before-newent"
        awk -v d="$DOMAIN" -v u="$url" '
            /^ *- service: *http_status:404/ && !done {
                pad = $0; sub(/-.*/, "", pad)
                print pad "- hostname: " d;        print pad "  service: " u
                print pad "- hostname: www." d;    print pad "  service: " u
                done = 1
            } { print }' "$c.before-newent" > "$c"
        if ! cloudflared --config "$c" tunnel ingress validate; then
            cat "$c.before-newent" > "$c"
            die "cloudflared didn't accept the change, so the old settings are back."
        fi
        systemctl restart cloudflared
        sleep 3
        if ! systemctl is-active --quiet cloudflared; then
            cat "$c.before-newent" > "$c"
            systemctl restart cloudflared
            die "the tunnel didn't start with the change, so the old settings are back."
        fi
        say "The tunnel now sends $DOMAIN to $url. The old settings are in $c.before-newent"
    fi
    say "Target for the two DNS records in Cloudflare: $id.cfargotunnel.com"
}

# ------------------------------------------------------------ on the Proxmox host

in_container() { # number, action, extra
    n=$1; shift
    pct status "$n" | grep -q running || die "container $n isn't running."
    pct push "$n" "$me" /root/newent-wordpress.sh
    if [ "$1" = put ]; then
        [ -f "$here/$ZIP" ] || die "$ZIP is not next to this script."
        pct push "$n" "$here/$ZIP" "/root/$ZIP"
    fi
    ok=0
    pct exec "$n" -- env DOMAIN="$DOMAIN" WP="$WP" sh /root/newent-wordpress.sh "$@" || ok=$?
    pct exec "$n" -- rm -f /root/newent-wordpress.sh "/root/$ZIP"
    return $ok
}

find_all() {
    for n in $(pct list | awk 'NR>1 && $2=="running" {print $1}'); do
        say "Container $n, $(pct config "$n" | sed -n 's/^hostname: //p'), $(pct exec "$n" -- hostname -I 2>/dev/null | awk '{print $1}')"
        in_container "$n" find </dev/null || say "  could not look inside"
    done
    say "Virtual machines (not looked inside):"
    qm list | awk 'NR>1 {print "  " $1 ", " $2 ", " $3}'
}

[ "$(id -u)" = 0 ] || die "run this as root."
do=${1:-}; [ $# -gt 0 ] && shift
case ${1:-} in
    [1-9][0-9][0-9]*) command -v pct >/dev/null || die "container numbers only work on the Proxmox host."
        n=$1; shift; in_container "$n" "$do" "$@"; exit;;
esac
case $do in
    find) if command -v pct >/dev/null; then find_all; else find_here; fi;;
    put) if command -v pct >/dev/null; then die "add the number of the WordPress container, such as: put 1NN"; fi; put_here;;
    address) if command -v pct >/dev/null; then die "add the number of the WordPress container, such as: address 1NN"; fi; address_here;;
    tunnel) if command -v pct >/dev/null; then die "add the number of the cloudflared container, such as: tunnel 1NN http://192.0.2.10:80"; fi; tunnel_here "$@";;
    *) sed -n '2,20s/^# \{0,1\}//p' "$me"; exit 1;;
esac
