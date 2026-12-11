# Role App Runner itself uses to pull from ECR (separate from the GitHub Actions roles above).
data "aws_iam_policy_document" "apprunner_ecr_trust" {
  statement {
    actions = ["sts:AssumeRole"]
    principals {
      type        = "Service"
      identifiers = ["build.apprunner.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "apprunner_ecr_access" {
  name               = "${var.project_name}-apprunner-ecr-access"
  assume_role_policy = data.aws_iam_policy_document.apprunner_ecr_trust.json
}

resource "aws_iam_role_policy_attachment" "apprunner_ecr_access" {
  role       = aws_iam_role.apprunner_ecr_access.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSAppRunnerServicePolicyForECRAccess"
}

resource "aws_apprunner_service" "frontend" {
  service_name = var.project_name

  source_configuration {
    authentication_configuration {
      access_role_arn = aws_iam_role.apprunner_ecr_access.arn
    }
    auto_deployments_enabled = true # watches the ":latest" tag below for new digests
    image_repository {
      image_identifier      = "${aws_ecr_repository.frontend.repository_url}:latest"
      image_repository_type = "ECR"
      image_configuration {
        port = "3000"
      }
    }
  }

  instance_configuration {
    cpu    = "256" # 0.25 vCPU
    memory = "512" # 0.5 GB — smallest App Runner offers, fine for a small Next.js app
  }

  health_check_configuration {
    protocol = "TCP"
    path     = "/"
  }
}

output "service_url" {
  value = aws_apprunner_service.frontend.service_url
}

output "ecr_repository_url" {
  value = aws_ecr_repository.frontend.repository_url
}

output "app_deploy_role_arn" {
  value = aws_iam_role.app_deploy.arn
}

output "infra_deploy_role_arn" {
  value = aws_iam_role.infra_deploy.arn
}
