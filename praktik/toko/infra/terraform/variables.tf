variable "region" {
  type    = string
  default = "ap-southeast-3"
}

variable "tipe_server" {
  type    = string
  default = "t3.small"
}

variable "kunci_ssh" {
  description = "Isi kunci publik SSH, misalnya dari ~/.ssh/toko.pub"
  type        = string
}

variable "cidr_admin" {
  description = "Alamat yang boleh SSH, misalnya 203.0.113.7/32"
  type        = string

  validation {
    condition     = can(cidrhost(var.cidr_admin, 0)) && !endswith(var.cidr_admin, "/0")
    error_message = "Isi dengan alamat Anda sendiri, jangan membuka SSH ke seluruh internet."
  }
}
