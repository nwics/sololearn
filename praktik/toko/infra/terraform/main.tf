data "aws_ami" "ubuntu" {
  most_recent = true
  owners      = ["099720109477"] # Canonical

  filter {
    name   = "name"
    values = ["ubuntu/images/hvm-ssd-gp3/ubuntu-noble-24.04-amd64-server-*"]
  }
}

resource "aws_key_pair" "admin" {
  key_name   = "toko-admin"
  public_key = var.kunci_ssh
}

resource "aws_security_group" "web" {
  name        = "toko-web"
  description = "HTTP dan HTTPS untuk umum, SSH hanya untuk admin"
}

resource "aws_vpc_security_group_ingress_rule" "publik" {
  for_each = toset(["80", "443"])

  security_group_id = aws_security_group.web.id
  description       = "Web publik"
  cidr_ipv4         = "0.0.0.0/0"
  ip_protocol       = "tcp"
  from_port         = tonumber(each.key)
  to_port           = tonumber(each.key)
}

resource "aws_vpc_security_group_ingress_rule" "ssh" {
  security_group_id = aws_security_group.web.id
  description       = "SSH admin"
  cidr_ipv4         = var.cidr_admin
  ip_protocol       = "tcp"
  from_port         = 22
  to_port           = 22
}

resource "aws_vpc_security_group_egress_rule" "keluar" {
  security_group_id = aws_security_group.web.id
  description       = "Unduh paket dan image"
  cidr_ipv4         = "0.0.0.0/0"
  ip_protocol       = "-1"
}

resource "aws_instance" "web" {
  ami                    = data.aws_ami.ubuntu.id
  instance_type          = var.tipe_server
  key_name               = aws_key_pair.admin.key_name
  vpc_security_group_ids = [aws_security_group.web.id]

  metadata_options {
    http_tokens = "required"
  }

  root_block_device {
    volume_size = 20
    volume_type = "gp3"
    encrypted   = true
  }

  lifecycle {
    # AMI baru tidak boleh diam-diam mengganti server yang menyimpan data.
    ignore_changes = [ami]
  }

  tags = { Name = "toko-web" }
}
