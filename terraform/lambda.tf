# Lambda実行ロール
data "aws_iam_policy_document" "lambda_assume_role" {
  statement {
    actions = ["sts:AssumeRole"]
    principals {
      type        = "Service"
      identifiers = ["lambda.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "lambda_exec" {
  name               = "${var.owner}-${var.project_name}-${var.environment}-lambda-exec-role"
  assume_role_policy = data.aws_iam_policy_document.lambda_assume_role.json
}

# CloudWatch Logsへの書き込み権限(基本ログ出力用)
resource "aws_iam_role_policy_attachment" "lambda_basic_logging" {
  role       = aws_iam_role.lambda_exec.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"
}

# DynamoDBの当該テーブルのみ読み取り可能な最小権限ポリシー
data "aws_iam_policy_document" "lambda_dynamodb_read" {
  statement {
    actions   = ["dynamodb:Scan", "dynamodb:GetItem", "dynamodb:Query"]
    resources = [aws_dynamodb_table.items.arn]
  }
}

resource "aws_iam_role_policy" "lambda_dynamodb_read" {
  name   = "${var.owner}-${var.project_name}-${var.environment}-lambda-dynamodb-read"
  role   = aws_iam_role.lambda_exec.id
  policy = data.aws_iam_policy_document.lambda_dynamodb_read.json
}

# Lambdaコードのzip化
data "archive_file" "items_lambda" {
  type        = "zip"
  source_dir  = "${path.module}/../backend/lambda/items"
  output_path = "${path.module}/build/items_lambda.zip"
}

resource "aws_lambda_function" "items" {
  function_name    = "${var.owner}-${var.project_name}-${var.environment}-items"
  role             = aws_iam_role.lambda_exec.arn
  handler          = "handler.handler"
  runtime          = "python3.13"
  filename         = data.archive_file.items_lambda.output_path
  source_code_hash = data.archive_file.items_lambda.output_base64sha256
  timeout          = 10

  environment {
    variables = {
      TABLE_NAME = aws_dynamodb_table.items.name
    }
  }
}