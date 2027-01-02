# Newent After Dark: putting it on Proxmox

It is a plain website: no database, no login, nothing to run on the server
except a small web server. The graphics are drawn by each visitor's own computer,
so the container needs very little.

1. In Proxmox, create a container (CT) from the Debian 12 or 13 template:
   1 core, 256 MB memory, 2 GB disk, network on DHCP.
2. Copy `newent-site.zip` to the Proxmox host, then in the host's shell
   (swap 120 for your container's number):

       pct push 120 newent-site.zip /root/newent-site.zip
       pct exec 120 -- sh -c "apt-get update && apt-get install -y unzip && cd /root && unzip -o newent-site.zip && sh newent/install.sh"

3. It prints the address to open from any computer on your network.

To update later, push a new zip and run the same second command.
The mouse, sound and graphics all work over plain http on a home network.

## Inside an existing WordPress

`wordpress.sh` puts the same package inside a WordPress that is already running,
at `/play/`, and can connect a domain to it through an existing Cloudflare Tunnel.
Copy it to the Proxmox host beside `newent-site.zip` and start with
`sh wordpress.sh find`, which only looks. The other commands are at the top of the
script. The domain is `thenewenthorror.uk`; put `DOMAIN=...` in front for another.

In Cloudflare, add a Cache Rule for paths starting with `/play/`: eligible for
cache, edge time one month whatever the headers say, browser time as the server
says. Without it the models, which are JSON files, are fetched from the home
connection for every visitor. From version 2.3.1 on, files that keep their name
are asked for with a mark made from what is in them (`?h=`, see `src/marks.js`),
so after an update only the pages need purging (`index.html` with each of its
`?show=` addresses, `catacombs.html`, `credits.html`), and the few pictures that
the stylesheet asks for (`portrait/`, `howto/`) if they changed.

Put `version.json` on the website last, after every other file. The game asks for it, under a new address each minute, and fetches
its page again when it names another build: players would otherwise be sent to files that aren't there yet.

On a WordPress Multisite, don't use `address`. `wordpress-add-site.php` adds the
domain as a new site with a Play button on its front page; how to run it is at its top.

## The totals on the About page

`newent-count/` counts how the games go and holds the rules that can be changed without a new version: `index.php` is what the
game asks and tells, `admin.php` is the owner's page with the figures and the settings, and `store.php` is what they share. Put the
folder in WordPress's web root, beside `play`, and let the web server write in it. It makes its own `totals.php` and `settings.php`
there. It answers only at `thenewenthorror.uk`. Without it the game works the same, with its own rules, and the About page shows no totals.
The owner's page, `https://thenewenthorror.uk/newent-count/admin.php`, uses WordPress's sign-in and opens only for an administrator
of the whole network. Back up `totals.php` and `settings.php` with the rest; deleting them starts from zero, or from the game's own rules.