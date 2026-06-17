const fs = require("fs");
const path = require("path");
const QRCode = require("qrcode-terminal/vendor/QRCode");
const QRErrorCorrectLevel = require("qrcode-terminal/vendor/QRCode/QRErrorCorrectLevel");

const url = process.argv[2];
if (!url) {
  throw new Error("Usage: node scripts/generate-expo-qr.cjs <expo-url>");
}

const qr = new QRCode(-1, QRErrorCorrectLevel.M);
qr.addData(url);
qr.make();

const moduleCount = qr.getModuleCount();
const quietZone = 4;
const cell = 12;
const size = (moduleCount + quietZone * 2) * cell;
const modules = [];

for (let row = 0; row < moduleCount; row += 1) {
  for (let col = 0; col < moduleCount; col += 1) {
    if (qr.isDark(row, col)) {
      modules.push(`<rect x="${(col + quietZone) * cell}" y="${(row + quietZone) * cell}" width="${cell}" height="${cell}"/>`);
    }
  }
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="Expo Go QR for RewardsBah Admin">
  <rect width="100%" height="100%" fill="#fffdf8"/>
  <g fill="#0f6f67">${modules.join("")}</g>
  <text x="50%" y="${size - 12}" text-anchor="middle" font-family="Arial, sans-serif" font-size="16" font-weight="700" fill="#1b2523">RewardsBah Admin Expo Go</text>
</svg>
`;

fs.writeFileSync(path.resolve("expo-go-qr.svg"), svg);
console.log(`QR generated for ${url}`);
