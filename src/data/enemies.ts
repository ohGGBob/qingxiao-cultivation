export const creatures={
  wolf:{name:'青纹狼',hp:109,speed:6.83,reach:2.31,detect:16,leash:35,damage:18,radius:.56,height:1.08,xp:45,coins:13,respawn:55},
  brute:{name:'山魈',hp:218,speed:3.72,reach:3.35,detect:16,leash:29,damage:29,radius:.73,height:2.31,xp:72,coins:24,respawn:78},
  spirit:{name:'幽火灵体',hp:96,speed:3.77,reach:16,detect:20,leash:32,damage:19,radius:.53,height:1.83,xp:53,coins:17,respawn:65},
  boss:{name:'裂山妖猿',hp:1320,speed:4.92,reach:4.36,detect:22,leash:36,damage:32,radius:1.31,height:4.29,xp:248,coins:115,respawn:360}
} as const
export type Species=keyof typeof creatures
export type Spawn=[Species,number,number]
export const spawns:Spawn[]=[
  ['wolf',-111,27],['wolf',-94,13],['wolf',-145,8],['wolf',-124,-34],
  ['brute',-160,40],['spirit',-177,5],['spirit',-107,-79],['brute',-84,-103],
  ['wolf',-56,-132],['wolf',-18,-113],['spirit',43,-124],['brute',68,-146],
  ['wolf',72,47],['brute',132,26],['spirit',125,-43],['wolf',102,-93],
  ['brute',204,16],['spirit',189,-9],['spirit',245,41],['wolf',132,59],
  ['spirit',139,-168],['brute',44,-182],['boss',87,-190]
]
