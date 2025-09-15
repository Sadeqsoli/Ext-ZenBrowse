import fs from "fs";
import path from "path";
import archiver from "archiver";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function packageExtension() {
  const distPath = path.join(__dirname, "..", "dist");
  const packagePath = path.join(__dirname, "..", "package");

  // Ensure package directory exists
  if (!fs.existsSync(packagePath)) {
    fs.mkdirSync(packagePath, { recursive: true });
  }

  // Create zip file name with timestamp
  const now = new Date();
  const timestamp = now.toISOString().replace(/[:.]/g, "-").split("T")[0];
  const zipName = `zenbrowse-${timestamp}.zip`;
  const zipPath = path.join(packagePath, zipName);

  // Create write stream
  const output = fs.createWriteStream(zipPath);
  const archive = archiver("zip", {
    zlib: { level: 9 }, // Maximum compression
  });

  return new Promise((resolve, reject) => {
    output.on("close", () => {
      console.log(`✅ Extension packaged successfully!`);
      console.log(`📦 Package: ${zipName}`);
      console.log(`📊 Size: ${archive.pointer()} total bytes`);
      console.log(`📁 Location: ${zipPath}`);
      resolve(zipPath);
    });

    archive.on("error", (err) => {
      console.error("❌ Packaging failed:", err);
      reject(err);
    });

    archive.pipe(output);

    // Add the dist directory to the zip
    archive.directory(distPath, false);

    // Add additional files
    const rootFiles = ["package.json", "README.md"];

    rootFiles.forEach((file) => {
      const filePath = path.join(__dirname, "..", file);
      if (fs.existsSync(filePath)) {
        archive.file(filePath, { name: file });
      }
    });

    archive.finalize();
  });
}

async function createManifest() {
  const packageJsonPath = path.join(__dirname, "..", "package.json");
  const manifestPath = path.join(__dirname, "..", "dist", "manifest.json");

  try {
    const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, "utf8"));

    // Read the existing manifest template
    const manifestTemplate = JSON.parse(
      fs.readFileSync(
        path.join(__dirname, "..", "public", "manifest.json"),
        "utf8"
      )
    );

    // Update with package.json data
    const manifest = {
      ...manifestTemplate,
      name: "ZenBrowse",
      description: packageJson.description,
      version: packageJson.version,
    };

    // Write updated manifest
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
    console.log("✅ Manifest updated with package.json data");
  } catch (error) {
    console.error("❌ Failed to update manifest:", error);
  }
}

function validateBuild() {
  const distPath = path.join(__dirname, "..", "dist");
  const requiredFiles = [
    "manifest.json",
    "src/background/background.js",
    "src/popup/index.html",
    "src/options/index.html",
  ];

  const missing = [];

  requiredFiles.forEach((file) => {
    if (!fs.existsSync(path.join(distPath, file))) {
      missing.push(file);
    }
  });

  if (missing.length > 0) {
    console.error("❌ Build validation failed. Missing files:");
    missing.forEach((file) => console.error(`   - ${file}`));
    process.exit(1);
  }

  console.log("✅ Build validation passed");
}

async function main() {
  try {
    console.log("🚀 Starting extension packaging...");

    // Validate build output
    validateBuild();

    // Update manifest
    await createManifest();

    // Package the extension
    await packageExtension();

    console.log("🎉 Extension packaging completed successfully!");
  } catch (error) {
    console.error("💥 Packaging failed:", error);
    process.exit(1);
  }
}

// Run main function if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export { packageExtension, createManifest, validateBuild };
