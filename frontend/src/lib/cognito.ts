import {
  CognitoIdentityProviderClient,
  SignUpCommand,
  ConfirmSignUpCommand,
  InitiateAuthCommand,
  RespondToAuthChallengeCommand,
  GlobalSignOutCommand,
} from "@aws-sdk/client-cognito-identity-provider";

const client = new CognitoIdentityProviderClient({
  region: process.env.AWS_REGION,
});

const CLIENT_ID = process.env.COGNITO_USER_POOL_CLIENT_ID!;

/**
 * 新規ユーザー登録
 * CLIで実行した `aws cognito-idp sign-up` と同じ処理
 */
export async function signUp(email: string, password: string) {
  const command = new SignUpCommand({
    ClientId: CLIENT_ID,
    Username: email,
    Password: password,
  });
  return client.send(command);
}

/**
 * サインアップ後のメール確認コードで有効化
 * CLIで実行した `aws cognito-idp confirm-sign-up` と同じ処理
 */
export async function confirmSignUp(email: string, code: string) {
  const command = new ConfirmSignUpCommand({
    ClientId: CLIENT_ID,
    Username: email,
    ConfirmationCode: code,
  });
  return client.send(command);
}

/**
 * ログイン開始(メール・パスワード認証)
 * 成功すると EMAIL_OTP チャレンジが返る想定
 */
export async function login(email: string, password: string) {
  const command = new InitiateAuthCommand({
    ClientId: CLIENT_ID,
    AuthFlow: "USER_PASSWORD_AUTH",
    AuthParameters: {
      USERNAME: email,
      PASSWORD: password,
    },
  });
  return client.send(command);
}

/**
 * メールOTPコードでMFAチャレンジに応答する
 * session は login() のレスポンスに含まれる Session をそのまま渡す
 */
export async function respondToEmailOtp(
  email: string,
  code: string,
  session: string
) {
  const command = new RespondToAuthChallengeCommand({
    ClientId: CLIENT_ID,
    ChallengeName: "EMAIL_OTP",
    Session: session,
    ChallengeResponses: {
      USERNAME: email,
      EMAIL_OTP_CODE: code,
    },
  });
  return client.send(command);
}

/**
 * リフレッシュトークンで新しいアクセストークン・IDトークンを取得
 */
export async function refreshTokens(refreshToken: string) {
  const command = new InitiateAuthCommand({
    ClientId: CLIENT_ID,
    AuthFlow: "REFRESH_TOKEN_AUTH",
    AuthParameters: {
      REFRESH_TOKEN: refreshToken,
    },
  });
  return client.send(command);
}

/**
 * アクセストークンを使って、Cognito側でそのユーザーの全トークンを失効させる
 * (アクセストークン・IDトークン・リフレッシュトークンすべてが即座に無効になる)
 */
export async function globalSignOut(accessToken: string) {
  const command = new GlobalSignOutCommand({
    AccessToken: accessToken,
  });
  return client.send(command);
}