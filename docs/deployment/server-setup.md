# Ubuntu Server Setup (`DEPLOY-001`)

1. **System update & non-root deploy user:**
   ```bash
   sudo apt update && sudo apt upgrade -y
   sudo adduser --disabled-password --gecos "" cafepos
   sudo usermod -aG sudo cafepos
   sudo mkdir -p /home/cafepos/.ssh && sudo cp ~/.ssh/authorized_keys /home/cafepos/.ssh/
   sudo chown -R cafepos:cafepos /home/cafepos/.ssh && sudo chmod 700 /home/cafepos/.ssh
   ```
2. **SSH hardening & UFW firewall:**
   ```bash
   sudo ufw allow OpenSSH
   sudo ufw allow 80/tcp
   sudo ufw allow 443/tcp
   sudo ufw enable
   ```
   Set `PasswordAuthentication no` and `PermitRootLogin no` in `/etc/ssh/sshd_config`, then `sudo systemctl reload ssh`.
3. **Install Docker Engine & Compose v2:**
   ```bash
   curl -fsSL https://get.docker.com | sudo sh
   sudo usermod -aG docker cafepos
   docker --version && docker compose version
   ```
4. **Checkout repository (as `cafepos`):**
   ```bash
   git clone <REPO_URL> /opt/cafe-pos
   cd /opt/cafe-pos
   ```
