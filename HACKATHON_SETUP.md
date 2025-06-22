# ハッカソン向けセットアップガイド 🏃‍♂️💨

## ⚡ 超高速セットアップ（5分以内）

### 1. 即座に動作確認
```bash
# リポジトリクローン
git clone [repository-url]
cd teate-wellness-app

# 依存関係インストール（2分）
npm install

# 開発サーバー起動（即座）
npm run dev
```

**✅ これだけで基本機能が動作します！**

### 2. 環境変数設定（オプション - 3分）

```bash
# 環境変数ファイル作成
cp .env.example .env.local
```

`.env.local`を編集：
```bash
# Supabase（データベース機能用）
NEXT_PUBLIC_SUPABASE_URL=https://zdiegeugkmnslojrawfe.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# OpenAI（AI会話機能用）
OPENAI_API_KEY=sk-proj-your-key-here

# OpenWeatherMap（天気機能用）
OPENWEATHER_API_KEY=your-weather-key-here
```

**注意**: APIキーなしでもモックデータで動作します！

## 🚀 デプロイ（2分）

### Vercel（推奨）
```bash
# Vercel CLIインストール
npm i -g vercel

# デプロイ
vercel --prod
```

### Netlify
```bash
# ビルド
npm run build

# Netlifyにドラッグ&ドロップ
# または
netlify deploy --prod --dir=.next
```

## 🎯 デモ用データ準備

### 1. モックデータ自動生成
アプリ起動時に自動的にモックデータが生成されます：
- 30日分の気分データ
- サンプル呼吸セッション
- 天気データ（API未設定時）

### 2. リアルデータ（Supabase設定時）
```sql
-- サンプルデータ挿入（オプション）
INSERT INTO mood_logs (user_id, date, score) VALUES
('demo_user', '2024-01-15', 8),
('demo_user', '2024-01-14', 6),
('demo_user', '2024-01-13', 7);
```

## 🎨 カスタマイズポイント

### 1. ブランディング変更
```typescript
// tailwind.config.js
colors: {
  primary: '#your-brand-color',
  secondary: '#your-secondary-color',
}
```

### 2. キャラクター変更
```typescript
// app/components/QuickActions.tsx
const getRabbitImage = () => {
  // 独自キャラクター画像に変更
  return '/your-character.png'
}
```

### 3. 言語追加
```typescript
// app/providers/LanguageProvider.tsx
export const translations = {
  'your.key': {
    ja: '日本語',
    en: 'English',
    'your-lang': 'Your Language'
  }
}
```

## 🔧 トラブルシューティング

### よくある問題

#### 1. npm installエラー
```bash
# Node.jsバージョン確認
node --version  # 18.0.0以上推奨

# キャッシュクリア
npm cache clean --force
rm -rf node_modules package-lock.json
npm install
```

#### 2. ビルドエラー
```bash
# TypeScriptエラー無視（デモ用）
npm run build -- --no-lint

# または型チェックスキップ
export SKIP_TYPE_CHECK=true
npm run build
```

#### 3. Supabase接続エラー
```bash
# 環境変数確認
echo $NEXT_PUBLIC_SUPABASE_URL

# モックモードで動作確認
# .env.localを削除してテスト
```

## 📱 デモ用機能確認

### 1. 基本機能チェックリスト
- [ ] ホーム画面表示
- [ ] 気分スライダー動作
- [ ] Calmモード呼吸アニメーション
- [ ] チャット画面表示
- [ ] 記録画面グラフ表示
- [ ] 設定画面言語切り替え

### 2. PWA機能チェック
- [ ] オフライン動作
- [ ] ホーム画面追加
- [ ] プッシュ通知（HTTPS環境）

### 3. レスポンシブ確認
- [ ] スマートフォン表示
- [ ] タブレット表示
- [ ] デスクトップ表示

## 🎤 プレゼン用スクリプト

### オープニング（30秒）
```
「TE・A・TEは、メンタルヘルスの緊急時から日常ケアまで、
包括的にサポートするPWAアプリです。
うさぎのキャラクターが優しく寄り添い、
科学的根拠に基づいた機能でユーザーをサポートします。」
```

### 技術デモ（2分）
1. **緊急時対応**: Calmモードでパニック発作対応
2. **AI会話**: OpenAI統合による共感的対話
3. **データ可視化**: Rechartsによる美しいグラフ
4. **PWA機能**: オフライン動作とネイティブ体験

### 技術的優位性（1分）
```
「Next.js 15の最新機能、Supabaseによるリアルタイム同期、
OpenAI統合、PWA対応など、最新技術を駆使して
スケーラブルで保守性の高いアプリケーションを実現しています。」
```

## 🏆 ハッカソン戦略

### 1. 技術アピール
- **フルスタック**: フロントエンド〜AI統合まで
- **最新技術**: Next.js 15, Supabase, OpenAI
- **PWA**: ネイティブアプリ並みのUX

### 2. 社会的インパクト
- **メンタルヘルス**: 現代社会の重要課題
- **アクセシビリティ**: 多言語対応
- **科学的根拠**: 432Hz音楽、呼吸法

### 3. ビジネス価値
- **市場性**: メンタルヘルス市場拡大
- **収益モデル**: フリーミアム
- **スケーラビリティ**: B2C/B2B/B2G展開

## 📞 サポート体制

### ハッカソン期間中
- **即座対応**: 技術的質問に即答
- **ライブデモ**: いつでも実演可能
- **カスタマイズ**: 要件に応じて調整

### 連絡先
- **GitHub Issues**: 技術的質問
- **Discord/Slack**: リアルタイム相談

---

**準備完了！** 🚀 ハッカソンで勝利を掴みましょう！