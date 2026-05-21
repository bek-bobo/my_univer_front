export const ZONES = {
    // ── ZONE 1: ECO BAR ────────────────────────────────────────────────────
    1: {
        label:"Zone 1", subtitle:"Eco Bar · A Building · Dormitory · OpenArea" ,
        color:"#f59e0b", accent:"#d97706",
        zoneMark:{ n:"1", x:-4, y:11, size:10 },
        // Outer outlines + inner rounded fills (Eco Bar = slanted left trapezoid like reference map)
        blocks:[
            {
                type:"trapezoid",
                pts:"2,18 88,18 88,64 13,64",
                inner:{ x:10, y:22, w:76, h:39, rx:4.8 },
                color:"#f59e0b", label:"ECO BAR", lx:48, ly:40,
            },
            { type:"stall_rect", x:6, y:70, w:82, h:28, innerRx:6.2, color:"#f59e0b", label:"Open Area", lx:45, ly:84 },
            { type:"stall_rect", x:95, y:68, w:17, h:20, innerRx:3.4, color:"#f59e0b", label:"",          lx:83, ly:71 },
        ],
        // Outer border walls / building name lines
        walls:[
            { x1:6, y1:6,  x2:130, y2:6  },// Dormitory top
            { x1:6,y1:0,  x2:6, y2:6 },// right edge upside
            { x1:-10, y1:18,  x2:-10,  y2:98 },   // A Building left
            { x1:-10, y1:18,  x2:-20, y2:18  }, // left line
            { x1:130,y1:35,  x2:130, y2:98 },// right edge
            { x1:130,y1:6,  x2:130, y2:20 },// right edge upside
            { x1:130, y1:35,  x2:150, y2:35  }, //  right parallel
            { x1:130, y1:20,  x2:150, y2:20  }// right parallel
        ],
        wallLabels:[
            { text:"DORMITORY", x:48, y:3,  rot:0,   size:3.35 },
            { text:"A  BUILDING", x:-5, y:60, rot:90, size:3.35 },
        ],
        places:[
            // Eco Bar ichki joylashuv — reja: yuqoridan soat strelkasi bo‘ylab, pastki qator, yon nuqtalar
            {id:"z1-1", name:"Siwafflee",          group:"Eco Bar",    capacity:4, x:22,y:25, marker:"poi"},
            {id:"z1-2", name:"UniversiTea",         group:"Eco Bar",    capacity:4, x:35,y:25, marker:"poi"},
            {id:"z1-3", name:"Сочные шашлыки",     group:"Eco Bar",    capacity:6, x:48,y:25, marker:"poi"},
            {id:"z1-4", name:"Bites of happiness",  group:"Eco Bar",    capacity:4, x:61,y:25, marker:"poi"},
            {id:"z1-5", name:"Top Spot 5",          group:"Eco Bar",    capacity:2, x:74,y:27, marker:"poi"},
            {id:"z1-6", name:"Aromati Delight",     group:"Eco Bar",    capacity:4, x:80,y:42, marker:"poi"},
            {id:"z1-7", name:"Side Spot",           group:"Eco Bar",    capacity:2, x:14,y:42, marker:"poi"},
            {id:"z1-8", name:"Sandwich Lab",        group:"Eco Bar",    capacity:4, x:16,y:58, marker:"poi"},
            {id:"z1-9", name:"Budlager",            group:"Eco Bar",    capacity:4, x:30,y:58, marker:"poi"},
            {id:"z1-10",name:"Eco Craft",           group:"Eco Bar",    capacity:4, x:44,y:58, marker:"poi"},
            {id:"z1-11",name:"Crunchy Crew",        group:"Eco Bar",    capacity:4, x:58,y:58, marker:"poi"},
            {id:"z1-12",name:"MagicCard",           group:"Eco Bar",    capacity:4, x:72,y:58, marker:"poi"},

        ],
    },

    // ── ZONE 2: D & B BUILDINGS ─────────────────────────────────────────────
    2: {
        label:"Zone 2", subtitle:"D Building · B Building",
        color:"#22c55e", accent:"#16a34a",
        zoneMark:{ n:"2", x:88, y:7 },
        blocks:[
            { type:"stall_rect", x:21,y:30, w:72,h:24, innerRx:6, color:"#22c55e", label:"Main Hall", lx:57,ly:46 },
            { type:"stall_rect", x:21,y:65, w:33,h:18, innerRx:4, color:"#22c55e", label:"Block A",   lx:37,ly:71 },
            { type:"stall_rect", x:58,y:65, w:35,h:18, innerRx:4, color:"#22c55e", label:"Block B",   lx:75,ly:71 },
        ],
        walls:[
            { x1:6, y1:30,  x2:6,  y2:97 },   // B BUILDING left
            { x1:-13, y1:30,  x2:6, y2:30  }, // left line
            { x1:110,y1:10,  x2:110, y2:97 },   // B BUILDING right
            { x1:-13, y1:10,  x2:110, y2:10  },   // D BUILDING top-left span
        ],
        wallLabels:[
            { text:"D BUILDING", x:50, y:4,   rot:0,   size:2.35 },
            { text:"B  BUILDING", x:3,  y:55,  rot:-90, size:2.35 },
            { text:"B  BUILDING", x:120, y:55,  rot:90,  size:2.35 },
        ],
        // Asosiy zal yuqori chetida rejadagi qora olmalar (dekor)
        mapDecor:[
            { t:"diamond", x:34, y:34 }, { t:"diamond", x:49, y:34 },
            { t:"diamond", x:64, y:34 }, { t:"diamond", x:79, y:34 },
        ],
        places:[
            // Yuqori qator — oval oshxonalar (sariq chiziq + nuqta)
            {id:"z2-1", name:"Вкус Востока",              group:"Food Court", capacity:6, x:20, y:15, marker:"seat", face:"n"},
            {id:"z2-2", name:"Haftaning sakkizinchi kuni",group:"Food Court", capacity:4, x:32, y:15, marker:"seat", face:"n"},
            {id:"z2-3", name:"Sushi Kushay",              group:"Food Court", capacity:4, x:44, y:15, marker:"seat", face:"n"},
            {id:"z2-4", name:"Blessful Bites",            group:"Food Court", capacity:2, x:55, y:15, marker:"seat", face:"n"},
            {id:"z2-5", name:"Elite Marshmello",          group:"Food Court", capacity:4, x:66, y:15, marker:"seat", face:"n"},
            {id:"z2-6", name:"Nutty Delight",             group:"Study Area", capacity:2, x:-2,  y:27, marker:"seat", face:"s"},
            {id:"z2-7", name:"Sweet Candies",             group:"Study Area", capacity:6, x:77, y:15, marker:"seat", face:"n"},
            // Katta yashil blok ustidagi uch nuqta
            {id:"z2-8",name:"Upper Row 1",                group:"Main Hall",  capacity:2, x:29, y:28, marker:"seat", face:"s"},
            {id:"z2-9",name:"Upper Row 2",               group:"Main Hall",  capacity:2, x:41, y:28, marker:"seat", face:"s"},
            {id:"z2-10",name:"Upper Row 3",               group:"Main Hall",  capacity:2, x:55, y:28, marker:"seat", face:"s"},
            // Ikki pastki blok orasidagi sariq chiziqlar bilan mos — yon markerlar
            {id:"z2-11",name:"Side Booth 1",              group:"B Building", capacity:2, x:12, y:46, marker:"seat", face:"w"},
            {id:"z2-12",name:"Side Booth 2",              group:"B Building", capacity:2, x:12, y:66, marker:"seat", face:"w"},
            {id:"z2-13",name:"Between A B",               group:"B A Building", capacity:2, x:40, y:56, marker:"seat", face:"n"},
            {id:"z2-14",name:"Between A B",               group:"B A Building", capacity:2, x:73, y:56, marker:"seat", face:"n"},

        ],
    },

    // ── ZONE 3: SWIMMING POOL & A BUILDING ──────────────────────────────────
    3: {
        label:"Zone 3", subtitle:"Swimming Pool · A Building",
        color:"#3b82f6", accent:"#1d4ed8",
        zoneMark:{ n:"3", x:135, y:20 },
        blocks:[
            {
                type:"trapezoid",
                pts:"-9,28 43,28 43,52 3,52",
                inner:{ x:0, y:29, w:43, h:21, rx:3.1 },
                color:"#3b82f6", label:"Left Block", lx:22, ly:40,
            },
            {
                type:"trapezoid",
                pts:"60,28 115,28 110,52 60,52",
                inner:{ x:61, y:29, w:50, h:21, rx:3.1 },
                color:"#3b82f6", label:"Right Block", lx:86, ly:39,
            },
            { type:"stall_rect", x:-10,y:62, w:39,h:30, innerRx:4, color:"#3b82f6", label:"A-Block L", lx:10,ly:77 },
            { type:"stall_rect", x:42,y:62, w:50,h:30, innerRx:4, color:"#3b82f6", label:"A-Block R", lx:66,ly:77 },
        ],
        walls:[
            { x1:-19, y1:12,  x2:43, y2:12  },   // SWIMMING POOL left label
            { x1:-30,y1:5,  x2:-19 , y2:12  },   // SWIMMING POOL left-up label
            { x1:60,y1:12,  x2:150, y2:12  },   // SWIMMING POOL right label
            { x1:43,y1:16,  x2:60, y2:16  },   // SWIMMING POOL middle label
            { x1:43,y1:10,  x2:60, y2:10  },   // SWIMMING POOL middle label
            { x1:116,y1:60,  x2:116, y2:100 },   // A BUILDING right wall
            { x1:-20,y1:55,  x2:-20, y2:100 },   // A BUILDING left wall
            { x1:-30,y1:55,  x2:-20, y2:55 },   // A BUILDING left wall
            { x1:116,y1:60,  x2:150, y2:60  },   // walls 3
        ],
        wallLabels:[
            { text:"SWIMMING POOL", x:10, y:6, rot:0,  size:3.35 },
            { text:"SWIMMING POOL", x:100, y:6, rot:0,  size:3.35 },
            { text:"A - BUILDING",   x:135, y:80,  rot:0, size:3.35 },
        ],
        places:[
            // O‘ng blok: yuqori 2 + o‘ng 1 + pastki Sharq
            {id:"z3-1", name:"O'ng Block",     group:"Pool Side",   capacity:4, x:71,y:26, marker:"seat", face:"s"},
            {id:"z3-2", name:"O'ng Block",     group:"Right Block", capacity:4, x:100,y:26, marker:"seat", face:"s"},
            {id:"z3-3", name:"O'ng Block",     group:"Right Block", capacity:4, x:85,y:53, marker:"seat", face:"n"},
            // Chap trapetsiya: yuqori 2, yon 1, egri tomonda 1, pastki 3
            {id:"z3-4", name:"Spot L-1",     group:"Left Block",  capacity:2, x:5,y:26, marker:"seat", face:"s"},
            {id:"z3-5", name:"Spot L-2",     group:"Left Block",  capacity:2, x:34,y:26, marker:"seat", face:"s"},
            {id:"z3-6", name:"Spot R-1",     group:"Left Block",  capacity:4, x:46,y:40, marker:"seat", face:"w"},
            {id:"z3-7", name:"Spot R-3",     group:"Left Block",  capacity:2, x:10,y:54, marker:"seat", face:"n"},
            {id:"z3-8",name:"Spot L-b2",     group:"Left Block",  capacity:2, x:20,y:54, marker:"seat", face:"n"},
            {id:"z3-9",name:"Spot L-b3",     group:"Left Block",  capacity:2, x:30,y:54, marker:"seat", face:"n"},
            // Pastki o‘rta: chap chet bo‘ylab 3 ta vertikal
            {id:"z3-10",name:"Lower L-1",    group:"A Building",  capacity:2, x:-2, y:45, marker:"seat", face:"ne"},
            {id:"z3-11",name:"A-Block 1",    group:"A Building",  capacity:6, x:31,y:77, marker:"seat", face:"w"},
            {id:"z3-12",name:"A-Block 2",    group:"A Building",  capacity:6, x:40,y:70, marker:"seat", face:"e"},
            {id:"z3-13",name:"A-Block 3",    group:"A Building",  capacity:6, x:40,y:85, marker: "seat", face:"e"},
        ],
    },
}
