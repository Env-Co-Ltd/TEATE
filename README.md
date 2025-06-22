# TE・A・TE - ウェルネス・メンタルヘルス支援PWAアプリ 🐰💙

> **ハッカソン対応版** - うさぎのキャラクターと一緒に、心の健康をサポートするメンタルヘルス支援アプリ

[![Next.js](https://img.shields.io/badge/Next.js-15.0-black)](https://nextjs.org/)
[![Supabase](https://img.shields.io/badge/Supabase-Database-green)](https://supabase.com/)
[![PWA](https://img.shields.io/badge/PWA-Ready-blue)](https://web.dev/progressive-web-apps/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.2-blue)](https://www.typescriptlang.org/)

## 🎯 プロジェクト概要

TE・A・TE（てあて）は、うさぎのキャラクターがユーザーに寄り添い、日々のメンタルヘルスケアをサポートするPWAアプリです。呼吸法、感情記録、AI会話機能を通じて、ユーザーの心の健康を継続的にサポートします。

### 🏆 ハッカソンでの特徴
- **完全動作可能**: 即座にデプロイ・デモ可能
- **多言語対応**: 9言語サポート（日本語、英語、中国語、韓国語など）
- **PWA対応**: オフライン動作、ホーム画面追加可能
- **AI統合**: OpenAI GPT + TTS による自然な会話
- **リアルタイム**: Supabaseによるリアルタイムデータ同期

## 🚀 クイックスタート（ハッカソン用）

### 1. 即座に起動
```bash
# 依存関係インストール
npm install

# 開発サーバー起動
npm run dev
```

### 2. 環境変数設定（オプション）
```bash
# .env.localファイルを作成
cp .env.example .env.local

# 必要に応じてAPIキーを設定
# - OPENAI_API_KEY（AI会話機能用）
# - OPENWEATHER_API_KEY（天気機能用）
# - Supabase設定（データベース用）
```

**注意**: APIキーなしでも基本機能は動作します（モックデータ使用）

### 3. 即座にデプロイ
```bash
# Vercelへのデプロイ
npm run build
# または
vercel --prod
```

## 🎨 主要機能デモ

### 📱 コア機能
1. **Calmモード**: パニック発作時の呼吸誘導（SVG + 音声ガイド）
2. **AIチャット**: うさぎキャラクターとの共感的会話
3. **マインドフルネス**: 日々の振り返りと感謝記録
4. **記録・分析**: 気分の可視化とトレンド分析

### 🌟 技術的ハイライト
- **Framer Motion**: 滑らかなアニメーション
- **Recharts**: インタラクティブなデータ可視化
- **Service Worker**: オフライン対応
- **Responsive Design**: 全デバイス対応

## 🛠 技術スタック

### フロントエンド
- **Next.js 15** - React フレームワーク
- **TypeScript** - 型安全性
- **Tailwind CSS** - スタイリング
- **Framer Motion** - アニメーション

### バックエンド・インフラ
- **Supabase** - データベース・認証
- **OpenAI API** - AI会話・TTS
- **OpenWeatherMap** - 天気情報
- **Vercel** - ホスティング

### PWA機能
- **Service Worker** - オフライン対応
- **Web App Manifest** - ネイティブアプリ体験
- **Push Notifications** - 通知機能

## 📊 データベース設計

```sql
-- 主要テーブル
mood_logs          -- 気分記録
gratitude_logs     -- 感謝・振り返り記録
breathing_sessions -- 呼吸セッション記録
panic_attack_logs  -- パニック発作記録
user_settings      -- ユーザー設定
```

## 🌍 多言語対応

現在サポート言語：
- 🇯🇵 日本語 (ja)
- 🇺🇸 英語 (en)
- 🇨🇳 中国語 (zh)
- 🇰🇷 韓国語 (ko)
- 🇪🇸 スペイン語 (es)
- 🇫🇷 フランス語 (fr)
- 🇩🇪 ドイツ語 (de)
- 🇮🇳 ヒンディー語 (hi)
- 🇸🇦 アラビア語 (ar)

## 🎯 ハッカソン向けデモシナリオ

### シナリオ1: パニック発作対応
1. Calmモードを開く
2. 呼吸アニメーションに合わせて深呼吸
3. BGM選択で432Hzヒーリング音楽
4. セッション終了後、発作記録を保存

### シナリオ2: 日常のメンタルケア
1. ホーム画面で気分スライダー設定
2. うさぎキャラクターとAI会話
3. マインドフルネストレーニング実行
4. 記録画面でデータ可視化確認

### シナリオ3: 多言語・アクセシビリティ
1. 設定画面で言語切り替え
2. 音声ガイダンス（TTS）の動作確認
3. PWA機能（オフライン、ホーム画面追加）

## 🔧 開発者向け情報

### プロジェクト構造
```
app/
├── components/          # 再利用可能コンポーネント
├── providers/          # Context Providers
├── api/               # API Routes
├── (pages)/           # ページコンポーネント
└── globals.css        # グローバルスタイル

core/                  # ビジネスロジック
├── Movie/            # 映画関連（レガシー）
├── Theater/          # 劇場関連（レガシー）
└── shared/           # 共通ユーティリティ

supabase/
└── migrations/       # データベースマイグレーション
```

### 主要コンポーネント
- `BreathingCircle` - 呼吸誘導アニメーション
- `MoodSlider` - 気分記録スライダー
- `WeatherWidget` - 天気情報表示
- `QuickActions` - メイン機能へのナビゲーション

### API エンドポイント
- `/api/openai` - AI会話・TTS
- `/api/translate` - 多言語翻訳
- `/api/weather` - 天気情報取得

## 🚀 デプロイ手順

### Vercel（推奨）
1. GitHubリポジトリをVercelに接続
2. 環境変数を設定
3. 自動デプロイ開始

### 環境変数
```bash
# 必須（基本機能用）
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

# オプション（拡張機能用）
OPENAI_API_KEY=your_openai_key
OPENWEATHER_API_KEY=your_weather_key
```

## 🎨 デザインシステム

### カラーパレット
```css
--primary: #a6daf4;      /* 空色 */
--secondary: #f1bfff;    /* 癒しピンク */
--text: #3a4664;         /* ダークブルー */
--background: #fafbfc;   /* ライトグレー */
```

### デザイン原則
- **やさしさ**: 円形・曲線を多用
- **安心感**: パステルカラー中心
- **直感性**: Apple-levelのUX
- **アクセシビリティ**: 十分なコントラスト比

## 🏆 ハッカソンでのアピールポイント

### 技術的優位性
1. **フルスタック実装**: フロントエンド〜バックエンド〜AI統合
2. **PWA対応**: ネイティブアプリ並みのUX
3. **リアルタイム**: Supabaseによる即座のデータ同期
4. **スケーラブル**: Next.js + TypeScriptによる保守性

### 社会的インパクト
1. **メンタルヘルス**: 現代社会の重要課題に対応
2. **アクセシビリティ**: 多言語対応で幅広いユーザーに対応
3. **継続性**: 日常的に使える設計
4. **科学的根拠**: 432Hzヒーリング、呼吸法など

### ビジネス価値
1. **B2C**: 個人ユーザー向けサブスクリプション
2. **B2B**: 企業の従業員ウェルネスプログラム
3. **B2G**: 自治体のメンタルヘルス施策
4. **API**: 他サービスとの連携可能

## 🤝 チーム・コントリビューション

### 開発体制
- **フロントエンド**: React/Next.js専門
- **バックエンド**: Supabase/API設計
- **デザイン**: UI/UX、アニメーション
- **AI**: OpenAI統合、自然言語処理

### 今後の拡張予定
- [ ] ウェアラブルデバイス連携
- [ ] 医療機関との連携機能
- [ ] コミュニティ機能
- [ ] 機械学習による個人化

## 📞 サポート・連絡先

### ハッカソン期間中
- **デモ**: いつでも実演可能
- **技術質問**: 即座に回答
- **カスタマイズ**: 要件に応じて調整可能

### ライセンス
MIT License - 商用利用可能

---

**TE・A・TE** - あなたの心に、そっと寄り添う🐰💙Heart Aid