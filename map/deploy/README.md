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
