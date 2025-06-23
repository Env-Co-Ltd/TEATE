# Google OAuth 開発環境設定手順

## Google Cloud Console設定

1. [Google Cloud Console](https://console.cloud.google.com/) にアクセス
2. プロジェクトを選択
3. 「APIs & Services」→「Credentials」
4. 既存のOAuth 2.0クライアントIDを編集
5. **承認済みのリダイレクトURI**に以下を**全て**追加：

### 本番環境用（既存）
```
https://zdiegeugkmnslojrawfe.supabase.co/auth/v1/callback
```

### PC対応用（新規追加）
```
https://zdiegeugkmnslojrawfe.supabase.co/auth/v1/callback?platform=desktop
```

### 開発環境用（新規追加）
```
http://localhost:3000/auth/callback
```

### モバイル対応用（新規追加）
```
https://zdiegeugkmnslojrawfe.supabase.co/auth/v1/callback?mobile=true
https://zdiegeugkmnslojrawfe.supabase.co/auth/v1/callback?mobile=true&platform=ios
https://zdiegeugkmnslojrawfe.supabase.co/auth/v1/callback?mobile=true&platform=android
https://zdiegeugkmnslojrawfe.supabase.co/auth/v1/callback?mobile=true&platform=mobile
```

## 本番環境でのモバイル対応設定

### 本番環境用のリダイレクトURI（重要）
本番環境でPCとモバイル対応を有効にするには、以下のリダイレクトURIも追加してください：

```
# 本番環境のPC対応用
https://zdiegeugkmnslojrawfe.supabase.co/auth/v1/callback?platform=desktop

# 本番環境のモバイル対応用
https://zdiegeugkmnslojrawfe.supabase.co/auth/v1/callback?mobile=true
https://zdiegeugkmnslojrawfe.supabase.co/auth/v1/callback?mobile=true&platform=ios
https://zdiegeugkmnslojrawfe.supabase.co/auth/v1/callback?mobile=true&platform=android
https://zdiegeugkmnslojrawfe.supabase.co/auth/v1/callback?mobile=true&platform=mobile
```

### 本番環境でのAuthorized JavaScript origins
本番環境のドメインも追加してください：
```
https://your-production-domain.com
https://www.your-production-domain.com
```

## 重要: PCとモバイル対応の追加設定

### 1. OAuth同意画面の設定
1. 「OAuth consent screen」タブに移動
2. 「Test users」セクションで、テスト用のGoogleアカウントを追加
3. 「Publishing status」が「Testing」になっていることを確認

### 2. アプリケーションの種類
1. 「Application type」が「Web application」になっていることを確認
2. 「Authorized JavaScript origins」に以下を追加：
```
http://localhost:3000
https://localhost:3000
https://your-production-domain.com
```

### 3. PCとモバイル対応の追加設定
1. 「Advanced settings」セクションで以下を確認：
   - 「Access type」: 「Online」
   - 「Approval prompt」: 「Force」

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

## 本番環境での確認手順

1. **Google Cloud Console設定の確認**
   - 本番環境用のリダイレクトURIが全て追加されていることを確認
   - 設定保存後、5-10分待ってからテスト

2. **本番環境でのテスト**
   - 本番環境のURLでアプリにアクセス
   - デスクトップとモバイルの両方でテスト
   - 異なるブラウザでテスト

3. **PCでの本番環境テスト**
   - PCで本番環境のURLにアクセス
   - 「Googleでログイン」ボタンをクリック
   - Google認証画面が正常に表示されることを確認

4. **モバイルでの本番環境テスト**
   - スマートフォンで本番環境のURLにアクセス
   - 「Googleでログイン」ボタンをタップ
   - Google認証画面が正常に表示されることを確認

## PCとモバイル対応の確認手順

1. **PCでのテスト**
   - PCでアプリにアクセス
   - 「Googleでログイン」ボタンをクリック
   - Google認証画面が正常に表示されることを確認

2. **スマートフォンでのテスト**
   - スマートフォンでアプリにアクセス
   - 「Googleでログイン」ボタンをタップ
   - Google認証画面が正常に表示されることを確認

3. **ブラウザでの注意点**
   - Chrome、Safari、Firefox等でテスト
   - プライベートブラウジングモードを無効にする
   - Cookie設定を有効にする

4. **PCとモバイル特有の設定確認**
   - ブラウザのポップアップブロッカーを無効にする
   - セキュリティ設定でサードパーティCookieを許可する
   - ブラウザの自動リダイレクトを許可する

## PCとモバイルでのGoogle認証問題解決策

### PCではログインできるのにモバイルでできない場合

1. **Google Cloud Consoleの設定確認**
   - 本番環境用のリダイレクトURIが全て追加されていることを確認
   - 特に以下のURLが追加されていることを確認：
   ```
   https://zdiegeugkmnslojrawfe.supabase.co/auth/v1/callback?mobile=true
   https://zdiegeugkmnslojrawfe.supabase.co/auth/v1/callback?mobile=true&platform=ios
   https://zdiegeugkmnslojrawfe.supabase.co/auth/v1/callback?mobile=true&platform=android
   ```

2. **モバイルブラウザの設定確認**
   - Chrome: 設定 → プライバシーとセキュリティ → Cookieとその他のサイトデータ → すべてのCookieを許可
   - Safari: 設定 → Safari → プライバシーとセキュリティ → すべてのCookieを許可
   - Firefox: 設定 → プライバシーとセキュリティ → Cookieとサイトデータ → すべてのCookieを許可

3. **モバイル特有の問題**
   - プライベートブラウジングモードを無効にする
   - ポップアップブロッカーを無効にする
   - セキュリティ設定でサードパーティCookieを許可する
   - ブラウザを最新版に更新する

### モバイルではログインできるのにPCでできない場合

1. **Google Cloud Consoleの設定確認**
   - PC用のリダイレクトURIが追加されていることを確認：
   ```
   https://zdiegeugkmnslojrawfe.supabase.co/auth/v1/callback?platform=desktop
   ```

2. **PCブラウザの設定確認**
   - Chrome: 設定 → プライバシーとセキュリティ → Cookieとその他のサイトデータ → すべてのCookieを許可
   - Firefox: 設定 → プライバシーとセキュリティ → Cookieとサイトデータ → すべてのCookieを許可
   - Edge: 設定 → Cookieとサイトのアクセス許可 → すべてのCookieを許可

3. **PC特有の問題**
   - ポップアップブロッカーを無効にする
   - セキュリティ設定でサードパーティCookieを許可する
   - ブラウザを最新版に更新する

### Chromeなのにインストールできない場合

1. **PWAのインストール要件確認**
   - HTTPS接続であることを確認
   - 有効なmanifest.jsonファイルが存在することを確認
   - Service Workerが登録されていることを確認
   - アプリがインストール可能な状態であることを確認

2. **Chromeでのインストール手順**
   - アドレスバーの右側にある「インストール」アイコンをタップ
   - または、メニュー（⋮）→「アプリをインストール」を選択
   - インストールプロンプトが表示されない場合は、以下を確認：
     - アプリが既にインストールされていないか
     - ブラウザが最新版か
     - ネットワーク接続が安定しているか

3. **PWAインストールのトラブルシューティング**
   - ブラウザのキャッシュとCookieをクリア
   - 別のブラウザで試す（Safari、Firefox等）
   - デバイスを再起動
   - Chromeの設定をリセット

### PCとモバイルでの追加対応策

1. **Googleアカウントの設定確認**
   - Googleアカウントのセキュリティ設定で「安全性の低いアプリのアクセス」を許可
   - 2段階認証が有効な場合、アプリパスワードを使用
   - Googleアカウントのログイン履歴を確認

2. **デバイス固有の設定**
   - **iOS**: 設定 → Safari → プライベートブラウジングを無効
   - **Android**: Chrome設定 → プライバシーとセキュリティ → すべてのCookieを許可
   - **PC**: ブラウザ設定 → プライバシーとセキュリティ → すべてのCookieを許可
   - **両方**: ポップアップとリダイレクトを許可

3. **ネットワーク設定**
   - 安定したWi-Fi接続を使用
   - モバイルデータを使用している場合、制限がないことを確認
   - VPNを使用している場合、一時的に無効にしてテスト

### 緊急時の対応手順

1. **Google Cloud Consoleで新しいOAuth 2.0クライアントを作成**
   ```
   1. 既存のクライアントを削除
   2. 新しいWebアプリケーションクライアントを作成
   3. 全てのリダイレクトURIを追加（PCとモバイルの両方）
   4. 設定保存後、5-10分待つ
   ```

2. **Supabaseの設定を更新**
   ```
   1. 新しいClient IDとClient Secretを設定
   2. 設定保存後、5-10分待つ
   3. PCとモバイルの両方でテスト
   ```

3. **ブラウザの完全リセット**
   ```
   1. ブラウザのキャッシュとCookieを完全にクリア
   2. ブラウザを再起動
   3. アプリを再読み込み
   ```

4. **別のデバイスでテスト**
   ```
   1. 異なるPCやスマートフォンでテスト
   2. 異なるブラウザでテスト
   3. 異なるGoogleアカウントでテスト
   ```

### デバッグ情報の確認

PCやモバイルで問題が発生した場合、以下の情報を確認してください：

1. **ブラウザのコンソールエラー**
   - 開発者ツールでコンソールエラーを確認
   - ネットワークタブでリダイレクトの流れを確認

2. **デバイス情報**
   - ブラウザの種類とバージョン
   - オペレーティングシステムのバージョン
   - デバイスの種類（PC、iPhone、Android等）

3. **エラーメッセージ**
   - 表示されるエラーメッセージの詳細
   - エラーが発生するタイミング

これらの情報を基に、より具体的な解決策を提供できます。

## 本番環境での設定確認チェックリスト

- [ ] 本番環境用のリダイレクトURIが追加されている
- [ ] PC対応用のリダイレクトURIが追加されている
- [ ] モバイル対応用のリダイレクトURIが追加されている
- [ ] Authorized JavaScript originsに本番環境のドメインが追加されている
- [ ] OAuth同意画面でテストユーザーが設定されている
- [ ] Supabaseの設定が正しく更新されている
- [ ] 設定変更後5-10分待っている
- [ ] PCとモバイルの両方でテストしている