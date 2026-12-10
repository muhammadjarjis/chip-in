# Eval baca struk

1. Taruh struk asli di `eval/private/<id>.jpg|png|webp|pdf`. Folder ini tidak masuk git karena struk berisi data pribadi.
2. Tulis hasil yang benar di `eval/expected/<id>.json` (format `ParsedReceipt`, tanpa nama, alamat, atau data pribadi lain).
3. Jalankan `npx tsx --env-file=.env.local scripts/eval.mts --models google/gemini-2.5-flash-lite,meta/muse-ember,google/gemini-2.5-flash`. Login ke Gateway lewat `VERCEL_OIDC_TOKEN` dari `vercel env pull`, atau `AI_GATEWAY_API_KEY`. Tim di free tier hanya bisa memakai sebagian model.

Target: 30–40 struk, separuh struk kertas (termasuk foto miring, kertas melengkung, tinta pudar), separuh pesanan online.
