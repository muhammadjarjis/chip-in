# Eval baca struk

1. Taruh struk asli di `eval/private/<id>.jpg|png|webp|pdf`. Folder ini tidak masuk git karena struk berisi data pribadi.
2. Tulis hasil yang benar di `eval/expected/<id>.json` (format `ParsedReceipt`, tanpa nama, alamat, atau data pribadi lain).
3. Jalankan `npx tsx --env-file=.env.local scripts/eval.mts --models google/gemini-2.5-flash-lite,meta/muse-ember,google/gemini-2.5-flash`. Login ke Gateway lewat `VERCEL_OIDC_TOKEN` dari `vercel env pull`, atau `AI_GATEWAY_API_KEY`. Tim di free tier hanya bisa memakai sebagian model.

Target: 30–40 struk, separuh struk kertas (termasuk foto miring, kertas melengkung, tinta pudar), separuh pesanan online.

## Dataset CORD

40 kasus `cord-NNN` berasal dari split test [CORD v2](https://huggingface.co/datasets/naver-clova-ix/cord-v2) (Naver Clova, CC BY 4.0). Kunci jawabannya ada di `eval/expected/cord-*.json`. Fotonya tidak ikut ke git. Untuk mengunduh ulang:

1. Unduh `data/test-00000-of-00001-9c204eb3f4e11791.parquet` (234 MB) ke `eval/private/cord-raw/test.parquet`.
2. Jalankan `python -I scripts/cord-import.py eval/private/cord-raw/test.parquet 40` (perlu `pyarrow`).

Script ini melewati struk yang kunci jawabannya ambigu untuk skema kita: yang punya topping (sub item), yang harganya negatif atau berdesimal, dan yang total barisnya tidak habis dibagi qty.
