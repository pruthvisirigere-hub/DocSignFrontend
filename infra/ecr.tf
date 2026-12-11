resource "aws_ecr_repository" "frontend" {
  name                 = var.project_name
  image_tag_mutability = "MUTABLE" # needed so the ":latest" tag can be re-pushed to trigger App Runner auto-deploy
  image_scanning_configuration {
    scan_on_push = true
  }
}

# Keep storage bounded: every push to main creates a new tag, unattended, forever.
resource "aws_ecr_lifecycle_policy" "frontend" {
  repository = aws_ecr_repository.frontend.name
  policy = jsonencode({
    rules = [{
      rulePriority = 1
      description  = "Keep last 10 images"
      selection = {
        tagStatus   = "any"
        countType   = "imageCountMoreThan"
        countNumber = 10
      }
      action = { type = "expire" }
    }]
  })
}
