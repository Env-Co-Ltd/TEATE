# Google OAuth 開発環境設定手順

## Google Cloud Console設定

1. [Google Cloud Console](https://console.cloud.google.com/) にアクセス
2. プロジェクトを選択
3. 「APIs & Services」→「Credentials」
4. 既存のOAuth 2.0クライアントIDを編集
5. **承認済みのリダイレクトURI**に以下を**両方**追加：

```
# 本番環境用（既存）
https://zdiegeugkmnslojrawfe.supabase.co/auth/v1/callback

# 開発環境用（新規追加）
http://localhost:3000/auth/callback
```

## Supabase設定確認

1. [Supabaseダッシュボード](https://supabase.com/dashboard)
2. プロジェクト選択
3. 「Authentication」→「Providers」
4. 「Google」が有効になっていることを確認
5. Client IDとClient Secretが正しく設定されていることを確認

## 開発環境での確認手順

1. 上記設定完了後、ブラウザを再読み込み
2. 「Googleでログイン」ボタンをクリック
3. Googleの認証画面が表示されることを確認
4. 認証後、アプリに戻ってくることを確認

## トラブルシューティング

### エラー: "redirect_uri_mismatch"
- Google Cloud ConsoleのリダイレクトURIが正しく設定されていない
- 上記の両方のURLが追加されていることを確認

### エラー: "invalid_client"
- SupabaseのClient IDまたはClient Secretが間違っている
- Google Cloud Consoleの値を再確認

### ボタンが表示されない
- Supabase接続テストが失敗している
- 環境変数が正しく設定されていることを確認