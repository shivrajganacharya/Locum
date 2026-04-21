const sharp = require('sharp');
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const INPUT = path.join(__dirname, '..', 'artifacts', 'demo_video.webp');
const OUTPUT = path.join(__dirname, '..', 'artifacts', 'demo_video.mp4');
const FRAMES_DIR = path.join(__dirname, '..', 'artifacts', '_frames');

async function convert() {
  // Create frames dir
  if (!fs.existsSync(FRAMES_DIR)) fs.mkdirSync(FRAMES_DIR, { recursive: true });

  // Extract frames from animated webp
  const image = sharp(INPUT, { animated: true, pages: -1 });
  const metadata = await image.metadata();
  const pageCount = metadata.pages || 1;
  const width = metadata.width;
  const pageHeight = metadata.pageHeight || metadata.height;

  console.log(`Animated WebP: ${pageCount} frames, ${width}x${pageHeight}`);

  if (pageCount <= 1) {
    console.log('Only 1 frame detected. The WebP may not be properly animated.');
    console.log('The demo_video.webp can still be viewed by opening it in Chrome/Edge browser.');
    // Clean up
    fs.rmSync(FRAMES_DIR, { recursive: true });
    return;
  }

  // Extract each frame
  const rawBuffer = await image.raw().toBuffer();
  const channels = metadata.channels || 4;
  const frameSize = width * pageHeight * channels;

  for (let i = 0; i < pageCount; i++) {
    const frameBuffer = rawBuffer.subarray(i * frameSize, (i + 1) * frameSize);
    const framePath = path.join(FRAMES_DIR, `frame_${String(i).padStart(5, '0')}.png`);
    await sharp(frameBuffer, { raw: { width, height: pageHeight, channels } })
      .png()
      .toFile(framePath);
    if (i % 10 === 0) process.stdout.write(`\rExtracting frame ${i + 1}/${pageCount}`);
  }
  console.log(`\nExtracted ${pageCount} frames`);

  // Use ffmpeg to encode frames to mp4
  const fps = Math.max(2, Math.min(10, Math.round(pageCount / 30))); // ~30s video
  const ffmpegCmd = `ffmpeg -y -framerate ${fps} -i "${FRAMES_DIR}\\frame_%05d.png" -c:v libx264 -pix_fmt yuv420p -movflags faststart -vf "scale=trunc(iw/2)*2:trunc(ih/2)*2" "${OUTPUT}"`;
  console.log('Encoding MP4...');
  execSync(ffmpegCmd, { stdio: 'inherit', env: { ...process.env, Path: process.env.Path } });

  // Clean up frames
  fs.rmSync(FRAMES_DIR, { recursive: true });
  console.log(`\nDone! MP4 saved to: ${OUTPUT}`);
}

convert().catch(console.error);
