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

# 5-cognito-session-app

60分で自動ログアウトするWebサービス。Amazon Cognitoによる認証・2段階認証(メールOTP)を実装した学習用プロジェクト。

## 構成

- **認証**: Amazon Cognito(ユーザープール、Essentialsプラン、メールMFA)
- **メール送信**: Amazon SES(Cognitoのメールベース認証・MFA配信に使用)
- **データ**: DynamoDB
- **API**: API Gateway(HTTP API)+ Lambda(Python)
- **フロントエンド**: Next.js(App Router)
- **インフラ**: Terraform

## アーキテクチャ

ブラウザ (JS)
│  HttpOnly Cookieを自動送信(JSはトークンに触れない)
▼
Next.jsサーバー (Route Handlers)
│  Cookieからアクセストークンを読み取り、Authorizationヘッダーとして転送
▼
API Gateway (JWT Authorizer で Cognito トークンを検証)
│
▼
Lambda (Python) ──▶ DynamoDB

認証フロー:

1. ユーザーがメール・パスワードで登録(`SignUp`)、メールで届く確認コードでアカウント有効化(`ConfirmSignUp`)
2. ログイン時、メール・パスワードで一次認証(`InitiateAuth` / `USER_PASSWORD_AUTH`)
3. Cognitoから`EMAIL_OTP`のMFAチャレンジが返る。ユーザーがメールで届いたコードを入力(`RespondToAuthChallenge`)
4. 認証成功時、Next.jsサーバーが`AccessToken` / `IdToken` / `RefreshToken`を受け取り、`HttpOnly`・`Secure`・`SameSite=lax`のCookieとしてブラウザに保存する。ブラウザ側のJavaScriptはトークンの中身を一切参照しない
5. データ取得時、ブラウザは自動的にCookieをNext.jsサーバーに送信。サーバーはCookieからアクセストークンを取り出し、`Authorization: Bearer <token>`としてAPI Gatewayに転送する
6. API GatewayのJWT Authorizerがトークンの署名・有効期限・audienceを検証し、問題なければLambdaを呼び出してDynamoDBのデータを返す

## セットアップ

### 前提

- Terraform, AWS CLI(認証設定済み), Node.js, npm がインストール済みであること
- SESで送信元メールアドレスの検証が完了していること(初回`apply`後、確認メールのリンクをクリックする必要あり)

### インフラ構築

```bash
cd terraform
terraform init
terraform apply
```

`terraform.tfvars`に以下を設定する(`terraform.tfvars.example`を参照):
aws_region       = "ap-northeast-1"
owner            = "<自分の識別子>"
project_name     = "cognito-session-app"
environment      = "dev"
ses_sender_email = "<検証済みメールアドレス>"

### フロントエンド

```bash
cd frontend
npm install
```

`.env.local`を作成し、`terraform output`の値を設定する:
AWS_REGION=ap-northeast-1
COGNITO_USER_POOL_ID=<terraform outputのuser_pool_id>
COGNITO_USER_POOL_CLIENT_ID=<terraform outputのuser_pool_client_id>
API_ENDPOINT=<terraform outputのapi_endpoint>

```bash
npm run dev
```

`http://localhost:3000/signup`からサインアップして動作確認する。

---

## 課題の考察

### Q1: tokenの種類とその設計理由

Cognitoは認証成功時に3種類のトークンを発行する。それぞれ役割が異なり、混同すると設計を誤る。

| トークン | 役割 | たとえ |
|---|---|---|
| **AccessToken** | 「このユーザーはAPIを呼ぶ権限がある」ことを証明する。個人情報は最小限で、`scope`や`client_id`を含む | 入館証 |
| **IdToken** | 「このユーザーは誰か」を証明する。メールアドレスなど個人情報(クレーム)を含む | 身分証明書 |
| **RefreshToken** | パスワード・MFAを再入力せずに、新しいAccessToken/IdTokenを再発行してもらうための長期間有効なトークン | 再発行窓口の会員証 |

**なぜ複数に分かれているか**

OAuth2/OIDCの標準的な設計思想として、「APIを呼ぶときは権限証明であるAccessTokenのみを送る」「個人情報を含むIdTokenは、フロントエンドがユーザー情報を表示する用途に留め、バックエンドAPIには送らない」という役割分担がある。個人情報を含むトークンを毎回いろいろなAPIに送りつけることを避ける設計思想である。

**60分の自動ログアウトを実現する設計**

課題の核心は「60分で自動ログアウトする」ことだが、これは単に`access_token_validity = 60`と設定するだけでは実現できない。理由は、RefreshTokenがある限り、AccessTokenが切れてもRefreshTokenを使って裏側で自動的に再発行され続け、ユーザーは気づかないままログイン状態が延長され続けてしまうからである。

これを防ぐには、**RefreshTokenの有効期限もAccessToken/IdTokenと同じ60分に揃える**必要がある。さらに重要な点として、RefreshTokenの有効期限は「最初にログインした時点からの絶対的なカウントダウン」であり、リフレッシュのたびに延長される「スライディングウィンドウ」ではない。そのため、ログインから60分経てば、AccessToken・IdToken・RefreshTokenのすべてが同時に失効し、パスワードとMFAの再入力(完全な再ログイン)が必須になる。

なお、Cognitoの仕様上、RefreshTokenの最短有効期限は1時間(60分)、AccessToken/IdTokenの最短は5分という制約があり、Terraform適用時のバリデーションエラーとして実際に確認した。この制約自体が「Cognitoは1時間未満のセッションを主な用途として想定していない」ことを示しており、今回の課題の「60分」という数字がCognitoのデフォルト挙動と自然に合致するラインであることの裏付けとなった。

**気づいた設計上の落とし穴**

API Gateway(HTTP API)の標準的なJWT Authorizerは、`token_use`クレーム(`"access"`か`"id"`か)を検証しない。そのため、本来APIに送るべきでないIdTokenを送っても、署名とissuer・audienceが正しければ通ってしまう。これは「AccessTokenのみを送るべき」というOAuth2/OIDCの設計思想が、AWSの標準機能だけでは強制されていないことを意味する。厳密に強制したい場合は、Lambda Authorizerで`token_use`を明示的にチェックする実装が必要になる。

### Q2: 頑張ってaccessTokenを取り出して、curlでAPIを直接叩いてみよう / 盗聴された場合の対策

curlでの検証を通して以下を確認した。

- 未認証(トークンなし)でのアクセス → `401 Unauthorized`
- 有効なAccessTokenでのアクセス → `200 OK`、DynamoDBのデータが返る
- 期限切れのAccessTokenでのアクセス → `401 Unauthorized`、`error_description="the token has expired"`
- RefreshTokenを使った再発行 → AccessToken/IdTokenが再発行される(RefreshToken自体は再発行時にはローテーションされず、最初の1個を有効期限まで使い回す実装にした)

**盗聴された場合の対策として実装したこと**

1. **トークンの有効期限を短くする**(検証時は最短の5分、本番は60分)ことで、盗まれても悪用できる時間を限定する
2. **HttpOnly Cookie**によって、そもそもXSS経由でのトークン窃取のリスクを下げる
3. **ログアウト時にCognitoの`GlobalSignOut`を呼ぶ**ことで、RefreshTokenを失効させる

**判明した限界**

`GlobalSignOut`を呼んでCognito側でトークンを無効化しても、盗まれた生のAccessToken自体は、API Gatewayに対しては有効期限が切れるまで通り続けてしまうことを実験で確認した。これはAPI GatewayのJWT Authorizerが署名とexpをローカルで検証するだけで、Cognitoへ問い合わせを行わない仕組みのためである。IdP側には「このトークンは無効化された」とAPI Gatewayに伝える手段がない。

つまり、Cognito標準のJWT Authorizerを使う限り、「ログアウトした瞬間に盗まれたトークンを完全に無効化する」ことは原理的にできない。現実的な対策は「トークンの有効期限を可能な限り短くし、GlobalSignOutでRefreshTokenを失効させることで、それ以上の延長を防ぐ」ことに留まる。より厳密な即時失効を実現するには、失効リストを持つLambda Authorizerを自前で実装する必要があるが、今回はスコープ外とした。

### Q3: ブラウザはaccessTokenをどのような形で保存しているか

JWTはBase64でエンコードされているだけで暗号化はされておらず、誰でもデコードして中身を読める(署名により改ざんは検知できる)。そのため、保存方法自体でトークンを保護する必要がある。

本実装では、**`HttpOnly`・`Secure`(本番のみ)・`SameSite=lax`のCookie**にAccessToken・IdToken・RefreshTokenを保存している。`HttpOnly`により、ブラウザ側のJavaScriptから`document.cookie`等で一切読み取れない。これにより、XSS(クロスサイトスクリプティング)によってページ上で悪意のあるスクリプトが実行されたとしても、トークンを盗み取ることができない。

ただし、API GatewayはAuthorizationヘッダーでのトークン送信を前提としており、HttpOnly Cookieの中身をJavaScriptがAuthorizationヘッダーに詰めることはできない(そもそも読めないため)。この矛盾を解決するため、**Next.jsサーバー(Route Handlers)がブラウザとAPI Gatewayの間を仲介する構成**にした。ブラウザ⇔Next.jsサーバー間はCookieの自動送信、Next.jsサーバー⇔API Gateway間はAuthorizationヘッダーでの送信、という役割分担にすることで、ブラウザ上のJavaScriptが一度もトークンの文字列に触れない設計を実現している。

### Q4: データを取得するまでの流れ

1. ユーザーがログインフォームでメールアドレス・パスワードを入力
2. Next.jsサーバーがCognitoに対して`InitiateAuth`(`USER_PASSWORD_AUTH`)を実行
3. `EMAIL_OTP`のMFAチャレンジが返り、ユーザーがメールで受け取ったコードを入力
4. Next.jsサーバーが`RespondToAuthChallenge`を実行し、Cognitoから3種のトークンを取得
5. Next.jsサーバーがこれらのトークンを`HttpOnly` Cookieとして`Set-Cookie`ヘッダーでブラウザに渡す(レスポンスボディにはトークンを含めない)
6. ユーザーがデータ画面(`/items`)にアクセスすると、ブラウザは自動的にCookieをNext.jsサーバーに送信する
7. Next.jsサーバー(`app/api/items/route.ts`)がCookieからAccessTokenを取り出し、`Authorization: Bearer <token>`ヘッダーを組み立ててAPI Gatewayにリクエストを転送する
8. API GatewayのJWT Authorizerがトークンの署名・issuer・audience・有効期限を検証し、問題なければLambdaを呼び出す
9. LambdaがDynamoDBの`items`テーブルをスキャンし、データと呼び出し元の`sub`(ユーザーID)を含めたレスポンスを返す
10. API Gateway → Next.jsサーバー → ブラウザの順にレスポンスが返り、画面にデータが表示される

---

## 開発中に発生したトラブルと学び

- **`src/`ディレクトリとルート直下の`app/`ディレクトリが共存**し、Next.jsのルーティングがルート直下を優先したためRoute Handlerが404になった。`create-next-app`実行時のデフォルト設定と、後から手動作成したディレクトリ構成にズレが生じたことが原因。対処として全ファイルを`src/app/`に統合した
- **長大なJWT/JWEトークンをターミナルで手動コピー&ペーストすると、転記ミス(文字化けや欠落)が起きやすい**。`jq`でAWS CLIのレスポンスをファイルに保存し、そこから値を取り出す方式に切り替えることで解消した
- **zshは`!`を履歴展開の特殊文字として扱う**ため、パスワードなど特殊文字を含む文字列はシングルクォートで囲む必要がある
- **Cognitoのメール認証(EMAIL_OTP)には`Session`単位で短い有効期限があり**、操作に時間がかかると`NotAuthorizedException: session is expired`になる。メール確認後は即座に次のコマンドを実行する必要がある
- **`GlobalSignOut`はCognito自身のトークン検証(リフレッシュ等)には有効だが、API Gatewayのようにローカルで署名検証だけを行う仕組みには影響しない**。この非対称性はAWSの仕様であり、実装の不備ではない


**「トークンを持っていればアクセスできる」という性質そのものは避けられない**

開発中、curlに`-b "access_token=..."`で直接トークンを渡せばAPIにアクセスできることを確認した。これは一見「Cookieに保存する意味がないのでは」という疑問につながるが、実際にはこの性質はCookie特有の弱点ではなく、Bearerトークン方式全般に共通する避けられない前提である。`localStorage`に保存しようが、JavaScriptのメモリ上に保持しようが、「トークンの値そのものを持っている者が本人とみなされる」という原理は変わらない。

したがって論点は「トークンをどこに保存するか」ではなく、「トークンの値が漏れる経路をどう塞ぐか」に置き換える必要がある。保存方法ごとに比較すると:

| 保存方法 | JSから読めるか | XSSでの窃取リスク |
|---|---|---|
| `localStorage` | 読める | 高い |
| 通常のCookie(`HttpOnly`なし) | 読める | 高い |
| `HttpOnly` Cookie(本実装) | 読めない | 低い |

`HttpOnly` Cookieは「盗まれにくくする」という観点で他の方式より優れているが、万能ではない。実際に想定すべき攻撃経路と対策は以下の通り:

1. **XSS**(悪意のあるスクリプトがページ上で実行され、トークンを読み取る)→ `HttpOnly`属性で対策
2. **通信の盗聴**(暗号化されていない通信を盗み見る)→ `Secure`属性(HTTPS必須化)で対策
3. **CSRF**(他サイトから意図せずCookieを送信させられる)→ `SameSite=lax`属性で対策

これらを組み合わせた「`HttpOnly` + `Secure` + `SameSite` Cookie、かつBFF(Backend For Frontend)がトークンとAPIの橋渡しをする」という構成は、SPA・ブラウザアプリケーションにおける現在の標準的なベストプラクティスであり、`localStorage`にトークンを保存する方式は、XSS対策の観点から現在は推奨されていない。