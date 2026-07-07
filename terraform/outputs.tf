output "user_pool_id" {
  value = aws_cognito_user_pool.main.id
}

output "user_pool_client_id" {
  value = aws_cognito_user_pool_client.web.id
}

output "user_pool_arn" {
  value = aws_cognito_user_pool.main.arn
}

output "aws_region" {
  value = var.aws_region
}

output "api_endpoint" {
  value = aws_apigatewayv2_stage.default.invoke_url
}

output "dynamodb_table_name" {
  value = aws_dynamodb_table.items.name
}

output "lambda_function_name" {
  value = aws_lambda_function.items.function_name
}