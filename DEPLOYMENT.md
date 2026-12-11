# Frontend deployment — one-time setup

This repo (`frontend/`) deploys independently from the backend — separate GitHub repo,
separate AWS resources. The backend has its own repo and its own pipeline (currently
targeting Elastic Beanstalk); the two only need to agree on the backend's public API URL.

After this setup, every push to `main` deploys itself: app code changes build+push a Docker
image (App Runner auto-deploys on the new `:latest` tag); changes under `infra/**` run
`terraform apply` unattended. Nothing else needs a human click.

Do these once, in order, with your own AWS credentials (`aws configure`):

## 1. Create the GitHub repo and push

```
gh repo create <owner>/<repo> --private --source=. --push
# or create it on github.com and:
git remote add origin git@github.com:<owner>/<repo>.git
git push -u origin main
```

## 2. Bootstrap Terraform remote state (local state, run once)

```
cd infra/bootstrap
terraform init
terraform apply -var="state_bucket_name=<globally-unique-bucket-name>"
```
Note the `state_bucket` and `lock_table` outputs.

## 3. Point `infra/` at that backend

Edit `infra/providers.tf`: replace `REPLACE_WITH_STATE_BUCKET_NAME` (both places) with the
bucket name from step 2.

Copy `infra/terraform.tfvars.example` to `infra/terraform.tfvars` and fill in
`github_repository` as `"<owner>/<repo>"`.

## 4. First apply — ECR + IAM only (App Runner needs an image to exist first)

```
cd infra
terraform init
terraform apply -target=aws_ecr_repository.frontend \
                 -target=aws_iam_role.app_deploy \
                 -target=aws_iam_role.infra_deploy \
                 -target=aws_iam_role.apprunner_ecr_access
```

## 5. Push one image manually so App Runner has something to start from

```
cd ..   # repo root
aws ecr get-login-password --region <region> | docker login --username AWS --password-stdin <account-id>.dkr.ecr.<region>.amazonaws.com
docker build --build-arg NEXT_PUBLIC_API_URL=<your backend API URL> \
  -t <account-id>.dkr.ecr.<region>.amazonaws.com/docspace-frontend:latest .
docker push <account-id>.dkr.ecr.<region>.amazonaws.com/docspace-frontend:latest
```

## 6. Finish the apply — creates the App Runner service

```
cd infra
terraform apply
```
Note the `service_url`, `app_deploy_role_arn`, `infra_deploy_role_arn` outputs.

## 7. Set GitHub repo variables (Settings → Secrets and variables → Actions → Variables)

| Name | Value |
|---|---|
| `AWS_REGION` | e.g. `us-east-1` |
| `ECR_REPOSITORY_NAME` | `docspace-frontend` |
| `APP_DEPLOY_ROLE_ARN` | from step 6 output |
| `INFRA_DEPLOY_ROLE_ARN` | from step 6 output |
| `NEXT_PUBLIC_API_URL` | the backend's public API URL (from the backend's own deployment) |

No AWS access keys as secrets anywhere — auth is via OIDC role assumption.

## 8. Protect `main`

Settings → Branches → require the `build-and-test` status check before merge. This is the
only human-in-the-loop step in the whole pipeline — review happens at PR time, not deploy time.

## 9. Verify

Push a trivial change to `main` and confirm the `App Deploy` workflow runs and the App
Runner `service_url` serves the new build within a couple of minutes.

---

**If the backend's URL isn't known yet:** set a placeholder for `NEXT_PUBLIC_API_URL` now;
updating it later means editing the repo variable and pushing any trivial change to rebuild
(the value is baked into the client bundle at build time, not read at runtime).
