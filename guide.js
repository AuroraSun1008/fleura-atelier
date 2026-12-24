(() => {
  'use strict';

  const panel = document.createElement('dialog');
  panel.id = 'flower-guide';
  panel.setAttribute('aria-labelledby', 'fg-title');
  panel.innerHTML = `
    <header><h2 id="fg-title">插花指导</h2><i lang="en">Field notes</i>
      <a class="fg-source" target="_blank" rel="noopener noreferrer" hidden></a>
      <button class="fg-close" aria-label="关闭指导" autofocus>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>
      </button>
    </header>
    <nav aria-label="选择练习">
      <button data-topic="3">玫瑰开瓣</button><button data-topic="4">半球桌花</button><button data-topic="5">花泥花束</button>
      <button data-topic="0">瓶插入门</button><button data-topic="1">手捧花</button><button data-topic="2">多角度观察</button>
    </nav>
    <aside>
      <figure><svg class="fg-map" viewBox="-30 -20 960 910" aria-hidden="true"></svg>
      <figcaption></figcaption></figure>
      <section>
        <div class="fg-label"><h3>本地构图建议</h3><button class="fg-next" hidden>换一条</button></div>
        <div aria-live="polite" class="fg-tip"></div>
        <button class="fg-ai" hidden>让本机 AI 选一步</button>
        <small role="status"></small>
      </section>
    </aside>
    <div class="fg-lessons">
      <p class="fg-note" hidden>载入示范会替换当前的花枝和花器，可逐步撤销。再点“插花指导”回到本课。</p>
      <ol aria-label="练习步骤"></ol>
    </div>`;
  const get = selector => panel.querySelector(selector);
  const tabs = [...panel.querySelectorAll('nav button')];
  const ai = get('.fg-ai');
  const status = get('small');
  const labels = ['vase arrangement', 'hand-tied bouquet', 'viewing from all sides', 'rolling rose petals', 'making a hemispherical centerpiece', 'arranging a white bouquet in floral foam'];
  const sources = { 3: 'https://v.douyin.com/TwTM5vZwkzQ/', 4: 'https://v.douyin.com/1J8066Mf70s/', 5: 'https://v.douyin.com/z8n8S7DtBQo/' };
  const isRose = b => /(^|-)rose$/.test(b.id);
  let art, lesson, lastVessel, request;

  function context() {
    const { stems, vase, angle, selected } = art.state;
    const plants = window.flora3D.items, vessels = window.vessels3D.items;
    const pot = vessels.find(v => v.id === vase);
    const branches = stems.map(s => {
      const plant = plants.find(f => f.id === s.id);
      return {
        ...s, x: Number(s.x), y: Number(s.y), z: Number(s.z) || 0,
        name: plant?.name || '花枝', kind: plant?.kind,
        color: plant?.color, radius: (plant?.r || 62) * (s.size || 1)
      };
    });
    const rose = branches.find(b => isRose(b) && b.uid === selected) || branches.find(isRose);
    const redRose = plants.find(p => p.id === 'rose');
    const first = kind => branches.find(b => b.kind === kind && b.uid === selected)
      || branches.find(b => b.kind === kind);
    const offer = kind => plants.find(f => f.kind === kind && !branches.some(b => b.id === f.id))
      || plants.find(f => f.kind === kind);
    // Vessel dimensions are measured up from the base. Stems use board coordinates.
    const wrapped = pot?.kind === '包装';
    const rim = 818 - (pot?.mouthY ?? 230) - (wrapped ? 163 : 0);
    return {
      vessels, pot, branches, first, offer,
      wrapped, rim, rose, redRose,
      angle: (Math.round(angle || 0) % 360 + 360) % 360
    };
  }

  // Side elevation of a rose. The outer two pairs of petals turn over
  // separately. The fourth state intentionally illustrates a flattened profile.
  function roseSketch({ rose }) {
    const phase = Math.max(0, Math.min(3, Math.round(rose?.opening || 0)));
    const hue = rose?.color || '#bd183e';
    const flat = phase === 3;
    const centre = flat ? 477 : 212;
    const half = [212, 352, 382, 414][phase];
    const petal = (d, tone) => `<path d="${d}" fill="${tone}" stroke="#783037" stroke-width="2.8"/>`;
    const outer = [
      'M0 573C-147 595 -194 450 -208 323Q-180 297 -153 326C-113 460 -65 524 0 573Z',
      'M0 573C-151 590 -178 374 -290 395C-370 401 -395 506 -306 515Q-354 467 -297 450C-234 448 -205 610 0 573Z',
      'M0 573C-151 605 -186 405 -316 415C-399 421 -405 493 -354 498Q-391 465 -329 460C-216 465 -185 626 0 573Z',
      'M0 573Q-174 599 -316 539Q-435 511 -402 584Q-366 566 -340 582C-245 620 -82 625 0 573Z'
    ][phase];
    const middle = phase < 2
      ? 'M0 556C-144 527 -165 351 -162 253Q-120 213 -76 244C-64 327 -11 430 0 556Z'
      : flat ? 'M0 556Q-120 478 -322 499Q-313 554 -230 577Q-112 592 0 556Z'
        : 'M0 556C-105 520 -137 305 -265 310Q-309 315 -299 285Q-341 384 -249 363C-161 366 -153 531 0 556Z';
    const wing = `<path d="M0 715Q-47 574 -187 563Q-114 658 0 715" fill="#7e925d" stroke="#675b38" stroke-width="3"/>
      ${petal(middle, 'url(#fg-pink)')}${petal(outer, 'url(#fg-pink)')}`;
    const inner = phase === 1 ? 'M0 567Q-181 543 -219 351Q-80 382 0 567Z'
      : 'M0 573Q-249 528 -286 387Q-131 463 -165 262Q-92 249 0 302Z';
    get('.fg-map').innerHTML = `
      <defs><linearGradient id="fg-pink" x1="0" x2=".22" y2="1">
        <stop stop-color="#fff2df"/><stop offset=".34" stop-color="${hue}"/><stop offset="1" stop-color="#853142"/>
      </linearGradient></defs>
      <g fill="none" stroke="#9e7560" stroke-width="2" stroke-dasharray="8 12" opacity=".75">
        <path d="M450 80V796 M${450-half} ${centre}H${450+half} M${450-half} 584H${450+half}"/>
      </g>
      <g transform="translate(450 0)">
        <path d="M0 788V571" stroke="#707b47" stroke-width="18"/>
        ${phase === 1 || phase === 2 ? `<g fill="url(#fg-pink)" stroke="#783037" stroke-width="2.8">
          <path d="${inner}"/><path transform="scale(-1 1)" d="${inner}"/></g>` : ''}
        <g transform="translate(0 ${centre}) scale(1 ${(571-centre)/360})">
        ${petal('M0 360Q-98 251 -115 24Q-83 -5 16 4Q121 5 114 64C95 217 74 287 0 360Z','url(#fg-pink)')}
        ${petal('M-87 36C-8 -19 88 12 87 50Q-38 22 -75 231Z',hue)}
        ${petal('M0 360Q-43 168 112 34Q161 182 0 360Z','url(#fg-pink)')}
        </g>${wing}<g transform="scale(-1 1)">${wing}</g>
      </g>`;
    const state = ['原状', '外圈', '两圈', '过开对比'][phase];
    get('figcaption').textContent = (rose?.name || '玫瑰练习') + ' · ' + state + ' · 侧面示意';
  }

  // A front elevation for the two arranging lessons and a plan view for depth.
  function sketch({ branches, pot, wrapped, rim: mouth }, plan) {
    const rx = Math.min(182, pot?.rx || 82);
    const shade = (color, fallback) => /^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(color) ? color : fallback;
    const color = shade(pot?.color, '#ccbba1');
    const base = plan ? 450 : mouth;
    let lines = '', heads = '';
    const sample = [
      { x: 382, y: 181, z: -115, radius: 85, color: '#b7444d' },
      { x: 571, y: 320, z: 98, radius: 57, color: '#e69a77' },
      { x: 211, y: 368, z: 64, radius: 62, kind: '枝叶' }
    ];
    const structure = [
      { x: 450, y: 165, z: 0 }, { x: 210, y: 390, z: 0 }, { x: 690, y: 390, z: 0 },
      { x: 450, y: 390, z: 240 }, { x: 450, y: 390, z: -240 }
    ].map(s => ({ ...s, color: '#bd183e', radius: 78 }));
    const foam = lesson === 5 && !branches.length;
    const outline = [[235,290],[308,389],[565,367],[665,258]].map(([x,y]) => ({x,y,radius:67,color:'#fff9ed'}));
    const flowers = branches.length ? [...branches].sort((a, b) => a.z - b.z) : lesson === 4 ? structure : foam ? outline : sample;
    for (const f of flowers) {
      const x = f.x, y = plan ? 450 + f.z : f.y;
      const angle = Math.atan2(x - 450, base - y) * 180 / Math.PI;
      const hue = shade(f.color, f.kind === '枝叶' ? '#829263' : '#ad4d49');
      const scale = Math.max(.43, Math.min(1.38, f.radius / 80));
      lines += `<path d="M450 ${base + (plan ? 0 : 52)} Q${(x+450)/2} ${(y+base)/2 + 50} ${x} ${y}"/>`;
      heads += `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})" fill="${hue}" stroke="#63492a" stroke-width="2">`;
      if (f.id === 'white-feather') {
        heads += '<path d="M0 81C-51 36 -31 -57 13 -83Q60 8 0 81Z"/><path d="M0 93Q-5 0 13 -83"/>';
      } else if (f.id === 'white-mist' || f.id === 'white-stock') {
        heads += '<path fill="none" stroke-width="4" d="M0 70V-83"/>';
        for (let i = 0; i < 9; i++) {
          const x = (i%2 ? -1 : 1) * (f.id === 'white-stock' ? 14 : 56 - i * 4), y = 26 - i * 13;
          heads += `<path d="M0 ${y+33}L${x} ${y}"/><circle cx="${x}" cy="${y}" r="${f.id === 'white-stock' ? 16 : 8}"/>`;
        }
      } else if (f.kind === '枝叶') {
        heads += '<path fill="none" stroke-width="4" d="M0 55V-83"/>';
        for (let i = 0; i < 5; i++) {
          heads += `<path transform="translate(0 ${40 - i*27}) scale(${i%2 ? -1 : 1} 1)" d="M0 0Q-7 -36 55 -57Q60 -12 0 0Z"/>`;
        }
      } else {
        for (let i = 0; i < 8; i++) {
          heads += `<path d="M0 0C-84 -84 54 -109 28 -44Q20 -20 0 0Z" transform="rotate(${i*45})" fill-opacity=".83"/>`;
        }
        heads += '<circle r="18" fill="#f4ce81"/><circle r="7" fill="#775038"/>';
      }
      heads += '</g>';
    }
    const baseOnly = foam || (pot?.id === 'snow-lace' && art.state.layers?.['paper-1']?.hidden);
    const shape = baseOnly ? 'M-130 0L-20 178L-80 336H80L20 178L130 0Z' : wrapped
      ? 'M-202 0L-42 170L-80 255L83 255L45 170L202 0L-55 36Z M-202 0L45 170H-42L202 0'
      : rx > 128
        ? `M-${rx} 0Q-${rx} 80 -65 119H65Q${rx} 80 ${rx} 0Z`
        : `M-${rx} 0C-${rx} 105 -161 90 -86 236H86C161 90 ${rx} 105 ${rx} 0Z`;
    get('.fg-map').innerHTML = `
      <g stroke="#987a62" stroke-width="2" stroke-dasharray="7 13" opacity=".65">
        <path d="M450 22V856 M42 ${base}H858"/>${plan ? '<circle cx="450" cy="450" r="286"/>' : ''}
        ${lesson === 4 ? '<path d="M450 210L690 450L450 690L210 450Z" stroke="#92362c" stroke-width="4"/>' : ''}
      </g>
      ${plan ? '<g fill="#755846" stroke="none" text-anchor="middle" font-size="40"><text x="450" y="94">后</text><text x="450" y="838">前</text></g>' : ''}
      <g opacity="${branches.length ? 1 : .72}"><g stroke="#777c52" stroke-width="5">${lines}</g>${heads}</g>
      ${plan ? '' : `<g transform="translate(450 ${mouth})" fill="${color}" stroke="#856853" stroke-width="3">
      <path d="${shape}" fill-opacity=".67"/>${baseOnly ? '<path d="M-92 -15H92V9H-92Z M0 -15V9" fill="#829263"/>' : wrapped ? '<path d="M-48 164H49V182H-48Z" fill="#a54744"/>' : `<ellipse rx="${rx}" ry="13" fill="#fff5df"/>`}</g>`}`;
    get('figcaption').textContent = branches.length
      ? `${pot?.name || '花作'} · ${branches.length} 枝 · ${plan ? '俯视' : '正面'}示意`
      : lesson === 4 ? '四低一高 · 俯视示意' : foam ? '两侧错落 · 花泥花束示意' : `${plan ? '俯视' : wrapped ? '手捧花' : '瓶插'}练习示意 · 画布仍为空`;
  }

  // Only the labelled action buttons edit an arrangement.
  const select = s => ({ label: '选中' + s.name, run: () => art.select(s.uid) });
  const add = f => f && ({ label: '加入' + f.name, run: () => art.add(f.id) });
  const change = v => v && ({ label: '换成' + v.name, run: () => art.setVase(v.id) });
  const view = (angle, label) => ({ label, run: () => art.view(angle) });
  const front = view(0, '回到正面'), side = view(90, '看侧面'), back = view(180, '看背面');
  const roseStage = (rose, stage, label) => ({
    label,
    run() {
      art.select(rose.uid);
      art.adjust('opening', stage, true);
    }
  });
  function roseLesson(c) {
    const { rose, redRose } = c;
    const apply = (stage, label) => rose && roseStage(rose, stage, label);
    return [
      ['先看外瓣', '选外瓣已经松软的玫瑰。紧实的花苞先等等。萼片碍手时，轻捏薄尖，别用力扯。', rose ? rose.opening ? apply(0, '恢复原状') : select(rose) : add(redRose)],
      ['逐片翻开外圈', '数一数相互搭着的外瓣，视频里是三片。食指和中指托住花瓣，拇指在瓣根轻推外翻，沿逆时针做完一圈。', apply(1, '翻开外圈')],
      ['第二圈稍抬高', '把第二圈翻得浅一点，轻卷两侧，留出小小的 C 形弧度。从侧面看，花心应比外圈高。', apply(2, '翻开两圈')],
      ['比较侧面轮廓', '试一次过开，看看花心和外瓣齐平的样子。再回到“两圈”，对照花瓣逐层升高的轮廓。', rose?.opening === 3 ? apply(2, '回到两圈') : apply(3, '对比过开')]
    ];
  }

  function domeLesson() {
    const rows = [
      ['四低一高', '边转花器边插四枝等高的低花，俯视连成方形，中央再立一枝高花。视频示范在花头下留四指，约两指插进花泥，实际按花头和枝长调整。'],
      ['连起圆弧', '在相邻的低位红玫瑰之间加粉色洋桔梗。再从低处向中央逐层补花，侧看弧线是否顺畅。'],
      ['按空隙补花', '较大的空位放康乃馨，细缝用满天星点亮。把同色、同种的花错开，转一圈看看还有没有明显缺口。'],
      ['决定在哪里停', '喜欢紧凑的半球，可以停在上一步。想更轻盈，就让橄榄枝和几朵波斯菊略高出轮廓，再挑一个正面。']
    ];
    return demonstrations(rows, window.domeStages);
  }

  function foamLesson() {
    return demonstrations([
      ['先定两边的宽度', '白纸包住的束腰底座上露出方形花泥。把多头白花向左右斜插，一高一低，中央留给大花。练习用白洋桔梗。'],
      ['插出玫瑰的层次', '摘掉下叶，转着白玫瑰挑正面，比一比高度再剪短。右边留一朵高花苞，中央和前排放开得更足的花，前排略低。'],
      ['用花穗连起空隙', '剪去花穗下端零散的小花，保留顶端的花序。把花穗插进几朵大花之间，向上探出一点。练习用白紫罗兰。'],
      ['翻开一朵放前排', '用手指把光滑的外瓣逐片向后卷，修短后放在前排。让宽大的蝴蝶兰覆在上方，露出翻瓣的边缘。练习用翻瓣白郁金香。'],
      ['把细枝分小束', '从白色蓬松花枝上剪下小分枝，分别补进底部和花头的缝隙。练习用雪雾枝模拟这种质感，也可以试试白羽毛。'],
      ['收腰，垂下兰花', '薄纸捏出褶边，逐张围上压纹白纸，抚平后收紧纸腰。前下方再插一枝蝴蝶兰，让三朵花沿着纸面垂到结上。系两条象牙色缎带、两串珍珠，点上白蝶，背后露出宽纸扇和小白卡。']
    ], window.foamStages);
  }

  function demonstrations(rows, stages) {
    return rows.map(([title, text], i) => {
      const stage = stages?.[i];
      const action = stage && { label: '载入第 ' + (i + 1) + ' 步', run: () => art.arrange(stage) };
      return [title, text, action];
    });
  }

  function foamAdvice({ branches, angle, pot }, suggest) {
    const all = id => branches.filter(b => b.id === id);
    const offer = id => add(window.flora3D.items.find(p => p.id === id));
    const sides = all('white-lisianthus');
    const roses = all('white-rose');
    const left = sides.some(b => b.x < 350), right = sides.some(b => b.x > 550);
    const cascade = all('white-orchid').filter(b => b.y > 410 && b.z > 0).sort((a,b) => a.y - b.y);
    if (pot?.id === 'snow-lace' && cascade.length >= 3) {
      const lowest = cascade.at(-1);
      suggest('inspect the lowest orchid', '前排已有' + cascade.length + '朵低垂的蝴蝶兰。看最下面一朵的边缘，试着让花瓣刚好搭住缎带结，留出两串珍珠。', select(lowest));
    } else if (!left || !right) {
      const direction = !left ? '左' : '右';
      const outer = sides.sort((a, b) => a.x - b.x);
      const action = sides.length < 2 ? offer('white-lisianthus') : select(left ? outer.at(-1) : outer[0]);
      suggest('spread the outer flowers', '把白洋桔梗往' + direction + '侧斜放，让花头伸到外围。另一边稍微高一些，给中间的玫瑰留出位置。', action);
    } else if (roses.length < 2) {
      suggest('add the focal white roses', roses.length ? '再加一朵白玫瑰，移到前排，略低于第一朵，让两个花心都看得见。' : '两侧已有白洋桔梗。把第一朵白玫瑰放在中间偏右的位置，稍微抬高花头。', offer('white-rose'));
    } else {
      const nearest = roses.reduce((a, b) => a.z > b.z ? a : b);
      if (nearest.y - Math.min(...roses.map(b => b.y)) < 37)
        suggest('lower the front rose', '最靠前的白玫瑰偏高。把它下移半个花头，看看后面的花心露出了多少。', select(nearest));
      if (!all('white-stock').length)
        suggest('insert a white flowering spike', '在玫瑰之间加一枝白紫罗兰。先只让穗尖露出来，再慢慢往上提，看看哪种高度更轻盈。', offer('white-stock'));
      else if (!all('open-tulip').length)
        suggest('place a reflexed tulip in front', '前排试放一朵翻瓣白郁金香。让卷边朝向观众，跟圆圆的玫瑰错开。', offer('open-tulip'));
      else if (!all('white-orchid').length)
        suggest('overlap an orchid above the tulip', '把白蝴蝶兰放在翻瓣郁金香的斜上方，留出一道能看见郁金香边缘的缝。', offer('white-orchid'));
      else if (!all('white-mist').length)
        suggest('soften the lower edge', '试着把一小枝雪雾枝放在下沿，只露出蓬松的枝尖，别挡住前排花心。', offer('white-mist'));
      else if (pot?.id === 'snow-lace' && all('white-feather').length) {
        suggest('finish the cascading orchid spray', '主花和细枝已齐。第六步会围上压纹纸，添三朵低垂的蝴蝶兰。也可以自己加一朵，拖到花面下方。', offer('white-orchid'));
      } else {
        const accent = all('white-feather')[0];
        suggest('inspect the edge of the bouquet', accent ? '看白羽毛和白色纸边的交界，试着让羽尖略伸出花束，露出弯曲的轮廓。' : '下沿已经有雪雾枝。想把轮廓再拉长一点，可以在一侧加一片白羽毛。', accent ? select(accent) : offer('white-feather'));
      }
    }
    if (branches.length > 1) suggest('compare depth and height', '换个角度看花面，前排的花略低一些，能让后排的花瓣也露出来。', angle === 90 ? front : side);
  }

  function roseAdvice({ rose, redRose, angle }, suggest) {
    if (!rose) {
      suggest('add a rose', '画布上还没有玫瑰。先加一枝，选中后就能在花枝设置里切换原状、外圈、两圈和过开。', add(redRose));
      return;
    }
    const stage = rose.opening || 0;
    const copy = [
      '还在原状。先翻开最外一圈，观察花心周围有没有多出一圈空隙。',
      '已翻开外圈。再翻第二圈，留意花瓣两侧的弧度，看看花心能否保持高度。',
      '已翻开两圈。试着只保留外圈，比较两种开度里你更喜欢哪一种。',
      '现在是过开示范。回到两圈，再从侧面看看花心有没有重新高出外瓣。'
    ];
    const next = [1, 2, 1, 2][stage];
    suggest('compare rose opening stage ' + next, rose.name + copy[stage],
      roseStage(rose, next, next === 1 ? '看外圈' : '看两圈'));
    const direction = Math.round((rose.yaw || 0) + 90) % 360;
    const atSide = Math.abs(Math.sin((angle - direction) * Math.PI / 180)) < .18;
    const target = atSide ? (rose.yaw || 0) : direction;
    suggest('inspect the rose in profile or face on', atSide
      ? '现在接近侧面。转向花心，检查外瓣有没有围成一个完整的圈。'
      : '选中这枝花，转到侧面检查花瓣的高低。外瓣稍低，花心就更明显。', {
      label: atSide ? '看花心' : '看侧面',
      run() { art.select(rose.uid); art.view(target, atSide ? Math.max(0, rose.tilt || 0) : 0); }
    });
  }

  function domeAdvice({ branches, wrapped, vessels, redRose, angle, offer }, suggest) {
    const buds = branches.filter(b => b.kind !== '枝叶');
    const radial = b => Math.hypot(b.x - 450, b.z);
    const top = buds.filter(b => radial(b) < 112).sort((a, b) => a.y - b.y)[0];
    const rim = buds.filter(b => radial(b) >= 140);
    const overhead = { label: '从上方看', run: () => art.view(0, 72) };
    if (wrapped) suggest('choose a table vase', '先把包装换成花器，再围着器口摆出四个低点。', change(vessels.find(v => v.id === 'goblet') || vessels.find(v => v.kind === '花器')));
    if (rim.length < 4) {
      suggest('place four low perimeter flowers', `目前外圈有 ${rim.length} 朵花。先把四个低点排在离中心差不多远的位置，转到上方看它们能否连成方形。`, add(redRose));
    } else if (!top) {
      suggest('place the central high flower', '外侧已有几朵花，中央还空着。往中心加一枝玫瑰，比外围高出约一个花头。', add(redRose));
    } else {
      const mean = rim.reduce((s, b) => s + b.y, 0) / rim.length;
      if (mean - top.y < 65) suggest('raise the central flower', `中央的${top.name}和外围高度接近。把它向上提半朵，再转到侧面看弧线。`, select(top));
      const gap = Math.max(...rim.map(b => b.y)) - Math.min(...rim.map(b => b.y));
      if (rim.length === 4 && gap > 52) {
        const lowest = rim.reduce((a, b) => a.y > b.y ? a : b);
        suggest('align the four low points', `四个外侧花头有高有低。把最低的${lowest.name}往上提一点，让四个低点尽量平齐。`, select(lowest));
      }
      if (buds.length <= 6) suggest('bridge the four low flowers', '有了中心和四周的花，下一步在相邻两朵之间加一枝配花，让空隙慢慢连成弧线。', add(flora3D.items.find(f => f.id === 'lisianthus') || offer('配花')));
      else if (!branches.some(b => b.kind === '枝叶')) suggest('compare a compact dome and a leafy edge', '先转一圈看花面。如果喜欢现在的紧凑轮廓，就在这里停下。想试试更松散的边缘，可以加一枝橄榄叶。', add(flora3D.items.find(f => f.id === 'olive')));
      else suggest('check the silhouette from another angle', '花和枝叶都已到位。换个方向看，检查伸出的叶尖有没有挡住半球的轮廓。', angle === 90 ? front : side);
    }
    if (branches.length > 1) suggest('check radial spacing from above', '从上方找找最宽的空隙，把靠得最近的两枝轻轻分开，让花头分布得更均匀。', overhead);
  }

  function lessons(c) {
    if (lesson === 3) return roseLesson(c);
    if (lesson === 4) return domeLesson();
    if (lesson === 5) return foamLesson();
    const { first, offer, vessels, wrapped } = c;
    const tryStem = kind => first(kind) ? select(first(kind)) : add(offer(kind));
    const main = tryStem('主花'), small = tryStem('配花'), leaves = tryStem('枝叶');
    const wrap = vessels.find(v => v.kind === '包装');
    const vase = vessels.find(v => v.kind === '花器');
    return [
      [
        ['定下主花的高度', '先把花心放在瓶口上方两朵花的高度，向一边偏一点，给另一边留出空间。', wrapped ? change(vase) : main],
        ['留出一高一低', '在另一侧放一枝配花，比主花低半朵。两朵花的边缘之间留一道细缝。', small],
        ['把枝叶伸出去', '让叶尖沿着花束较空的一侧斜伸出去。退后看，三枝的顶端会连成一个斜三角。', leaves]
      ],
      [
        ['围住花脚', '选一张包装纸，让主花的下缘高出纸边。先看清花心，再决定花束要多宽。', wrapped ? main : change(wrap)],
        ['让花头围成浅弧', '中央主花稍高，配花靠近纸边。把外侧花头向外挪，让轮廓顺着纸边展开。', small],
        ['用叶尖收尾', '挑一枝叶子放在花朵后方，露出一小段叶尖。转到侧面，检查叶子有没有挡住主花。', first('枝叶') ? side : leaves]
      ],
      [
        ['侧看前后距离', '转到侧面，观察花头有没有排成一条竖线。试着把一枝配花横向挪开，再转回正面比较。', side],
        ['背看留白', '从背面看两枝花之间的空隙。让一片叶子从间隙里探出来，同时留一点背景透过去。', back],
        ['正看花心', '回到正面，选一朵最想让人看到的花。如果花心被遮住，就把旁边的花稍稍移低。', front]
      ]
    ][lesson];
  }

  function suggestions(c) {
    const { branches, first, offer, vessels, wrapped, angle } = c;
    const options = [];
    function suggest(goal, text, action) { if (action) options.push({ goal, text, action }); }
    if (lesson === 3) { roseAdvice(c, suggest); return options; }
    if (lesson === 4) { domeAdvice(c, suggest); return options; }
    if (lesson === 5) { foamAdvice(c, suggest); return options; }
    if (lesson === 1 && !wrapped) {
      suggest('switch to wrapping', '想试试手捧花，可以先换上包装纸，再沿着纸边安排花朵的高低。', change(vessels.find(v => v.kind === '包装')));
    } else if (lesson === 0 && wrapped) {
      suggest('switch to a vase', '现在用的是包装纸。换上花瓶后，先看瓶口的宽度，再决定两侧花枝要伸多远。', change(vessels.find(v => v.kind === '花器')));
    }
    if (!first('主花')) {
      suggest('add a focal flower', branches.length ? '这束花还没有主花。可以在现有花枝之间放一朵大花，让视线先落在它上面。'
        : '先选一枝主花，拖到中心线旁边。图里的另外两枝是留给配花和叶子的位置。', add(offer('主花')));
    }
    const buds = branches.filter(b => b.kind !== '枝叶');
    const spread = axis => Math.max(...branches.map(b => b[axis])) - Math.min(...branches.map(b => b[axis]));
    if (lesson === 2 && branches.length > 1 && spread('z') < 64) {
      suggest('inspect flat depth from the side', '花头的前后距离很近。转到侧面，把其中一枝向旁边移半朵，再回正面看层次。', angle === 90 ? select(first('配花') || branches[0]) : side);
    }
    const low = buds.find(b => b.y + b.radius > c.rim - 45);
    if (low) suggest('lift a low flower', `${low.name}的下缘靠近${wrapped ? '纸边' : '瓶口'}。向上提半朵，看看花瓣的轮廓能不能更完整。`, select(low));
    for (const a of buds) {
      const b = buds.find(b => b !== a && Math.hypot(a.x - b.x, a.y - b.y) < .7 * (a.radius + b.radius));
      if (!b) continue;
      const names = a.id === b.id ? '两枝' + a.name : a.name + '和' + b.name;
      suggest('separate two close bloom centers', `正面看，${names}的花心靠得很近。把其中一枝向外移半朵，留出花瓣的轮廓。`, select(a.z < b.z ? a : b));
      break;
    }
    if (branches.length > 1) {
      const target = first('配花') || branches.at(-1);
      if (spread('y') < 60) suggest('vary flower heights', `这几枝几乎一样高。把${target.name}往下移半朵，试试高低错落的轮廓。`, select(target));
      const left = branches.every(b => b.x < 415);
      if (left || branches.every(b => b.x > 485)) {
        suggest('balance a one-sided arrangement', `从正面看，所有花枝都偏${left ? '左' : '右'}。把${target.name}朝${left ? '右' : '左'}挪一点，看看两侧的留白。`, select(target));
      }
    }
    if (buds.length && buds.length < 5 && !first('配花')) {
      suggest('add a smaller supporting bloom', `让一朵小花落在${buds[0].name}的斜下方，留出一条能看见背景的缝隙。`, add(offer('配花')));
    }
    if (branches.length > 1 && branches.length < 8 && !first('枝叶')) {
      suggest('soften the outline with foliage', '沿着花束外缘加一枝叶子，让叶尖伸出半朵花的距离，轮廓会更舒展。', add(offer('枝叶')));
    }
    if (branches.length) {
      if (angle > 135 && angle < 225) suggest('compare the front view', '你正在看背面。转回正面，检查留在花头之间的空白是否还看得见。', front);
      else suggest('check the back view', '转到背面，看看花枝之间有没有很大的空隙。可以把一枝配花轻轻移到空处。', back);
    }
    return options;
  }

  function actionButton({ label, run }) {
    const btn = document.createElement('button');
    btn.className = 'fg-action';
    btn.textContent = label;
    btn.onclick = () => { panel.close(); run(); lastVessel = art.state.vase; };
    return btn;
  }

  // Chrome Prompt API. Rank only locally validated actions. No free-form output,
  // data transfer, or session creation while a model download would be needed.
  const language = [{ type: 'text', languages: ['en'] }];
  const config = { expectedInputs: language, expectedOutputs: language };
  async function offerRanking(c, choices, show, signal) {
    const model = window.LanguageModel;
    if (!isSecureContext || !model?.availability || !model?.create || choices.length < 2 ||
        !navigator.userAgentData?.brands.some(b => b.brand === 'Google Chrome')) return;
    try {
      if (await model.availability(config) !== 'available' || signal.aborted) return;
    } catch { return; }
    ai.hidden = false;
    ai.onclick = async () => {
      let session;
      ai.disabled = true;
      get('.fg-next').disabled = true;
      status.textContent = '正在本机选取建议…';
      try {
        if (await model.availability(config) !== 'available' || signal.aborted) throw Error();
        session = await model.create({ ...config, signal });
        const stems = c.branches.map(b => [
          b.kind === '主花' ? 'focal' : b.kind === '配花' ? 'accent' : 'foliage',
          ...[b.x - 450, b.y, b.z, b.radius].map(Math.round), isRose(b) ? b.opening || 0 : null
        ]);
        const prompt = `You teach floral design. Pick the single most helpful next step for a beginner practicing ${labels[lesson]}.
          Container: ${c.wrapped ? 'paper wrap' : 'vase'}. Each stem is [role, horizontal offset, y measured down from top, depth toward viewer, approximate radius, rose opening from 0 (natural) to 3 (over-open) or null].
          Stems: ${JSON.stringify(stems)}. Choose one of these exact options: ${choices.map(o => o.goal).join(', ')}.`;
        const responseConstraint = { type: 'string', enum: choices.map(o => o.goal) };
        const result = JSON.parse(await session.prompt(prompt, { signal, responseConstraint }));
        if (signal.aborted) return;
        const index = choices.findIndex(o => o.goal === result);
        if (index < 0) throw Error();
        show(index);
        status.textContent = '本机 AI 从构图建议中选出了这一步。';
        if (document.activeElement === ai) get('.fg-tip button').focus({ preventScroll: true });
        ai.hidden = true;
      } catch {
        if (!signal.aborted) status.textContent = '本机模型暂时不可用，可以继续查看本地建议。';
      } finally {
        session?.destroy();
        if (!signal.aborted) ai.disabled = get('.fg-next').disabled = false;
      }
    };
  }

  function render() {
    request?.abort();
    request = new AbortController();
    const c = context();
    tabs.forEach(tab => tab.setAttribute('aria-pressed', +tab.dataset.topic === lesson));
    get('.fg-source').hidden = !sources[lesson];
    if (sources[lesson]) {
      const author = lesson === 5 ? '阳逻花店，与花有关的张老板' : '拂苏花艺·花伍APP';
      get('.fg-source').href = sources[lesson];
      get('.fg-source').textContent = author + ' · 看原片 ↗';
    }
    get('header i').hidden = !!sources[lesson];
    get('.fg-note').hidden = lesson !== 4 && lesson !== 5;
    get('.fg-label h3').textContent = lesson === 3 ? '本地开瓣建议' : '本地构图建议';
    if (lesson === 3) roseSketch(c);
    else sketch(c, lesson === 2 || lesson === 4);
    get('ol').replaceChildren(...lessons(c).map(([title, body, action]) => {
      const item = document.createElement('li');
      const heading = document.createElement('h3'), text = document.createElement('p');
      heading.textContent = title;
      text.textContent = body;
      item.append(heading, text);
      if (action) item.append(actionButton(action));
      return item;
    }));
    get('.fg-lessons').scrollTop = 0;
    const choices = suggestions(c), next = get('.fg-next');
    let index;
    function show(i) {
      index = i;
      status.textContent = '';
      const text = document.createElement('p');
      text.textContent = choices[i]?.text || '从花材里挑一枝喜欢的花，试试不同的高低和朝向。';
      get('.fg-tip').replaceChildren(text);
      if (choices[i]) get('.fg-tip').append(actionButton(choices[i].action));
    }
    show(0);
    next.hidden = choices.length < 2;
    next.onclick = () => show((index + 1) % choices.length);
    ai.disabled = next.disabled = false;
    ai.hidden = true;
    offerRanking(c, choices, show, request.signal);
  }

  tabs.forEach(tab => tab.onclick = () => { lesson = +tab.dataset.topic; render(); });
  get('.fg-close').onclick = () => panel.close();
  panel.addEventListener('close', () => { if (!panel.open) request?.abort(); });
  panel.addEventListener('keydown', e => e.stopPropagation());
  panel.addEventListener('click', e => {
    e.stopPropagation();
    if (e.target !== panel) return;
    const r = panel.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) panel.close();
  });
  window.flowerGuide = {
    open(editor) {
      if (!panel.isConnected) document.body.append(panel);
      if (art !== editor || lastVessel !== editor.state.vase) {
        const { stems, vase, selected } = editor.state;
        if (vase === 'snow-lace') lesson = 5;
        else if (!stems.length || stems.some(s => s.uid === selected && isRose(s))) lesson = 3;
        else if (vase === 'goblet') lesson = 4;
        else lesson = window.vessels3D.items.find(v => v.id === vase)?.kind === '包装' ? 1 : 0;
      }
      art = editor;
      lastVessel = editor.state.vase;
      render();
      if (!panel.open) panel.showModal();
      panel.scrollTop = 0;
    }
  };
})();
