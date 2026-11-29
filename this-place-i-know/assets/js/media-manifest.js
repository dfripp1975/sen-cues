/*
 * Media manifest: which real images and videos exist yet.
 * ---------------------------------------------------------------
 * Until a file is listed here, the site draws an illustrated placeholder
 * scene instead, so the demo never shows a broken image or a 404.
 *
 * To add a Gemini image:
 *   1. Generate it with the prompt in docs/GEMINI-MEDIA-PROMPTS.md
 *   2. Save it as assets/img/<key>.jpg (for example assets/img/soho.jpg)
 *   3. Add the key below: images: ['soho', 'london', ...]
 *
 * To add the scroll hero video (Gemini Veo):
 *   1. Encode it with the ffmpeg command in docs/GEMINI-MEDIA-PROMPTS.md
 *   2. Save as assets/video/hero-scrub.mp4 and assets/img/hero-poster.jpg
 *   3. Set heroVideo below to { src, poster, bytes }
 *
 * Stop videos for the tour player: add keys like 'secrets-of-soho-1'
 * to stopVideos and save assets/video/secrets-of-soho-1.mp4.
 */
window.TPIK_MEDIA = {
  images: [],
  heroVideo: null, // e.g. { src: 'assets/video/hero-scrub.mp4', poster: 'assets/img/hero-poster.jpg', bytes: 6500000 }
  stopVideos: []
};
