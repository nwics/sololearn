# Server Ubuntu tiruan untuk berlatih Ansible tanpa menyewa cloud.
# Hanya untuk latihan: container ini dijalankan dengan --privileged.
FROM ubuntu:24.04
RUN apt-get update \
 && apt-get install -y --no-install-recommends systemd systemd-sysv dbus openssh-server python3 sudo ca-certificates cron \
 && rm -rf /var/lib/apt/lists/* /usr/sbin/policy-rc.d
COPY toko.pub /home/ubuntu/.ssh/authorized_keys
RUN echo 'ubuntu ALL=(ALL) NOPASSWD:ALL' > /etc/sudoers.d/ubuntu \
 && chown -R ubuntu:ubuntu /home/ubuntu/.ssh \
 && chmod 700 /home/ubuntu/.ssh \
 && chmod 600 /home/ubuntu/.ssh/authorized_keys \
 && systemctl enable ssh
STOPSIGNAL SIGRTMIN+3
CMD ["/sbin/init"]
