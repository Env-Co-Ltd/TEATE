const webpack = require('webpack');

// const withPWA = require('next-pwa')({
//   dest: 'public',
//   register: true,
//   skipWaiting: true,
//   disable: process.env.NODE_ENV === 'development'
// });

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Add transpilePackages to handle core directory modules
  transpilePackages: ['core'],
  // セキュリティヘッダー
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on'
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload'
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN'
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff'
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block'
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin'
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()'
          },
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-eval' 'unsafe-inline'",
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: https: blob:",
              "font-src 'self' data:",
              "connect-src 'self' https://*.supabase.co https://api.openai.com https://api.openweathermap.org",
              "frame-src 'self'",
              "object-src 'none'",
              "base-uri 'self'",
              "form-action 'self'",
              "frame-ancestors 'self'",
              "upgrade-insecure-requests"
            ].join('; ')
          }
        ],
      },
    ]
  },
  images: {
    // Next.js 16: domainsは非推奨、remotePatternsを使用
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'pixabay.com',
      },
      {
        protocol: 'https',
        hostname: 'cdn.pixabay.com',
      },
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
      }
    ],
    // ローカル画像の最適化を有効にする
    formats: ['image/webp', 'image/avif'],
  },
  // Next.js 16での実験的機能
  experimental: {
    optimizePackageImports: ['framer-motion', 'lucide-react']
  },
  // Next.js 16: serverComponentsExternalPackagesはexperimentalから移動
  serverExternalPackages: ['@supabase/supabase-js'],
  // Turbopack設定（Next.js 16のデフォルト）
  // webpack設定がある場合、Turbopackは無効化されるため、webpackを使用する場合はturbopackを設定しない
  // turbopack: {},
  // WebContainer用のwebpack設定
  webpack: (config, { dev, isServer }) => {
    // WebContainer環境でのファイル監視最適化
    if (dev && !isServer) {
      config.watchOptions = {
        poll: 1000,
        aggregateTimeout: 300,
        ignored: /node_modules/,
      }
    }
    
    // SVGサポート
    config.module.rules.push({
      test: /\.svg$/,
      use: ['@svgr/webpack']
    });

    // Ignore critical dependency warning from Supabase realtime client
    config.plugins.push(
      new webpack.IgnorePlugin({
        checkResource(resource) {
          return /.*\/node_modules\/@supabase\/realtime-js\/.*/.test(resource);
        },
      })
    );

    return config
  },
  env: {
    OPENWEATHER_API_KEY: process.env.OPENWEATHER_API_KEY,
  },
  // Next.js 16: eslint設定は非推奨（next.config.jsから削除）
  // ESLint設定は.eslintrc.jsonまたはeslint.config.jsで管理
  typescript: {
    // ビルド時にTypeScriptエラーを無視
    ignoreBuildErrors: true,
  },
};

module.exports = nextConfig; // withPWA(nextConfig);
