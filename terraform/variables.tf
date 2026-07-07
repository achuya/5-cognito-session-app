variable "aws_region" {
  description = "AWSリージョン"
  type        = string
  default     = "ap-northeast-1"
}

variable "owner" {
  description = "リソース作成者を識別する文字列(共有AWSアカウント内での区別用)"
  type        = string
  default     = "atsuya"
}

variable "project_name" {
  description = "プロジェクト名(リソース名のプレフィックスに使用)"
  type        = string
  default     = "cognito-session-app"
}

variable "environment" {
  description = "環境名(dev, stg, prodなど)"
  type        = string
  default     = "dev"
}

variable "ses_sender_email" {
  description = "Cognitoがメール送信に使う、SESで検証済みのメールアドレス"
  type        = string
}