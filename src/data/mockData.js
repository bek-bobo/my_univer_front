export const TIME_SLOTS = ["08:00","09:00","10:00","11:00","12:00","13:00","14:00","15:00","16:00","17:00","18:00"];
export const INIT_BOOKED = new Set(["z1-3","z1-7","z2-3","z2-7","z2-10","z3-1","z3-5","z3-11","z3-21"]);
export const MOCK_USERS = [
    {id:1,name:"Azizbek Karimov",  email:"aziz@uni.uz",  group:"CS-204",role:"student",bookings:3,joined:"2025-09-01",avatar:"🧑‍💻"},
    {id:2,name:"Malika Yusupova",  email:"malika@uni.uz",group:"EC-101",role:"student",bookings:1,joined:"2025-09-03",avatar:"👩‍🎓"},
    {id:3,name:"Sardor Toshmatov", email:"sardor@uni.uz",group:"MM-302",role:"student",bookings:5,joined:"2025-08-28",avatar:"👨‍🎓"},
    {id:4,name:"Nilufar Rashidova",email:"nil@uni.uz",   group:"CS-204",role:"student",bookings:2,joined:"2025-09-10",avatar:"👩‍💻"},
    {id:5,name:"Admin User",       email:"admin@uni.uz", group:"—",     role:"admin",  bookings:0,joined:"2024-01-01",avatar:"🛡️"},
];
export const MOCK_BOOKINGS_ADMIN = [
    {id:101,user:"Azizbek Karimov",  place:"Sprinkle Station",zone:2,date:"2026-04-02",time:"10:00",status:"active"},
    {id:102,user:"Malika Yusupova",  place:"Dolce & Viva",    zone:3,date:"2026-04-02",time:"14:00",status:"active"},
    {id:103,user:"Sardor Toshmatov", place:"Eco Craft",       zone:1,date:"2026-04-01",time:"09:00",status:"completed"},
    {id:104,user:"Sardor Toshmatov", place:"Sweet Candies",   zone:2,date:"2026-04-03",time:"11:00",status:"pending"},
    {id:105,user:"Nilufar Rashidova",place:"Milly Bakery",    zone:3,date:"2026-04-01",time:"13:00",status:"cancelled"},
    {id:106,user:"Azizbek Karimov",  place:"MagicCard",        zone:1,date:"2026-04-04",time:"16:00",status:"pending"},
];

/**
 * Fake group posts — har bir group o'z postlarini ko'rsatadi.
 * API ulanganda bu yerdan groupId bo'yicha fetch qilinadi.
 * media.type: "image" | "video"
 */
export const MOCK_GROUP_POSTS = {
    "Eco Bar": [
        { id:"eb-1", avatar:"🌿", author:"Eco Bar", ts:"2026-04-03 · 14:23", text:"Bugun yangi menyu taqdimoti! 🎉 Yangi taomlarimizni tatib ko'ring — organik ingredientlar, unikal ta'm.", media:{ type:"image", url:"https://picsum.photos/seed/ecobar1/480/260" }, likes:47, comments:8 },
        { id:"eb-2", avatar:"🌿", author:"Eco Bar", ts:"2026-04-02 · 10:11", text:"Hafta oxirigacha maxsus chegirma ☕🍵 Barcha issiq ichimliklar 20% chegirma bilan. Tez boring!", media:null, likes:31, comments:5 },
        { id:"eb-3", avatar:"🌿", author:"Eco Bar", ts:"2026-04-01 · 09:00", text:"Yangi kafeimiz endi rasmiy ochildi! Bizda dam oling, o'qing va rohatlaning 🌱", media:{ type:"image", url:"https://picsum.photos/seed/ecobar3/480/260" }, likes:89, comments:14 },
    ],
    "Food Court": [
        { id:"fc-1", avatar:"🍽️", author:"Food Court", ts:"2026-04-03 · 12:00", text:"Tushlik vaqtida eng zo'r taomlar siz uchun tayyor! Milliy taomlar, xalqaro kuzinlar 😋", media:{ type:"image", url:"https://picsum.photos/seed/foodcourt1/480/260" }, likes:62, comments:12 },
        { id:"fc-2", avatar:"🍽️", author:"Food Court", ts:"2026-04-01 · 08:30", text:"Ertalabki nonushta menyu yangilandi 🥗 Har kuni yangi va foydali taomlar. Keling, kuchingizni oling!", media:null, likes:28, comments:3 },
    ],
    "Study Area": [
        { id:"sa-1", avatar:"📚", author:"Study Area", ts:"2026-04-03 · 09:15", text:"Bugun kechgacha ochiq! Imtihon mavsumida biz siz bilan. Jimdek muhit, tez internet, bepul rozetka 🔌", media:{ type:"image", url:"https://picsum.photos/seed/studyzone/480/260" }, likes:115, comments:22 },
        { id:"sa-2", avatar:"📚", author:"Study Area", ts:"2026-03-30 · 16:00", text:"Guruh studiyalari uchun joy bron qilishni unutmang! Jadval to'lib ketmoqda 📅", media:null, likes:54, comments:9 },
    ],
    "Main Hall": [
        { id:"mh-1", avatar:"🏛️", author:"Main Hall", ts:"2026-04-02 · 11:00", text:"Keyingi oy katta madaniy tadbir bo'ladi! Barcha talabalar taklif etiladi 🎭🎶", media:{ type:"image", url:"https://picsum.photos/seed/mainhall1/480/260" }, likes:203, comments:41 },
        { id:"mh-2", avatar:"🏛️", author:"Main Hall", ts:"2026-04-01 · 15:30", text:"Bugungi leksiya videosi tayyor! Qarang va do'stlaringizga ulashing 🎬", media:{ type:"video", url:"https://picsum.photos/seed/mainhall2/480/260" }, likes:88, comments:7 },
    ],
    "B Building": [
        { id:"bb-1", avatar:"🏢", author:"B Building", ts:"2026-04-03 · 08:00", text:"B binosi yangi jadval bilan ishlaydi. Har dushanba 8:00 dan 20:00 gacha ochiq 🏢", media:null, likes:33, comments:2 },
    ],
    "B A Building": [
        { id:"ba-1", avatar:"🔗", author:"B-A Zone", ts:"2026-04-02 · 13:00", text:"Ikki bino orasidagi birlashuv hududi hozir dam olish joyi sifatida ishga tushdi 🌤️", media:{ type:"image", url:"https://picsum.photos/seed/bazone/480/260" }, likes:19, comments:1 },
    ],
    "Pool Side": [
        { id:"ps-1", avatar:"🏊", author:"Pool Side", ts:"2026-04-03 · 07:00", text:"Ertalabki suzish mashg'ulotlari boshlandi! Sog'lom hayot — baxtli hayot 💪🌊", media:{ type:"image", url:"https://picsum.photos/seed/poolside/480/260" }, likes:74, comments:16 },
        { id:"ps-2", avatar:"🏊", author:"Pool Side", ts:"2026-04-01 · 18:00", text:"Kechki sessiya yangi vaqtga ko'chirildi: 18:30 → 19:00. E'tibor bering! 🕕", media:null, likes:22, comments:4 },
    ],
    "Left Block": [
        { id:"lb-1", avatar:"⬅️", author:"Left Block", ts:"2026-04-02 · 10:00", text:"Bizning blok bugundan boshlab yangi tartibda ishlaydi. Hamma joy bron orqali! 🗺️", media:{ type:"image", url:"https://picsum.photos/seed/leftblock/480/260" }, likes:12, comments:0 },
    ],
    "Right Block": [
        { id:"rb-1", avatar:"➡️", author:"Right Block", ts:"2026-04-03 · 11:30", text:"O'ng blok: yangi stol va stullar o'rnatildi. Qulay muhit uchun harakat qilmoqdamiz ✨", media:{ type:"image", url:"https://picsum.photos/seed/rightblock/480/260" }, likes:38, comments:5 },
    ],
    "A Building": [
        { id:"ab-1", avatar:"🏫", author:"A Building", ts:"2026-04-03 · 09:00", text:"A-Block bugundan boshlab talabalar uchun 24/7 ochiq! 🎓 Xavfsizlik xizmati kecha-kunduz ishlaydi.", media:{ type:"image", url:"https://picsum.photos/seed/abuilding1/480/260" }, likes:156, comments:28 },
        { id:"ab-2", avatar:"🏫", author:"A Building", ts:"2026-04-02 · 14:00", text:"Yangi printer va nusxa ko'chirish xizmati ishga tushdi — 3-qavatda, A-302 xona 🖨️", media:null, likes:91, comments:11 },
        { id:"ab-3", avatar:"🏫", author:"A Building", ts:"2026-03-31 · 17:00", text:"Ko'klam tanlovi natijalari chiqdi! Tabriklaymiz g'oliblarni 🏆🎉", media:{ type:"image", url:"https://picsum.photos/seed/abuilding3/480/260" }, likes:214, comments:47 },
    ],
};
