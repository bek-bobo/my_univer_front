import fs from "fs";
const s = fs.readFileSync("src/components/login-register.jsx", "utf8");

function sliceBetween(startMarker, endMarker) {
    const a = s.indexOf(startMarker);
    const b = s.indexOf(endMarker, a);
    return s.slice(a, b);
}

const shared = sliceBetween("// SHARED COMPONENTS", "// AUTH PAGE");
fs.writeFileSync("src/components/common/_shared-raw.txt", shared);
