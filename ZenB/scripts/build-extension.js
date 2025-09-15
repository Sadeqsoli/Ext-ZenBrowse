const fs = require("fs");
const path = require("path");

console.log("🔨 Building ZenBrowse Extension...\n");

// Function to copy file
function copyFile(src, dest) {
  try {
    const destDir = path.dirname(dest);
    if (!fs.existsSync(destDir)) {
      fs.mkdirSync(destDir, { recursive: true });
    }
    fs.copyFileSync(src, dest);
    console.log(`✅ Copied ${src} → ${dest}`);
  } catch (error) {
    console.error(`❌ Failed to copy ${src}:`, error.message);
  }
}

// Files to copy
const filesToCopy = [
  { src: "src/popup/index.html", dest: "dist/src/popup/index.html" },
  { src: "src/options/index.html", dest: "dist/src/options/index.html" },
  { src: "src/pages/suspended.html", dest: "dist/src/pages/suspended.html" },
  { src: "public/manifest.json", dest: "dist/manifest.json" },
  { src: "dist/icons/icon16.svg", dest: "dist/icons/icon16.png" },
  { src: "dist/icons/icon48.svg", dest: "dist/icons/icon48.png" },
  { src: "dist/icons/icon128.svg", dest: "dist/icons/icon128.png" },
];

// Copy all files
filesToCopy.forEach(({ src, dest }) => {
  if (fs.existsSync(src)) {
    copyFile(src, dest);
  } else {
    console.log(`⚠️  Source file not found: ${src}`);
  }
});

// Update HTML files to reference .js files
const htmlFiles = ["dist/src/popup/index.html", "dist/src/options/index.html"];

htmlFiles.forEach((filePath) => {
  if (fs.existsSync(filePath)) {
    try {
      let content = fs.readFileSync(filePath, "utf8");
      content = content.replace(/\.tsx/g, ".js");
      fs.writeFileSync(filePath, content);
      console.log(`✅ Updated ${filePath} to reference .js files`);
    } catch (error) {
      console.error(`❌ Failed to update ${filePath}:`, error.message);
    }
  }
});

console.log("\n🎉 Extension build complete!");
console.log("\n📋 Next steps:");
console.log("1. Go to chrome://extensions/");
console.log('2. Enable "Developer mode"');
console.log('3. Click "Load unpacked" and select the "dist" folder');
