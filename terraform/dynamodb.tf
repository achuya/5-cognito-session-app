resource "aws_dynamodb_table" "items" {
  name         = "${var.owner}-${var.project_name}-${var.environment}-items"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "id"

  attribute {
    name = "id"
    type = "S"
  }
}

resource "aws_dynamodb_table_item" "dummy_1" {
  table_name = aws_dynamodb_table.items.name
  hash_key   = aws_dynamodb_table.items.hash_key

  item = jsonencode({
    id   = { S = "item-001" }
    name = { S = "サンプルアイテム1" }
    memo = { S = "これはダミーデータです" }
  })
}

resource "aws_dynamodb_table_item" "dummy_2" {
  table_name = aws_dynamodb_table.items.name
  hash_key   = aws_dynamodb_table.items.hash_key

  item = jsonencode({
    id   = { S = "item-002" }
    name = { S = "サンプルアイテム2" }
    memo = { S = "これもダミーデータです" }
  })
}