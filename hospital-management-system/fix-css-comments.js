// Run from the hospital-management-system folder:  node fix-css-comments.js
// Fixes CSS comments whose opening "/*" is missing (e.g. "Footer Styles */ .footer {").
const fs = require('fs');
const path = require('path');

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]
  );
}

function fixCss(css) {
  let inComment = false;
  let fixes = 0;
  const out = css.split('\n').map((line) => {
    let result = '';
    let i = 0;
    let lineStartInserted = false;
    while (i < line.length) {
      if (!inComment && line.startsWith('/*', i)) {
        inComment = true; result += '/*'; i += 2;
      } else if (inComment && line.startsWith('*/', i)) {
        inComment = false; result += '*/'; i += 2;
      } else if (!inComment && line.startsWith('*/', i) && !lineStartInserted) {
        // stray "*/" with no opening: open the comment at the start of this line's text
        const indent = result.match(/^\s*/)[0];
        result = indent + '/* ' + result.slice(indent.length);
        result += '*/'; i += 2; fixes++; lineStartInserted = true;
      } else {
        result += line[i]; i++;
      }
    }
    return result;
  });
  return { css: out.join('\n'), fixes };
}

let total = 0;
for (const file of walk('src').filter((f) => f.endsWith('.css'))) {
  const before = fs.readFileSync(file, 'utf8');
  const { css, fixes } = fixCss(before);
  if (fixes > 0) {
    fs.writeFileSync(file, css);
    console.log(`Fixed ${fixes} broken comment(s) in ${file}`);
    total += fixes;
  }
}
console.log(total ? `Done. ${total} comment(s) fixed.` : 'No broken comments found.');