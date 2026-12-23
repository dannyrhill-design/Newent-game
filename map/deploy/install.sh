#!/bin/sh
# Serves the scene with nginx. Run as root inside a Debian or Ubuntu container,
# from the folder that holds this script and the "site" folder.
set -eu
here=$(cd "$(dirname "$0")" && pwd)
[ "$(id -u)" = 0 ] || { echo "Run this as root." >&2; exit 1; }
[ -f "$here/site/index.html" ] || { echo "Can't find $here/site/index.html" >&2; exit 1; }
export DEBIAN_FRONTEND=noninteractive
apt-get update -q
apt-get install -y -q nginx
install -d /var/www/newent
cp -R "$here/site/." /var/www/newent/
chmod -R a+rX /var/www/newent
cp "$here/nginx.conf" /etc/nginx/sites-available/newent
ln -sf ../sites-available/newent /etc/nginx/sites-enabled/newent
rm -f /etc/nginx/sites-enabled/default
nginx -t
if command -v systemctl >/dev/null && [ -d /run/systemd/system ]; then systemctl enable --now nginx; systemctl reload nginx; else nginx -s reload 2>/dev/null || nginx; fi
echo "Ready: http://$(hostname -I | awk '{print $1}')/"
