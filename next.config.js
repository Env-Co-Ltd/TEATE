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
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'pixabay.com',
      },
      {
        protocol: 'https',
        hostname: 'cdn.pixabay.com',
      }
    ],
    // ローカル画像の最適化を有効にする
    formats: ['image/webp', 'image/avif'],
    domains: ['lh3.googleusercontent.com'],
  },
  // Next.js 15での実験的機能
  experimental: {
    optimizePackageImports: ['framer-motion', 'lucide-react'],
    webVitalsAttribution: ['CLS', 'LCP'],
    serverComponentsExternalPackages: ['@supabase/supabase-js']
  },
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
  eslint: {
    // ビルド時にESLintエラーを無視
    ignoreDuringBuilds: true,
  },
  typescript: {
    // ビルド時にTypeScriptエラーを無視
    ignoreBuildErrors: true,
  },
};

module.exports = nextConfig; // withPWA(nextConfig);