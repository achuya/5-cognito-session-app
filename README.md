# 5-cognito-session-app

60分で自動ログアウトするWebサービス。Cognito認証 + 2段階認証(メールOTP)を実装する学習用プロジェクト。

## 構成
- 認証: Amazon Cognito
- データ: DynamoDB
- API: API Gateway + Lambda
- フロントエンド: Next.js
- インフラ: Terraform

## ディレクトリ構成
- `terraform/` : インフラ定義
- `backend/` : Lambda関数のソースコード
- `frontend/` : Next.jsアプリケーション
- `docs/` : 設計メモ・課題の回答