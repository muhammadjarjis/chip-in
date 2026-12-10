# Eval baca struk

1. Taruh struk asli di `eval/private/<id>.jpg|png|webp|pdf`. Folder ini tidak masuk git karena struk berisi data pribadi.
2. Tulis hasil yang benar di `eval/expected/<id>.json` (format `ParsedReceipt`, tanpa nama, alamat, atau data pribadi lain).
3. Jalankan `npm run eval -- --models anthropic/claude-haiku-5.5,openai/gpt-6-luna,meta/muse-ember,google/gemma-4-31b-it,alibaba/qwen3.8-flash,google/gemini-2.5-flash-lite`. Butuh `AI_GATEWAY_API_KEY`.

Target: 30–40 struk, separuh struk kertas (termasuk foto miring, kertas melengkung, tinta pudar), separuh pesanan online.
