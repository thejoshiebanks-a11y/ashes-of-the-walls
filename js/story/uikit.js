/* Ashes of the Walls — the shared art kit for the menu, the HUD and the conversation (0.9.52).
   Everything here is original, drawn in code: an emblem of our own (a shield, two wings, the Wall), a set of hand-drawn line icons, illustrated item pictures, an engraved gold frame with corner marks,
   paper grain and the PlayStation face-button glyphs. No image files are loaded, so there is nothing to download and nothing that can fail to load.
   Used by gmenu.js, hud.js and ui.js. */
(function (root) {
  'use strict';
  const S = root.STORY || (root.STORY = {}), UK = S.uikit = {};
  const sv = (vb, inner) => '<svg viewBox="' + vb + '" aria-hidden="true" focusable="false">' + inner + '</svg>';
  const st = (w) => 'fill="none" stroke="currentColor" stroke-width="' + (w || 1.7) + '" stroke-linecap="round" stroke-linejoin="round"';

  /* ---- the emblem: our own winged shield with the Wall across it ---- */
  UK.emblem = (cls) => '<svg class="' + (cls || '') + '" viewBox="0 0 64 72" aria-hidden="true"><defs><linearGradient id="ukg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0d891"/><stop offset="1" stop-color="#a98534"/></linearGradient></defs>' +
    '<path d="M32 3 55 10v22c0 17-10 28-23 36C19 60 9 49 9 32V10z" fill="#17120d" stroke="url(#ukg)" stroke-width="2.4"/>' +
    '<path d="M32 9 49 14v18c0 12.500-7.500 21-17 27-9.500-6-17-14.500-17-27V14z" fill="#2b2216" stroke="#c9a45c" stroke-width="1"/>' +
    '<path d="M32 20c-5 1-10 5-15 12 3-1.500 6-1.800 8.500-1.200-2.800 2.400-5.500 5.500-7 9.200 3.200-2 6.500-2.800 9.500-2.400-1.200 2.600-1.800 5.200-1.500 8 3-3.800 5-9 5.500-14.600zM32 20c5 1 10 5 15 12-3-1.500-6-1.800-8.500-1.200 2.800 2.400 5.500 5.500 7 9.200-3.200-2-6.500-2.800-9.500-2.400 1.200 2.600 1.800 5.200 1.500 8-3-3.800-5-9-5.500-14.600z" fill="url(#ukg)"/>' +
    '<path d="M24 52V40h3v-3h3v3h4v-3h3v3h3v12z" fill="#e8dcc0" opacity=".92"/><path d="M32 21v15" stroke="#17120d" stroke-width="1.600"/></svg>';

  /* ---- line icons (currentColor) ---- */
  UK.ico = {
    map: sv('0 0 24 24', '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14" ' + st() + '/>'),
    missions: sv('0 0 24 24', '<path d="M5 4h11l3 3v13H5z" ' + st() + '/><path d="M8 10h8M8 13.500h8M8 17h5" ' + st(1.500) + '/><path d="M16 4v3h3" ' + st(1.500) + '/>'),
    alert: sv('0 0 24 24', '<path d="M12 3v12" ' + st(2.600) + '/><circle cx="12" cy="20" r="1.500" fill="currentColor"/>'),
    inventory: sv('0 0 24 24', '<path d="M8 8V6.500a4 4 0 0 1 8 0V8M5.500 8h13l1.200 12.500H4.300z" ' + st() + '/><path d="M9 13.500h6" ' + st(1.500) + '/>'),
    character: sv('0 0 24 24', '<circle cx="12" cy="8" r="4" ' + st() + '/><path d="M4.500 21c.9-4.800 3.800-7 7.500-7s6.600 2.200 7.500 7" ' + st() + '/>'),
    relationships: sv('0 0 24 24', '<path d="M12 20.500C5 15.400 3 12 3 8.600 3 6 5 4 7.500 4c1.800 0 3.400 1 4.500 2.600C13.100 5 14.700 4 16.500 4 19 4 21 6 21 8.600c0 3.400-2 6.800-9 11.900z" ' + st() + '/>'),
    system: sv('0 0 24 24', '<circle cx="12" cy="12" r="3" ' + st() + '/><path d="M12 2.800v3M12 18.200v3M2.800 12h3M18.200 12h3M5.500 5.500l2.100 2.100M16.400 16.400l2.100 2.100M18.500 5.500l-2.100 2.100M7.600 16.400l-2.100 2.100" ' + st() + '/>'),
    settings: sv('0 0 24 24', '<circle cx="12" cy="12" r="3.200" fill="currentColor"/><path d="M12 2.500l1.600 3 3.300-.8.500 3.400 3.200 1.200-1.400 3.100 2 2.700-2.800 2-.2 3.400-3.400-.2L12 21.500l-1.600-3-3.300.8-.5-3.400-3.200-1.200 1.400-3.100-2-2.700 2.800-2 .2-3.400 3.400.2z" fill="currentColor" opacity=".9"/><circle cx="12" cy="12" r="2.200" fill="#1a130c"/>'),
    controls: sv('0 0 24 24', '<rect x="3" y="4.500" width="18" height="12" rx="1.500" ' + st() + '/><path d="M9 20h6M12 16.500V20" ' + st() + '/>'),
    credits: sv('0 0 24 24', '<path d="M12 6.500C10 5 7 4.500 3.500 5v13c3.500-.5 6.500 0 8.500 1.500M12 6.500C14 5 17 4.500 20.500 5v13c-3.500-.5-6.500 0-8.500 1.500M12 6.500v13" ' + st() + '/>'),
    exit: sv('0 0 24 24', '<path d="M10 4H4.500v16H10M9 12h11M16.500 8l4 4-4 4" ' + st() + '/>'),
    audio: sv('0 0 24 24', '<path d="M4 9.500h3.500L12 5.500v13L7.500 14.500H4z" fill="currentColor"/><path d="M15.500 9a4 4 0 0 1 0 6M18 6.500a7.500 7.500 0 0 1 0 11" ' + st() + '/>'),
    music: sv('0 0 24 24', '<path d="M9 18V6l10-2v12" ' + st() + '/><circle cx="6.500" cy="18" r="2.600" fill="currentColor"/><circle cx="16.500" cy="16" r="2.600" fill="currentColor"/>'),
    sfx: sv('0 0 24 24', '<path d="M3 12h2M7 8v8M11 5v14M15 8v8M19 10.500v3M22 12h-1" ' + st(1.900) + '/>'),
    voice: sv('0 0 24 24', '<path d="M4 5h16v11H11l-5 4v-4H4z" fill="currentColor"/><circle cx="8.500" cy="10.500" r="1.100" fill="#1a130c"/><circle cx="12" cy="10.500" r="1.100" fill="#1a130c"/><circle cx="15.500" cy="10.500" r="1.100" fill="#1a130c"/>'),
    camera: sv('0 0 24 24', '<path d="M4 8h3.500l1.500-2.500h6L16.500 8H20v11H4z" ' + st() + '/><circle cx="12" cy="13" r="3.400" ' + st() + '/>'),
    eye: sv('0 0 24 24', '<path d="M2.500 12C5 7.500 8.500 5.500 12 5.500s7 2 9.500 6.500c-2.500 4.500-6 6.500-9.500 6.500S5 16.500 2.500 12z" ' + st() + '/><circle cx="12" cy="12" r="3" ' + st() + '/>'),
    text: sv('0 0 24 24', '<path d="M4 6h16M4 12h11M4 18h16" ' + st(1.900) + '/>'),
    shake: sv('0 0 24 24', '<path d="M3 9l2 3-2 3M21 9l-2 3 2 3M8 7v10M12 4v16M16 7v10" ' + st(1.700) + '/>'),
    save: sv('0 0 24 24', '<path d="M5 4h11l3 3v13H5z" ' + st() + '/><path d="M8 4v5h7V4M8 20v-6h8v6" ' + st(1.500) + '/>'),
    load: sv('0 0 24 24', '<path d="M12 4v11M7.500 10.500 12 15l4.500-4.500M4.500 19.500h15" ' + st() + '/>'),
    play: sv('0 0 24 24', '<path d="M7 4.500v15l12-7.500z" fill="currentColor"/>'),
    compass: sv('0 0 24 24', '<circle cx="12" cy="12" r="9" ' + st() + '/><path d="M15.500 8.500l-2 5-5 2 2-5z" fill="currentColor"/>'),
    pin: sv('0 0 24 24', '<path d="M12 21s6.500-6 6.500-11.500a6.500 6.500 0 0 0-13 0C5.500 15 12 21 12 21z" ' + st() + '/><circle cx="12" cy="9.500" r="2.300" fill="currentColor"/>'),
    target: sv('0 0 24 24', '<circle cx="12" cy="12" r="6.500" ' + st() + '/><circle cx="12" cy="12" r="1.800" fill="currentColor"/><path d="M12 2.500v4M12 17.500v4M2.500 12h4M17.500 12h4" ' + st() + '/>'),
    check: sv('0 0 24 24', '<path d="M5 12.500l4.500 4.500L19 7.500" ' + st(2.600) + '/>'),
    lock: sv('0 0 24 24', '<rect x="5" y="11" width="14" height="10" rx="2" fill="currentColor"/><path d="M8 11V8a4 4 0 0 1 8 0v3" ' + st(1.900) + '/>'),
    coin: sv('0 0 24 24', '<circle cx="12" cy="12" r="9.500" fill="#c9a45c" stroke="#f1dc9a" stroke-width="1.400"/><circle cx="12" cy="12" r="6.800" fill="none" stroke="#6b5220" stroke-width="1"/><path d="M12 7.500v9M9.500 9.800h3.600a1.700 1.700 0 0 1 0 3.400h-2.400a1.700 1.700 0 0 0 0 3.400h3.600" fill="none" stroke="#4a3a14" stroke-width="1.400" stroke-linecap="round"/>'),
    heart: sv('0 0 24 24', '<path d="M12 20.500C5 15.400 3 12 3 8.600 3 6 5 4 7.500 4c1.800 0 3.400 1 4.500 2.600C13.100 5 14.700 4 16.500 4 19 4 21 6 21 8.600c0 3.400-2 6.800-9 11.900z" fill="currentColor"/>'),
    hp: sv('0 0 24 24', '<path d="M12 20.500C5 15.400 3 12 3 8.600 3 6 5 4 7.500 4c1.800 0 3.400 1 4.500 2.600C13.100 5 14.700 4 16.500 4 19 4 21 6 21 8.600c0 3.400-2 6.800-9 11.900z" fill="#d8584a"/>'),
    sp: sv('0 0 24 24', '<path d="M13.500 2 5 13.500h6L10 22l9-12h-6z" fill="#e8c35a"/>'),
    gas: sv('0 0 24 24', '<path d="M9 3h6v3l1.500 2v12.500h-9V8L9 6z" ' + st() + '/><path d="M9 13h6" ' + st(1.500) + '/>'),
    blade: sv('0 0 24 24', '<path d="M19.500 3.500 9 14l-1.500-1.500L18 2zM8 13l-4 4 1.500 1.500 1-1 1 1 2.500-2.500" ' + st(1.600) + '/>'),
    star: sv('0 0 24 24', '<path d="M12 3l2.600 5.600 6 .8-4.400 4.200 1.100 6L12 16.700 6.700 19.600l1.100-6L3.400 9.400l6-.8z" fill="currentColor"/>'),
    trust: sv('0 0 24 24', '<path d="M2.500 12.500l4-4 3 1.500 3-2 5 .5 3.500 4-5.500 5.500-3-1.500-2 1.500z" ' + st(1.600) + '/>'),
    fam: sv('0 0 24 24', '<circle cx="9" cy="8" r="3" ' + st() + '/><circle cx="17" cy="9" r="2.400" ' + st() + '/><path d="M3 20c.6-4 3-6 6-6s5.400 2 6 6M15 14.500c3 0 5 1.600 6 5" ' + st() + '/>'),
    smile: sv('0 0 24 24', '<circle cx="12" cy="12" r="9" fill="currentColor"/><circle cx="9" cy="10" r="1.200" fill="#1a130c"/><circle cx="15" cy="10" r="1.200" fill="#1a130c"/><path d="M8 14c1 2 2.500 2.800 4 2.800s3-.8 4-2.800" fill="none" stroke="#1a130c" stroke-width="1.500" stroke-linecap="round"/>'),
    talk: sv('0 0 24 24', '<path d="M4 5h16v11H10.500l-5 4v-4H4z" fill="currentColor"/><circle cx="8.500" cy="10.500" r="1.200" fill="#1a130c"/><circle cx="12" cy="10.500" r="1.200" fill="#1a130c"/><circle cx="15.500" cy="10.500" r="1.200" fill="#1a130c"/>'),
    gift: sv('0 0 24 24', '<path d="M4 9h16v4H4zM5 13h14v8H5z" fill="currentColor"/><path d="M12 9v12" stroke="#1a130c" stroke-width="1.600"/><path d="M12 9C9 9 8 5 10.500 5 12 5 12 9 12 9s0-4 1.500-4C16 5 15 9 12 9z" ' + st(1.500) + '/>'),
    ask: sv('0 0 24 24', '<circle cx="8.500" cy="8" r="3.200" fill="currentColor"/><circle cx="16.500" cy="9" r="2.600" fill="currentColor"/><path d="M2.500 20c.5-4.200 3-6.200 6-6.200s5.500 2 6 6.200zM14.500 14.500c3.200-.4 5.700 1.200 6.500 5.500h-5" fill="currentColor"/>'),
    time: sv('0 0 24 24', '<path d="M7 3h10M7 21h10M8 3c0 5 4 6 4 9s-4 4-4 9M16 3c0 5-4 6-4 9s4 4 4 9" ' + st(1.700) + '/><path d="M9.500 19c1-1.600 2.500-2 2.500-2s1.500.4 2.500 2z" fill="currentColor"/>'),
    support: sv('0 0 24 24', '<path d="M20 4C11 4 6 9 6 15l-2 5 1.500.5C7 17.500 9 16 12 15c-1.500 2-3 3-4.500 4 7 1.500 12.500-3 12.500-15z" fill="currentColor"/>'),
    feather: sv('0 0 24 24', '<path d="M20 4C11 4 6 9 6 15l-2 5 1.500.5C7 17.500 9 16 12 15c-1.500 2-3 3-4.500 4 7 1.500 12.500-3 12.500-15z" ' + st(1.500) + '/>'),
    close: sv('0 0 24 24', '<path d="M5.500 5.500l13 13M18.500 5.500l-13 13" ' + st(2.200) + '/>'),
    plus: sv('0 0 24 24', '<path d="M12 5v14M5 12h14" ' + st(2.200) + '/>'),
    minus: sv('0 0 24 24', '<path d="M5 12h14" ' + st(2.200) + '/>'),
    left: sv('0 0 24 24', '<path d="M15 5l-7 7 7 7" ' + st(2.200) + '/>'),
    right: sv('0 0 24 24', '<path d="M9 5l7 7-7 7" ' + st(2.200) + '/>'),
    male: sv('0 0 24 24', '<circle cx="10" cy="14" r="5" ' + st() + '/><path d="M14 10l6-6M15 4h5v5" ' + st() + '/>'),
    female: sv('0 0 24 24', '<circle cx="12" cy="9" r="5" ' + st() + '/><path d="M12 14v8M8.500 18h7" ' + st() + '/>'),
    mic: sv('0 0 24 24', '<rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3" ' + st() + '/>'),
    shirt: sv('0 0 24 24', '<path d="M8.500 4 3 7l2.500 4 2-1V20h9V10l2 1L21 7l-5.500-3c-.5 1.600-1.800 2.500-3.500 2.500S9 5.600 8.500 4z" fill="currentColor"/>'),
    clock: sv('0 0 24 24', '<circle cx="12" cy="12" r="9" ' + st() + '/><path d="M12 7v5l3.500 2" ' + st() + '/>'),
    book: sv('0 0 24 24', '<path d="M12 6.500C10 5 7 4.500 3.500 5v13c3.500-.5 6.500 0 8.500 1.500M12 6.500C14 5 17 4.500 20.500 5v13c-3.500-.5-6.500 0-8.500 1.500M12 6.500v13" ' + st() + '/>'),
    sword: sv('0 0 24 24', '<path d="M20 4l-1 6-8.500 8.500L5.500 13.500 14 5zM5 14l-2 2 2 2M8 17l-3 3" ' + st(1.600) + '/>'),
    flask: sv('0 0 24 24', '<path d="M9.500 3h5M10.500 3v6L5 19.500c-.4 1 .2 1.500 1 1.500h12c.8 0 1.400-.5 1-1.500L13.500 9V3" ' + st(1.600) + '/><path d="M7.500 15.500h9" ' + st(1.400) + '/>'),
    cube: sv('0 0 24 24', '<path d="M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9" ' + st(1.600) + '/>'),
    ring: sv('0 0 24 24', '<circle cx="12" cy="14" r="6" ' + st() + '/><path d="M9.500 5.500l2.500 3 2.500-3-1.500-2h-2z" fill="currentColor"/>'),
    flag: sv('0 0 24 24', '<path d="M5 21V4M5 5h12l-2.500 3.500L17 12H5" ' + st() + '/>')
  };
  UK.i = (k, cls) => '<span class="uk-i ' + (cls || '') + '">' + (UK.ico[k] || '') + '</span>';

  /* ---- illustrated items (original little paintings, 64×64) ---- */
  const grad = (id, a, b) => '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient>';
  const ITEM = {
    bread: '<defs>' + grad('ib1', '#e9b866', '#a8662c') + '</defs><ellipse cx="32" cy="52" rx="24" ry="4" fill="#0006"/><path d="M8 40c-2-12 8-22 24-22s26 10 24 22c-1 6-6 8-12 8H20c-6 0-11-2-12-8z" fill="url(#ib1)" stroke="#6a3c14" stroke-width="1.600"/><path d="M18 26l6 10M29 22l6 12M40 24l5 10" stroke="#f7dca0" stroke-width="3" stroke-linecap="round" opacity=".85"/><path d="M12 38c6 3 34 3 40 0" stroke="#8a4c1a" stroke-width="1.400" fill="none" opacity=".6"/>',
    tea: '<defs>' + grad('it1', '#7aa84e', '#3f6b2a') + '</defs><ellipse cx="32" cy="53" rx="20" ry="3.500" fill="#0006"/><path d="M14 30h36l-3 22H17z" fill="#8a6a44" stroke="#4a3520" stroke-width="1.600"/><path d="M12 30h40" stroke="#c9a45c" stroke-width="3"/><path d="M20 30c-3-8 4-14 10-14 2-5 9-6 12-1 6 1 8 8 4 12" fill="url(#it1)" stroke="#2f5420" stroke-width="1.400"/><path d="M24 24l5 4M34 20l2 6M42 24l-3 4" stroke="#b9dc8a" stroke-width="1.400" stroke-linecap="round"/><path d="M22 38h20M23 45h18" stroke="#5a4028" stroke-width="1.300" opacity=".7"/>',
    flower: '<ellipse cx="32" cy="55" rx="14" ry="3" fill="#0006"/><path d="M24 54 28 34M32 54V30M40 54 36 34" stroke="#4d7a38" stroke-width="2.400" stroke-linecap="round"/><g stroke="#7a4a1a" stroke-width=".9"><circle cx="26" cy="26" r="6" fill="#e8b3c0"/><circle cx="38" cy="24" r="6" fill="#f2e2a0"/><circle cx="32" cy="17" r="6" fill="#d8dff0"/></g><circle cx="26" cy="26" r="2.200" fill="#e8c35a"/><circle cx="38" cy="24" r="2.200" fill="#c9843a"/><circle cx="32" cy="17" r="2.200" fill="#e8c35a"/><path d="M20 46c4-3 8-3 12-2 4-1 8-1 12 2l-4 8H24z" fill="#c9a45c" stroke="#6b5220" stroke-width="1.200"/>',
    trinket: '<defs>' + grad('ir1', '#f1dc9a', '#a98534') + '</defs><ellipse cx="32" cy="55" rx="16" ry="3" fill="#0006"/><circle cx="32" cy="36" r="16" fill="url(#ir1)" stroke="#5e4716" stroke-width="1.800"/><circle cx="32" cy="36" r="11" fill="none" stroke="#7a5d1e" stroke-width="1.200"/><path d="M32 26l3 7 7 .5-5.500 4.500 2 7-6.500-4-6.500 4 2-7L22 33.500l7-.5z" fill="#fff3c8" stroke="#7a5d1e" stroke-width=".9"/><path d="M28 12c0-4 8-4 8 0v6h-8z" fill="none" stroke="#c9a45c" stroke-width="2.600"/>',
    book: '<defs>' + grad('ib2', '#8a4a2a', '#4a2412') + '</defs><ellipse cx="32" cy="55" rx="22" ry="3.500" fill="#0006"/><path d="M10 14h38c3 0 5 2 5 5v30c0 3-2 5-5 5H10z" fill="url(#ib2)" stroke="#2a1208" stroke-width="1.600"/><path d="M12 14v40" stroke="#2a1208" stroke-width="2"/><path d="M15 14c-3 0-5 2-5 5v30c0 3 2 5 5 5" fill="none" stroke="#c9a45c" stroke-width="1.200"/><rect x="20" y="22" width="26" height="14" rx="1" fill="none" stroke="#e8c96f" stroke-width="1.300"/><path d="M26 29h14M33 24v10" stroke="#e8c96f" stroke-width="1.300"/><path d="M14 52h36" stroke="#e9dcc0" stroke-width="1.200" opacity=".6"/><path d="M44 14v14l3-3 3 3V14" fill="#a02f2a"/>',
    whetstone: '<defs>' + grad('iw1', '#b9b2a4', '#6e685c') + '</defs><ellipse cx="32" cy="52" rx="24" ry="4" fill="#0006"/><path d="M6 36 18 22h40L48 42H10z" fill="url(#iw1)" stroke="#3c3830" stroke-width="1.600"/><path d="M18 22h40l-4 6H14z" fill="#d8d2c4" opacity=".6"/><path d="M16 34l8-8M26 36l8-8M36 38l8-8" stroke="#4a463c" stroke-width="1.100" opacity=".55"/><path d="M10 42h38l-2 6H8z" fill="#55504a" stroke="#3c3830" stroke-width="1.200"/>',
    outfit: '<defs>' + grad('io1', '#8a5a34', '#5a361c') + '</defs><ellipse cx="32" cy="57" rx="20" ry="3" fill="#0006"/><path d="M22 8 8 15l-4 16 8 3 2-8v30h36V26l2 8 8-3-4-16-14-7c-1 4-5 6-10 6s-9-2-10-6z" fill="url(#io1)" stroke="#2e1a0a" stroke-width="1.600"/><path d="M22 8l10 14 10-14" fill="#d8c79a" stroke="#2e1a0a" stroke-width="1.300"/><path d="M32 22v36" stroke="#2e1a0a" stroke-width="1.300"/><path d="M14 40h36" stroke="#2e1a0a" stroke-width="1.600"/><rect x="29" y="38" width="6" height="5" rx=".8" fill="#c9a45c"/><path d="M42 30h8v8h-8z" fill="#1a130c" opacity=".35"/>',
    coin: '<defs>' + grad('ic1', '#f1dc9a', '#a98534') + '</defs><ellipse cx="32" cy="54" rx="18" ry="3" fill="#0006"/><circle cx="32" cy="32" r="20" fill="url(#ic1)" stroke="#5e4716" stroke-width="2"/><circle cx="32" cy="32" r="14.500" fill="none" stroke="#7a5d1e" stroke-width="1.400"/><path d="M32 21v22M27 26.500h7a4 4 0 0 1 0 8h-5a4 4 0 0 0 0 8h8" fill="none" stroke="#5e4716" stroke-width="2.200" stroke-linecap="round"/>'
  };
  UK.item = (id, fallback) => '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">' + (ITEM[id] || ITEM.trinket) + '</svg>';
  UK.itemArt = ITEM;


  /* ---- little painted scenes for mission pictures: the Wall over the roofs (kind 'wall'), a warm interior ('room'), two figures in shadow ('lock') ---- */
  UK.scene = (kind, wide) => {
    const VB = wide ? '0 22 160 52' : '0 0 160 90';
    const sky = '<defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7f9bb0"/><stop offset=".55" stop-color="#d9c9a0"/><stop offset="1" stop-color="#b08a58"/></linearGradient><linearGradient id="sw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9b3a4"/><stop offset="1" stop-color="#6e6758"/></linearGradient></defs>';
    if (kind === 'room') return '<svg viewBox="' + VB + '" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><radialGradient id="rm" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#d8a04c"/><stop offset="1" stop-color="#2a1a0c"/></radialGradient></defs><rect width="160" height="90" fill="url(#rm)"/><path d="M0 62h160v28H0z" fill="#2a1a0c"/><path d="M20 60h80v6H20z" fill="#5a3a1c"/><path d="M26 66v24M94 66v24" stroke="#3a2410" stroke-width="4"/><circle cx="118" cy="36" r="9" fill="#f6d27a" opacity=".9"/><rect x="114" y="46" width="8" height="14" fill="#7a5028"/><path d="M60 58c0-14 14-14 14 0z" fill="#8a6a44"/><rect x="38" y="28" width="26" height="22" fill="#e6c78a" opacity=".55"/><path d="M38 39h26M51 28v22" stroke="#3a2410" stroke-width="1.500"/></svg>';
    if (kind === 'lock') return '<svg viewBox="' + VB + '" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="lk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a7078"/><stop offset="1" stop-color="#1c1814"/></linearGradient></defs><rect width="160" height="90" fill="url(#lk)"/><path d="M0 70h160v20H0z" fill="#14100c"/><ellipse cx="56" cy="40" rx="9" ry="10" fill="#0c0a08"/><path d="M40 90c0-26 6-38 16-38s16 12 16 38z" fill="#0c0a08"/><ellipse cx="100" cy="42" rx="8" ry="9" fill="#0c0a08"/><path d="M86 90c0-24 5-34 14-34s14 10 14 34z" fill="#0c0a08"/></svg>';
    return '<svg viewBox="' + VB + '" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + sky + '<rect width="160" height="90" fill="url(#sk)"/><ellipse cx="40" cy="20" rx="26" ry="6" fill="#fff" opacity=".35"/><ellipse cx="120" cy="14" rx="22" ry="5" fill="#fff" opacity=".3"/><rect x="0" y="30" width="160" height="30" fill="url(#sw)"/><path d="M0 30h160" stroke="#d8d2c2" stroke-width="2"/><path d="M0 30l0-3h5v3M12 30l0-3h5v3M24 30l0-3h5v3M36 30l0-3h5v3M48 30l0-3h5v3M60 30l0-3h5v3M72 30l0-3h5v3M84 30l0-3h5v3M96 30l0-3h5v3M108 30l0-3h5v3M120 30l0-3h5v3M132 30l0-3h5v3M144 30l0-3h5v3" stroke="#d8d2c2" stroke-width="2"/><path d="M20 30v30M60 30v30M100 30v30M140 30v30" stroke="#5a5446" stroke-width="1" opacity=".6"/><path d="M0 90V62l10-8 12 8 10-12 14 12 8-8 12 8 10-10 14 10 8-6 14 8 12-10 14 10 8-4 14 8V90z" fill="#7a4a2e"/><path d="M0 90V70l14-6 12 6 14-8 14 8 12-6 14 8 14-8 14 8 12-6 14 6V90z" fill="#5a3320"/><path d="M26 62l6-8 6 8M70 60l6-8 6 8M116 62l6-8 6 8" fill="#3a2214"/></svg>';
  };

  /* ---- PlayStation face buttons ---- */
  const PS = {
    triangle: ['#4fd4a2', '<path d="M12 5.500 19.500 18.500h-15z" fill="none" stroke="#4fd4a2" stroke-width="2.200" stroke-linejoin="round"/>'],
    square: ['#e58ac0', '<rect x="5.500" y="5.500" width="13" height="13" rx="1" fill="none" stroke="#e58ac0" stroke-width="2.200"/>'],
    circle: ['#f0605a', '<circle cx="12" cy="12" r="7" fill="none" stroke="#f0605a" stroke-width="2.200"/>'],
    cross: ['#7b9cf0', '<path d="M6 6l12 12M18 6 6 18" stroke="#7b9cf0" stroke-width="2.400" stroke-linecap="round"/>']
  };
  UK.ps = (k) => { const p = PS[k] || PS.cross; return '<svg viewBox="0 0 24 24" aria-hidden="true">' + p[1] + '</svg>'; };
  UK.psNames = ['triangle', 'square', 'circle', 'cross'];
  UK.dpad = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linejoin="round"/></svg>';

  /* ---- engraved gold frame: thin double line and small corner marks (the class `.uk-fr`) ---- */
  const corner = (rot) => "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'><g transform='" + rot + "' fill='none' stroke='%23e0b960' stroke-width='1.300' stroke-linecap='round'><path d='M1.500 14V3.500Q1.500 1.500 3.500 1.500H14'/><path d='M5 14V6q0-1 1-1h8' stroke-width='.8' opacity='.8'/></g><path d='M1.500 1.500l3 3-3 3-3-3z' transform='translate(2.500 2.500) rotate(0)' fill='%23f0d891' opacity='0'/></svg>\")";
  UK.CSS_FRAME = '.uk-fr{position:relative;border:1px solid rgba(201,164,92,.62);box-shadow:inset 0 0 0 2px rgba(10,7,4,.7),inset 0 0 0 3px rgba(201,164,92,.26),0 .5em 1.4em rgba(0,0,0,.55)}' +
    '.uk-fr::before,.uk-fr::after{content:"";position:absolute;width:1.5em;height:1.5em;pointer-events:none;background-size:100% 100%;z-index:2}' +
    '.uk-fr::before{left:-.15em;top:-.15em;background-image:' + corner('') + ';}' +
    '.uk-fr::after{right:-.15em;bottom:-.15em;background-image:' + corner('rotate(180 10 10)') + ';}' +
    '.uk-fr>.uk-c1,.uk-fr>.uk-c2{position:absolute;width:1.5em;height:1.5em;pointer-events:none;background-size:100% 100%;z-index:2}' +
    '.uk-fr>.uk-c1{right:-.15em;top:-.15em;background-image:' + corner('translate(20 0) scale(-1 1)') + '}' +
    '.uk-fr>.uk-c2{left:-.15em;bottom:-.15em;background-image:' + corner('translate(0 20) scale(1 -1)') + '}';
  UK.corners = () => { const f = root.document.createDocumentFragment(); ['uk-c1', 'uk-c2'].forEach(c => { const s = root.document.createElement('i'); s.className = c; f.appendChild(s); }); return f; };

  /* paper / stone grain as a data-URI (tileable noise) */
  UK.GRAIN = "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' seed='7'/><feColorMatrix values='0 0 0 0 .6  0 0 0 0 .5  0 0 0 0 .35  0 0 0 .55 0'/></filter><rect width='160' height='160' filter='url(%23n)'/></svg>\")";

  UK.h = (tag, p, ...kids) => { const d = root.document, e = d.createElement(tag); if (p) for (const k in p) { if (k === 'text') e.textContent = p[k]; else if (k === 'class') e.className = p[k]; else if (k === 'html') e.innerHTML = p[k]; else if (k.startsWith('on')) e.addEventListener(k.slice(2), p[k]); else if (p[k] != null && p[k] !== false) e.setAttribute(k, p[k] === true ? '' : p[k]); } for (const c of kids.flat(Infinity)) if (c != null && c !== false) e.append(c.nodeType ? c : d.createTextNode(c)); return e; };

  /* the shared look: variables and small pieces used by the menu, HUD and conversation */
  UK.CSS = UK.CSS_FRAME + `
.uk-i{display:inline-block;width:1.4em;height:1.4em;vertical-align:middle;flex:0 0 auto}.uk-i svg{width:100%;height:100%;display:block}
.uk-ps{display:inline-grid;place-items:center;width:1.9em;height:1.9em;border-radius:50%;background:#120d08;border:1px solid rgba(255,255,255,.22);box-shadow:inset 0 0 .5em #000}.uk-ps svg{width:78%;height:78%;display:block}
.uk-btn{font:600 1em 'Cinzel',Georgia,serif;letter-spacing:.08em;color:#efe3c6;background:linear-gradient(#3a2c1c,#1f160d);border:1px solid rgba(201,164,92,.7);border-radius:.4em;padding:.55em 1.2em;cursor:pointer;-webkit-tap-highlight-color:transparent;text-align:center;box-shadow:inset 0 1px 0 #ffffff1a}
.uk-btn.pri{background:linear-gradient(#e6c673,#a98534);color:#21170a;border-color:#f3dda0;text-shadow:0 1px 0 #ffffff55}.uk-btn[disabled],.uk-btn.off{opacity:.45;pointer-events:none}
`;
  if (typeof module !== 'undefined' && module.exports) module.exports = UK;
})(typeof window !== 'undefined' ? window : globalThis);
