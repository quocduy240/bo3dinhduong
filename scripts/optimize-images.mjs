import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const IMG_DIR = path.resolve("public/img");
const LABEL_RE = /(nhan|sau|mat-ben|lich-dung)/i;

function getRules(relPath) {
  const isLarge = relPath.startsWith("lon/");
  const isLabel = LABEL_RE.test(relPath);
  if (isLarge) {
    return {
      maxWidth: isLabel ? 1280 : 1080,
      jpgQuality: isLabel ? 80 : 78,
      webpQuality: isLabel ? 82 : 78,
    };
  }
  return {
    maxWidth: isLabel ? 840 : 720,
    jpgQuality: isLabel ? 80 : 78,
    webpQuality: isLabel ? 82 : 78,
  };
}

function listJpegs(dir, prefix = "") {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) out.push(...listJpegs(full, rel));
    else if (/\.jpe?g$/i.test(entry.name)) out.push({ full, rel });
  }
  return out;
}

async function run() {
  const files = listJpegs(IMG_DIR);
  let totalBefore = 0;
  let totalJpgAfter = 0;
  let totalWebpAfter = 0;

  for (const { full, rel } of files) {
    const origBuf = fs.readFileSync(full);
    totalBefore += origBuf.length;
    const { maxWidth, jpgQuality, webpQuality } = getRules(rel);
    const meta = await sharp(origBuf).metadata();
    const shouldResize = Boolean(meta.width && meta.width > maxWidth);

    const base = sharp(origBuf).rotate();
    if (shouldResize) {
      base.resize({ width: maxWidth, withoutEnlargement: true });
    }

    const jpgBuf = await base
      .clone()
      .jpeg({ quality: jpgQuality, mozjpeg: true, progressive: true })
      .toBuffer();

    // Chỉ ghi đè JPG nếu nhỏ hơn bản cũ để không bao giờ phình dung lượng
    const finalJpg = jpgBuf.length < origBuf.length ? jpgBuf : origBuf;
    if (finalJpg !== origBuf) fs.writeFileSync(full, finalJpg);
    totalJpgAfter += finalJpg.length;

    const webpPath = full.replace(/\.jpe?g$/i, ".webp");
    const webpBuf = await base
      .clone()
      .webp({ quality: webpQuality, effort: 6, smartSubsample: true })
      .toBuffer();
    if (webpBuf.length < finalJpg.length * 0.95) {
      fs.writeFileSync(webpPath, webpBuf);
      totalWebpAfter += webpBuf.length;
    } else {
      if (fs.existsSync(webpPath)) fs.unlinkSync(webpPath);
      totalWebpAfter += finalJpg.length;
    }

    const outMeta = await sharp(webpBuf).metadata();
    console.log(
      `${rel.padEnd(38)} ${(origBuf.length / 1024).toFixed(1).padStart(6)}KB -> JPG ${(finalJpg.length / 1024).toFixed(1).padStart(6)}KB | WebP ${(webpBuf.length / 1024).toFixed(1).padStart(6)}KB (${outMeta.width}x${outMeta.height})`,
    );
  }

  const pctJpg = ((1 - totalJpgAfter / totalBefore) * 100).toFixed(1);
  const pctWebp = ((1 - totalWebpAfter / totalBefore) * 100).toFixed(1);
  console.log("---");
  console.log(
    `TOTAL (${files.length} files): ${(totalBefore / 1024).toFixed(0)}KB -> JPG ${(totalJpgAfter / 1024).toFixed(0)}KB (-${pctJpg}%) | WebP ${(totalWebpAfter / 1024).toFixed(0)}KB (-${pctWebp}%)`,
  );
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
