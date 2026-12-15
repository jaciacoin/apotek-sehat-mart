#!/usr/bin/env bash
# Deploy server top-up DOKU (Cloudflare Workers + D1, paket gratis) — v5.8.0
# Prasyarat SEKALI: login Cloudflare  →  npx wrangler login   (atau env CLOUDFLARE_API_TOKEN + CLOUDFLARE_ACCOUNT_ID)
# Kunci DOKU dibaca dari env DOKU_CLIENT_ID & DOKU_SECRET_KEY lalu DIPIPE ke "wrangler secret put" — tidak pernah dicetak/ditulis ke file.
set -eo pipefail
cd "$(dirname "$0")"
WR="npx -y wrangler@4"; [ -n "$WRANGLER" ] && WR="$WRANGLER"
[ -n "$DOKU_CLIENT_ID" ] && [ -n "$DOKU_SECRET_KEY" ] || { echo "env DOKU_CLIENT_ID / DOKU_SECRET_KEY belum ada"; exit 1; }
$WR whoami 2>&1 | grep -qi "not authenticated" && { echo "Belum login Cloudflare: jalankan 'npx wrangler login' dulu"; exit 1; }
# 1) kunci web PUBLIK Firebase (bukan rahasia) → wrangler.toml
if grep -q __FIREBASE_WEB_API_KEY__ wrangler.toml; then
  KEY=$(grep -oE "apiKey: *['\"][^'\"]*" ../firebase-config.js | sed -E "s/apiKey: *['\"]//")
  sed -i "s/__FIREBASE_WEB_API_KEY__/$KEY/" wrangler.toml
fi
# 2) database D1
if grep -q __D1_DATABASE_ID__ wrangler.toml; then
  ID=$($WR d1 list --json 2>/dev/null | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{try{const x=JSON.parse(s).find(d=>d.name==='asm-pay');console.log(x?x.uuid:'')}catch(e){console.log('')}})")
  if [ -z "$ID" ]; then ID=$($WR d1 create asm-pay 2>&1 | grep -oE '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}' | head -1); fi
  [ -n "$ID" ] || { echo "Gagal membuat D1"; exit 1; }
  sed -i "s/__D1_DATABASE_ID__/$ID/" wrangler.toml
fi
$WR d1 execute asm-pay --remote --file schema.sql -y
# 3) deploy, lalu secret (dipipe dari env)
OUT=$($WR deploy 2>&1); echo "$OUT" | tail -6
URL=$(echo "$OUT" | grep -oE 'https://asm-pay\.[a-z0-9-]+\.workers\.dev' | head -1)
[ -n "$URL" ] || { echo "URL Worker tidak ditemukan (deploy gagal?)"; exit 1; }
printf %s "$DOKU_CLIENT_ID" | $WR secret put DOKU_CLIENT_ID >/dev/null
printf %s "$DOKU_SECRET_KEY" | $WR secret put DOKU_SECRET_KEY >/dev/null
sleep 3; echo "health: $(curl -s "$URL/health")"
# 4) sambungkan game
sed -i "s#endpoint: '[^']*'#endpoint: '$URL'#" ../payment-config.js
echo "Worker URL       : $URL"
echo "Notification URL : $URL/doku/notify   (daftarkan di DOKU Back Office; juga dikirim otomatis per transaksi via override_notification_url)"
echo "Lalu: commit & push server/wrangler.toml + payment-config.js."
