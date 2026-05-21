import fs from "fs";
const s = fs.readFileSync("src/components/login-register.jsx", "utf8");
const start = s.indexOf("const ZONES = ");
const brace = s.indexOf("{", start);
let depth = 0;
let end = -1;
for (let k = brace; k < s.length; k++) {
    if (s[k] === "{") depth++;
    if (s[k] === "}") {
        depth--;
        if (depth === 0) {
            end = k + 1;
            break;
        }
    }
}
const body = s.slice(start, end).replace("const ZONES", "export const ZONES");
fs.mkdirSync("src/data", { recursive: true });
fs.writeFileSync("src/data/zones.js", body + "\n");
console.log("ok zones", body.length);
