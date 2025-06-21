# TE・A・TE - ウェルネス・メンタルヘルス支援PWAアプリ

うさぎのキャラクターがユーザーの分身となり、ガーディアンに見守られながら、安心・振り返り・感情表現ができる体験を提供するメンタルヘルス支援アプリです。

## 🎯 主な機能

### 📱 画面構成
- **ホーム** (`/`): 天気・気分スライダー・Safety・トレーニング・日記・うさぎの時間連動表示
- **Safety** (`/safety`): SVG + Framer Motionによる呼吸アニメ／Pixabay音源選択／終了時刻記録
- **トレーニング** (`/training`): 呼吸→振り返り（Yes/No＋選択）→気分入力→記録→うさぎ反応
- **チャット** (`/chat`): OpenAI GPT + TTS による非判断的会話（うさぎと会話 UI）
- **設定** (`/settings`): 言語・ログインモード・通知設定・就寝時間／BGM選択
- **記録** (`/log`): 記録履歴の一覧／グラフ表示（天気・気分・実績）

### 🔗 API連携
- **OpenWeatherMap**: 天気・気温・湿度（言語対応）
- **OpenAI GPT & TTS**: ballad + sympathetic スタイルでの会話とTTS
- **Supabase**: データベース（mood_logs, gratitude_logs, breathing_sessions, user_settings）

### 🧘 主要機能
- **呼吸誘導アニメ**: SVG拡大／縮小＋TTSで「吸って／止めて／吐いて」を多言語再生
- **432Hzヒーリング音楽**: Pixabay音源2種切替可能
- **ナイトモード通知**: ユーザー設定時刻にPWA通知
- **多言語対応**: 日本語・英語対応
- **匿名利用**: ログイン不要で利用可能

## 🚀 セットアップ

### 1. 依存関係のインストール
```bash
npm install
```

### 2. 環境変数の設定
`.env.example`を`.env.local`にコピーして、必要なAPIキーを設定してください：

```bash
cp .env.example .env.local
```

必要なAPIキー：
- Supabase URL & Anon Key
- OpenAI API Key
- OpenWeatherMap API Key

### 3. Supabaseデータベースのセットアップ
Supabaseプロジェクトを作成し、`supabase/migrations/create_tables.sql`を実行してテーブルを作成してください。

### 4. 開発サーバーの起動
```bash
npm run dev
```

## 🎨 デザインシステム

### カラーパレット
- **プライマリ**: `#a6daf4` (空色)
- **セカンダリ**: `#f1bfff` (癒しピンク)
- **テキスト**: `#567194`
- **背景**: `#fafbfc`

### デザイン原則
- やさしい円／光／波紋を使った演出
- 人型ではなく抽象的なデザイン
- 余白・非対称的なレイアウト
- Apple-levelのデザイン美学

## 📦 技術スタック

- **フレームワーク**: Next.js 14
- **データベース**: Supabase
- **スタイリング**: Tailwind CSS
- **アニメーション**: Framer Motion
- **チャート**: Recharts
- **PWA**: next-pwa
- **AI**: OpenAI GPT & TTS
- **天気**: OpenWeatherMap API

## 🔧 主要コンポーネント

### RabbitCharacter
うさぎのキャラクターコンポーネント。時間帯や状態に応じてアニメーションが変化。

### WeatherWidget
現在の天気情報を表示。OpenWeatherMap APIと連携。

### MoodSlider
気分を1-10のスケールで記録するスライダー。

### BreathingAnimation
呼吸誘導のためのSVGアニメーション。

## 📱 PWA機能

- オフライン対応
- ホーム画面への追加
- プッシュ通知（就寝時刻通知）
- バックグラウンド同期

## 🌍 多言語対応

現在対応言語：
- 日本語 (ja)
- 英語 (en)

翻訳ファイルは`app/providers/LanguageProvider.tsx`で管理。

## 🔒 セキュリティ

- Supabase Row Level Security (RLS) 有効
- 匿名ユーザー対応
- クライアントサイドでのデータ暗号化

## 📊 データベーススキーマ

### mood_logs
- ユーザーの日々の気分記録

### gratitude_logs
- 感謝の記録と振り返りの回答

### breathing_sessions
- 呼吸セッションの記録

### user_settings
- ユーザーの設定情報

## 🚀 デプロイ

### Vercel (推奨)
```bash
npm run build
```

### 環境変数の設定
本番環境でも同様の環境変数を設定してください。

## 🤝 コントリビューション

1. フォークしてください
2. フィーチャーブランチを作成してください (`git checkout -b feature/AmazingFeature`)
3. 変更をコミットしてください (`git commit -m 'Add some AmazingFeature'`)
4. ブランチにプッシュしてください (`git push origin feature/AmazingFeature`)
5. プルリクエストを開いてください

## 📄 ライセンス

このプロジェクトはMITライセンスの下で公開されています。

## 🙏 謝辞

- OpenAI - GPT & TTS API
- Supabase - データベース・認証
- OpenWeatherMap - 天気API
- Pixabay - ヒーリング音楽
- Framer Motion - アニメーション