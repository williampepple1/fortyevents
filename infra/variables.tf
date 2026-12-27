variable "aws_profile" {
  type        = string
  description = "Named AWS CLI profile used for all Terraform operations."
  default     = "personal"
}

variable "aws_region" {
  type        = string
  description = "AWS region for DynamoDB, S3 and IAM resources."
  default     = "eu-west-1"
}

variable "project_name" {
  type        = string
  description = "Short project name used in resource names and tags."
  default     = "fortyevents"
}

variable "environment" {
  type        = string
  description = "Deployment environment name."
  default     = "production"
}

variable "vercel_team_slug" {
  type        = string
  description = "Vercel team slug used for OIDC issuer and audience claims."
  default     = "williampepple1s-projects"
}

variable "vercel_project_name" {
  type        = string
  description = "Vercel project name allowed to assume the backend IAM role."
  default     = "fortyevents"
}
