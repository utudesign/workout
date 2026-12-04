import sharp from "sharp";
const svg = (size, pad) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="${pad ? 0 : 110}" fill="#121317"/>
  <g transform="translate(256 256) rotate(-30)">
    <rect x="-150" y="-18" width="300" height="36" rx="12" fill="#b6e34a"/>
    <rect x="-175" y="-85" width="56" height="170" rx="18" fill="#b6e34a"/>
    <rect x="119" y="-85" width="56" height="170" rx="18" fill="#b6e34a"/>
    <rect x="-215" y="-55" width="40" height="110" rx="14" fill="#8fbf2a"/>
    <rect x="175" y="-55" width="40" height="110" rx="14" fill="#8fbf2a"/>
  </g>
</svg>`);
for (const [name, size, pad] of [["icon-192.png", 192], ["icon-512.png", 512], ["apple-touch-icon.png", 180, true], ["favicon.png", 64]]) {
  await sharp(svg(size, pad)).resize(size, size).png().toFile(`public/${name}`);
}
console.log("icons ok");
