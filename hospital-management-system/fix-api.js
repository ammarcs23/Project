// fix-api.js — run from the folder that contains package.json and src/
const fs   = require("fs");
const path = require("path");

const ROOT   = __dirname;
const SRC    = path.join(ROOT, "src");
const CONFIG = path.join(SRC, "config.js");

if (!fs.existsSync(SRC)) {
  console.error("ERROR: src folder not found. Put fix-api.js next to package.json.");
  process.exit(1);
}

// 0. Backup of src (only once)
const BACKUP = path.join(ROOT, "src_backup_before_fix");
if (!fs.existsSync(BACKUP)) {
  fs.cpSync(SRC, BACKUP, { recursive: true });
  console.log("Backup created: src_backup_before_fix");
}

// 1. config.js
fs.writeFileSync(
  CONFIG,
  [
    "// src/config.js",
    "// \"localhost\" on the laptop, \"192.168.x.x\" on the phone.",
    "const HOST = window.location.hostname;",
    "",
    "export const API_URL  = `http://${HOST}:5000`;",
    "export const API_BASE = `${API_URL}/api`;",
    "",
  ].join("\n")
);
console.log("Written: src/config.js");

// 2. Collect source files
const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]
  );

const files = walk(SRC).filter(
  (f) => /\.(js|jsx)$/.test(f) && f !== CONFIG && !/\.test\./.test(f)
);

const HOST_RE = "http:\\/\\/(?:localhost|127\\.0\\.0\\.1):5000";
const quotedRe = new RegExp("([\"'])" + HOST_RE + "(\\/api)?([^\"'`\\n]*)\\1", "g");
const rawApiRe = new RegExp(HOST_RE + "\\/api", "g");
const rawRe    = new RegExp(HOST_RE, "g");
const oldImportRe = /^[ \t]*import\s*\{[^}]*\}\s*from\s*["'][^"']*\/config["'];?[ \t]*\r?\n/gm;

let changed = 0;

for (const file of files) {
  const original = fs.readFileSync(file, "utf8");
  let code = original;

  // a) "http://localhost:5000/api/..."  ->  `${API_BASE}/...`
  code = code.replace(quotedRe, (m, q, api, rest) =>
    "`${" + (api ? "API_BASE" : "API_URL") + "}" + rest + "`"
  );
  // b) inside template literals
  code = code.replace(rawApiRe, () => "${API_BASE}");
  code = code.replace(rawRe,    () => "${API_URL}");

  // c) file-specific fixes
  if (/BookAppointment\.jsx?$/.test(file)) {
    code = code.replace(/const API\s*=\s*`\$\{API_BASE\}\/patient`;/, "const API = API_BASE;");
    code = code.replace(/const GROQ_KEY\s*=\s*"";[^\n]*/, 'const GROQ_KEY = process.env.REACT_APP_GROQ_KEY || "";');
  }
  if (/Signup1\.jsx?$/.test(file)) {
    code = code.replace(
      "{email:form.email,password:form.password,role:role.toLowerCase()",
      "{email:form.email.trim().toLowerCase(),password:form.password,role:role.toLowerCase()"
    );
    code = code.replace(/\n[ \t]*const \[verifyId,\s*setVerifyId\]\s*=\s*useState\(null\);/, "");
    code = code.replace("setVerifyId(data.userId);", "");
  }

  // d) remove every old config import (even misplaced ones), then add one correct import
  code = code.replace(oldImportRe, "");
  const names = ["API_URL", "API_BASE"].filter((n) => new RegExp("\\b" + n + "\\b").test(code));

  if (names.length) {
    let rel = path.relative(path.dirname(file), CONFIG).replace(/\\/g, "/").replace(/\.js$/, "");
    if (!rel.startsWith(".")) rel = "./" + rel;
    const importLine = `import { ${names.join(", ")} } from "${rel}";`;

    const eol   = code.includes("\r\n") ? "\r\n" : "\n";
    const lines = code.split(/\r?\n/);
    let last = -1;
    lines.forEach((l, i) => {
      if (/^import\s.+from\s+["'][^"']+["'];?\s*$/.test(l)) last = i;
      else if (/^import\s+["'][^"']+["'];?\s*$/.test(l)) last = i;
      else if (/^\}\s*from\s+["'][^"']+["'];?\s*$/.test(l)) last = i;
    });
    lines.splice(last + 1, 0, importLine);
    code = lines.join(eol);
  }

  if (code !== original) {
    fs.writeFileSync(file, code, "utf8");
    changed++;
    console.log("Updated:", path.relative(ROOT, file));
  }
}

console.log("\nFiles updated:", changed);

// 3. Report anything that still points to localhost
let left = 0;
for (const file of files) {
  fs.readFileSync(file, "utf8").split(/\r?\n/).forEach((line, i) => {
    if (/localhost|127\.0\.0\.1/.test(line)) {
      left++;
      console.log("STILL HAS localhost ->", path.relative(ROOT, file) + ":" + (i + 1) + "  " + line.trim().slice(0, 100));
    }
  });
}
console.log(left === 0 ? "\nAll clean: no localhost left in src." : "\nCheck the lines above.");