data "aws_caller_identity" "current" {}

data "tls_certificate" "vercel" {
  url = "https://oidc.vercel.com/${var.vercel_team_slug}"
}

locals {
  name_prefix = "${var.project_name}-${var.environment}"
  bucket_name = "${var.project_name}-media-${data.aws_caller_identity.current.account_id}"
  table_name  = "${var.project_name}-data"
  tags = {
    Name        = local.name_prefix
    Project     = var.project_name
    Environment = var.environment
    ManagedBy   = "Terraform"
  }
  vercel_oidc_host = "oidc.vercel.com/${var.vercel_team_slug}"
}

resource "aws_dynamodb_table" "data" {
  name         = local.table_name
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "pk"
  range_key    = "sk"

  attribute {
    name = "pk"
    type = "S"
  }

  attribute {
    name = "sk"
    type = "S"
  }

  ttl {
    attribute_name = "ttl"
    enabled        = true
  }

  point_in_time_recovery {
    enabled = true
  }

  server_side_encryption {
    enabled = true
  }

  tags = local.tags
}

resource "aws_s3_bucket" "media" {
  bucket = local.bucket_name
  tags   = merge(local.tags, { Name = local.bucket_name })
}

resource "aws_s3_bucket_versioning" "media" {
  bucket = aws_s3_bucket.media.id

  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "media" {
  bucket = aws_s3_bucket.media.id

  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

resource "aws_s3_bucket_public_access_block" "media" {
  bucket                  = aws_s3_bucket.media.id
  block_public_acls       = true
  ignore_public_acls      = true
  block_public_policy     = false
  restrict_public_buckets = false
}

resource "aws_s3_bucket_ownership_controls" "media" {
  bucket = aws_s3_bucket.media.id

  rule {
    object_ownership = "BucketOwnerEnforced"
  }
}

data "aws_iam_policy_document" "media_bucket" {
  statement {
    sid    = "PublicReadPortfolioMedia"
    effect = "Allow"

    principals {
      type        = "*"
      identifiers = ["*"]
    }

    actions   = ["s3:GetObject"]
    resources = ["${aws_s3_bucket.media.arn}/media/*"]
  }
}

resource "aws_s3_bucket_policy" "media" {
  bucket = aws_s3_bucket.media.id
  policy = data.aws_iam_policy_document.media_bucket.json

  depends_on = [aws_s3_bucket_public_access_block.media]
}

resource "aws_iam_openid_connect_provider" "vercel" {
  url             = "https://${local.vercel_oidc_host}"
  client_id_list  = ["https://vercel.com/${var.vercel_team_slug}", "sts.amazonaws.com"]
  thumbprint_list = [data.tls_certificate.vercel.certificates[0].sha1_fingerprint]
  tags            = local.tags
}

data "aws_iam_policy_document" "vercel_assume" {
  statement {
    effect  = "Allow"
    actions = ["sts:AssumeRoleWithWebIdentity"]

    principals {
      type        = "Federated"
      identifiers = [aws_iam_openid_connect_provider.vercel.arn]
    }

    condition {
      test     = "StringEquals"
      variable = "${local.vercel_oidc_host}:aud"
      values   = ["https://vercel.com/${var.vercel_team_slug}"]
    }

    condition {
      test     = "StringLike"
      variable = "${local.vercel_oidc_host}:sub"
      values = [
        "owner:${var.vercel_team_slug}:project:${var.vercel_project_name}:environment:production",
        "owner:${var.vercel_team_slug}:project:${var.vercel_project_name}:environment:preview",
      ]
    }
  }
}

resource "aws_iam_role" "vercel_backend" {
  name               = "${local.name_prefix}-vercel"
  assume_role_policy = data.aws_iam_policy_document.vercel_assume.json
  tags               = local.tags
}

data "aws_iam_policy_document" "vercel_backend" {
  statement {
    sid    = "DynamoDataAccess"
    effect = "Allow"
    actions = [
      "dynamodb:DeleteItem",
      "dynamodb:GetItem",
      "dynamodb:PutItem",
      "dynamodb:Query",
      "dynamodb:UpdateItem",
    ]
    resources = [
      aws_dynamodb_table.data.arn,
      "${aws_dynamodb_table.data.arn}/index/*",
    ]
  }

  statement {
    sid    = "PortfolioMediaUpload"
    effect = "Allow"
    actions = [
      "s3:PutObject",
    ]
    resources = ["${aws_s3_bucket.media.arn}/media/*"]
  }
}

resource "aws_iam_role_policy" "vercel_backend" {
  name   = "${local.name_prefix}-dynamodb"
  role   = aws_iam_role.vercel_backend.id
  policy = data.aws_iam_policy_document.vercel_backend.json
}
