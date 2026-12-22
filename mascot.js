// All poses use the same 640 × 430 stage and articulated character.
(() => {
  const opener = document.querySelector('.show-moves');
  const stage = document.querySelector('#stage');
  const canvas = stage.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const { sin, cos, PI } = Math;
  const tau = 2 * PI;
  const clamp = x => Math.max(0, Math.min(1, x));
  function smooth(x) {
    x = clamp(x);
    return x * x * (3 - 2 * x);
  }
  const ramp = (t, a, b) => smooth((t - a) / (b - a));
  const ink = '#140d15';
  const white = '#fff5dd';
  const gold = '#ffd568';

  function transform(x, y, rotation = 0, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.scale(scale, scale);
  }
  function gradient(x, y, x2, y2, colors) {
    const fill = ctx.createLinearGradient(x, y, x2, y2);
    colors.forEach((color, i) => fill.addColorStop(i / (colors.length - 1), color));
    return fill;
  }
  function paint(path, color, stroke, width) {
    if (color) {
      ctx.fillStyle = color;
      ctx.fill(path);
    }
    if (stroke) {
      ctx.lineWidth = width;
      ctx.strokeStyle = stroke;
      ctx.stroke(path);
    }
  }
  function box(x, y, w, h, r, color, stroke, width = 2) {
    const path = new Path2D();
    path.roundRect(x, y, w, h, r);
    paint(path, color, stroke, width);
  }
  function oval(x, y, rx, ry, color, stroke, width = 2) {
    const path = new Path2D();
    path.ellipse(x, y, rx, ry, 0, 0, tau);
    paint(path, color, stroke, width);
  }
  function shape(d, color, stroke, width = 2) {
    paint(new Path2D(d), color, stroke, width);
  }
  function line(x, y, x2, y2, width, color) {
    const path = new Path2D();
    path.moveTo(x, y);
    path.lineTo(x2, y2);
    paint(path, null, color, width);
  }
  function sparkle(x, y, r, color = white) {
    if (r <= 0) return;
    transform(x, y, 0, r / 10);
    shape('M0 -14 Q1 -1 10 0 Q1 1 0 14 Q-1 1 -10 0 Q-1 -1 0 -14', color);
    ctx.restore();
  }

  // Both silhouettes use coordinates from the original 447 × 447 portrait.
  const portrait = new Image();
  portrait.src = 'art/sahur.jpg';
  const trunk = new Path2D(
    'M201 41 Q201 23 221 22 C246 18 285 22 286 36 L286 122 ' +
    'Q284 178 278 271 Q278 277 271 277 Q237 280 211 277 Q207 276 207 270 ' +
    'L201 139 Q199 110 201 41Z'
  );
  const sole = new Path2D(
    'M219 376 L230 376 C230 391 238 402 234 409 Q228 409 221 415 ' +
    'Q217 424 208 423 L187 420 Q178 419 184 412 C193 402 212 406 219 382Z'
  );

  // Rotate the trunk around the pelvis. All joint locations use this same pivot.
  function torso(x, y, roll, look, blink, jaw) {
    transform(x, y, roll);
    ctx.scale(1.16, 0.95);
    ctx.translate(-243,-276);
    ctx.clip(trunk);
    ctx.drawImage(portrait, 0, 0);
    for (const eye of [220, 265]) {
      // Clip the iris to the eye socket as the gaze follows each gesture.
      transform(eye, 86);
      const rim = new Path2D();
      rim.ellipse(0, 0, 12.5, 13, 0, 0, tau);
      ctx.clip(rim);
      if (look !== 0) {
        oval(0,0,14,15,gradient(0,-13,0,14,['#7c4a29','#fff9df','#fff5d6','#bb834b']));
        transform(look*3,0.6);
        const iris = new Path2D();
        iris.ellipse(0,0,9.3,10,0,0,tau);
        ctx.clip(iris);
        ctx.drawImage(portrait,eye-10,76,20,21,-10,-10.5,20,21);
        ctx.restore();
      }
      if (blink > 0) {
        const lid = gradient(0,-14,0,14,['#6a2f10','#efa451','#873f14']);
        const edge = -15 + blink*16;
        const lower = 16 - blink*15;
        shape(`M-15 -16 H15 V${edge} Q0 ${edge+6} -15 ${edge}Z`,lid);
        shape(`M-15 16 H15 V${lower} Q0 ${lower+6} -15 ${lower}Z`,lid,'#4b1c08',1.8);
      }
      ctx.restore();
    }
    if (jaw > 0) {
      ctx.globalAlpha = jaw;
      // The lower lip tightens, then a highlight follows the carved jawline.
      shape('M206 123 Q244 154 280 120 L275 147 L254 168 Q243 172 230 168 L211 148Z',
        gradient(0,122,0,170,['#77320800','#8c420cbd','#f4b962','#914415']));
      ctx.shadowColor = '#381007a8';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 4;
      shape('M209 128 L215 146 L233 163 Q242 167 253 162 L272 145 L277 127 L275 150 L255 170 Q242 175 230 170 L212 151Z',
        gradient(208,134,278,149,['#713100','#9c4515','#5b240f','#301105']));
      ctx.shadowColor = 'transparent';
      shape('M214 143 L233 162 Q242 166 252 162 L271 145',null,'#ffcf83a6',1.2);
      shape('M229 138 Q241 145 253 137',null,'#421b0e',1.8);
    }
    ctx.restore();
  }

  // Each bone has a rounded end, a tapered shaft, and a highlight on the lit side.
  const wood = ['#572206','#a4591b','#e99843','#ffca76','#d48330','#a75016','#572306'];
  function bone(x, y, u, v, r, end, bulge = 1) {
    const d = Math.hypot(u-x, v-y);
    transform(x, y, Math.atan2(v-y, u-x) - PI/2);
    const b = r * bulge;
    const p = new Path2D();
    p.moveTo(-r,0);
    p.bezierCurveTo(-r,-r*1.24,r,-r*1.24,r,0);
    p.bezierCurveTo(b,d*0.43,end,d*0.72,end,d);
    p.bezierCurveTo(end,d+end*1.28,-end,d+end*1.28,-end,d);
    p.bezierCurveTo(-end,d*0.72,-b,d*0.43,-r,0);
    paint(p, gradient(-r,0,r,0,wood));
    paint(p, gradient(0,0,0,d,['#40180073','#84301200','#6c270722']));
    ctx.restore();
  }

  function leg(s, hipX, hipY, footX, lift, roll) {
    const x = hipX + s*21*cos(roll);
    const y = hipY + s*21*sin(roll) - 10;
    const ankle = 366-lift;
    const bend = Math.max(0,128-Math.hypot(footX-x,ankle-y));
    const kx = (x+footX)/2 + s*(3+0.82*bend);
    const ky = (y+ankle)/2 - 5 - lift*0.24;
    bone(x,y,kx,ky,12,9,1.16);
    transform(footX,ankle,s*lift*0.012);
    ctx.scale(-s*1.03,0.94);
    ctx.translate(-224,-381);
    ctx.clip(sole);
    ctx.drawImage(portrait,0,0);
    ctx.restore();
    bone(kx,ky,footX,ankle+2,9.2,6.4,1.58);
  }

  function hand(kind) {
    if (kind === 'palm') {
      // Open palm, fingers cupped upward.
      for (let i = 3; i >= 0; i--) {
        const y = i*2.8 - 6;
        const reach = 32 - Math.abs(1-i)*4;
        bone(0,y,reach,y-6,3.9,3.1);
        bone(reach,y-6,reach+8,y-12+i,3.15,2.6);
      }
      bone(-7,4,15,1,8,7,1.35);
      bone(-6,2,4,-14,5,3.8);
      bone(4,-14,11,-16,3.8,3.1);
      return;
    }
    if (kind === 'point') {
      bone(-1,1,-3,-35,5.2,3.9);
      bone(-3,-35,-4,-46,3.9,3.4);
    }
    oval(0,3,15,15,gradient(-16,0,15,0,wood),'#411707',1);
    for (let i=0; i<4; i++) {
      if (i === 0 && kind === 'point') continue;
      const x = i*7 - 10;
      const y = -10 + Math.abs(i-1)*2;
      bone(x,y,x+1,kind === 'grip' ? 4 : 6,4.4,4);
    }
    bone(-13,7,-2,2,5.6,4.5);
  }
  function arm(s, shoulder, wrist, kind, angle, elbow) {
    const [x,y] = shoulder;
    const [u,v] = wrist;
    const dx = u-x, dy = v-y;
    const distance = Math.max(1, Math.hypot(dx,dy));
    const bend = Math.sqrt(Math.max(0,74*74-distance*distance/4));
    const [ex,ey] = elbow || [
      x+dx/2-s*dy*bend/distance,
      y+dy/2+s*dx*bend/distance
    ];
    bone(x,y,ex,ey,9.6,7.6,1.12);
    bone(ex,ey,u,v,8,5.6,1.33);
    transform(u,v,angle);
    ctx.scale(s,1);
    hand(kind);
    ctx.restore();
  }

  const paper = ['#ff4873', '#ff962d', '#ffdd48', '#52e2bd', '#7382ff', '#db60f7'];
  function star(t, first, last) {
    // Pendulum impulse from the first hit, then a paper shower at the second.
    const swing = first > 0 ? 0.43 * sin(first * 8) * Math.exp(-first * 1.7) : 0;
    transform(465, -4, -swing);
    line(0, 0, 0, 167 - 80 * clamp(last * 2), 3, '#c8b398');
    if (last < 0) {
      transform(0, 198, sin(t * 3) * 0.07 + swing);
      for (let i = 0; i < 5; i++) {
        transform(0, 0, i * tau / 5);
        for (let j = -1; j <= 1; j++) {
          line(0,-79,j*8 + sin(t*9+i)*6,-103 + Math.abs(j)*5,4,paper[(i+j+6)%6]);
        }
        shape('M-34 -23 L0 -88 L34 -23Z',paper[i],ink,3);
        for (let j = 0; j < 4; j++) {
          const y = -69 + j * 12;
          const w = 9 + j * 6;
          line(-w,y,w,y,9,paper[(j+i+1)%6]);
          line(-w,y+4,w,y+4,2,'#1e132746');
        }
        ctx.restore();
      }
      oval(0,0,44,44,'#ff477e',ink,3);
      oval(0,0,36,36,'#ffcc38',white,2);
      oval(0,0,25,25,'#754ad8');
      sparkle(0,0,14);
      ctx.restore();
    }
    ctx.restore();
    if (last >= 0) {
      ctx.save();
      ctx.globalAlpha = clamp((1.23-last)*3);
      for (let i = 0; i < 100; i++) {
        const vx = sin(i*893.4)*220 + 60;
        const vy = cos(i*65.6)*204 - 203;
        transform(462 + sin(i)*38 + vx*last, 195 + 43*cos(i) + vy*last + 540*last*last, i+last*12);
        box(-4,-8,8,16,1,paper[i%6]);
        ctx.restore();
      }
      ctx.restore();
    }
  }
  function club(x,y,angle) {
    transform(x,y,angle);
    shape('M-22 -5 C52 -6 94 -18 151 -19 C174 -19 174 19 151 19 C94 18 52 6 -22 5Z',
      gradient(0,-19,0,19,wood),'#411606',1);
    shape('M56 -5 Q111 -14 156 -14 M76 9 Q111 11 157 11',null,'#80310073',1.2);
    shape('M81 -4 Q133 -8 154 -7',null,'#ffe6a6b0',2);
    oval(-22,0,4,7,gradient(0,-7,0,7,wood));
    ctx.restore();
  }
  function impact(dt) {
    if (dt < 0 || dt > 0.28) return;
    const size = 1 - dt / 0.28;
    transform(431, 208, dt * 2);
    for (let i = 0; i < 9; i++) {
      ctx.rotate(tau / 9);
      line(0, 35 + dt * 200, 0, 43 + dt * 200 + size * 43, 6 * size, gold);
    }
    sparkle(0,0,48 * size);
    ctx.restore();
  }

  const digits = ['six', 'seven'].map(name => {
    const img = new Image();
    img.addEventListener('load', () => {
      if (!stage.hidden && current === 0 && !playing) draw(current,elapsed);
    });
    img.src = 'art/' + name + '.webp';
    return img;
  });
  function digit(i, x, y, tilt) {
    transform(x, y - 80, tilt);
    const img = digits[i];
    if (img.naturalWidth) {
      ctx.globalCompositeOperation = 'lighten';
      ctx.drawImage(img,-96,-78,192,156);
    } else {
      ctx.font = '100px Instrument, serif';
      ctx.fillStyle = '#ff6242';
      ctx.textAlign = 'center';
      ctx.fillText(6+i,0,36);
    }
    ctx.restore();
  }

  function draw(move, t) {
    const scale = Math.min(canvas.width / 640, canvas.height / 430);
    ctx.resetTransform();
    ctx.fillStyle = '#0b0b0c';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.translate(canvas.width/2, canvas.height/2);
    ctx.scale(scale, scale);
    const glow = ctx.createRadialGradient(0,0,0,0,0,244);
    glow.addColorStop(0,'#3b100d');
    glow.addColorStop(1,'#0b0b0c');
    ctx.fillStyle = glow;
    ctx.fillRect(-244,-244,488,488);
    ctx.translate(-320,-215);
    ctx.lineCap = ctx.lineJoin = 'round';

    const beat = t * tau;
    const first = t-1.12, last = t-2.8;
    let x = 320, y = 266, roll = 0, look = 0, jaw = 0;
    let blink = Math.max(0,1-Math.abs(t-1.66)/0.08);
    let anchor = 320, stance = 40, liftL = 0, liftR = 0;
    let left, right, bat, behind = 0;
    ctx.save();
    switch (move) {
      case 0: { // Alternating palms, with a little lag in the floating digits.
        const wave = sin(beat*1.12);
        const drift = sin(beat*1.12-0.42);
        x += wave*13;
        y += 6*cos(beat*2.24);
        roll = -wave*0.125;
        look = wave;
        left = [[x-145,204+wave*49],'palm',wave*0.18];
        right = [[x+145,204-wave*49],'palm',wave*0.18];
        digit(0,x-166,194+drift*46,wave*0.14);
        digit(1,x+166,194-drift*46,wave*0.14);
        break;
      }
      case 1: {
        star(t,first,last);
        const dt = first < 0.76 ? first : last;
        const wind = ramp(dt,-0.9,-0.19);
        const swing = ramp(dt,-0.21,0.075);
        const relax = ramp(dt,0.16,0.74);
        const torque = (wind-2.25*swing)*(1-relax);
        anchor = 187;
        stance = 62;
        x = anchor-15*torque;
        y += 9*wind-14*swing+5*relax;
        roll = -0.105*torque;
        look = 1;
        const angle = -0.95-wind*0.84+swing*2.01-relax*1.17;
        const grip = [x+111-13*torque,219-8*torque];
        bat = [...grip,angle];
        right = [grip,'grip',angle];
        left = [[x-115-20*swing*(1-relax),225+18*torque],'fist',-0.65];
        break;
      }
      case 2: { // Both sides of the dab, with a short overshoot as he hits the pose.
        const s = t < 2 ? 1 : -1;
        const phase = t%2;
        const hit = ramp(phase,0.23,0.52)*(1-ramp(phase,1.4,1.85));
        const recoil = sin((phase-0.48)*18)*Math.exp(-Math.max(0,phase-0.48)*6);
        x += s*18*hit;
        y += 17*hit+4*sin(phase*PI*4);
        roll = -s*hit*(0.45+0.08*recoil);
        look = -s*hit;
        blink = hit;
        stance += hit*32;
        const reach = [[x+s*(88+50*hit),275-196*hit],'palm',-s*hit*0.53];
        const fold = [[x-s*(88-84*hit),275-143*hit],'fist',s*hit*0.6,
          [x-s*(94+30*hit),219-111*hit]];
        [left,right] = s === 1 ? [fold,reach] : [reach,fold];
        sparkle(x+s*184,46,hit*(10+5*recoil));
        break;
      }
      case 3: {
        const a = beat*1.38;
        const swing = sin(a);
        // The hand that crosses behind the hip swaps on each full sweep.
        x -= 41*swing;
        y += 8*cos(2*a);
        roll = 0.24*swing;
        look = sin(a/2)*0.7;
        liftL = Math.max(0,sin(a/2)-0.65)*80;
        liftR = Math.max(0,-sin(a/2)-0.65)*80;
        const drop = y+33-47*swing*swing;
        left = [[258+96*swing,drop],'fist',-swing*0.85,[253+44*swing,y-35]];
        right = [[382+96*swing,drop],'fist',-swing*0.85,[387+44*swing,y-35]];
        behind = cos(a/2)>0 ? -1 : 1;
        for (const s of [-1,1]) {
          const progress = (t*0.96+s*0.22+1)%1;
          transform(320+s*(141+43*progress),229-151*progress,s*0.3);
          ctx.globalAlpha = sin(progress*PI);
          line(0,0,0,-36,5,gold);
          oval(-8,0,11,8,gold);
          line(0,-36,14,-31,6,gold);
          ctx.restore();
        }
        break;
      }
      case 4: { // Push in for the shush and finger sweep along the jaw.
        const shh = ramp(t,0,0.43);
        const sweep = ramp(t,1.16,2.32);
        const down = ramp(t,2.94,3.82);
        const hand = shh-down;
        jaw = ramp(t,0.95,1.32);
        look = -sweep*(1-down);
        roll = -0.075*sweep;
        const zoom = 1+0.82*shh;
        ctx.translate(320,20);
        ctx.scale(zoom,zoom);
        ctx.translate(-320,-20);
        left = [[x-67,281],'fist',0.2,[x-83,225]];
        right = [
          [x+76*(1-hand)+hand*(5+49*sweep),277-hand*(99-17*sin(PI*sweep)+15*sweep)],
          'point',-0.35*sweep,[x+91,222-hand*16]
        ];
        break;
      }
    }

    function drawArm(s) {
      const shoulder = [x+s*41*cos(roll)+105*sin(roll),y+s*41*sin(roll)-105*cos(roll)];
      arm(s,shoulder,...(s<0 ? left : right));
    }
    for (const s of [-1,1]) {
      const lift = s < 0 ? liftL : liftR;
      oval(anchor+s*(stance+17),403,50-lift*0.45,6,'#fc793229');
      leg(s,x,y,anchor+s*stance,lift,roll);
    }
    if (behind) drawArm(behind);
    torso(x,y,roll,look,blink,jaw);
    if (bat) club(...bat);
    if (behind !== -1) drawArm(-1);
    if (behind !== 1) drawArm(1);
    if (bat) {
      impact(first);
      impact(last);
    }
    if (jaw>0.5) {
      sparkle(x+35,y-119,11*sin(PI*clamp((t-1.9)/0.84)));
      sparkle(x-48,y-123,8*sin(PI*clamp((t-2.21)/0.8)));
    }
    ctx.restore();
  }

  const controls = [...stage.querySelectorAll('.moves button')];
  const playback = stage.querySelector('.playback');
  const close = stage.querySelector('.close');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const duration = [4, 4, 4, 4.35, 3.85];
  const still = [0.2, 1.19, 0.84, 0.19, 2.34];
  let finished = false;
  let current = 0, elapsed = 0, previous = 0, frame = 0, playing = false;

  function resize() {
    if (stage.hidden) return;
    const ratio = Math.min(2, devicePixelRatio);
    canvas.width = Math.round(canvas.clientWidth*ratio);
    canvas.height = Math.round(canvas.clientHeight*ratio);
    draw(current,elapsed);
  }

  function tick(now) {
    elapsed += Math.max(0, Math.min(0.1,(now-previous)/1000));
    previous = now;
    if (elapsed >= duration[current]) {
      if (current === controls.length-1 || reducedMotion.matches) {
        setPlaying(false);
        finished = true;
        if (reducedMotion.matches) elapsed = still[current];
      } else {
        select(current+1);
        return;
      }
    }
    draw(current,elapsed);
    if (playing) frame = requestAnimationFrame(tick);
  }

  function setPlaying(play) {
    playing = play;
    playback.classList.toggle('paused', !play);
    cancelAnimationFrame(frame);
    if (play && !document.hidden) {
      previous = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }

  function select(index) {
    finished = reducedMotion.matches;
    current = index;
    elapsed = reducedMotion.matches ? still[index] : 0;
    controls.forEach((button,i) => button.setAttribute('aria-pressed', i === index));
    draw(current,elapsed);
    setPlaying(!reducedMotion.matches);
  }

  function toggle() {
    const open = stage.hidden;
    stage.hidden = !open;
    opener.hidden = open;
    opener.setAttribute('aria-expanded',open);
    if (open) {
      resize();
      select(0);
      playback.focus({preventScroll:true});
    } else {
      setPlaying(false);
      opener.focus({preventScroll:true});
    }
  }

  portrait.decode().then(() => { opener.hidden = false; }).catch(() => {
    opener.replaceWith(opener.querySelector(".knot"));
  });
  opener.addEventListener('click',toggle);
  close.addEventListener('click',toggle);
  controls.forEach((button,i) => button.addEventListener('click',() => select(i)));
  playback.addEventListener('click',() => {
    if (finished && !reducedMotion.matches) {
      select(0);
      return;
    }
    if (finished) {
      elapsed = 0;
      finished = false;
    }
    setPlaying(!playing);
  });
  document.addEventListener('visibilitychange',() => setPlaying(playing));
  reducedMotion.addEventListener('change',() => {
    if (!stage.hidden && reducedMotion.matches) select(current);
  });
  new ResizeObserver(resize).observe(canvas);
  let lastSix = -Infinity;
  document.addEventListener('keydown',event => {
    if (!portrait.naturalWidth || event.repeat || event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.key === '7' && event.timeStamp - lastSix < 1500) toggle();
    else if (!stage.hidden && event.key === 'Escape') toggle();
    else if (!stage.hidden && /^[1-5]$/.test(event.key)) select(Number(event.key)-1);
    lastSix = event.key === '6' ? event.timeStamp : -Infinity;
  });
})();
