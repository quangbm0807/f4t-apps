// F4TWordGuard: blocks profanity, slurs and insults in text players send (feedback, chat).
// Shared file: keep byte-identical in every app that has it. No dependencies; ~1 ms per check.
//   F4TWordGuard.check(text) -> '' when clean, else the first blocked word or phrase.
// How it matches (so honest Vietnamese without accents is not blocked):
//   - entries written with accents match the text as typed (lower case, NFC);
//   - entries without accents match the text with accents removed (đ -> d);
//   - only whole words: "class" never trips "ass", "các" never trips "cac";
//   - leetspeak (0 1 3 4 5 7 @ $), letters stretched 3+ times ("fuuuck") and
//     letters spelled apart with dots, dashes or spaces ("f.u.c.k", "đ m") are undone first.
// Word lists, used under the MIT licence:
//   Vietnamese: blue-eyes-vn/vietnamese-offensive-words, (c) its authors, MIT,
//     trimmed of entries that are everyday words once typed without accents.
//   English: thisandagain/washyourmouthoutwithsoap, (c) Andrew Sliwinski, MIT,
//     trimmed of medical and mild words.
//   Plus a curated list of insults and smears aimed at people.
// MIT licence text: Permission is hereby granted, free of charge, to any person obtaining a copy of this software
// and associated documentation files, to deal in the Software without restriction, including the rights to use,
// copy, modify, merge, publish, distribute, sublicense, and/or sell copies, subject to including this notice.
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND.
(function () {
  const WORDS = ["buồi", "dau buoi", "daubuoi", "caidaubuoi", "nhucaidaubuoi", "dau boi", "bòi", "dauboi", "caidauboi", "đầu bòy", "đầu bùi", "dau boy", "dauboy", "caidauboy", "cặc", "concak", "nungcak", "bucak", "caiconcac", "caiconcak", "cặk", "dái", "giái", "zái", "cứt", "cuccut", "cutcut", "cứk", "đéo", "đếk", "đết", "đệt", "đel", "đél", "dell ngửi", "dell ngui", "dell chịu", "dell chiu", "dell hiểu", "dell hieu", "dellhieukieugi", "dell nói", "dell noi", "dellnoinhieu", "dell biết", "dell biet", "dell nghe", "dell ăn", "dell an", "dell được", "dell duoc", "dell làm", "dell lam", "dell đi", "dell di", "dell chạy", "dell chay", "deohieukieugi", "địt", "đm", "dm", "đmm", "dmm", "đmmm", "dmmm", "đmmmm", "dmmmm", "đmmmmm", "dmmmmm", "đcm", "dcm", "đcmm", "dcmm", "đcmmm", "dcmmm", "đcmmmm", "dcmmmm", "đệch", "đjt", "djt", "địt mẹ", "địt mịe", "địt má", "địt mía", "địt ba", "địt bà", "địt cha", "địt con", "địt bố", "địt cụ", "dis me", "disme", "dismje", "dismia", "dis mia", "dis mie", "đis mịa", "đis mịe", "ditmemayconcho", "ditmemay", "ditmethangoccho", "ditmeconcho", "dmconcho", "dmcs", "ditmecondi", "ditmecondicho", "đụ", "đụ mẹ", "đụ mịa", "đụ mịe", "đụ má", "đụ cha", "đụ bà", "đú cha", "đú con mẹ", "đú má", "đú mẹ", "đù cha", "đù má", "đù mẹ", "đù mịe", "đù mịa", "đủ cha", "đủ má", "đủ mẹ", "đủ mé", "đủ mía", "đủ mịa", "đủ mịe", "đủ mie", "đủ mia", "đờ mờ", "đê mờ", "đờ ma ma", "đờ mama", "đê mama", "đề mama", "đê ma ma", "đề ma ma", "dou má", "duo má", "dou ma", "đou má", "đìu má", "á đù", "á đìu", "đậu mẹ", "đậu má", "đĩ", "đuỹ", "điếm", "cđĩ", "cdi~", "đilol", "điloz", "đilon", "diloz", "dilol", "dilon", "condi", "condi~", "dimemay", "condime", "condimay", "condimemay", "condicho", "bitch", "lồn", "matlon", "cailon", "matlol", "matloz", "thangmatlon", "thangml", "đỗn lì", "xàm lol", "xam lol", "xạo lol", "xao lol", "con lol", "ăn lol", "an lol", "cái lol", "cai lol", "lòi lol", "loi lol", "ham lol", "củ lol", "cu lol", "ngu lol", "tuổi lol", "tuoi lol", "mõm lol", "mồm lol", "mom lol", "như lol", "nhu lol", "nứng lol", "nung lol", "nug lol", "nuglol", "rảnh lol", "ranh lol", "đách lol", "dach lol", "mu lol", "banh lol", "tét lol", "tet lol", "vạch lol", "vach lol", "cào lol", "cao lol", "tung lol", "mặt lol", "mát lol", "mat lol", "xàm lon", "xạo lon", "ăn lon", "cái lon", "lòi lon", "củ lon", "tuổi lon", "mõm lon", "mồm lon", "như lon", "nứng lon", "nuglon", "rảnh lon", "đách lon", "tét lon", "vạch lon", "cào lon", "mặt lon", "mát lon", "cái lờ", "clgt", "cờ lờ gờ tờ", "cái lề gì thốn", "đốn cửa lòng", "sapmatlol", "sapmatlon", "sapmatloz", "vlon", "vloz", "vlol", "vailon", "vai lol", "vailol", "nốn lừng", "vcl", "vleu", "chịch", "đút đít", "xephinh", "xoạc", "húp sò", "fuck", "fck", "buscu", "óc chó", "occho", "láo chó", "bố láo", "chó má", "cờ hó", "thằng chó", "chó điên", "thằng điên", "đồ điên", "sủa bậy", "sủa tiếp", "sủa đi", "sủa càn", "mẹ cha mày", "me cha may", "mẹ cha anh", "mẹ cha nhà anh", "mẹ cha nhà mày", "me cha nha may", "mả cha mày", "mả cha nhà mày", "ma cha may", "ma cha nha may", "kệ mịe", "kệ mịa", "kệ mje", "kệ mja", "bỏ mịa", "bỏ mịe", "bỏ mja", "bỏ mje", "chetme", "chết mịa", "chết mja", "chết mịe", "chết mie", "bà cha mày", "cmn", "cmnl", "tiên sư nhà mày", "tiên sư bố", "tổ sư", "đồ ngu", "thằng ngu", "con ngu", "ngu như bò", "ngu như chó", "ngu vãi", "óc lợn", "não cá vàng", "đồ khốn", "khốn nạn", "mất dạy", "vô học", "súc vật", "đồ súc sinh", "súc sinh", "đồ rác rưởi", "đồ rác", "thằng rác", "đồ chó", "chó chết", "đồ chó chết", "cút đi", "câm mồm", "câm miệng", "im mồm", "đồ thần kinh", "thằng thần kinh", "lừa đảo", "đồ lừa đảo", "thằng lừa đảo", "ăn cắp", "đồ ăn cắp", "thằng ăn cắp", "ăn cướp", "đồ đểu", "thằng đểu", "láo toét", "đồ hèn", "thằng hèn", "đồ phản động", "dkm", "đkm", "vkl", "vcc", "vcđ", "cmm", "clm", "clmm", "ccmm", "đmcs", "dev ngu", "dev óc chó", "tác giả ngu", "admin ngu", "ditme", "dit me", "dume", "ass", "ass-fucker", "asses", "asshole", "assholes", "ballbag", "bastard", "bellend", "bitches", "bitching", "blowjob", "bollok", "carpet muncher", "chink", "cock", "cock-sucker", "cocks", "coon", "cunillingus", "cunt", "dick", "dildo", "dildos", "dog-fucker", "dyke", "fag", "fagging", "faggot", "fagot", "fagots", "felching", "fellatio", "fucked", "fucker", "fuckers", "fucking", "fuckings", "fucks", "fudge packer", "god-damned", "goddamn", "jerk-off", "masturbate", "mother fucker", "nigger", "niggers", "piss", "pissed", "pisser", "pisses", "pissing", "pissoff", "prick", "pricks", "pussies", "pussy", "rape", "rapist", "retard", "rimming", "shemale", "shit", "shite", "shits", "shitted", "shitting", "shitty", "skank", "slut", "sluts", "smegma", "son-of-a-bitch", "spunk", "turd", "wank", "whore", "motherfucker", "motherfucking", "fuk", "fcking", "fuq", "stfu", "shithead", "bullshit", "dumbass", "jackass", "asshat", "douchebag", "dipshit", "wanker", "twat", "bitchass", "cocksucker", "retarded", "idiot dev", "stupid dev", "dev is an idiot", "scammer", "kill yourself", "kys"];
  const strip = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's' };
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // a phrase's spaces match any run of spaces or punctuation
  const build = list => (list.length ? new RegExp(`(?:^|[^\\p{L}\\p{N}])(${list.map(w => esc(w).replace(/ /g, '[\\s\\p{P}]+')).join('|')})(?=$|[^\\p{L}\\p{N}])`, 'u') : null);
  const accented = WORDS.filter(w => strip(w) !== w);
  const plain = WORDS.filter(w => strip(w) === w);
  const RX_ACC = build(accented);
  const RX_PLAIN = build(plain);
  function variants(text) {
    let t = text.normalize('NFC').toLowerCase();
    t = t.replace(/[013457@$]/g, (c, i) => (/\p{L}/u.test(t[i - 1] || '') || /\p{L}/u.test(t[i + 1] || '') ? LEET[c] : c));
    t = t.replace(/(\p{L})\1{2,}/gu, '$1');
    // join letters spelled one by one: "f.u.c.k" / "đ m" -> "fuck" / "đm"
    const joined = t.replace(/(?:^|(?<=[^\p{L}]))\p{L}(?:[\s.\-_*'`,]+\p{L}(?![\p{L}]))+/gu, m => m.replace(/[\s.\-_*'`,]+/g, ''));
    return joined === t ? [t] : [t, joined];
  }
  function check(text) {
    if (!text) return '';
    for (const t of variants(String(text))) {
      let m = RX_ACC && t.match(RX_ACC);
      if (m) return m[1];
      m = RX_PLAIN && strip(t).match(RX_PLAIN);
      if (m) return m[1];
    }
    return '';
  }
  window.F4TWordGuard = { check };
})();
