terraform {
  required_version = ">= 1.10"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }

  # Untuk kerja tim, simpan state di S3. Buat bucket-nya lebih dulu dan aktifkan versioning.
  # backend "s3" {
  #   bucket       = "nama-bucket-state-anda"
  #   key          = "toko/terraform.tfstate"
  #   region       = "ap-southeast-3"
  #   encrypt      = true
  #   use_lockfile = true
  # }
}

provider "aws" {
  region = var.region

  default_tags {
    tags = { proyek = "toko", dikelola = "terraform" }
  }
}
