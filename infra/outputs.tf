output "aws_region" {
  description = "AWS region that hosts the Forty Events backend."
  value       = var.aws_region
}

output "dynamodb_table" {
  description = "DynamoDB table used for enquiries, portfolio overrides, analytics and rate limits."
  value       = aws_dynamodb_table.data.name
}

output "media_bucket" {
  description = "S3 bucket that stores portfolio media."
  value       = aws_s3_bucket.media.bucket
}

output "media_base_url" {
  description = "HTTPS S3 origin that serves portfolio media."
  value       = "https://${aws_s3_bucket.media.bucket_regional_domain_name}"
}

output "vercel_role_arn" {
  description = "IAM role assumed by the Vercel project through OIDC."
  value       = aws_iam_role.vercel_backend.arn
}
