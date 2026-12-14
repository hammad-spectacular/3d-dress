# 3d-dress
## La Façon — AI virtual try-on frontend

Vite + React app in this repo root. Try-on calls `POST {VITE_TRYON_API_URL}/tryon`
(multipart `person` + `garment`) and renders the returned JPEG.

Set `VITE_TRYON_API_URL` in Vercel project env vars (Production) — it is baked
into the bundle at build time. `.env.production` ships the Kaggle tunnel URL.
