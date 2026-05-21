import fs from "fs";
const s = fs.readFileSync("src/components/login-register.jsx", "utf8");

const cssStart = s.indexOf("const CSS = `");
const cssEnd = s.indexOf("`;", cssStart) + 2;
const cssBlock = s.slice(cssStart, cssEnd).replace("const CSS = `", "export const GLOBAL_APP_CSS = `");
fs.mkdirSync("src/styles", { recursive: true });
fs.writeFileSync("src/styles/globalAppStyles.js", cssBlock + "\n");

const tsStart = s.indexOf("const TIME_SLOTS = ");
const tsEnd = s.indexOf(";", tsStart) + 1;
const initStart = s.indexOf("const INIT_BOOKED = ");
const initEnd = s.indexOf(";", initStart) + 1;
const mockUsersStart = s.indexOf("const MOCK_USERS = ");
const mockUsersEnd = s.indexOf("];", mockUsersStart) + 2;
const mockBookStart = s.indexOf("const MOCK_BOOKINGS_ADMIN = ");
const mockBookEnd = s.indexOf("];", mockBookStart) + 2;

const out =
    s.slice(tsStart, tsEnd).replace("const TIME_SLOTS", "export const TIME_SLOTS") +
    "\n" +
    s.slice(initStart, initEnd).replace("const INIT_BOOKED", "export const INIT_BOOKED") +
    "\n" +
    s.slice(mockUsersStart, mockUsersEnd).replace("const MOCK_USERS", "export const MOCK_USERS") +
    "\n" +
    s.slice(mockBookStart, mockBookEnd).replace("const MOCK_BOOKINGS_ADMIN", "export const MOCK_BOOKINGS_ADMIN") +
    "\n";
fs.writeFileSync("src/data/mockData.js", out);
console.log("ok rest", cssBlock.length, out.length);
