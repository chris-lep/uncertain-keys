const fs = require("fs");
const path = require("path");

const rootDir = path.resolve(__dirname, "..");
const pkgPath = path.join(rootDir, "package.json");
const citationPath = path.join(rootDir, "CITATION.cff");
const indexPath = path.join(rootDir, "index.html");

const CITATION_VERSION = /^version:[ \t]*(.*)$/m;
const CITATION_DATE = /^date-released:.*$/m;
const INDEX_VERSION = /(<strong>Version:<\/strong>\s*)([^<]+)/;

function readWithPatterns(filePath, patterns) {
  const content = fs.readFileSync(filePath, "utf8");
  for (const pattern of patterns) {
    if (!pattern.test(content)) {
      throw new Error(`${path.basename(filePath)}: no match for ${pattern}`);
    }
  }
  return content;
}

// Local date, to match the date of the release commit
function today() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

const { version } = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
if (!version) {
  throw new Error("package.json version is missing");
}

// Read and check both files first, so a failure leaves neither half-updated
const citation = readWithPatterns(citationPath, [CITATION_VERSION, CITATION_DATE]);
const indexHtml = readWithPatterns(indexPath, [INDEX_VERSION]);

// Keep the release date when the script is rerun for the same version
if (citation.match(CITATION_VERSION)[1].trim() !== version) {
  fs.writeFileSync(
    citationPath,
    citation
      .replace(CITATION_VERSION, `version: ${version}`)
      .replace(CITATION_DATE, `date-released: ${today()}`)
  );
}

fs.writeFileSync(indexPath, indexHtml.replace(INDEX_VERSION, `$1${version}`));
