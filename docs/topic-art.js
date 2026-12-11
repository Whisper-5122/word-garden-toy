const svg = content => `<svg viewBox="0 0 240 220" class="toy-art" aria-hidden="true">${content}</svg>`;
const shadow = '<ellipse cx="120" cy="197" rx="76" ry="10" fill="#795168" opacity=".09"/>';
const roundFont = "'Arial Rounded MT Bold','Trebuchet MS',sans-serif";

function numberArt(number, variant) {
  const rowSizes = number <= 5 ? [number] : variant ? [Math.ceil(number / 2), Math.floor(number / 2)] : [5, number - 5];
  const positions = rowSizes.flatMap((count, row) => Array.from({ length: count }, (_, index) => [120 + (index - (count - 1) / 2) * 27 + (variant ? (row ? 5 : -5) : 0), rowSizes.length === 1 ? 158 : 143 + row * 30]));
  return `${shadow}<path d="M38 30Q120 13 202 30L207 188Q120 207 33 188Z" fill="#fff4da" stroke="#ebce9e" stroke-width="3" stroke-linejoin="round"/><text x="120" y="112" text-anchor="middle" font-family="${roundFont}" font-size="${number === 10 ? 88 : 99}" font-weight="700" fill="#87506d">${number}</text>${positions.map(([x, y]) => `<circle class="quantity-dot" cx="${x}" cy="${y}" r="11" fill="#d49a28"/><circle cx="${x-3}" cy="${y-3}" r="3.2" fill="#ffe5a2"/>`).join('')}`;
}

function higherNumberArt(number, variant) {
  const rowCount = Math.ceil(number / 5);
  const sizes = variant ? Array.from({ length: rowCount }, (_, i) => Math.floor(number / rowCount) + (i < number % rowCount ? 1 : 0)) : Array.from({ length: rowCount }, (_, i) => Math.min(5, number - i * 5));
  const dots = sizes.flatMap((n, row) => Array.from({ length: n }, (_, col) => [120 + (col - (n - 1) / 2) * 24 + (variant ? (row % 2 ? 3 : -3) : 0), 122 + row * 19]));
  return `${shadow}<rect x="34" y="24" width="172" height="174" rx="25" fill="#fff4da" stroke="#ebce9e" stroke-width="3"/><text x="120" y="103" text-anchor="middle" font-family="${roundFont}" font-size="83" font-weight="700" fill="#87506d">${number}</text>${dots.map(([x,y])=>`<circle class="quantity-dot" cx="${x}" cy="${y}" r="7.5" fill="#d49a28"/><circle cx="${x-2}" cy="${y-2}" r="2" fill="#ffe5a2"/>`).join('')}`;
}

function letterArt(letter, variant) {
  const pair = letter + letter.toLowerCase();
  return `${shadow}<g transform="rotate(${variant ? 3 : -3} 120 115)"><rect x="29" y="33" width="182" height="161" rx="30" fill="${variant ? '#fff4da' : '#f3e7fa'}" stroke="${variant ? '#e7c78c' : '#cfb5dc'}" stroke-width="3"/><path d="M54 53h129" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".75"/><text x="120" y="143" text-anchor="middle" font-family="${roundFont}" font-size="85" font-weight="700" letter-spacing="2" fill="#744562">${pair}</text></g>`;
}

function colorArt(color, variant) {
  const fills = { red: '#df302c', yellow: '#f3c51c', blue: '#2578d4', green: '#37944c', 'orange-color': '#f08b24', purple: '#8b54b5', pink: '#ee8eb7', black: '#303035', white: '#fffefd', brown: '#885538' };
  const outlines = { red: '#b92125', yellow: '#bf9208', blue: '#175daa', green: '#25743b', 'orange-color': '#cb6819', purple: '#694087', pink: '#c96191', black: '#1b1a20', white: '#b7acae', brown: '#633d2a' };
  const fill = fills[color], outline = outlines[color];
  return variant
    ? `${shadow}<rect x="39" y="46" width="143" height="137" rx="28" transform="rotate(-8 111 114)" fill="${fill}" stroke="${outline}" stroke-width="3"/><rect x="67" y="63" width="137" height="129" rx="27" transform="rotate(8 135 127)" fill="${fill}" stroke="${color === 'white' ? outline : '#fff9ef'}" stroke-width="5"/>`
    : `${shadow}<rect x="39" y="39" width="162" height="151" rx="33" fill="${fill}" stroke="${outline}" stroke-width="3"/><path d="M61 67q1-8 10-8h55" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".3"/>`;
}

function portraitArt(person, variant) {
  const skin = variant ? '#e8b68b' : '#f3c6a3';
  const cheek = variant ? '#d9907a' : '#eaa18f';
  const eyes = '<ellipse cx="102" cy="99" rx="4" ry="5" fill="#59483e"/><ellipse cx="138" cy="99" rx="4" ry="5" fill="#59483e"/>';
  const smile = '<path d="M109 124q11 10 22 0" fill="none" stroke="#945c4b" stroke-width="3.2" stroke-linecap="round"/>';
  const cheeks = `<ellipse cx="90" cy="115" rx="10" ry="6" fill="${cheek}" opacity=".65"/><ellipse cx="150" cy="115" rx="10" ry="6" fill="${cheek}" opacity=".65"/>`;
  const ears = `<ellipse cx="76" cy="100" rx="9" ry="14" fill="${skin}"/><ellipse cx="164" cy="100" rx="9" ry="14" fill="${skin}"/>`;
  if (person === 'mom') {
    const hair = variant ? '#704d3c' : '#513d35';
    return `${shadow}<path d="M68 135V82q0-55 52-55t52 55v61q-50 22-104-8Z" fill="${hair}"/><path d="M59 191q4-43 46-47h30q42 4 46 47Z" fill="${variant ? '#a68bc3' : '#bc6c91'}"/><path d="m102 144 18 17 18-17-4 28h-28Z" fill="#fff3df"/><path d="M108 127h24v26q-12 14-24 0Z" fill="${skin}"/>${ears}<path d="M80 78q0-33 40-33t40 33v29q-3 36-40 40-37-4-40-40Z" fill="${skin}"/><path d="M78 89q21-9 32-35 17 23 52 29-5-49-42-49-42 0-42 55Z" fill="${hair}"/>${eyes}${cheeks}${smile}<path d="M103 87q-5-4-10-1m44 1q5-4 10-1" fill="none" stroke="${hair}" stroke-width="2.5" stroke-linecap="round"/>${variant ? '<path d="m153 64 12-4 3 10-12 4Z" fill="#e6c35f"/>' : '<circle cx="78" cy="119" r="4" fill="#e2b750"/><circle cx="162" cy="119" r="4" fill="#e2b750"/>'}`;
  }
  if (person === 'dad') {
    const hair = variant ? '#5b4637' : '#3e3734';
    return `${shadow}<path d="M55 192q3-40 47-48h36q44 8 47 48Z" fill="${variant ? '#789ba2' : '#6a8b75'}"/><path d="m103 143 17 18-17 15-13-27m47-6-17 18 17 15 13-27" fill="#eff0dd"/><path d="M109 125h22v31q-11 10-22 0Z" fill="${skin}"/>${ears}<path d="M79 75q4-35 41-35t41 35v33q-1 36-41 42-40-6-41-42Z" fill="${skin}"/><path d="M77 87V66q4-34 45-34 34 0 42 25l-6 29-10-24q-22 13-51-2l-12 29Z" fill="${hair}"/>${eyes}${cheeks}${smile}<path d="M94 86h15m22 0h15" stroke="${hair}" stroke-width="3" stroke-linecap="round"/>${variant ? '<path d="M108 118q12-7 24 0" stroke="#6a4c3c" stroke-width="4" stroke-linecap="round" fill="none"/>' : ''}<path d="M120 166v24" stroke="#385d4d" stroke-width="2.5" opacity=".55"/><circle cx="125" cy="177" r="2" fill="#edf0df"/>`;
  }
  return `${shadow}<circle cx="${variant ? 145 : 120}" cy="39" r="23" fill="#b2aaa8"/><path d="M70 99V78q0-42 50-42t50 42v29Z" fill="#c7bfbb"/><path d="M56 192q5-41 49-47h30q43 6 49 47Z" fill="${variant ? '#ab7d98' : '#9486af'}"/><path d="M108 130h24v25q-12 10-24 0Z" fill="${skin}"/>${ears}<path d="M80 80q0-31 40-31t40 31v28q-2 37-40 41-38-4-40-41Z" fill="${skin}"/><path d="M77 84q24-4 43-30 17 27 43 29-3-43-43-43-40 0-43 44Z" fill="#c7bfbb"/>${eyes}${cheeks}${smile}<g fill="none" stroke="#6f5c63" stroke-width="2.5"><ellipse cx="101" cy="101" rx="15" ry="12"/><ellipse cx="139" cy="101" rx="15" ry="12"/><path d="M116 101h8m-38-3-8-2m76 2 8-2"/></g><path d="m83 111-5 3m79-3 5 3m-52 22q10 4 20 0" fill="none" stroke="#bd8b74" stroke-width="1.8" stroke-linecap="round"/><path d="m101 151 19 17 19-17" fill="none" stroke="#f5e8dc" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="120" cy="178" r="4" fill="#e4c26e"/>`;
}

function fruitArt(fruit, variant) {
  if (fruit === 'apple') {
    return `${shadow}<path d="M119 71q-32-29-57-6-32 27-14 79 17 52 48 43 23-7 41 0 35 11 55-44 19-54-13-79-25-20-60 7Z" fill="${variant ? '#cf3e36' : '#dd493e'}"/><path d="M121 76q-9-30 4-44" stroke="#755139" stroke-width="9" stroke-linecap="round" fill="none"/><path d="M128 53q6-31 42-25-6 30-42 25Z" fill="#70935b"/><path d="M130 51 159 33" stroke="#466b40" stroke-width="2" stroke-linecap="round"/><path d="M73 79q-17 9-15 33" stroke="#ffd0a6" stroke-width="9" stroke-linecap="round" fill="none" opacity=".7"/><path d="M151 172q20-9 27-37" stroke="#b62d2c" stroke-width="6" stroke-linecap="round" fill="none" opacity=".4"/>${variant ? '<path d="M91 70q16-7 29 5" fill="none" stroke="#b93330" stroke-width="3" stroke-linecap="round"/>' : ''}`;
  }
  if (fruit === 'banana') {
    return `${shadow}<g transform="rotate(${variant ? -8 : 4} 120 120)"><path d="m166 38 18 6-5 19-13-4Z" fill="#867343"/><path d="M174 59q-6 82-107 91l-22 3q26 49 82 28 66-25 65-111l-4-18Z" fill="#f3cf4f" stroke="#d6ac31" stroke-width="3" stroke-linejoin="round"/><path d="M46 153q59 21 104-24 21-20 28-58" fill="none" stroke="#fff2a0" stroke-width="9" stroke-linecap="round"/><path d="M58 169q81 10 118-86" fill="none" stroke="#dcae32" stroke-width="3" stroke-linecap="round"/><path d="m42 149 14 2-3 13-10-5Z" fill="#8b7046"/></g>`;
  }
  return `${shadow}<circle cx="120" cy="120" r="72" fill="${variant ? '#f29827' : '#ed8d22'}" stroke="#d87720" stroke-width="2.5"/><path d="M120 52q0-16 7-23" stroke="#7a673e" stroke-width="7" stroke-linecap="round" fill="none"/><path d="M126 45q18-28 48-12-17 25-48 12Z" fill="#729557"/><path d="M129 43q16-8 34-9" stroke="#4d713f" stroke-width="2" stroke-linecap="round" fill="none"/><path d="M76 76q-15 10-19 31" stroke="#ffd797" stroke-width="9" stroke-linecap="round" fill="none" opacity=".8"/><g fill="#cf701e" opacity=".45"><circle cx="157" cy="103" r="2"/><circle cx="170" cy="122" r="2"/><circle cx="155" cy="143" r="2.5"/><circle cx="137" cy="165" r="2"/><circle cx="112" cy="173" r="2"/><circle cx="90" cy="157" r="2"/><circle cx="167" cy="155" r="2"/></g>`;
}

function familyArt(role, variant) {
  const labels = { mom: '妈妈', dad: '爸爸', grandma: '奶奶 / 外婆', grandpa: '爷爷 / 外公', sister: '姐姐 / 妹妹', brother: '哥哥 / 弟弟', baby: '宝宝', aunt: '姑姑 / 姨妈等', uncle: '叔伯 / 舅舅等', cousin: '堂 / 表兄弟姐妹' };
  const left = variant ? 170 : 70, right = variant ? 70 : 170;
  const line = d => `<path d="${d}" fill="none" stroke="#b9a1b4" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
  const member = (kind, x, y, target = false, me = false) => {
    const skin = variant ? '#dfb28c' : '#f2c4a1';
    const meX = me && ['grandma', 'grandpa'].includes(role) ? x + 38 : x;
    const meY = me && ['grandma', 'grandpa'].includes(role) ? y + 12 : y + 37;
    let figure;
    if (kind === 'baby') {
      figure = `<path d="M${x-22} ${y+7}q22-17 44 0v24q-22 18-44 0Z" fill="#f2d39d"/><path d="m${x-20} ${y+10} 39 22m-38 0 38-22" stroke="#d7ae74" stroke-width="2"/><circle cx="${x}" cy="${y}" r="17" fill="${skin}"/><path d="m${x-6} ${y+3}q6 6 12 0" stroke="#8b5e4b" stroke-width="2" fill="none" stroke-linecap="round"/><path d="m${x-8} ${y-3} 3 0m10 0 3 0" stroke="#63493f" stroke-width="2" stroke-linecap="round"/>`;
    } else if (['child', 'sister', 'brother', 'cousin'].includes(kind)) {
      figure = `${kind === 'sister' ? `<path d="M${x-21} ${y+9}q-10 4-9 20l13-4m38-16q10 4 9 20l-13-4" fill="${variant ? '#70513e' : '#584438'}"/>` : ''}<path d="M${x-20} ${y+35}q1-24 20-24t20 24Z" fill="${me ? '#8ba58b' : variant ? '#b58bad' : '#ad94bd'}"/><circle cx="${x}" cy="${y}" r="18" fill="${skin}"/><path d="M${x-19} ${y}q-3-25 20-23 21 1 18 24l-8-13q-13 9-24 0Z" fill="${variant ? '#70513e' : '#584438'}"/><circle cx="${x-6}" cy="${y+1}" r="2" fill="#584438"/><circle cx="${x+6}" cy="${y+1}" r="2" fill="#584438"/><path d="m${x-5} ${y+9}q5 5 10 0" stroke="#9d6353" stroke-width="2" fill="none" stroke-linecap="round"/>`;
    } else {
      const base = ['mom', 'aunt'].includes(kind) ? 'mom' : kind === 'grandma' ? 'grandma' : 'dad';
      let portrait = portraitArt(base, variant);
      if (kind === 'grandpa') portrait = portrait.replaceAll('#3e3734', '#b8b1ad').replaceAll('#5b4637', '#b8b1ad');
      figure = `<g transform="translate(${x-34} ${y-22}) scale(.285)">${portrait}</g>`;
    }
    return `${target ? `<circle cx="${x}" cy="${y+10}" r="36" fill="#fff0c9" stroke="#c99242" stroke-width="2.5"/>` : ''}${figure}${me ? `<rect x="${meX-12}" y="${meY}" width="24" height="16" rx="8" fill="#f6e9ef"/><text x="${meX}" y="${meY+12}" text-anchor="middle" font-size="11" font-family="sans-serif" fill="#76576b">我</text>` : ''}`;
  };
  let scene = '';
  if (['mom', 'dad'].includes(role)) {
    scene = line('M120 98v25') + member(role, 120, 58, true) + member('child', 120, 143, false, true);
  } else if (['grandma', 'grandpa'].includes(role)) {
    scene = line('M120 68v10m0 48v11') + member(role, 120, 29, true) + member(variant ? 'dad' : 'mom', 120, 94) + member('child', 120, 153, false, true);
  } else if (['sister', 'brother'].includes(role)) {
    scene = line(`M120 80v20M${left} 115V100H${right}v15`) + member('mom', 120, 40) + member('child', left, 135, false, true) + member(role, right, 135, true);
  } else if (role === 'baby') {
    scene = line(`M${left} 91v16H${right}V91M120 107v22`) + member('mom', left, 51) + member('dad', right, 51) + member('baby', 120, 148, true);
  } else {
    scene = `<text x="120" y="22" text-anchor="middle" font-size="10" font-family="sans-serif" fill="#8e7186">兄弟姐妹</text>` + line(`M${left} 38V29H${right}v9M${left} 94v27`);
    if (role === 'cousin') {
      scene += line(`M${right} 94v27`) + member('mom', left, 55) + member('dad', right, 55) + member('child', left, 142, false, true) + member('cousin', right, 142, true);
    } else {
      scene += member('dad', left, 55) + member(role, right, 55, true) + member('child', left, 142, false, true);
    }
  }
  return `${shadow}<rect x="18" y="5" width="204" height="207" rx="25" fill="#fffaf1" stroke="#ddc5d5" stroke-width="2"/>${scene}<text x="120" y="207" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="600" fill="#76526b">${labels[role]}</text>`;
}

function extraToyArt(id, variant) {
  if (id === 'doll') {
    const dress = variant ? '#c68caf' : '#ad9ac9';
    return `${shadow}<path d="m90 171-5 24m65-24 5 24" stroke="#deb48e" stroke-width="16" stroke-linecap="round"/><path d="M84 125 55 156m101-31 29 31" stroke="#edc7a6" stroke-width="14" stroke-linecap="round"/><path d="m91 110-20 66q49 20 98 0l-20-66Z" fill="${dress}"/><path d="M96 112q24 16 48 0" fill="none" stroke="#fff4df" stroke-width="7"/><circle cx="120" cy="73" r="40" fill="#f2c9a7"/><path d="M78 73q-4-45 42-44 44 0 42 44l-15-23q-27 20-53 2Z" fill="#a7784d"/><circle cx="77" cy="69" r="15" fill="#a7784d"/><circle cx="163" cy="69" r="15" fill="#a7784d"/><path d="m65 61 16 9-15 6m93-6 16-9v15Z" fill="#e7a5bd"/><circle cx="105" cy="76" r="4" fill="#6c5142"/><circle cx="135" cy="76" r="4" fill="#6c5142"/><path d="M110 92q10 8 20 0" stroke="#a97665" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M120 127v39" stroke="#fff6e8" stroke-width="3" stroke-dasharray="3 6"/><circle cx="120" cy="136" r="4" fill="#e8ca76"/>`;
  }
  if (id === 'teddy') {
    const fur = variant ? '#c39369' : '#b3845e';
    return `${shadow}<ellipse cx="120" cy="145" rx="51" ry="47" fill="${fur}"/><ellipse cx="120" cy="151" rx="31" ry="29" fill="#efd2ad"/><ellipse cx="70" cy="141" rx="18" ry="32" transform="rotate(25 70 141)" fill="${fur}"/><ellipse cx="170" cy="141" rx="18" ry="32" transform="rotate(-25 170 141)" fill="${fur}"/><ellipse cx="84" cy="184" rx="24" ry="16" fill="${fur}"/><ellipse cx="156" cy="184" rx="24" ry="16" fill="${fur}"/><circle cx="79" cy="47" r="23" fill="${fur}"/><circle cx="161" cy="47" r="23" fill="${fur}"/><circle cx="79" cy="47" r="12" fill="#edcba3"/><circle cx="161" cy="47" r="12" fill="#edcba3"/><ellipse cx="120" cy="77" rx="53" ry="44" fill="${fur}"/><ellipse cx="120" cy="93" rx="25" ry="19" fill="#efd2ad"/><circle cx="101" cy="75" r="4" fill="#5c473a"/><circle cx="139" cy="75" r="4" fill="#5c473a"/><ellipse cx="120" cy="87" rx="8" ry="6" fill="#695041"/><path d="M120 94v8m-8-1q8 8 16 0" stroke="#695041" stroke-width="2.5" fill="none" stroke-linecap="round"/><path d="m101 118 19 10 19-10v22l-19-9-19 9Z" fill="${variant ? '#8da7b0' : '#c57999'}"/><path d="M120 145v23" stroke="#bd9675" stroke-width="2" stroke-dasharray="3 3"/>`;
  }
  if (id === 'kite') {
    return `${shadow}<g transform="rotate(${variant ? -8 : 5} 120 100)"><path d="m120 23 62 66-62 68-62-68Z" fill="#df96b7" stroke="#9c6385" stroke-width="3" stroke-linejoin="round"/><path d="m120 23 0 66-62 0Z" fill="#f4d47a"/><path d="m120 89 62 0-62 68Z" fill="#a5bdca"/><path d="M120 23v134M58 89h124" stroke="#fff4dc" stroke-width="3"/><path d="M120 157q-36 19-10 36t-13 21" stroke="#a27c69" stroke-width="2.5" fill="none"/><path d="m108 173-12-8 1 16 11-7 12 8-1-17Zm2 26-13-5 3 14 10-8 13 4-4-13Z" fill="#b494bd"/></g>`;
  }
  if (id === 'blocks') {
    return `${shadow}<g transform="translate(${variant ? 3 : -3} 0)"><rect x="40" y="123" width="75" height="71" rx="10" fill="#d19ab7" stroke="#ac7091" stroke-width="2.5"/><path d="m46 132 59 0" stroke="#f2d9e5" stroke-width="5" stroke-linecap="round"/><rect x="125" y="123" width="75" height="71" rx="10" fill="#e1b851" stroke="#bf9136" stroke-width="2.5"/><path d="m134 133 56 0" stroke="#fae7ad" stroke-width="5" stroke-linecap="round"/><path d="m120 38 49 74H71Z" fill="#94b1bd" stroke="#688e9d" stroke-width="3" stroke-linejoin="round"/><rect x="93" y="73" width="54" height="46" rx="7" fill="${variant ? '#a993c4' : '#88a88b'}" stroke="#718e78" stroke-width="2"/></g>`;
  }
  if (id === 'robot') {
    return `${shadow}<path d="M120 44V29" stroke="#7f8494" stroke-width="6"/><circle cx="120" cy="24" r="9" fill="#d69ab1"/><rect x="71" y="43" width="98" height="66" rx="17" fill="${variant ? '#b4a4c7' : '#97b8bf'}" stroke="#73949f" stroke-width="3"/><rect x="83" y="57" width="74" height="35" rx="11" fill="#f7f2df"/><circle cx="101" cy="74" r="6" fill="#526674"/><circle cx="139" cy="74" r="6" fill="#526674"/><path d="M110 87h20" stroke="#7a8990" stroke-width="3" stroke-linecap="round"/><rect x="81" y="117" width="78" height="62" rx="13" fill="#b5c1c1" stroke="#829da1" stroke-width="3"/><path d="M74 130 55 150m111-20 19 20M98 178v17m44-17v17" stroke="#829da1" stroke-width="13" stroke-linecap="round"/><circle cx="54" cy="155" r="12" fill="#d7b373"/><circle cx="186" cy="155" r="12" fill="#d7b373"/><circle cx="106" cy="140" r="8" fill="#d991a6"/><circle cx="134" cy="140" r="8" fill="#e2bd62"/><path d="M103 160h34" stroke="#edf1df" stroke-width="5" stroke-linecap="round"/>`;
  }
  if (id === 'train') {
    return `${shadow}<path d="M25 181h191" stroke="#b6a18b" stroke-width="5" stroke-linecap="round"/><path d="M48 105V72h28v33" fill="#ae7d9b"/><path d="M42 70h40" stroke="#925d7b" stroke-width="9" stroke-linecap="round"/><rect x="33" y="106" width="99" height="59" rx="15" fill="${variant ? '#c18aab' : '#8eafad'}"/><path d="M117 163V71h74v92" fill="#e6bd60"/><rect x="130" y="84" width="45" height="43" rx="7" fill="#f2f4e2"/><path d="M110 69h88" stroke="#be9546" stroke-width="10" stroke-linecap="round"/><circle cx="65" cy="166" r="23" fill="#586775"/><circle cx="65" cy="166" r="11" fill="#e7ded0"/><circle cx="157" cy="166" r="23" fill="#586775"/><circle cx="157" cy="166" r="11" fill="#e7ded0"/><path d="M65 166h92" stroke="#b1b8b4" stroke-width="6" stroke-linecap="round"/><circle cx="61" cy="45" r="11" fill="#d4c9d2" opacity=".65"/><circle cx="81" cy="25" r="15" fill="#e8dae2" opacity=".7"/>`;
  }
  return `${shadow}<g transform="rotate(${variant ? 4 : -3} 120 113)"><rect x="40" y="36" width="160" height="156" rx="20" fill="#fff4df" stroke="#cfaf89" stroke-width="4"/><path d="M49 46h71v25q-19-8-19 8 0 17 19 8v29H91q8 18-8 18-17 0-9-18H49Z" fill="#d19ab7"/><path d="M120 46h71v70h-29q8-18-8-18-17 0-9 18h-25V87q-19 8-19-8 0-16 19-8Z" fill="#e6c16d"/><path d="M49 116h25q-9 18 9 18 16 0 8-18h29v29q18-8 18 8 0 17-18 9v21H49Z" fill="#9cb6c2"/><path d="M120 116h25q-9-18 9-18 16 0 8 18h29v67h-71v-21q18 9 18-9 0-16-18-8Z" fill="#a6bc93"/></g>`;
}

function extraFruitArt(id, variant) {
  if (id === 'pear') {
    return `${shadow}<path d="M95 64q4-30 25-28 24-1 27 30 2 24 26 47 35 34 11 65-21 28-64 23-48 5-65-24-20-33 13-64 23-23 27-49Z" fill="${variant ? '#a9bf54' : '#bed16b'}" stroke="#91a54b" stroke-width="2"/><path d="M121 39q-7-16 2-28" stroke="#80603d" stroke-width="7" stroke-linecap="round" fill="none"/><path d="M129 33q12-25 37-15-12 23-37 15Z" fill="#76945b"/><path d="M82 122q-17 18-12 34" stroke="#e8eda6" stroke-width="9" stroke-linecap="round" fill="none"/><g fill="#849744" opacity=".5"><circle cx="145" cy="154" r="2"/><circle cx="161" cy="166" r="2"/><circle cx="139" cy="178" r="2"/></g>`;
  }
  if (id === 'grape') {
    return `${shadow}<path d="M120 71q-9-25 6-47" stroke="#7c6949" stroke-width="7" stroke-linecap="round" fill="none"/><path d="m125 42 7-23 14 9 18-10 5 17 20 7-13 17 2 18-24-1-16 13-12-18-19-5Z" fill="#88a568" stroke="#64864e" stroke-width="2" stroke-linejoin="round"/><path d="m130 51 30-12m-30 12 21 14" stroke="#557a43" stroke-width="2" fill="none"/><ellipse cx="115" cy="133" rx="57" ry="64" fill="${variant ? '#8b65ac' : '#7953a1'}" stroke="#67428d" stroke-width="2"/><path d="M82 96q-13 12-14 29" stroke="#c4a8dc" stroke-width="9" stroke-linecap="round" fill="none"/><ellipse cx="137" cy="166" rx="20" ry="11" fill="#63428c" opacity=".22"/>`;
  }
  if (id === 'strawberry') {
    return `${shadow}<path d="M50 81q11-28 70-20 61-9 72 20 13 49-72 116Q34 131 50 81Z" fill="${variant ? '#d94c49' : '#df514c'}" stroke="#bc3937" stroke-width="2"/><path d="m72 64-6-21 29 12 10-31 16 28 24-24 1 31 30-10-15 24-23-1-19 17-15-17Z" fill="#7fa065" stroke="#60824a" stroke-width="2" stroke-linejoin="round"/>${[[80,95],[113,96],[149,94],[71,119],[99,122],[134,121],[162,115],[91,146],[120,145],[146,140],[113,168]].map(([x,y])=>`<ellipse cx="${x}" cy="${y}" rx="3" ry="5" fill="#ffe3a3" transform="rotate(${variant ? 12 : -12} ${x} ${y})"/>`).join('')}`;
  }
  if (id === 'watermelon') {
    return `${shadow}<g transform="rotate(${variant ? -5 : 4} 120 117)"><path d="M28 88h184q-1 104-92 111Q29 190 28 88Z" fill="#7d9e62" stroke="#5c7e45" stroke-width="3"/><path d="M38 89h164q-2 94-82 100Q40 181 38 89Z" fill="#d7e0a6"/><path d="M47 89h146q-3 83-73 89Q50 170 47 89Z" fill="#e97570"/>${[[74,112],[107,114],[142,113],[168,108],[91,139],[125,145],[154,135],[119,165]].map(([x,y])=>`<ellipse cx="${x}" cy="${y}" rx="3" ry="5" fill="#77534c" transform="rotate(${x-120} ${x} ${y})"/>`).join('')}</g>`;
  }
  if (id === 'peach') {
    return `${shadow}<path d="M120 70q-39-30-65-1-31 39-10 78 15 36 75 51 59-15 75-51 20-39-10-78-27-29-65 1Z" fill="${variant ? '#efab90' : '#efb18e'}" stroke="#d88a73" stroke-width="2"/><path d="M119 75q-29 44-7 100" stroke="#d98273" stroke-width="4" fill="none" stroke-linecap="round"/><ellipse cx="158" cy="125" rx="24" ry="35" fill="#e99191" opacity=".55"/><path d="M119 67q-5-21 5-32" stroke="#86634b" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M126 52q14-30 45-18-12 29-45 18Z" fill="#7b9b61"/><path d="M73 81q-13 8-18 22" stroke="#ffe0b8" stroke-width="8" fill="none" stroke-linecap="round"/>`;
  }
  if (id === 'pineapple') {
    return `${shadow}<path d="m90 82-17-45 31 21 7-40 17 35 24-36-1 44 29-21-13 42Z" fill="#79995e" stroke="#5a7e43" stroke-width="3" stroke-linejoin="round"/><rect x="64" y="74" width="112" height="126" rx="51" fill="${variant ? '#d9ae50' : '#e3b956'}" stroke="#bc8c35" stroke-width="2"/><path d="m75 96 92 73m-100-44 80 64m-56-107 82 65m-113-1 50 44m-42-21 85-73m-67 94 90-75m-109 32 79-65m-73 39 47-40" stroke="#ba8e3e" stroke-width="2.2" opacity=".65"/><path d="M82 102q-9 10-9 22" stroke="#f6d987" stroke-width="6" stroke-linecap="round" fill="none"/>`;
  }
  return `${shadow}<g transform="rotate(${variant ? -8 : 7} 120 117)"><path d="M133 46q53 3 53 58-4 60-66 91-48 14-64-25-14-33 12-68 17-28 26-42 14-18 39-14Z" fill="#edbd54" stroke="#cc983a" stroke-width="2"/><path d="M142 51q44 14 38 53-5 27-25 44 8-57-29-91Z" fill="#e38c65" opacity=".7"/><path d="M100 80q-23 25-29 49" stroke="#ffe39a" stroke-width="9" stroke-linecap="round" fill="none"/><path d="M131 46q-3-15 7-26" stroke="#826547" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M140 32q18-20 41-8-18 20-41 8Z" fill="#7b9b5f"/></g>`;
}

function shapeArt(id, variant) {
  const paths = {
    circle: '<circle cx="120" cy="110" r="73"/>',
    square: '<rect x="47" y="37" width="146" height="146" rx="4"/>',
    triangle: '<path d="M120 28 205 181H35Z"/>',
    rectangle: '<rect x="29" y="63" width="182" height="100" rx="4"/>',
    oval: '<ellipse cx="120" cy="110" rx="91" ry="59"/>',
    star: '<path d="m120 24 24 55 60 6-45 40 13 59-52-31-52 31 13-59-45-40 60-6Z"/>',
    heart: '<path d="M120 68q-32-50-68-19-37 34 6 79l62 61 62-61q43-45 6-79-36-31-68 19Z"/>',
    diamond: '<path d="m120 24 62 86-62 86-62-86Z"/>',
    semicircle: '<path d="M37 160a83 83 0 0 1 166 0Z"/>',
    crescent: '<path d="M160 31a84 84 0 1 0 0 158 85 85 0 0 1 0-158Z"/>',
  };
  return `${shadow}<g transform="translate(${variant ? 8 : 0} ${variant ? 7 : 0}) scale(${variant ? .94 : 1})" fill="${variant ? '#a897c4' : '#dc92b3'}" stroke="${variant ? '#7d6c9b' : '#ae648c'}" stroke-width="3.5" stroke-linejoin="round">${paths[id]}</g>`;
}

function newToyArt(id, variant) {
  const pink = variant ? '#b899c5' : '#da97b5', blue = variant ? '#9db9bb' : '#94b2c7';
  const wheel = (x,y,r=21) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#526474"/><circle cx="${x}" cy="${y}" r="${r*.55}" fill="#eef1e6"/>`;
  if (id === 'balloon') return `${shadow}<path d="M121 147q-24 16-5 33t-5 31" fill="none" stroke="#9b7b66" stroke-width="2.5"/><path d="m121 137-10 15h20Z" fill="${pink}"/><ellipse cx="120" cy="82" rx="57" ry="67" fill="${pink}" stroke="#ad6f95" stroke-width="2"/><path d="M91 41q-20 14-21 36" fill="none" stroke="#f8d6e6" stroke-width="9" stroke-linecap="round"/>`;
  if (id === 'boat') return `${shadow}<path d="M24 184q17-12 34 0t34 0 34 0 34 0 34 0 24 0" fill="none" stroke="#a2c7d2" stroke-width="6" stroke-linecap="round"/><path d="M120 26v128" stroke="#9a7959" stroke-width="7" stroke-linecap="round"/><path d="M111 38 39 131h72Z" fill="${pink}" stroke="#b77c9e" stroke-width="2"/><path d="m131 57 53 74h-53Z" fill="#efd27f" stroke="#d1ae58" stroke-width="2"/><path d="M32 145h176l-28 31H65Z" fill="${blue}" stroke="#708f9f" stroke-width="3" stroke-linejoin="round"/><path d="M51 151h137" stroke="#f6ead8" stroke-width="5" stroke-linecap="round"/>`;
  if (id === 'plane') return `${shadow}<g transform="rotate(${variant ? -10 : 7} 120 110)"><path d="m108 85-71 44 1 17 70-20v44l-24 17v12l36-10 36 10v-12l-24-17v-44l70 20 1-17-71-44V41q-12-30-24 0Z" fill="${blue}" stroke="#6c8b9f" stroke-width="3" stroke-linejoin="round"/><path d="M113 48q7-9 14 0v24h-14Z" fill="#e8f2ed"/><path d="M120 83v90" stroke="#c8dce1" stroke-width="3"/><path d="m44 132 58-35m36 0 58 35" stroke="#d8e6e7" stroke-width="5" stroke-linecap="round"/></g>`;
  if (id === 'truck') return `${shadow}<rect x="27" y="66" width="116" height="92" rx="9" fill="${pink}" stroke="#ac7899" stroke-width="3"/><path d="M143 96h40l27 35v37h-67Z" fill="#e2bf67" stroke="#bd9851" stroke-width="3"/><path d="M155 107h22l18 25h-40Z" fill="#e7f3ec"/><path d="M29 165h180" stroke="#76828b" stroke-width="9" stroke-linecap="round"/>${wheel(65,170)}${wheel(173,170)}<path d="M41 82h86" stroke="#f5dce8" stroke-width="5" stroke-linecap="round"/>`;
  if (id === 'bus') return `${shadow}<rect x="25" y="65" width="190" height="106" rx="20" fill="#e9c46a" stroke="#c29d4c" stroke-width="3"/><path d="M35 135h170" stroke="${pink}" stroke-width="10"/>${[39,75,111].map(x=>`<rect x="${x}" y="80" width="29" height="39" rx="5" fill="#e6f1eb"/>`).join('')}<rect x="155" y="80" width="42" height="75" rx="5" fill="#ecf0dc"/><path d="M176 82v70" stroke="#b9c5bc" stroke-width="3"/>${wheel(65,171)}${wheel(170,171)}<path d="M51 56h69" stroke="#c29d4c" stroke-width="8" stroke-linecap="round"/>`;
  if (id === 'bike') return `${shadow}<g fill="none" stroke-linecap="round" stroke-linejoin="round"><circle cx="57" cy="155" r="35" stroke="#62717b" stroke-width="8"/><circle cx="183" cy="155" r="35" stroke="#62717b" stroke-width="8"/><path d="m57 155 40-64 34 64H57l42-51h65l-33 51m52 0-25-87" stroke="${pink}" stroke-width="8"/><path d="M91 78h31m30-12h25l11-17" stroke="#7b6e76" stroke-width="7"/><path d="M103 87v17m24 51h17l5 8" stroke="#7b6e76" stroke-width="6"/></g><circle cx="131" cy="155" r="9" fill="#ede7d3" stroke="#7b6e76" stroke-width="3"/>`;
  if (id === 'drum') return `${shadow}<path d="M53 81v90q67 36 134 0V81Z" fill="${pink}" stroke="#b37b9b" stroke-width="3"/><path d="m57 92 22 70 27-66 28 66 27-67 22 68" fill="none" stroke="#f4d889" stroke-width="5" stroke-linejoin="round"/><ellipse cx="120" cy="84" rx="68" ry="22" fill="#fff0cf" stroke="#c9a878" stroke-width="5"/><path d="M54 171q67 34 132 0" fill="none" stroke="#d1ae71" stroke-width="7"/><path d="m72 27 72 38m27-37-67 35" stroke="#9c7859" stroke-width="7" stroke-linecap="round"/><circle cx="72" cy="27" r="7" fill="#c5a174"/><circle cx="171" cy="28" r="7" fill="#c5a174"/>`;
  if (id === 'yo-yo') return `${shadow}<path d="M127 19q-25 10-4 42t-3 37" fill="none" stroke="#ac8c6a" stroke-width="3"/><ellipse cx="139" cy="142" rx="51" ry="49" fill="#a4789d"/><ellipse cx="111" cy="142" rx="51" ry="49" fill="${pink}" stroke="#ad7197" stroke-width="3"/><ellipse cx="111" cy="142" rx="29" ry="28" fill="#f2cbdc"/><circle cx="111" cy="142" r="12" fill="#d6ad58"/><path d="M79 118q8-12 19-13" stroke="#fae2ec" stroke-width="6" stroke-linecap="round" fill="none"/>`;
  if (id === 'scooter') return `${shadow}<path d="M67 171h111l-16-120" fill="none" stroke="${pink}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/><path d="M138 47h45" stroke="#817381" stroke-width="9" stroke-linecap="round"/><path d="M60 166h85" stroke="#d5b260" stroke-width="10" stroke-linecap="round"/>${wheel(61,181,16)}${wheel(183,181,16)}<path d="M172 151 183 173" stroke="#8c9da6" stroke-width="8" stroke-linecap="round"/>`;
  return `${shadow}<path d="M116 47V27h10v20" fill="#9c795a"/><path d="M120 44 179 111q-57 39-118 0Z" fill="${pink}" stroke="#aa7194" stroke-width="3" stroke-linejoin="round"/><path d="m61 111 59 84 59-84q-58 33-118 0Z" fill="${blue}" stroke="#6f95a7" stroke-width="3" stroke-linejoin="round"/><ellipse cx="120" cy="111" rx="59" ry="18" fill="#ecd07a"/><path d="M120 195v9" stroke="#a17d59" stroke-width="6" stroke-linecap="round"/><path d="M39 119q-18 38 24 58m138-54q14 28-16 45" stroke="#b8a3bb" stroke-width="3" fill="none" stroke-linecap="round"/>`;
}

function newFruitArt(id, variant) {
  const stem = '<path d="M121 58q-7-21 5-35" stroke="#846347" stroke-width="7" fill="none" stroke-linecap="round"/>';
  if (id === 'lemon') return `${shadow}<g transform="rotate(${variant ? -15 : 13} 120 115)"><path d="M47 113q11-65 73-62 64-1 74 62l10 9-12 9q-14 60-72 58-59 2-73-58l-11-9Z" fill="#eed063" stroke="#cdae43" stroke-width="3"/><path d="M74 88q13-18 35-19" stroke="#fff0a8" stroke-width="9" stroke-linecap="round" fill="none"/><path d="M113 50q19-28 45-14-16 25-45 14Z" fill="#7f9d60"/></g>`;
  if (id === 'cherry') return `${shadow}<path d="M119 84q-9-39 27-62" stroke="#856249" stroke-width="7" stroke-linecap="round" fill="none"/><path d="M139 34q16-24 42-8-15 24-42 8Z" fill="#6f965b"/><path d="M120 86q-33-20-55 6-23 32-1 73 20 36 56 25 37 11 57-25 22-41-1-73-23-26-56-6Z" fill="${variant ? '#b94b59' : '#c94a58'}" stroke="#a8394b" stroke-width="2"/><path d="M83 100q-13 12-14 31" stroke="#f3a5aa" stroke-width="8" stroke-linecap="round" fill="none"/>`;
  if (id === 'coconut') return `${shadow}<ellipse cx="120" cy="119" rx="79" ry="74" fill="#9c7556" stroke="#795638" stroke-width="3"/><path d="M120 48q-62 5-68 67 4 61 68 73 64-12 68-73-6-62-68-67Z" fill="#eee5cf"/><ellipse cx="120" cy="115" rx="52" ry="50" fill="#fcf6e8" stroke="#d9ccb6" stroke-width="2"/><path d="m54 158 20 24m-30-41 10 14m132-16-11 37m-4 8 12-10" stroke="#6f4d34" stroke-width="3" stroke-linecap="round"/><ellipse cx="120" cy="119" rx="31" ry="29" fill="#e6ddd0" opacity=".7"/>`;
  if (id === 'kiwi') return `${shadow}<ellipse cx="120" cy="117" rx="77" ry="81" fill="#9c7d55" stroke="#7d6141" stroke-width="3"/><ellipse cx="120" cy="117" rx="67" ry="72" fill="#a5bd57"/><ellipse cx="120" cy="117" rx="23" ry="33" fill="#e8e4aa"/>${Array.from({length:14},(_,i)=>{const a=i*Math.PI/7;return `<ellipse cx="${120+39*Math.cos(a)}" cy="${117+48*Math.sin(a)}" rx="2.5" ry="4.5" transform="rotate(${i*360/14} ${120+39*Math.cos(a)} ${117+48*Math.sin(a)})" fill="#4f5531"/>`}).join('')}<path d="M65 95q9-31 29-40" stroke="#d1dc89" stroke-width="6" fill="none" stroke-linecap="round"/>`;
  if (id === 'blueberry') return `${shadow}<circle cx="120" cy="124" r="73" fill="${variant ? '#637fa8' : '#6278a5'}" stroke="#4c648c" stroke-width="3"/><path d="m120 62 10 12 19-3-7 18 10 16-21 2-11 15-11-15-21-2 10-16-7-18 19 3Z" fill="#455b85"/><path d="M76 99q-14 12-15 32" stroke="#9fb2d1" stroke-width="9" stroke-linecap="round" fill="none"/><ellipse cx="146" cy="161" rx="20" ry="12" fill="#526891" opacity=".4"/>`;
  if (id === 'plum') return `${shadow}${stem}<path d="M120 59q-47-17-66 29-23 51 10 89 22 26 56 19 36 8 58-20 30-39 8-89-19-45-66-28Z" fill="${variant ? '#945f85' : '#805b86'}" stroke="#66486e" stroke-width="2"/><path d="M124 66q-19 62-5 117" fill="none" stroke="#654467" stroke-width="3"/><path d="M80 83q-16 18-17 40" fill="none" stroke="#b690b4" stroke-width="8" stroke-linecap="round"/><path d="M129 42q14-23 40-11-15 23-40 11Z" fill="#80945d"/>`;
  if (id === 'avocado') return `${shadow}<path d="M91 66q7-40 29-40 24 0 30 40 7 25 29 50 27 37 5 65-20 24-64 21-46 3-65-22-22-32 7-66 21-24 29-48Z" fill="#718b4b" stroke="#526c36" stroke-width="3"/><path d="M101 69q3-28 19-28t20 28q9 31 30 54 20 29 3 48-17 20-53 19-36 1-52-19-17-23 5-48 21-25 28-54Z" fill="#d5d980"/><ellipse cx="120" cy="143" rx="31" ry="35" fill="#a57950"/><ellipse cx="112" cy="133" rx="12" ry="15" fill="#c59a6e" opacity=".65"/>`;
  if (id === 'papaya') return `${shadow}<g transform="rotate(${variant ? -8 : 7} 120 118)"><ellipse cx="120" cy="115" rx="62" ry="91" fill="#b1bb60" stroke="#879147" stroke-width="3"/><ellipse cx="120" cy="115" rx="53" ry="82" fill="#f1ae67"/><ellipse cx="120" cy="118" rx="25" ry="55" fill="#dd8c49"/>${Array.from({length:7},(_,r)=>[-1,1].map((c,j)=>`<circle cx="${120+c*(r===0||r===6?6:12)}" cy="${77+r*13+j*3}" r="5" fill="#514537"/>`).join('')).join('')}<path d="M87 66q-13 24-13 48" fill="none" stroke="#ffd095" stroke-width="6" stroke-linecap="round"/></g>`;
  if (id === 'dragon-fruit') return `${shadow}<path d="m67 72-8-28 26 9 12-31 16 24 21-28 7 29 30-18-2 29 26 1-13 26 24 15-24 16 14 28-29 5-1 29-26-13-18 23-17-23-29 14-1-28-25-7 11-25-22-18 23-17Z" fill="#b1bb68"/><ellipse cx="120" cy="123" rx="65" ry="76" fill="${variant ? '#d6749b' : '#d76a97'}"/><ellipse cx="120" cy="123" rx="48" ry="61" fill="#fff5e6"/>${[[105,82],[132,85],[91,103],[117,103],[145,109],[102,125],[129,128],[91,147],[115,149],[140,147],[111,169],[134,166]].map(([x,y])=>`<ellipse cx="${x}" cy="${y}" rx="2" ry="3.5" fill="#534c4c"/>`).join('')}`;
  return `${shadow}<path d="M123 57q-8-21 4-35" stroke="#8b6d46" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M134 39q12-18 36-10-11 21-36 10Z" fill="#87975c"/><path d="M120 55q-50 0-66 44-20 51 16 81 21 20 50 13 29 7 50-13 36-30 16-81-16-44-66-44Z" fill="${variant ? '#d99a97' : '#d18d8d'}" stroke="#b57678" stroke-width="2"/>${[[89,76],[117,69],[146,78],[74,100],[105,96],[137,99],[163,102],[75,128],[102,125],[138,128],[166,130],[88,155],[118,155],[149,157],[113,180]].map(([x,y])=>`<path d="m${x-5} ${y+3} 5-8 6 8" fill="none" stroke="#b87579" stroke-width="2" stroke-linecap="round"/>`).join('')}<path d="M99 125q22-18 43 0v47q-23 22-43 0Z" fill="#fff2d9" stroke="#eddec6" stroke-width="2"/><ellipse cx="121" cy="148" rx="11" ry="19" fill="#875941"/>`;
}

function actionArt(id, variant) {
  const shirt = variant ? '#8aaab7' : '#c791ad', skin = variant ? '#e2b68e' : '#efc29e', hair = '#6d5142';
  const line = (d,color=skin,width=11) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const head = (x,y,closed=false) => `<circle cx="${x}" cy="${y}" r="23" fill="${skin}"/><path d="M${x-23} ${y-2}q-2-28 25-26 24 1 21 27l-11-16q-13 10-25 0Z" fill="${hair}"/>${closed ? line(`m${x-13} ${y+3} 7 0m12 0 7 0`,'#6e5143',2.5) : `<circle cx="${x-8}" cy="${y+3}" r="2.4" fill="#6e5143"/><circle cx="${x+8}" cy="${y+3}" r="2.4" fill="#6e5143"/>`}${line(`m${x-5} ${y+11}q5 4 10 0`,'#9f6c57',2)}`;
  const body = (x,y) => `<path d="M${x-22} ${y}q22-12 44 0l7 51h-58Z" fill="${shirt}"/>`;
  const chair = '<path d="M77 106v55h73m-65 0v37m58-37v37" fill="none" stroke="#b79b77" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>';
  const window = dark => `<rect x="166" y="25" width="49" height="53" rx="8" fill="${dark ? '#7283aa' : '#d8e9e6'}" stroke="#c3b2bd" stroke-width="3"/>${dark ? '<path d="M193 33q-15 16 3 27-24 3-24-15 0-10 21-12Z" fill="#f5df9f"/>' : '<circle cx="191" cy="49" r="12" fill="#efd384"/>'}`;
  let scene;
  if (id === 'wake-up') scene = `${window(false)}<path d="M29 124v69m171-69v69M29 173h171" stroke="#b69a7c" stroke-width="8" stroke-linecap="round"/><rect x="33" y="129" width="164" height="41" rx="8" fill="#dfb5cc"/>${body(109,94)}${line('M88 101 68 76 61 58M130 101l20-25 6-19')}${head(109,67)}<path d="M99 144h39v23H84" fill="#a997bb"/><path d="M49 48 43 40m122 0 6-7" stroke="#d9b567" stroke-width="3" stroke-linecap="round"/>`;
  else if (id === 'sleep') scene = `${window(true)}<path d="M29 106v87m177-87v87M29 174h177" stroke="#b69a7c" stroke-width="8" stroke-linecap="round"/><rect x="34" y="118" width="166" height="52" rx="9" fill="#ad9fc4"/><rect x="41" y="113" width="67" height="43" rx="15" fill="#fff2db"/><g transform="rotate(-14 76 127)">${head(76,127,true)}</g><path d="M102 119h85q12 0 12 15v33H103Z" fill="${shirt}"/><path d="M112 127h69" stroke="#e9dce7" stroke-width="4" stroke-linecap="round"/>`;
  else if (id === 'wash') scene = `<rect x="33" y="25" width="51" height="62" rx="10" fill="#dbe8e6" stroke="#c9b7c2" stroke-width="3"/>${body(131,92)}${head(131,60)}${line('M110 102 89 124l-20 3M152 104l-20 22-33 1')}<path d="M35 140h134l-15 24H50Z" fill="#a6c1cb" stroke="#7ea0ae" stroke-width="3"/><path d="M61 137v-35q0-12 13-12h13v12" fill="none" stroke="#a8a3a8" stroke-width="8" stroke-linecap="round"/>${line('M86 108v14m-7-11v12m14-12v12','#7bb6d1',3)}<rect x="51" y="164" width="103" height="33" rx="5" fill="#e8d6b9"/><circle cx="108" cy="124" r="8" fill="#f4f4e8"/><circle cx="118" cy="119" r="6" fill="#f4f4e8"/>`;
  else if (id === 'brush') scene = `<rect x="23" y="26" width="63" height="91" rx="13" fill="#dbe8e6" stroke="#c4b4c0" stroke-width="3"/>${body(139,103)}${head(139,70)}${line('M119 115 100 91l29-10')}<path d="M110 79h47" stroke="#84b6b9" stroke-width="5" stroke-linecap="round"/><rect x="143" y="73" width="18" height="8" rx="2" fill="#faf6e6"/><path d="M145 73v-4m5 4v-4m5 4v-4" stroke="#c2d3cd" stroke-width="2"/><circle cx="135" cy="80" r="5" fill="#fff9ed"/><path d="M40 163h154l-17 29H58Z" fill="#a6c1cb"/><path d="M63 160v-24h19v10" fill="none" stroke="#ada7ac" stroke-width="7" stroke-linecap="round"/>`;
  else if (id === 'eat') scene = `${body(120,93)}${head(120,59)}${line('M99 104 78 119l24-25M141 105l24 21')}<path d="m102 94 10-18" stroke="#9b9da4" stroke-width="4" stroke-linecap="round"/><ellipse cx="114" cy="74" rx="6" ry="8" fill="#bdc4c5"/><path d="M37 148h166M53 148v49m134-49v49" stroke="#c5a47a" stroke-width="9" stroke-linecap="round"/><path d="M83 120h77q-7 28-38 28-33 0-39-28Z" fill="#e6c675" stroke="#c8a758" stroke-width="2"/><ellipse cx="121" cy="120" rx="39" ry="9" fill="#fff0ce"/><path d="M101 118h13m11 3h12" stroke="#91ad6d" stroke-width="5" stroke-linecap="round"/>`;
  else if (id === 'drink') scene = `${body(120,99)}${head(120,65)}${line('M99 109 85 100l20-18M141 111l-11-25')}<path d="m107 72 27-3 3 40-27 3Z" fill="#a2c2d0" stroke="#719aaa" stroke-width="2"/><path d="M135 78q22-2 16 20l-15 2" stroke="#719aaa" stroke-width="4" fill="none"/><path d="M111 78h17" stroke="#f5f1dd" stroke-width="3" stroke-linecap="round"/><path d="M42 171h158M58 171v26m126-26v26" stroke="#c5a47a" stroke-width="9" stroke-linecap="round"/>`;
  else if (id === 'read') scene = `${chair}${body(122,86)}${head(122,55)}${line('M104 130v26h33v35M137 132v22l24 32','#8a91aa',12)}<path d="m72 94 49 10 49-10v55l-49 10-49-10Z" fill="#f2dfad" stroke="#c1a572" stroke-width="3" stroke-linejoin="round"/><path d="M121 105v53" stroke="#cfb782" stroke-width="3"/>${line('M99 101 77 124M144 102l23 22')}<path d="m86 111 23 4m-23 8 23 4m24-12 23-4m-23 16 23-4" stroke="#b5ac8e" stroke-width="3" stroke-linecap="round"/>`;
  else if (id === 'play') scene = `<ellipse cx="119" cy="178" rx="98" ry="23" fill="#e6d5e2"/>${body(81,91)}${head(81,59)}${line('M62 134v29h32m1-30 18 28h25','#8a91aa',12)}${line('M100 105l29 18 17 22M63 104l-12 40')}<rect x="143" y="149" width="34" height="34" rx="4" fill="#e5bf63"/><rect x="181" y="158" width="27" height="26" rx="4" fill="#93b6bf"/><path d="m160 119 19 25h-38Z" fill="#ca8fad"/><circle cx="39" cy="177" r="14" fill="#a18ebc"/><path d="M28 173h23" stroke="#d6cbe8" stroke-width="2"/>`;
  else if (id === 'sit') scene = `${chair}${body(121,87)}${head(121,55)}${line('M103 130v26h35v36M139 134v22l22 33','#8a91aa',12)}${line('M99 98 94 134h19M143 97l7 36h-14')}<path d="M130 196h19m6-4h16" stroke="#6f6372" stroke-width="7" stroke-linecap="round"/>`;
  else scene = `${body(120,88)}${head(120,56)}${line('M104 133v58M137 133v58','#8a91aa',13)}${line('M97 99 86 139M145 99l10 40')}<path d="M94 195h20m16 0h20" stroke="#6f6372" stroke-width="8" stroke-linecap="round"/><path d="M72 204h96" stroke="#e1cbd8" stroke-width="4" stroke-linecap="round"/>`;
  return `${shadow}<rect x="17" y="12" width="206" height="195" rx="26" fill="#fff8ed" stroke="#e6d1dd" stroke-width="2"/><g ${variant ? 'transform="translate(240 0) scale(-1 1)"' : ''}>${scene}</g>`;
}

export function topicArt(id, variant = 0) {
  const v = Math.abs(Number(variant) || 0) % 2 >= 1;
  const number = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'].indexOf(id) + 1;
  if (number) return svg(numberArt(number, v));
  const higherNumber = ['eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'].indexOf(id) + 11;
  if (higherNumber >= 11) return svg(higherNumberArt(higherNumber, v));
  if (/^letter-[a-t]$/.test(id)) return svg(letterArt(id.slice(-1).toUpperCase(), v));
  if (['red', 'yellow', 'blue', 'green', 'orange-color', 'purple', 'pink', 'black', 'white', 'brown'].includes(id)) return svg(colorArt(id, v));
  if (['mom', 'dad', 'grandma', 'grandpa', 'sister', 'brother', 'baby', 'aunt', 'uncle', 'cousin'].includes(id)) return svg(familyArt(id, v));
  if (['doll', 'teddy', 'kite', 'blocks', 'robot', 'train', 'puzzle'].includes(id)) return svg(extraToyArt(id, v));
  if (['apple', 'banana', 'orange'].includes(id)) return svg(fruitArt(id, v));
  if (['pear', 'grape', 'strawberry', 'watermelon', 'peach', 'pineapple', 'mango'].includes(id)) return svg(extraFruitArt(id, v));
  if (['circle', 'square', 'triangle', 'rectangle', 'oval', 'star', 'heart', 'diamond', 'semicircle', 'crescent'].includes(id)) return svg(shapeArt(id, v));
  if (['wake-up', 'wash', 'brush', 'eat', 'drink', 'read', 'play', 'sit', 'stand', 'sleep'].includes(id)) return svg(actionArt(id, v));
  if (['balloon', 'boat', 'plane', 'truck', 'bus', 'bike', 'drum', 'yo-yo', 'scooter', 'top'].includes(id)) return svg(newToyArt(id, v));
  if (['lemon', 'cherry', 'coconut', 'kiwi', 'blueberry', 'plum', 'avocado', 'papaya', 'dragon-fruit', 'lychee'].includes(id)) return svg(`<g transform="rotate(${v ? 3 : -3} 120 115)">${newFruitArt(id, v)}</g>`);
  return null;
}
