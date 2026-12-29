# Berjalan tanpa akun AWS: provider-nya ditiru.
mock_provider "aws" {}

variables {
  kunci_ssh  = "ssh-ed25519 AAAA contoh"
  cidr_admin = "203.0.113.7/32"
}

run "ssh_hanya_untuk_admin" {
  command = plan

  assert {
    condition     = aws_vpc_security_group_ingress_rule.ssh.cidr_ipv4 == "203.0.113.7/32"
    error_message = "SSH harus dibatasi ke cidr_admin"
  }

  assert {
    condition     = aws_instance.web.root_block_device[0].encrypted
    error_message = "Disk harus terenkripsi"
  }
}

run "menolak_ssh_terbuka" {
  command         = plan
  expect_failures = [var.cidr_admin]

  variables {
    cidr_admin = "0.0.0.0/0"
  }
}
