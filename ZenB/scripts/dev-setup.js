import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function createPlaceholderIcons() {
  const iconsDir = path.join(__dirname, "..", "public", "icons");

  if (!fs.existsSync(iconsDir)) {
    fs.mkdirSync(iconsDir, { recursive: true });
  }

  // Create placeholder SVG icons
  const sizes = [16, 48, 128];
  const svgTemplate = (size) => `
<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#667eea;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#764ba2;stop-opacity:1" />
    </linearGradient>
  </defs>
  <rect width="${size}" height="${size}" rx="${size * 0.2}" fill="url(#grad)"/>
  <text x="50%" y="55%" text-anchor="middle" fill="white" font-family="Arial, sans-serif" font-size="${
    size * 0.4
  }" font-weight="bold">Z</text>
</svg>`;

  sizes.forEach((size) => {
    const svgContent = svgTemplate(size);
    const filePath = path.join(iconsDir, `icon${size}.svg`);
    fs.writeFileSync(filePath, svgContent.trim());
    console.log(`✅ Created placeholder icon: icon${size}.svg`);
  });
}

function validateProjectStructure() {
  const requiredDirs = [
    "src/background",
    "src/content-scripts",
    "src/popup",
    "src/options",
    "src/utils",
    "src/types",
    "src/pages",
    "public/rules",
    "public/icons",
    "scripts",
  ];

  console.log("🔍 Validating project structure...");

  requiredDirs.forEach((dir) => {
    const dirPath = path.join(__dirname, "..", dir);
    if (fs.existsSync(dirPath)) {
      console.log(`✅ ${dir}/`);
    } else {
      console.log(`❌ ${dir}/ (missing)`);
      fs.mkdirSync(dirPath, { recursive: true });
      console.log(`   ➕ Created ${dir}/`);
    }
  });
}

function checkDependencies() {
  const packageJsonPath = path.join(__dirname, "..", "package.json");

  if (!fs.existsSync(packageJsonPath)) {
    console.error("❌ package.json not found!");
    return false;
  }

  const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, "utf8"));
  const requiredDeps = ["react", "react-dom", "webextension-polyfill"];

  const requiredDevDeps = [
    "@types/react",
    "@types/react-dom",
    "@vitejs/plugin-react",
    "typescript",
    "vite",
    "vite-plugin-web-extension",
  ];

  console.log("📦 Checking dependencies...");

  let allGood = true;

  requiredDeps.forEach((dep) => {
    if (packageJson.dependencies && packageJson.dependencies[dep]) {
      console.log(`✅ ${dep}`);
    } else {
      console.log(`❌ ${dep} (missing from dependencies)`);
      allGood = false;
    }
  });

  requiredDevDeps.forEach((dep) => {
    if (packageJson.devDependencies && packageJson.devDependencies[dep]) {
      console.log(`✅ ${dep} (dev)`);
    } else {
      console.log(`❌ ${dep} (missing from devDependencies)`);
      allGood = false;
    }
  });

  return allGood;
}

function main() {
  console.log("🚀 ZenBrowse Development Setup");
  console.log("===============================\n");

  // Validate project structure
  validateProjectStructure();
  console.log("");

  // Create placeholder icons
  createPlaceholderIcons();
  console.log("");

  // Check dependencies
  const depsOk = checkDependencies();
  console.log("");

  if (depsOk) {
    console.log("🎉 Setup complete! You can now run:");
    console.log("   npm run dev     - Start development server");
    console.log("   npm run build   - Build for production");
    console.log("   npm run build-extension - Build and package extension");
  } else {
    console.log("⚠️  Please install missing dependencies with: npm install");
  }
}

// Run main function if this file is executed directly
const isMain = import.meta.url === `file://${__filename}`;
if (isMain) {
  main();
}

export { createPlaceholderIcons, validateProjectStructure, checkDependencies };
