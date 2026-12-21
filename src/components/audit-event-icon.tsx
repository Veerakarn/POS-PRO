import { createElement } from "react";

type IconNode = [string, Record<string, string>];
const icons: Record<string, IconNode[]> = {
  "Undo2": [
    [
      "path",
      {
        "d": "M4 9h10.5a5.5 5.5 0 015.5 5.5 5.5 5.5 0 01-5.5 5.5H11",
        "key": "1mdgp7"
      }
    ],
    [
      "path",
      {
        "d": "M9 14 4 9l5-5",
        "key": "102s5s"
      }
    ]
  ],
  "TicketPercent": [
    [
      "path",
      {
        "d": "M15 15h.01",
        "key": "lqbp3k"
      }
    ],
    [
      "path",
      {
        "d": "m15 9-6 6",
        "key": "1uzhvr"
      }
    ],
    [
      "path",
      {
        "d": "M2 9a3 3 0 110 6v2a2 2 0 002 2h16a2 2 0 002-2v-2a3 3 0 110-6V7a2 2 0 00-2-2H4a2 2 0 00-2 2Z",
        "key": "ic3il0"
      }
    ],
    [
      "path",
      {
        "d": "M9 9h.01",
        "key": "1q5me6"
      }
    ]
  ],
  "CirclePercent": [
    [
      "path",
      {
        "d": "M15 15h.01",
        "key": "lqbp3k"
      }
    ],
    [
      "path",
      {
        "d": "m15 9-6 6",
        "key": "1uzhvr"
      }
    ],
    [
      "path",
      {
        "d": "M9 9h.01",
        "key": "1q5me6"
      }
    ],
    [
      "circle",
      {
        "cx": "12",
        "cy": "12",
        "r": "10",
        "key": "1mglay"
      }
    ]
  ],
  "UserRoundCheck": [
    [
      "path",
      {
        "d": "m16 19 2 2 4-4",
        "key": "1b14m6"
      }
    ],
    [
      "path",
      {
        "d": "M2 21a8 8 0 0113.292-6",
        "key": "1ptuo4"
      }
    ],
    [
      "circle",
      {
        "cx": "10",
        "cy": "8",
        "r": "5",
        "key": "o932ke"
      }
    ]
  ],
  "Gift": [
    [
      "path",
      {
        "d": "M12 7v14",
        "key": "1akyts"
      }
    ],
    [
      "path",
      {
        "d": "M20 11v8a2 2 0 01-2 2H6a2 2 0 01-2-2v-8",
        "key": "1npcgb"
      }
    ],
    [
      "path",
      {
        "d": "M7.5 7a1 1 0 010-5A4.8 8 0 0112 7a4.8 8 0 014.5-5 1 1 0 010 5",
        "key": "e295nn"
      }
    ],
    [
      "rect",
      {
        "x": "3",
        "y": "7",
        "width": "18",
        "height": "4",
        "rx": "1",
        "key": "1hberx"
      }
    ]
  ],
  "SquareAxisVertical": [
    [
      "path",
      {
        "d": "M12 2v20",
        "key": "t6zp3m"
      }
    ],
    [
      "path",
      {
        "d": "M16 3h3a2 2 0 012 2v14a2 2 0 01-2 2h-3",
        "key": "q16ksw"
      }
    ],
    [
      "path",
      {
        "d": "M8 3H5a2 2 0 00-2 2v14a2 2 0 002 2h3",
        "key": "1dq0tq"
      }
    ]
  ],
  "FileXCorner": [
    [
      "path",
      {
        "d": "M11 22H6a2 2 0 01-2-2V4a2 2 0 012-2h8a2.4 2.4 0 011.706.706l3.588 3.588A2.4 2.4 0 0120 8v5",
        "key": "9o9k36"
      }
    ],
    [
      "path",
      {
        "d": "M14 2v5a1 1 0 001 1h5",
        "key": "9v5fu7"
      }
    ],
    [
      "path",
      {
        "d": "m15 17 5 5",
        "key": "36xl1x"
      }
    ],
    [
      "path",
      {
        "d": "m20 17-5 5",
        "key": "vdz27y"
      }
    ]
  ],
  "DoorOpen": [
    [
      "path",
      {
        "d": "M10 21H2",
        "key": "1sthdo"
      }
    ],
    [
      "path",
      {
        "d": "M10 3H7a2 2 0 00-2 2v16",
        "key": "15gt7x"
      }
    ],
    [
      "path",
      {
        "d": "M14 12h.01",
        "key": "1jfl7z"
      }
    ],
    [
      "path",
      {
        "d": "M19 21V5a2 2 0 00-1.675-1.974l-6.163-1.013A1 1 0 0010 3v18a1 1 0 001.124.992z",
        "key": "tyvg9a"
      }
    ],
    [
      "path",
      {
        "d": "M22 21h-3",
        "key": "1ec3tr"
      }
    ]
  ],
  "DoorClosed": [
    [
      "path",
      {
        "d": "M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16",
        "key": "4uynto"
      }
    ],
    [
      "path",
      {
        "d": "M2 21h20",
        "key": "1nyx9w"
      }
    ],
    [
      "path",
      {
        "d": "M9 12h.01",
        "key": "157uk2"
      }
    ]
  ],
  "SlidersHorizontal": [
    [
      "path",
      {
        "d": "M10 5H3",
        "key": "1qgfaw"
      }
    ],
    [
      "path",
      {
        "d": "M12 19H3",
        "key": "yhmn1j"
      }
    ],
    [
      "path",
      {
        "d": "M14 3v4",
        "key": "1sua03"
      }
    ],
    [
      "path",
      {
        "d": "M16 17v4",
        "key": "1q0r14"
      }
    ],
    [
      "path",
      {
        "d": "M21 12h-9",
        "key": "1o4lsq"
      }
    ],
    [
      "path",
      {
        "d": "M21 19h-5",
        "key": "1rlt1p"
      }
    ],
    [
      "path",
      {
        "d": "M21 5h-7",
        "key": "1oszz2"
      }
    ],
    [
      "path",
      {
        "d": "M8 10v4",
        "key": "tgpxqk"
      }
    ],
    [
      "path",
      {
        "d": "M8 12H3",
        "key": "a7s4jb"
      }
    ]
  ],
  "CreditCardPlus": [
    [
      "path",
      {
        "d": "M16 17h6",
        "key": "1ook5g"
      }
    ],
    [
      "path",
      {
        "d": "M19 14v6",
        "key": "1ckrd5"
      }
    ],
    [
      "path",
      {
        "d": "M22 10H2",
        "key": "jawrgs"
      }
    ],
    [
      "path",
      {
        "d": "M22 11.354V7a2 2 0 00-2-2H4a2 2 0 00-2 2v10a2 2 0 002 2h8.536",
        "key": "19x2x0"
      }
    ],
    [
      "path",
      {
        "d": "M6 14h2",
        "key": "mk7k0u"
      }
    ]
  ],
  "CircleX": [
    [
      "path",
      {
        "d": "m15 9-6 6",
        "key": "1uzhvr"
      }
    ],
    [
      "path",
      {
        "d": "m9 9 6 6",
        "key": "z0biqf"
      }
    ],
    [
      "circle",
      {
        "cx": "12",
        "cy": "12",
        "r": "10",
        "key": "1mglay"
      }
    ]
  ],
  "CookingPot": [
    [
      "path",
      {
        "d": "M2 12h20",
        "key": "9i4pu4"
      }
    ],
    [
      "path",
      {
        "d": "M20 12v8a2 2 0 01-2 2H6a2 2 0 01-2-2v-8",
        "key": "rp4j2g"
      }
    ],
    [
      "path",
      {
        "d": "m4 8 16-4",
        "key": "16g0ng"
      }
    ],
    [
      "path",
      {
        "d": "m8.86 6.78-.45-1.81a2 2 0 011.45-2.43l1.94-.48a2 2 0 012.43 1.46l.45 1.8",
        "key": "gwrkmy"
      }
    ]
  ],
  "Eye": [
    [
      "path",
      {
        "d": "M2.062 12.348a1 1 0 010-.696 10.75 10.75 0 0119.876 0 1 1 0 010 .696 10.75 10.75 0 01-19.876 0",
        "key": "1jfkij"
      }
    ],
    [
      "circle",
      {
        "cx": "12",
        "cy": "12",
        "r": "3",
        "key": "1v7zrd"
      }
    ]
  ],
  "EyeOff": [
    [
      "path",
      {
        "d": "M10.733 5.076a10.744 10.744 0 0111.205 6.575 1 1 0 010 .696 10.8 10.8 0 01-1.444 2.49",
        "key": "1u7vwe"
      }
    ],
    [
      "path",
      {
        "d": "M14.084 14.158a3 3 0 01-4.242-4.242",
        "key": "1d4efa"
      }
    ],
    [
      "path",
      {
        "d": "M17.479 17.499a10.75 10.75 0 01-15.417-5.151 1 1 0 010-.696 10.75 10.75 0 014.446-5.143",
        "key": "s3149l"
      }
    ],
    [
      "path",
      {
        "d": "m2 2 20 20",
        "key": "1ooewy"
      }
    ]
  ],
  "Utensils": [
    [
      "path",
      {
        "d": "M21 15v7",
        "key": "i8yxwx"
      }
    ],
    [
      "path",
      {
        "d": "M21 15V2a5 5 0 00-5 5v6c0 1.1.9 2 2 2Z",
        "key": "1h647m"
      }
    ],
    [
      "path",
      {
        "d": "M3 2v7c0 1.1.9 2 2 2h4a2 2 0 002-2V2",
        "key": "388xpn"
      }
    ],
    [
      "path",
      {
        "d": "M7 2v20",
        "key": "1473qp"
      }
    ]
  ],
  "ArrowRightLeft": [
    [
      "path",
      {
        "d": "m16 3 4 4-4 4",
        "key": "1x1c3m"
      }
    ],
    [
      "path",
      {
        "d": "M20 7H4",
        "key": "zbl0bi"
      }
    ],
    [
      "path",
      {
        "d": "M4 17h16",
        "key": "g4d7ey"
      }
    ],
    [
      "path",
      {
        "d": "m8 21-4-4 4-4",
        "key": "h9nckh"
      }
    ]
  ],
  "SquareArrowUpLeftEnter": [
    [
      "path",
      {
        "d": "M15.33 21H5a2 2 0 01-2-2V5a2 2 0 012-2h14a2 2 0 012 2v10.33",
        "key": "3n2f2h"
      }
    ],
    [
      "path",
      {
        "d": "M17 11h-6v6",
        "key": "kz3xz6"
      }
    ],
    [
      "path",
      {
        "d": "m20 20-9-9",
        "key": "1m8bb4"
      }
    ]
  ],
  "Receipt": [
    [
      "path",
      {
        "d": "M12 17V7",
        "key": "pyj7ub"
      }
    ],
    [
      "path",
      {
        "d": "M16 8h-6a2 2 0 000 4h4a2 2 0 010 4H8",
        "key": "10k6ru"
      }
    ],
    [
      "path",
      {
        "d": "M4 3a1 1 0 011-1 1.3 1.3 0 01.7.2l.933.6a1.3 1.3 0 001.4 0l.934-.6a1.3 1.3 0 011.4 0l.933.6a1.3 1.3 0 001.4 0l.933-.6a1.3 1.3 0 011.4 0l.934.6a1.3 1.3 0 001.4 0l.933-.6A1.3 1.3 0 0119 2a1 1 0 011 1v18a1 1 0 01-1 1 1.3 1.3 0 01-.7-.2l-.933-.6a1.3 1.3 0 00-1.4 0l-.934.6a1.3 1.3 0 01-1.4 0l-.933-.6a1.3 1.3 0 00-1.4 0l-.933.6a1.3 1.3 0 01-1.4 0l-.934-.6a1.3 1.3 0 00-1.4 0l-.933.6a1.3 1.3 0 01-.7.2 1 1 0 01-1-1z",
        "key": "1x3pw4"
      }
    ]
  ],
  "QrCode": [
    [
      "path",
      {
        "d": "M12 16v.01",
        "key": "133mhm"
      }
    ],
    [
      "path",
      {
        "d": "M12 21v-1",
        "key": "1880an"
      }
    ],
    [
      "path",
      {
        "d": "M12 3h.01",
        "key": "n36tog"
      }
    ],
    [
      "path",
      {
        "d": "M12 7v3a2 2 0 01-2 2H7",
        "key": "35jpfo"
      }
    ],
    [
      "path",
      {
        "d": "M16 12h1",
        "key": "1slzba"
      }
    ],
    [
      "path",
      {
        "d": "M21 12v.01",
        "key": "1lwtk9"
      }
    ],
    [
      "path",
      {
        "d": "M21 16h-3a2 2 0 00-2 2v3",
        "key": "179bod"
      }
    ],
    [
      "path",
      {
        "d": "M21 21v.01",
        "key": "ents32"
      }
    ],
    [
      "path",
      {
        "d": "M3 12h.01",
        "key": "nlz23k"
      }
    ],
    [
      "rect",
      {
        "x": "16",
        "y": "3",
        "width": "5",
        "height": "5",
        "rx": "1",
        "key": "1narh3"
      }
    ],
    [
      "rect",
      {
        "x": "3",
        "y": "16",
        "width": "5",
        "height": "5",
        "rx": "1",
        "key": "1ovwlo"
      }
    ],
    [
      "rect",
      {
        "x": "3",
        "y": "3",
        "width": "5",
        "height": "5",
        "rx": "1",
        "key": "fue5ao"
      }
    ]
  ],
  "Monitor": [
    [
      "line",
      {
        "x1": "12",
        "y1": "17",
        "x2": "12",
        "y2": "21",
        "key": "1v4d7v"
      }
    ],
    [
      "line",
      {
        "x1": "8",
        "y1": "21",
        "x2": "16",
        "y2": "21",
        "key": "bcbiac"
      }
    ],
    [
      "rect",
      {
        "x": "2",
        "y": "3",
        "width": "20",
        "height": "14",
        "rx": "2",
        "key": "x3v2xh"
      }
    ]
  ],
  "Smartphone": [
    [
      "path",
      {
        "d": "M12 18h.01",
        "key": "mhygvu"
      }
    ],
    [
      "rect",
      {
        "x": "6",
        "y": "2",
        "width": "12",
        "height": "20",
        "rx": "2",
        "ry": "2",
        "key": "681lq1"
      }
    ]
  ],
  "Ban": [
    [
      "path",
      {
        "d": "M4.929 4.929 19.07 19.071",
        "key": "196cmz"
      }
    ],
    [
      "circle",
      {
        "cx": "12",
        "cy": "12",
        "r": "10",
        "key": "1mglay"
      }
    ]
  ],
  "CircleCheck": [
    [
      "path",
      {
        "d": "m16 9-5.5 5.5L8 12",
        "key": "xofnsj"
      }
    ],
    [
      "circle",
      {
        "cx": "12",
        "cy": "12",
        "r": "10",
        "key": "1mglay"
      }
    ]
  ],
  "SquarePlus": [
    [
      "path",
      {
        "d": "M12 8v8",
        "key": "napkw2"
      }
    ],
    [
      "path",
      {
        "d": "M8 12h8",
        "key": "1wcyev"
      }
    ],
    [
      "rect",
      {
        "x": "3",
        "y": "3",
        "width": "18",
        "height": "18",
        "rx": "2",
        "key": "h1oib"
      }
    ]
  ],
  "ConciergeBell": [
    [
      "path",
      {
        "d": "M10 4h4",
        "key": "1xpv9s"
      }
    ],
    [
      "path",
      {
        "d": "M12 4v4",
        "key": "1bq03y"
      }
    ],
    [
      "path",
      {
        "d": "M20 16a8 8 0 10-16 0",
        "key": "fa9rqw"
      }
    ],
    [
      "path",
      {
        "d": "M3 20a1 1 0 01-1-1v-1a2 2 0 012-2h16a2 2 0 012 2v1a1 1 0 01-1 1Z",
        "key": "1m1u37"
      }
    ]
  ],
  "Package": [
    [
      "path",
      {
        "d": "M11 21.73a2 2 0 002 0l7-4A2 2 0 0021 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73z",
        "key": "oor9pl"
      }
    ],
    [
      "path",
      {
        "d": "M12 22V12",
        "key": "d0xqtd"
      }
    ],
    [
      "path",
      {
        "d": "m7.5 4.27 9 5.15",
        "key": "1c824w"
      }
    ],
    [
      "polyline",
      {
        "points": "3.29 7 12 12 20.71 7",
        "key": "ousv84"
      }
    ]
  ],
  "BookOpen": [
    [
      "path",
      {
        "d": "M12 5v16",
        "key": "1f6ucr"
      }
    ],
    [
      "path",
      {
        "d": "M20.001 19A2 2 0 0022 17V5a2 2 0 00-1.999-2L16 3.002A5 5 0 0012 5a5 5 0 00-4-2H4a2 2 0 00-2 2v12a2 2 0 001.999 2H8a5 5 0 014 2 5 5 0 014-2z",
        "key": "1fyvmf"
      }
    ]
  ],
  "FolderPlusCorner": [
    [
      "path",
      {
        "d": "M16 17h6",
        "key": "1ook5g"
      }
    ],
    [
      "path",
      {
        "d": "M19 14v6",
        "key": "1ckrd5"
      }
    ],
    [
      "path",
      {
        "d": "M22 11.354V8a2 2 0 00-2-2h-7.9a2 2 0 01-1.69-.9L9.6 3.9A2 2 0 007.93 3H4a2 2 0 00-2 2v13a2 2 0 002 2h9.354",
        "key": "14xh1z"
      }
    ]
  ],
  "FolderMinus": [
    [
      "path",
      {
        "d": "M20 20a2 2 0 002-2V8a2 2 0 00-2-2h-7.9a2 2 0 01-1.69-.9L9.6 3.9A2 2 0 007.93 3H4a2 2 0 00-2 2v13a2 2 0 002 2Z",
        "key": "h0c1gh"
      }
    ],
    [
      "path",
      {
        "d": "M9 13h6",
        "key": "1uhe8q"
      }
    ]
  ],
  "FolderCheck": [
    [
      "path",
      {
        "d": "M20 20a2 2 0 002-2V8a2 2 0 00-2-2h-7.9a2 2 0 01-1.69-.9L9.6 3.9A2 2 0 007.93 3H4a2 2 0 00-2 2v13a2 2 0 002 2Z",
        "key": "h0c1gh"
      }
    ],
    [
      "path",
      {
        "d": "m9 13 2 2 4-4",
        "key": "6343dt"
      }
    ]
  ],
  "CirclePlus": [
    [
      "path",
      {
        "d": "M12 8v8",
        "key": "napkw2"
      }
    ],
    [
      "path",
      {
        "d": "M8 12h8",
        "key": "1wcyev"
      }
    ],
    [
      "circle",
      {
        "cx": "12",
        "cy": "12",
        "r": "10",
        "key": "1mglay"
      }
    ]
  ],
  "Pencil": [
    [
      "path",
      {
        "d": "m15 5 4 4",
        "key": "1mk7zo"
      }
    ],
    [
      "path",
      {
        "d": "M21.174 6.812a1 1 0 00-3.986-3.987L3.842 16.174a2 2 0 00-.5.83l-1.321 4.352a.5.5 0 00.623.622l4.353-1.32a2 2 0 00.83-.497z",
        "key": "1w4bw6"
      }
    ]
  ],
  "ChefHat": [
    [
      "path",
      {
        "d": "M10 11v5",
        "key": "urfl79"
      }
    ],
    [
      "path",
      {
        "d": "M14 11v5",
        "key": "w9lfkh"
      }
    ],
    [
      "path",
      {
        "d": "M6 12.65c0-.457-.316-.844-.727-1.041A4 4 0 017.52 4.034a1.53 1.53 0 001.367-.547 4 4 0 016.225 0 1.53 1.53 0 001.367.547 4 4 0 012.248 7.575c-.411.197-.727.584-.727 1.04V19a2 2 0 01-2 2H8a2 2 0 01-2-2z",
        "key": "1dq1bt"
      }
    ],
    [
      "path",
      {
        "d": "M6 16h12",
        "key": "u522kt"
      }
    ]
  ],
  "GitFork": [
    [
      "path",
      {
        "d": "M12 12v3",
        "key": "158kv8"
      }
    ],
    [
      "path",
      {
        "d": "M18 9v2c0 .6-.4 1-1 1H7c-.6 0-1-.4-1-1V9",
        "key": "1uq4wg"
      }
    ],
    [
      "circle",
      {
        "cx": "12",
        "cy": "18",
        "r": "3",
        "key": "1mpf1b"
      }
    ],
    [
      "circle",
      {
        "cx": "18",
        "cy": "6",
        "r": "3",
        "key": "1h7g24"
      }
    ],
    [
      "circle",
      {
        "cx": "6",
        "cy": "6",
        "r": "3",
        "key": "1lh9wr"
      }
    ]
  ],
  "Plug": [
    [
      "path",
      {
        "d": "M12 22v-5",
        "key": "1ega77"
      }
    ],
    [
      "path",
      {
        "d": "M15 8V2",
        "key": "18g5xt"
      }
    ],
    [
      "path",
      {
        "d": "M17 8a1 1 0 011 1v4a4 4 0 01-4 4h-4a4 4 0 01-4-4V9a1 1 0 011-1z",
        "key": "14c78j"
      }
    ],
    [
      "path",
      {
        "d": "M9 8V2",
        "key": "14iosj"
      }
    ]
  ],
  "KeyRound": [
    [
      "path",
      {
        "d": "M2.586 17.414A2 2 0 002 18.828V21a1 1 0 001 1h3a1 1 0 001-1v-1a1 1 0 011-1h1a1 1 0 001-1v-1a1 1 0 011-1h.172a2 2 0 001.414-.586l.814-.814a6.5 6.5 0 10-4-4z",
        "key": "6ybex3"
      }
    ],
    [
      "circle",
      {
        "cx": "16.5",
        "cy": "7.5",
        "r": ".5",
        "fill": "currentColor",
        "key": "w0ekpg"
      }
    ]
  ],
  "PrinterCheck": [
    [
      "path",
      {
        "d": "M13.5 22H7a1 1 0 01-1-1v-6a1 1 0 011-1h10a1 1 0 011 1v.5",
        "key": "1ncs6f"
      }
    ],
    [
      "path",
      {
        "d": "m16 19 2 2 4-4",
        "key": "1b14m6"
      }
    ],
    [
      "path",
      {
        "d": "M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v2",
        "key": "1f5wqr"
      }
    ],
    [
      "path",
      {
        "d": "M6 9V3a1 1 0 011-1h10a1 1 0 011 1v6",
        "key": "1g626d"
      }
    ]
  ],
  "RefreshCw": [
    [
      "path",
      {
        "d": "M21 12a9 9 0 01-9 9 9.75 9.75 0 01-6.74-2.74L3 16",
        "key": "pnsiuf"
      }
    ],
    [
      "path",
      {
        "d": "M21 3v5h-5",
        "key": "1q7to0"
      }
    ],
    [
      "path",
      {
        "d": "M3 12a9 9 0 019-9 9.75 9.75 0 016.74 2.74L21 8",
        "key": "1bre7j"
      }
    ],
    [
      "path",
      {
        "d": "M8 16H3v5",
        "key": "1cv678"
      }
    ]
  ],
  "Printer": [
    [
      "path",
      {
        "d": "M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2",
        "key": "4215i9"
      }
    ],
    [
      "path",
      {
        "d": "M6 9V3a1 1 0 011-1h10a1 1 0 011 1v6",
        "key": "1g626d"
      }
    ],
    [
      "rect",
      {
        "x": "6",
        "y": "14",
        "width": "12",
        "height": "8",
        "rx": "1",
        "key": "1ue0tg"
      }
    ]
  ],
  "Route": [
    [
      "path",
      {
        "d": "M9 5h8.5a1 1 0 010 7h-11a1 1 0 000 7H15",
        "key": "1r1aam"
      }
    ],
    [
      "circle",
      {
        "cx": "18",
        "cy": "19",
        "r": "3",
        "key": "1xt0gg"
      }
    ],
    [
      "circle",
      {
        "cx": "6",
        "cy": "5",
        "r": "3",
        "key": "151irh"
      }
    ]
  ],
  "Trash": [
    [
      "path",
      {
        "d": "M10 11v6",
        "key": "nco0om"
      }
    ],
    [
      "path",
      {
        "d": "M14 11v6",
        "key": "outv1u"
      }
    ],
    [
      "path",
      {
        "d": "M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6",
        "key": "1g4uml"
      }
    ],
    [
      "path",
      {
        "d": "M3 6h18",
        "key": "d0wm0j"
      }
    ],
    [
      "path",
      {
        "d": "M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2",
        "key": "16avmd"
      }
    ]
  ],
  "Building2": [
    [
      "path",
      {
        "d": "M6 22V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v19M2 22h20M9 6h.01M15 6h.01M9 10h.01M15 10h.01M9 14h.01M15 14h.01M10 22v-4h4v4"
      }
    ]
  ],
  "Store": [
    [
      "path",
      {
        "d": "M3 10v10a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1V10M2 10l2-7h16l2 7M2 10a3 3 0 0 0 5 2 3 3 0 0 0 5 0 3 3 0 0 0 5 0 3 3 0 0 0 5-2M9 21v-7h6v7"
      }
    ]
  ],
  "LogIn": [
    [
      "path",
      {
        "d": "M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M3 12h12M9 6l6 6-6 6"
      }
    ]
  ],
  "Crown": [
    [
      "path",
      {
        "d": "m2 5 5 4 5-6 5 6 5-4-3 14H5L2 5ZM5 22h14"
      }
    ]
  ],
  "UserPlus": [
    [
      "circle",
      {
        "cx": "12",
        "cy": "8",
        "r": "4"
      }
    ],
    [
      "path",
      {
        "d": "M4 21v-2a8 8 0 0 1 16 0v2"
      }
    ],
    [
      "path",
      {
        "d": "M19 8h4M21 6v4"
      }
    ]
  ],
  "UserPen": [
    [
      "circle",
      {
        "cx": "12",
        "cy": "8",
        "r": "4"
      }
    ],
    [
      "path",
      {
        "d": "M3 21v-2a8 8 0 0 1 10-7M16 16l4-4 3 3-4 4-4 1 1-4Z"
      }
    ]
  ],
  "ShieldPlus": [
    [
      "path",
      {
        "d": "M12 22s9-4 9-11V5l-9-3-9 3v6c0 7 9 11 9 11ZM8 12h8M12 8v8"
      }
    ]
  ],
  "ShieldCheck": [
    [
      "path",
      {
        "d": "M12 22s9-4 9-11V5l-9-3-9 3v6c0 7 9 11 9 11Zm-4-10 3 3 5-6"
      }
    ]
  ],
  "UserMinus": [
    [
      "circle",
      {
        "cx": "12",
        "cy": "8",
        "r": "4"
      }
    ],
    [
      "path",
      {
        "d": "M4 21v-2a8 8 0 0 1 16 0v2"
      }
    ],
    [
      "path",
      {
        "d": "M18 8h6"
      }
    ]
  ],
  "UserX": [
    [
      "circle",
      {
        "cx": "12",
        "cy": "8",
        "r": "4"
      }
    ],
    [
      "path",
      {
        "d": "M3 21v-2a8 8 0 0 1 10-7M17 16l5 5M22 16l-5 5"
      }
    ]
  ],
  "Banknote": [
    [
      "rect",
      {
        "x": "2",
        "y": "5",
        "width": "20",
        "height": "14",
        "rx": "2"
      }
    ],
    [
      "circle",
      {
        "cx": "12",
        "cy": "12",
        "r": "3"
      }
    ],
    [
      "path",
      {
        "d": "M6 12h.01M18 12h.01"
      }
    ]
  ]
};

export const auditEventIcons: Record<string, string> = {
  "organization.initialized": "Building2",
  "branch.created": "Store",
  "branch.deleted": "Trash",
  "auth.login_succeeded": "LogIn",
  "owner-registration": "Crown",
  "user.created": "UserPlus",
  "user.updated": "UserPen",
  "user.pin_changed": "KeyRound",
  "user.pin_reset": "KeyRound",
  "role.created": "ShieldPlus",
  "role.updated": "ShieldCheck",
  "role_assignment.created": "UserRoundCheck",
  "role_assignment.scope_changed": "ArrowRightLeft",
  "role_assignment.removed": "UserMinus",
  "payment.received_at_counter": "Banknote",
  "payment.refunded": "Undo2",
  "bill.discount_applied": "CirclePercent",
  "bill.promotion_applied": "TicketPercent",
  "bill.member_linked": "UserRoundCheck",
  "bill.member_points_redeemed": "Gift",
  "bill.split_created": "SquareAxisVertical",
  "bill.voided": "FileXCorner",
  "order_item.cancelled": "CircleX",
  "kitchen.order_status_updated": "CookingPot",
  "kitchen.tracking_changed": "Eye",
  "table.opened_from_counter": "Utensils",
  "table.moved": "ArrowRightLeft",
  "table.merged": "SquareArrowUpLeftEnter",
  "table.check_bill_requested_from_counter": "Receipt",
  "table.qr_reprinted_from_counter": "QrCode",
  "cash_shift.opened": "DoorOpen",
  "cash_shift.closed": "DoorClosed",
  "order.submitted_from_counter": "Monitor",
  "order.submitted_from_qr": "Smartphone",
  "ingredient.active_changed": "Package",
  "recipe.updated": "BookOpen",
  "menu_category.created": "FolderPlusCorner",
  "menu_category.archived": "FolderMinus",
  "menu_category.restored": "FolderCheck",
  "table.deactivated": "Ban",
  "table.restored": "CircleCheck",
  "membership.settings_updated": "SlidersHorizontal",
  "user.deactivated": "UserX",
  "user.activated": "UserRoundCheck",
  "menu_item.created": "CirclePlus",
  "menu_item.updated": "Pencil",
  "menu_item.archived": "EyeOff",
  "production_station.created": "ChefHat",
  "menu_item.routed_to_station": "GitFork",
  "payment_method.created": "CreditCardPlus",
  "print_agent.created": "Plug",
  "print_agent.token_rotated": "KeyRound",
  "print_job.test_queued": "PrinterCheck",
  "print_job.retried": "RefreshCw",
  "print_job.reprinted": "Printer",
  "print_route.created": "Route",
  "print_route.deleted": "Trash",
  "table.created": "SquarePlus",
  "qr-order": "QrCode",
  "qr-service": "ConciergeBell"
};

export function AuditEventIcon({ action, after }: { action: string; after?: unknown }) {
  const trackingDisabled = action === "kitchen.tracking_changed" && after !== null && typeof after === "object" && "enabled" in after && after.enabled === false;
  const name = trackingDisabled ? "EyeOff" : auditEventIcons[action] ?? "Receipt";
  return <svg data-event-icon={name} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[name].map(([tag, attributes], index) => createElement(tag, { ...attributes, key: attributes.key ?? index }))}</svg>;
}
