variable "aws_region" {
  type    = string
  default = "us-east-1"
}

variable "project_name" {
  type    = string
  default = "docspace-frontend"
}

variable "github_repository" {
  type        = string
  description = "GitHub \"owner/repo\" allowed to assume the deploy roles via OIDC"
}
