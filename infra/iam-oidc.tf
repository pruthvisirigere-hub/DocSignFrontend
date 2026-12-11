# GitHub Actions -> AWS, no stored access keys.

resource "aws_iam_openid_connect_provider" "github" {
  url             = "https://token.actions.githubusercontent.com"
  client_id_list  = ["sts.amazonaws.com"]
  thumbprint_list = ["6938fd4d98bab03faadb97b34396831e3780aea1"]
}

locals {
  github_oidc_sub = "repo:${var.github_repository}:ref:refs/heads/main"
}

# --- Role for the app-deploy workflow: build + push image to ECR only ---

data "aws_iam_policy_document" "app_deploy_trust" {
  statement {
    actions = ["sts:AssumeRoleWithWebIdentity"]
    principals {
      type        = "Federated"
      identifiers = [aws_iam_openid_connect_provider.github.arn]
    }
    condition {
      test     = "StringEquals"
      variable = "token.actions.githubusercontent.com:aud"
      values   = ["sts.amazonaws.com"]
    }
    condition {
      test     = "StringEquals"
      variable = "token.actions.githubusercontent.com:sub"
      values   = [local.github_oidc_sub]
    }
  }
}

resource "aws_iam_role" "app_deploy" {
  name               = "${var.project_name}-gha-app-deploy"
  assume_role_policy = data.aws_iam_policy_document.app_deploy_trust.json
}

data "aws_iam_policy_document" "app_deploy_permissions" {
  statement {
    actions   = ["ecr:GetAuthorizationToken"]
    resources = ["*"]
  }
  statement {
    actions = [
      "ecr:BatchCheckLayerAvailability",
      "ecr:InitiateLayerUpload",
      "ecr:UploadLayerPart",
      "ecr:CompleteLayerUpload",
      "ecr:PutImage",
      "ecr:BatchGetImage",
    ]
    resources = [aws_ecr_repository.frontend.arn]
  }
}

resource "aws_iam_role_policy" "app_deploy" {
  name   = "ecr-push"
  role   = aws_iam_role.app_deploy.id
  policy = data.aws_iam_policy_document.app_deploy_permissions.json
}

# --- Role for the infra-deploy workflow: terraform apply over this stack's resources ---
# shortcut: scoped to the services this stack manages rather than fully resource-level least
# privilege (e.g. ecr/apprunner/iam actions are "*" within those services). Tighten if this
# AWS account ever holds other sensitive resources alongside this project.

data "aws_iam_policy_document" "infra_deploy_trust" {
  statement {
    actions = ["sts:AssumeRoleWithWebIdentity"]
    principals {
      type        = "Federated"
      identifiers = [aws_iam_openid_connect_provider.github.arn]
    }
    condition {
      test     = "StringEquals"
      variable = "token.actions.githubusercontent.com:aud"
      values   = ["sts.amazonaws.com"]
    }
    condition {
      test     = "StringEquals"
      variable = "token.actions.githubusercontent.com:sub"
      values   = [local.github_oidc_sub]
    }
  }
}

resource "aws_iam_role" "infra_deploy" {
  name               = "${var.project_name}-gha-infra-deploy"
  assume_role_policy = data.aws_iam_policy_document.infra_deploy_trust.json
}

data "aws_iam_policy_document" "infra_deploy_permissions" {
  statement {
    actions = [
      "ecr:*",
      "apprunner:*",
    ]
    resources = ["*"]
  }
  statement {
    actions = [
      "iam:GetRole",
      "iam:CreateRole",
      "iam:DeleteRole",
      "iam:TagRole",
      "iam:PutRolePolicy",
      "iam:DeleteRolePolicy",
      "iam:GetRolePolicy",
      "iam:AttachRolePolicy",
      "iam:DetachRolePolicy",
      "iam:PassRole",
      "iam:ListRolePolicies",
      "iam:ListAttachedRolePolicies",
      "iam:CreateOpenIDConnectProvider",
      "iam:GetOpenIDConnectProvider",
    ]
    resources = ["*"]
  }
  statement {
    actions = [
      "s3:GetObject",
      "s3:PutObject",
      "s3:ListBucket",
    ]
    resources = ["*"]
  }
  statement {
    actions = [
      "dynamodb:GetItem",
      "dynamodb:PutItem",
      "dynamodb:DeleteItem",
    ]
    resources = ["*"]
  }
}

resource "aws_iam_role_policy" "infra_deploy" {
  name   = "infra-apply"
  role   = aws_iam_role.infra_deploy.id
  policy = data.aws_iam_policy_document.infra_deploy_permissions.json
}
