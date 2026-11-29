/* EVOL · Parcours user — plugin Figma local
 * Le bloc JOURNEY est injecté par build.mjs depuis journey.json.
 * Aucun appel réseau. Plugin de développement uniquement.
 */

const JOURNEY = __JOURNEY__;

const W = 390;
const H = 844;
const C = JOURNEY.palette;

const PAGE_NAMES = {
  journey: 'EVOL · 01 Parcours',
  screens: 'EVOL · 02 Écrans',
  flows: 'EVOL · 03 Flux',
  tokens: 'EVOL · 04 Tokens'
};

const STATUS_LABEL = {
  live: 'EN PLACE',
  variant: 'VARIANTE',
  unwired: 'NON BRANCHÉ',
  overlay: 'OVERLAY',
  role: 'RÔLE COACH',
  program: 'PROGRAMME'
};

const STATUS_COLOR = {
  live: '#15803D',
  variant: '#B45309',
  unwired: '#B91C1C',
  overlay: '#1D4ED8',
  role: '#7E22CE',
  program: '#65000B'
};

const KIND_LABEL = {
  principal: 'Principal',
  variant: 'Variante',
  unwired: 'Non branché',
  overlay: 'Overlay',
  program: 'Programme'
};

const KIND_COLOR = {
  principal: '#1E3A5F',
  variant: '#B45309',
  unwired: '#B91C1C',
  overlay: '#1D4ED8',
  program: '#65000B'
};

const FONT = {
  regular: { family: 'Inter', style: 'Regular' },
  medium: { family: 'Inter', style: 'Medium' },
  semibold: { family: 'Inter', style: 'Semi Bold' },
  bold: { family: 'Inter', style: 'Bold' }
};

function rgba(hex, alpha = 1) {
  const value = hex.replace('#', '');
  const n = parseInt(value.length === 3 ? value.split('').map(c => c + c).join('') : value, 16);
  return {
    r: ((n >> 16) & 255) / 255,
    g: ((n >> 8) & 255) / 255,
    b: (n & 255) / 255,
    a: alpha
  };
}

function solid(hex, alpha = 1) {
  return { type: 'SOLID', color: rgba(hex, alpha) };
}

function gradient(stops) {
  return {
    type: 'GRADIENT_LINEAR',
    gradientTransform: [[1, 0, 0], [0, 1, 0]],
    gradientStops: stops.map((hex, index) => ({
      position: stops.length === 1 ? 0 : index / (stops.length - 1),
      color: rgba(hex)
    }))
  };
}

function shadow() {
  return {
    type: 'DROP_SHADOW',
    color: rgba('#111827', 0.055),
    offset: { x: 0, y: 7 },
    radius: 18,
    spread: 0,
    visible: true,
    blendMode: 'NORMAL'
  };
}

function fontFor(weight) {
  return FONT[weight] || FONT.regular;
}

function addText(parent, value, x, y, width, options = {}) {
  const node = figma.createText();
  node.fontName = fontFor(options.weight || 'regular');
  node.characters = value;
  node.fontSize = options.size || 14;
  node.lineHeight = {
    unit: 'PIXELS',
    value: options.lineHeight || Math.round((options.size || 14) * 1.35)
  };
  node.fills = options.gradient
    ? [gradient(options.gradient)]
    : [solid(options.color || C.ink, options.opacity == null ? 1 : options.opacity)];
  if (options.letterSpacing != null) {
    node.letterSpacing = { unit: 'PIXELS', value: options.letterSpacing };
  }
  node.textAlignHorizontal = options.align || 'LEFT';
  node.textAlignVertical = 'TOP';
  node.textAutoResize = 'HEIGHT';
  node.resize(width, Math.max(1, node.height));
  parent.appendChild(node);
  node.x = x;
  node.y = y;
  return node;
}

function addFrame(parent, name, x, y, width, height, options = {}) {
  const node = figma.createFrame();
  node.name = name;
  node.resize(width, height);
  node.x = x;
  node.y = y;
  if (options.gradient) {
    node.fills = [gradient(options.gradient)];
  } else if (options.fill) {
    node.fills = [solid(options.fill, options.opacity == null ? 1 : options.opacity)];
  } else {
    node.fills = [];
  }
  node.cornerRadius = options.radius || 0;
  node.clipsContent = !!options.clip;
  if (options.stroke) {
    node.strokes = [solid(options.stroke, options.strokeOpacity == null ? 1 : options.strokeOpacity)];
    node.strokeWeight = options.strokeWeight || 1;
    node.strokeAlign = 'INSIDE';
  }
  if (options.shadow) node.effects = [shadow()];
  parent.appendChild(node);
  return node;
}

function addRect(parent, x, y, width, height, options = {}) {
  const node = figma.createRectangle();
  node.resize(width, height);
  node.x = x;
  node.y = y;
  node.cornerRadius = options.radius || 0;
  node.fills = options.gradient
    ? [gradient(options.gradient)]
    : options.fill
      ? [solid(options.fill, options.opacity == null ? 1 : options.opacity)]
      : [];
  if (options.stroke) {
    node.strokes = [solid(options.stroke, options.strokeOpacity == null ? 1 : options.strokeOpacity)];
    node.strokeWeight = options.strokeWeight || 1;
    node.strokeAlign = 'INSIDE';
  }
  parent.appendChild(node);
  return node;
}

function addEllipse(parent, x, y, width, height, options = {}) {
  const node = figma.createEllipse();
  node.resize(width, height);
  node.x = x;
  node.y = y;
  node.fills = options.fill
    ? [solid(options.fill, options.opacity == null ? 1 : options.opacity)]
    : [];
  if (options.stroke) {
    node.strokes = [solid(options.stroke, options.strokeOpacity == null ? 1 : options.strokeOpacity)];
    node.strokeWeight = options.strokeWeight || 1;
    node.strokeAlign = 'INSIDE';
  }
  parent.appendChild(node);
  return node;
}

function addVectorPolygon(parent, cx, cy, points, options = {}) {
  const data = points
    .map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x.toFixed(1)} ${point.y.toFixed(1)}`)
    .join(' ') + ' Z';
  const node = figma.createVector();
  node.vectorPaths = [{ windingRule: 'NONZERO', data }];
  node.fills = options.fill ? [solid(options.fill, options.opacity == null ? 1 : options.opacity)] : [];
  if (options.stroke) {
    node.strokes = [solid(options.stroke, options.strokeOpacity == null ? 1 : options.strokeOpacity)];
    node.strokeWeight = options.strokeWeight || 1;
    node.strokeAlign = 'INSIDE';
  }
  parent.appendChild(node);
  return node;
}

function addVectorLine(parent, x1, y1, x2, y2, options = {}) {
  const node = figma.createVector();
  node.vectorPaths = [{
    windingRule: 'NONZERO',
    data: `M${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)}`
  }];
  node.fills = [];
  node.strokes = [solid(options.color || C.border, options.opacity == null ? 1 : options.opacity)];
  node.strokeWeight = options.strokeWeight || 1;
  node.strokeCap = 'ROUND';
  parent.appendChild(node);
  return node;
}

function statusBadge(parent, status, x, y, dark) {
  const label = STATUS_LABEL[status] || status.toUpperCase();
  const color = STATUS_COLOR[status] || C.ink3;
  const width = Math.max(58, label.length * 5.2 + 16);
  const badge = addFrame(parent, `Statut · ${label}`, x, y, width, 20, {
    fill: dark ? '#FFFFFF' : color,
    opacity: dark ? 0.12 : 0.09,
    radius: 10
  });
  addText(badge, label, 0, 4, width, {
    size: 8,
    weight: 'semibold',
    color,
    align: 'CENTER',
    letterSpacing: 0.55
  });
  return badge;
}

function addStatusBar(parent, dark) {
  const color = dark ? '#FFFFFF' : C.ink;
  addText(parent, '9:41', 24, 14, 60, {
    size: 11,
    weight: 'semibold',
    color,
    opacity: dark ? 0.86 : 1
  });
  for (let index = 0; index < 3; index += 1) {
    addEllipse(parent, 318 + index * 9, 18, 4, 4, {
      fill: color,
      opacity: dark ? 0.72 : 0.5
    });
  }
  addRect(parent, 349, 17, 17, 8, {
    stroke: color,
    strokeOpacity: dark ? 0.6 : 0.42,
    radius: 2.5
  });
  addRect(parent, 367, 19.5, 2, 3, {
    fill: color,
    opacity: dark ? 0.6 : 0.42,
    radius: 1
  });
}

function addDecor(parent, dark, wine) {
  if (wine) {
    addEllipse(parent, 250, -110, 250, 250, { fill: C.signature[1], opacity: 0.16 });
    addEllipse(parent, -120, 470, 300, 300, { fill: C.signature[0], opacity: 0.1 });
    addRect(parent, 0, 0, W, 3, { gradient: C.signature });
    return;
  }
  if (dark) {
    addEllipse(parent, 230, -100, 280, 280, { fill: C.signature[2], opacity: 0.13 });
    addEllipse(parent, -130, 540, 310, 310, { fill: C.signature[0], opacity: 0.08 });
    return;
  }
  addEllipse(parent, 292, -100, 210, 210, { fill: C.accent, opacity: 0.055 });
  addEllipse(parent, -110, 600, 250, 250, { fill: C.signature[2], opacity: 0.045 });
}

function drawHeader(parent, ui, dark) {
  const muted = dark ? '#FFFFFF' : C.ink3;
  const titleColor = dark ? '#FFFFFF' : C.ink;
  addText(parent, ui.kicker || '', 22, 52, 310, {
    size: 9.5,
    weight: 'medium',
    color: muted,
    opacity: dark ? 0.62 : 1,
    letterSpacing: 1.2
  });
  const titleSize = 30;
  const titleLineHeight = 35;
  addText(parent, ui.title || '', 22, 72, 346, {
    size: titleSize,
    lineHeight: titleLineHeight,
    weight: 'semibold',
    color: titleColor,
    gradient: ui.gradientTitle ? C.signature : null
  });
  const titleLines = String(ui.title || '').split('\n').length;
  let y = 72 + titleLines * titleLineHeight + 8;
  if (ui.subtitle) {
    const lines = String(ui.subtitle).split('\n').reduce((count, line) => count + Math.max(1, Math.ceil(line.length / 53)), 0);
    addText(parent, ui.subtitle, 22, y, 346, {
      size: 12.5,
      lineHeight: 18,
      color: dark ? '#FFFFFF' : C.ink2,
      opacity: dark ? 0.7 : 1
    });
    y += lines * 18 + 8;
  }
  return y + 8;
}

function drawAuthHeader(parent, ui) {
  addRect(parent, 0, 0, W, 4, { gradient: C.signature });
  addRect(parent, 22, 52, 30, 30, { gradient: C.signature, radius: 10 });
  addText(parent, 'É', 30, 57, 18, { size: 17, weight: 'bold', color: '#FFFFFF' });
  addText(parent, 'ÉVOL', 62, 56, 180, { size: 18, weight: 'bold', color: C.ink, letterSpacing: 1.4 });
  addText(parent, 'ESPACE PERSONNEL', 62, 78, 220, {
    size: 8.5,
    weight: 'medium',
    color: C.ink3,
    letterSpacing: 1.2
  });
  addText(parent, ui.title, 22, 116, 346, {
    size: 36,
    lineHeight: 41,
    weight: 'semibold',
    gradient: C.signature
  });
  const titleLines = String(ui.title).split('\n').length;
  const subtitleY = 116 + titleLines * 41 + 12;
  addText(parent, ui.subtitle, 22, subtitleY, 346, {
    size: 13,
    lineHeight: 19,
    color: C.ink2
  });
  return subtitleY + 32;
}

function panel(parent, x, y, width, height, dark) {
  return addFrame(parent, 'Panneau', x, y, width, height, {
    fill: dark ? '#FFFFFF' : '#FFFFFF',
    opacity: dark ? 0.075 : 1,
    stroke: dark ? '#FFFFFF' : C.border,
    strokeOpacity: dark ? 0.14 : 1,
    radius: 22,
    shadow: !dark,
    clip: true
  });
}

function drawRadar(parent, x, y, width, dark) {
  const box = panel(parent, x, y, width, 244, dark);
  const cx = width / 2;
  const cy = 116;
  const radius = 70;
  const ringColor = dark ? '#FFFFFF' : C.border;
  const ringOpacity = dark ? 0.18 : 1;
  for (let ring = 1; ring <= 3; ring += 1) {
    const points = [];
    for (let index = 0; index < 5; index += 1) {
      const angle = -Math.PI / 2 + index * (Math.PI * 2 / 5);
      points.push({ x: cx + Math.cos(angle) * radius * (ring / 3), y: cy + Math.sin(angle) * radius * (ring / 3) });
    }
    addVectorPolygon(box, cx, cy, points, {
      stroke: ringColor,
      strokeOpacity: ringOpacity,
      strokeWeight: 1
    });
  }
  for (let index = 0; index < 5; index += 1) {
    const angle = -Math.PI / 2 + index * (Math.PI * 2 / 5);
    addVectorLine(box, cx, cy, cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius, {
      color: ringColor,
      opacity: ringOpacity,
      strokeWeight: 1
    });
  }
  const values = [0.82, 0.64, 0.74, 0.55, 0.86];
  const valuePoints = values.map((value, index) => {
    const angle = -Math.PI / 2 + index * (Math.PI * 2 / 5);
    return { x: cx + Math.cos(angle) * radius * value, y: cy + Math.sin(angle) * radius * value };
  });
  addVectorPolygon(box, cx, cy, valuePoints, {
    fill: dark ? '#FFFFFF' : C.accent,
    opacity: dark ? 0.2 : 0.16,
    stroke: dark ? '#FFFFFF' : C.accent,
    strokeOpacity: dark ? 0.62 : 0.8,
    strokeWeight: 2
  });
  const labels = [
    ['Corps', 0], ['Mental', 1], ['Énergie', 2], ['Liens', 3], ['Sens', 4]
  ];
  labels.forEach(([label, index]) => {
    const angle = -Math.PI / 2 + index * (Math.PI * 2 / 5);
    const lx = cx + Math.cos(angle) * 100 - 34;
    const ly = cy + Math.sin(angle) * 100 - 6;
    addText(box, label, lx, ly, 68, {
      size: 8.5,
      weight: 'medium',
      color: dark ? '#FFFFFF' : C.ink2,
      opacity: dark ? 0.7 : 1,
      align: 'CENTER'
    });
  });
  addEllipse(box, cx - 3, cy - 3, 6, 6, { fill: dark ? '#FFFFFF' : C.accent });
  addText(box, '5 axes suivis', 16, 16, 140, {
    size: 9,
    weight: 'semibold',
    color: dark ? '#FFFFFF' : C.ink3,
    opacity: dark ? 0.62 : 1,
    letterSpacing: 0.6
  });
  return y + 244;
}

function drawMap(parent, x, y, width, dark) {
  const box = panel(parent, x, y, width, 238, dark);
  addRect(box, 0, 0, width, 238, { fill: dark ? C.pageDark : '#EDF1F5', opacity: dark ? 0.22 : 1 });
  const lineColor = dark ? '#FFFFFF' : '#D4DEE9';
  for (let index = 1; index < 6; index += 1) {
    addRect(box, 0, index * 40, width, 1, { fill: lineColor, opacity: dark ? 0.14 : 1 });
  }
  for (let index = 1; index < 5; index += 1) {
    addRect(box, index * 72, 0, 1, 238, { fill: lineColor, opacity: dark ? 0.14 : 1 });
  }
  const river = addRect(box, 210, -40, 9, 340, { fill: '#C9DDF1', radius: 5 });
  river.rotation = 24;
  const pins = [
    { x: 72, y: 72, initials: 'CD', selected: true },
    { x: 245, y: 58, initials: 'NB' },
    { x: 160, y: 150, initials: 'ML' }
  ];
  pins.forEach(pin => {
    addEllipse(box, pin.x - 17, pin.y - 17, 34, 34, {
      fill: pin.selected ? C.accent : '#FFFFFF',
      stroke: '#FFFFFF',
      strokeOpacity: 0.9,
      strokeWeight: 2
    });
    addText(box, pin.initials, pin.x - 17, pin.y - 6, 34, {
      size: 9,
      weight: 'bold',
      color: pin.selected ? '#FFFFFF' : C.accent,
      align: 'CENTER'
    });
  });
  addFrame(box, 'Filtre', 245, 16, 76, 28, { fill: '#FFFFFF', stroke: C.border, radius: 14 });
  addText(box, '4 filtres', 253, 23, 60, { size: 9, weight: 'medium', color: C.ink2, align: 'CENTER' });
  addText(box, 'Paris · 2,4 km', 16, 208, 200, {
    size: 9.5,
    weight: 'medium',
    color: dark ? '#FFFFFF' : C.ink2,
    opacity: dark ? 0.7 : 1
  });
  return y + 238;
}

function drawScale(parent, x, y, width, dark) {
  const box = panel(parent, x, y, width, 148, dark);
  addText(box, 'Votre ressenti aujourd’hui', 18, 16, 250, {
    size: 11,
    weight: 'medium',
    color: dark ? '#FFFFFF' : C.ink2,
    opacity: dark ? 0.76 : 1
  });
  addText(box, 'Bas', 18, 112, 60, {
    size: 9,
    color: dark ? '#FFFFFF' : C.ink3,
    opacity: dark ? 0.55 : 1
  });
  addText(box, 'Haut', width - 58, 112, 40, {
    size: 9,
    color: dark ? '#FFFFFF' : C.ink3,
    opacity: dark ? 0.55 : 1,
    align: 'RIGHT'
  });
  for (let index = 1; index <= 5; index += 1) {
    const selected = index === 3;
    const chipX = 18 + (index - 1) * 61;
    addFrame(box, `Échelle ${index}`, chipX, 48, 52, 52, {
      fill: selected ? (dark ? '#FFFFFF' : '#09090B') : (dark ? '#FFFFFF' : '#F3F5F8'),
      opacity: selected ? (dark ? 0.94 : 1) : (dark ? 0.08 : 1),
      stroke: selected ? null : (dark ? '#FFFFFF' : C.border),
      strokeOpacity: dark ? 0.14 : 1,
      radius: 15
    });
    addText(box, String(index), chipX, 63, 52, {
      size: 15,
      weight: 'semibold',
      color: selected ? (dark ? C.ink : '#FFFFFF') : (dark ? '#FFFFFF' : C.ink2),
      align: 'CENTER'
    });
  }
  return y + 148;
}

function drawPhoto(parent, x, y, width, screen, dark) {
  const box = panel(parent, x, y, width, 188, dark);
  addRect(box, 0, 0, width, 188, { gradient: [C.accent, C.secondaryEnd], radius: 22 });
  addEllipse(box, width - 125, -55, 190, 190, { fill: '#FFFFFF', opacity: 0.08 });
  addEllipse(box, -60, 105, 190, 190, { fill: C.signature[1], opacity: 0.12 });
  const labels = { coach: 'CD', event: 'CC', onboarding: 'EV' };
  const names = { coach: 'Sommeil & récupération', event: 'Jeudi 18:00 · Visio', onboarding: 'Votre espace EVOL' };
  addText(box, 'VISUEL', 18, 16, 100, {
    size: 8.5,
    weight: 'medium',
    color: '#FFFFFF',
    opacity: 0.62,
    letterSpacing: 1.2
  });
  addEllipse(box, width - 92, 38, 72, 72, { fill: '#FFFFFF', opacity: 0.16 });
  addText(box, labels[screen.id] || 'EV', width - 92, 59, 72, {
    size: 20,
    weight: 'semibold',
    color: '#FFFFFF',
    align: 'CENTER'
  });
  addText(box, names[screen.id] || 'EVOL', 18, 146, width - 36, {
    size: 14,
    weight: 'semibold',
    color: '#FFFFFF'
  });
  return y + 188;
}

function drawTeam(parent, x, y, width, dark) {
  const box = panel(parent, x, y, width, 154, dark);
  const people = [['CD', 0], ['NB', 1], ['ML', 2]];
  people.forEach(([initials, index]) => {
    addEllipse(box, 22 + index * 42, 22, 64, 64, {
      fill: index === 0 ? C.accent : '#F3F5F8',
      stroke: '#FFFFFF',
      strokeWeight: 2
    });
    addText(box, initials, 22 + index * 42, 43, 64, {
      size: 13,
      weight: 'semibold',
      color: index === 0 ? '#FFFFFF' : C.accent,
      align: 'CENTER'
    });
  });
  addText(box, '+2', 148, 40, 48, { size: 13, weight: 'semibold', color: C.ink2 });
  addText(box, 'Votre équipe est déjà en place et coordonnée.', 18, 108, width - 36, {
    size: 11,
    lineHeight: 16,
    color: dark ? '#FFFFFF' : C.ink2,
    opacity: dark ? 0.72 : 1
  });
  return y + 154;
}

function drawCheck(parent, x, y, width, dark) {
  addEllipse(parent, x + width / 2 - 62, y + 8, 124, 124, {
    fill: dark ? '#FFFFFF' : C.accent,
    opacity: dark ? 0.12 : 0.08
  });
  addEllipse(parent, x + width / 2 - 42, y + 28, 84, 84, {
    fill: dark ? '#FFFFFF' : C.accent,
    opacity: dark ? 0.18 : 0.12
  });
  const cx = x + width / 2;
  const cy = y + 70;
  const checkColor = dark ? '#FFFFFF' : C.accent;
  addVectorLine(parent, cx - 20, cy, cx - 5, cy + 15, { color: checkColor, strokeWeight: 5 });
  addVectorLine(parent, cx - 5, cy + 15, cx + 26, cy - 22, { color: checkColor, strokeWeight: 5 });
  return y + 148;
}

function drawCalendar(parent, x, y, width, dark) {
  const box = panel(parent, x, y, width, 208, dark);
  addText(box, 'JUIN 2026', 18, 16, 160, {
    size: 9,
    weight: 'semibold',
    color: dark ? '#FFFFFF' : C.ink3,
    opacity: dark ? 0.65 : 1,
    letterSpacing: 1
  });
  const days = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
  days.forEach((day, index) => {
    addText(box, day, 18 + index * 44, 44, 36, {
      size: 8.5,
      color: dark ? '#FFFFFF' : C.ink3,
      opacity: dark ? 0.48 : 1,
      align: 'CENTER'
    });
  });
  let day = 1;
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 7; col += 1) {
      const selected = day === 26;
      if (selected) {
        addFrame(box, 'Jour sélectionné', 12 + col * 44, 62 + row * 32, 36, 27, {
          fill: dark ? '#FFFFFF' : C.accent,
          opacity: dark ? 0.94 : 1,
          radius: 9
        });
      }
      addText(box, String(day), 13 + col * 44, 67 + row * 32, 34, {
        size: 9,
        weight: selected ? 'semibold' : 'regular',
        color: selected ? (dark ? C.ink : '#FFFFFF') : (dark ? '#FFFFFF' : C.ink2),
        opacity: selected ? 1 : (dark ? 0.7 : 1),
        align: 'CENTER'
      });
      day += 1;
      if (day > 31) break;
    }
  }
  return y + 208;
}

function drawBreath(parent, x, y, width, dark) {
  const box = panel(parent, x, y, width, 300, true);
  addEllipse(box, width / 2 - 100, 62, 200, 200, { fill: C.signature[2], opacity: 0.1 });
  addEllipse(box, width / 2 - 74, 88, 148, 148, { fill: C.signature[1], opacity: 0.12 });
  addEllipse(box, width / 2 - 45, 117, 90, 90, { fill: '#FFFFFF', opacity: 0.1, stroke: '#FFFFFF', strokeOpacity: 0.24 });
  addText(box, '04:00', width / 2 - 50, 144, 100, {
    size: 24,
    weight: 'semibold',
    color: '#FFFFFF',
    align: 'CENTER'
  });
  addText(box, 'Inspirez · 4 s', 18, 270, 140, { size: 9.5, color: '#FFFFFF', opacity: 0.62 });
  addText(box, 'Expirez · 8 s', width - 138, 270, 120, { size: 9.5, color: '#FFFFFF', opacity: 0.62, align: 'RIGHT' });
  return y + 300;
}

function drawChat(parent, x, y, width, screen, dark) {
  const isFull = screen.id === 'chat';
  const height = isFull ? 486 : 310;
  const box = panel(parent, x, y, width, height, dark);
  addRect(box, 0, 0, width, 44, { fill: dark ? '#FFFFFF' : '#F8F9FA', opacity: dark ? 0.06 : 1 });
  addEllipse(box, 16, 11, 22, 22, { fill: C.accent });
  addText(box, screen.id === 'eva' ? 'EVA' : 'CD', 16, 17, 22, { size: 7, weight: 'bold', color: '#FFFFFF', align: 'CENTER' });
  addText(box, screen.id === 'eva' ? 'EVA · en ligne' : 'Camille · en ligne', 46, 16, 220, {
    size: 10.5,
    weight: 'medium',
    color: dark ? '#FFFFFF' : C.ink
  });
  addEllipse(box, width - 28, 20, 6, 6, { fill: '#22C55E' });
  const lines = screen.id === 'eva'
    ? [
        ['left', 'Bonjour Alex. Comment puis-je vous aider ?'],
        ['right', 'Je dors mal en ce moment.'],
        ['left', 'On regarde votre rythme ensemble ?']
      ]
    : [
        ['left', 'Bravo pour votre séance de ce matin.'],
        ['right', 'Merci ! Je me sens plus calme.'],
        ['left', 'On garde le rituel du soir cette semaine ?'],
        ['right', 'Oui, je m’y tiens.'],
        ['left', 'On se retrouve jeudi à 09:30 ?'],
        ['right', 'Parfait, à jeudi.']
      ];
  let bubbleY = 62;
  lines.forEach(([side, value]) => {
    const bubbleWidth = Math.min(246, Math.max(150, value.length * 5.4 + 24));
    const bubbleX = side === 'left' ? 16 : width - bubbleWidth - 16;
    addFrame(box, `Message ${side}`, bubbleX, bubbleY, bubbleWidth, 38, {
      fill: side === 'left' ? (dark ? '#FFFFFF' : '#F3F5F8') : (dark ? '#FFFFFF' : C.accent),
      opacity: side === 'left' ? (dark ? 0.09 : 1) : (dark ? 0.9 : 1),
      radius: side === 'left' ? 14 : 14
    });
    addText(box, value, bubbleX + 12, bubbleY + 10, bubbleWidth - 24, {
      size: 9.5,
      lineHeight: 13,
      color: side === 'left' ? (dark ? '#FFFFFF' : C.ink2) : (dark ? C.ink : '#FFFFFF'),
      opacity: side === 'left' && dark ? 0.74 : 1
    });
    bubbleY += 48;
  });
  if (isFull) {
    addFrame(box, 'Saisie message', 16, height - 54, width - 32, 40, {
      fill: dark ? '#FFFFFF' : '#F3F5F8',
      opacity: dark ? 0.08 : 1,
      stroke: C.border,
      strokeOpacity: dark ? 0 : 1,
      radius: 20
    });
    addText(box, 'Écrire à Camille…', 30, height - 41, width - 90, { size: 10, color: dark ? '#FFFFFF' : C.ink3, opacity: 0.68 });
    addEllipse(box, width - 48, height - 50, 32, 32, { fill: C.accent });
    addText(box, '↑', width - 48, height - 44, 32, { size: 14, weight: 'semibold', color: '#FFFFFF', align: 'CENTER' });
  }
  return y + height;
}

function drawVisual(parent, kind, x, y, width, screen, dark) {
  switch (kind) {
    case 'radar': return drawRadar(parent, x, y, width, dark);
    case 'map': return drawMap(parent, x, y, width, dark);
    case 'scale': return drawScale(parent, x, y, width, dark);
    case 'photo': return drawPhoto(parent, x, y, width, screen, dark);
    case 'team': return drawTeam(parent, x, y, width, dark);
    case 'check': return drawCheck(parent, x, y, width, dark);
    case 'calendar': return drawCalendar(parent, x, y, width, dark);
    case 'breath': return drawBreath(parent, x, y, width, dark);
    case 'chat': return drawChat(parent, x, y, width, screen, dark);
    default: return y;
  }
}

function drawCard(parent, card, x, y, width, height, dark, screen) {
  const tone = card.tone || 'soft';
  let fill = '#FFFFFF';
  let opacity = 1;
  let stroke = C.border;
  let strokeOpacity = 1;
  let titleColor = C.ink;
  let bodyColor = C.ink2;
  let metaColor = C.ink3;
  if (dark) {
    fill = '#FFFFFF';
    opacity = 0.075;
    stroke = '#FFFFFF';
    strokeOpacity = 0.13;
    titleColor = '#FFFFFF';
    bodyColor = '#FFFFFF';
    metaColor = '#FFFFFF';
  }
  if (tone === 'dark') {
    fill = '#09090B';
    opacity = 1;
    stroke = null;
    titleColor = '#FFFFFF';
    bodyColor = '#FFFFFF';
    metaColor = '#FFFFFF';
  } else if (tone === 'glass') {
    fill = '#FFFFFF';
    opacity = 0.08;
    stroke = '#FFFFFF';
    strokeOpacity = 0.18;
    titleColor = '#FFFFFF';
    bodyColor = '#FFFFFF';
    metaColor = '#FFFFFF';
  } else if (tone === 'soft') {
    fill = dark ? '#FFFFFF' : '#F3F5F8';
    opacity = dark ? 0.06 : 1;
    stroke = null;
  } else if (tone === 'accent') {
    fill = dark ? '#FFFFFF' : '#EEF2F7';
    opacity = dark ? 0.12 : 1;
    stroke = null;
    titleColor = dark ? '#FFFFFF' : C.accent;
    bodyColor = dark ? '#FFFFFF' : C.accent;
    metaColor = dark ? '#FFFFFF' : C.accent;
  } else if (tone === 'option' || tone === 'check' || tone === 'coach' || tone === 'thread') {
    fill = '#FFFFFF';
    opacity = dark ? 0.075 : 1;
    stroke = dark ? '#FFFFFF' : C.border;
    strokeOpacity = dark ? 0.14 : 1;
  } else if (tone === 'quote' || tone === 'journal' || tone === 'metric' || tone === 'slot') {
    fill = '#FFFFFF';
    opacity = dark ? 0.075 : 1;
    stroke = dark ? '#FFFFFF' : C.border;
    strokeOpacity = dark ? 0.13 : 1;
  }
  const box = addFrame(parent, `Carte · ${card.title}`, x, y, width, height, {
    fill,
    opacity,
    stroke,
    strokeOpacity,
    radius: 18,
    shadow: !dark && tone !== 'glass' && tone !== 'soft',
    clip: true
  });
  if (tone === 'quote') addRect(box, 0, 0, 4, height, { fill: C.accent, radius: 2 });
  if (tone === 'journal') addRect(box, 0, 0, 4, height, { fill: C.signature[1], opacity: 0.65, radius: 2 });
  let contentX = 16;
  if (tone === 'option' || tone === 'check') {
    addEllipse(box, 16, height / 2 - 10, 20, 20, {
      fill: tone === 'check' ? C.accent : null,
      stroke: tone === 'check' ? null : C.border,
      strokeWeight: 1.5
    });
    if (tone === 'check') {
      addVectorLine(box, 21, height / 2, 24, height / 2 + 3, { color: '#FFFFFF', strokeWeight: 2 });
      addVectorLine(box, 24, height / 2 + 3, 30, height / 2 - 4, { color: '#FFFFFF', strokeWeight: 2 });
    }
    contentX = 46;
  } else if (tone === 'coach' || tone === 'thread') {
    addEllipse(box, 16, height / 2 - 14, 28, 28, { fill: C.accent, opacity: dark ? 0.9 : 1 });
    const initials = card.title.split(' ').map(part => part[0]).slice(0, 2).join('');
    addText(box, initials, 16, height / 2 - 5, 28, { size: 8, weight: 'bold', color: '#FFFFFF', align: 'CENTER' });
    contentX = 54;
  }
  addText(box, card.title, contentX, 13, width - contentX - (card.meta ? 94 : 16), {
    size: 13.5,
    weight: 'semibold',
    color: titleColor,
    opacity: dark && tone !== 'glass' ? 0.95 : 1
  });
  if (card.meta) {
    addText(box, card.meta, width - 92, 15, 76, {
      size: 8.5,
      weight: 'medium',
      color: metaColor,
      opacity: dark ? 0.55 : 1,
      align: 'RIGHT'
    });
  }
  if (card.body) {
    addText(box, card.body, contentX, 34, width - contentX - 16, {
      size: 10.5,
      lineHeight: 15,
      color: bodyColor,
      opacity: dark ? 0.68 : 1
    });
  }
}

function drawCards(parent, cards, x, y, width, maxY, dark, screen) {
  let cursor = y;
  cards.forEach(card => {
    const height = card.body ? 76 : 58;
    if (cursor + height > maxY) return;
    drawCard(parent, card, x, cursor, width, height, dark, screen);
    cursor += height + 10;
  });
  return cursor;
}

function drawFields(parent, fields, x, y, width, dark) {
  let cursor = y;
  fields.forEach(field => {
    addText(parent, field.toUpperCase(), x, cursor, width, {
      size: 8.5,
      weight: 'medium',
      color: dark ? '#FFFFFF' : C.ink3,
      opacity: dark ? 0.6 : 1,
      letterSpacing: 0.8
    });
    addFrame(parent, `Champ · ${field}`, x, cursor + 18, width, 54, {
      fill: dark ? '#FFFFFF' : '#FFFFFF',
      opacity: dark ? 0.07 : 1,
      stroke: dark ? '#FFFFFF' : C.border,
      strokeOpacity: dark ? 0.16 : 1,
      radius: 14
    });
    addText(parent, field === fields[0] ? 'alex@exemple.fr' : 'EVOL-4821-XR', x + 16, cursor + 37, width - 32, {
      size: 12.5,
      color: dark ? '#FFFFFF' : C.ink,
      opacity: dark ? 0.85 : 1
    });
    cursor += 78;
  });
  return cursor;
}

function drawButton(parent, label, x, y, width, height, tone, dark) {
  let fill = '#09090B';
  let opacity = 1;
  let stroke = null;
  let color = '#FFFFFF';
  if (tone === 'outline') {
    fill = dark ? '#FFFFFF' : '#FFFFFF';
    opacity = dark ? 0.07 : 1;
    stroke = dark ? '#FFFFFF' : C.border;
    color = dark ? '#FFFFFF' : C.accent;
  } else if (tone === 'white') {
    fill = '#FFFFFF';
    color = C.ink;
  } else if (dark) {
    color = '#FFFFFF';
  }
  const box = addFrame(parent, `CTA · ${label}`, x, y, width, height, {
    fill,
    opacity,
    stroke,
    strokeOpacity: 0.2,
    radius: height / 2,
    shadow: tone !== 'outline'
  });
  addText(box, label, 18, 14, width - 52, {
    size: 12.5,
    weight: 'semibold',
    color,
    align: 'CENTER'
  });
  addText(box, '→', width - 34, 13, 20, {
    size: 14,
    weight: 'medium',
    color,
    align: 'CENTER'
  });
  return box;
}

function drawIcon(parent, id, x, y, color) {
  const stroke = { stroke: color, strokeWeight: 1.4 };
  if (id === 'hub' || id === 'bord') {
    addRect(parent, x, y, 7, 7, { fill: color, radius: 2 });
    addRect(parent, x + 10, y, 7, 7, { fill: color, radius: 2 });
    addRect(parent, x, y + 10, 7, 7, { fill: color, radius: 2 });
    addRect(parent, x + 10, y + 10, 7, 7, { fill: color, radius: 2 });
  } else if (id === 'ecosystem') {
    addEllipse(parent, x, y, 17, 17, { stroke: color, strokeWeight: 1.4 });
    addEllipse(parent, x + 6, y + 6, 5, 5, { fill: color });
    addEllipse(parent, x + 14, y + 2, 3, 3, { fill: color });
  } else if (id === 'explorer') {
    addEllipse(parent, x + 2, y, 13, 13, { stroke: color, strokeWeight: 1.4 });
    addEllipse(parent, x + 7, y + 5, 3, 3, { fill: color });
    addRect(parent, x + 8, y + 13, 1.5, 5, { fill: color });
  } else if (id === 'messages' || id === 'messagerie') {
    addRect(parent, x, y + 1, 18, 13, { stroke: color, strokeWeight: 1.3, radius: 4 });
    addRect(parent, x + 4, y + 13, 5, 3, { fill: color });
  } else if (id === 'profile') {
    addEllipse(parent, x + 5, y, 8, 8, { stroke: color, strokeWeight: 1.3 });
    addRect(parent, x + 2, y + 11, 14, 7, { stroke: color, strokeWeight: 1.3, radius: 4 });
  } else if (id === 'carnet' || id === 'clients') {
    addRect(parent, x, y + 1, 16, 17, { stroke: color, strokeWeight: 1.3, radius: 3 });
    addRect(parent, x + 5, y + 1, 1, 17, { fill: color });
    if (id === 'clients') addEllipse(parent, x + 10, y + 4, 3, 3, { fill: color });
  } else if (id === 'vitrine') {
    addRect(parent, x, y + 5, 18, 12, { stroke: color, strokeWeight: 1.3, radius: 2 });
    addRect(parent, x + 2, y, 14, 6, { stroke: color, strokeWeight: 1.3, radius: 2 });
  } else if (id === 'reglages') {
    [0, 6, 12].forEach(offset => addRect(parent, x, y + offset + 2, 18, 1.4, { fill: color, radius: 1 }));
    addEllipse(parent, x + 4, y, 5, 5, { fill: color });
    addEllipse(parent, x + 12, y + 6, 5, 5, { fill: color });
    addEllipse(parent, x + 7, y + 12, 5, 5, { fill: color });
  } else {
    addEllipse(parent, x + 2, y + 2, 14, 14, { stroke: color, strokeWeight: 1.3 });
  }
}

function drawNav(parent, navId, activeId, dark) {
  const items = JOURNEY.navigation[navId] || [];
  const bar = addFrame(parent, 'Navigation', 0, H - 78, W, 78, {
    fill: dark ? '#FFFFFF' : C.surface,
    opacity: dark ? 0.08 : 1,
    stroke: dark ? '#FFFFFF' : C.border,
    strokeOpacity: dark ? 0.12 : 1
  });
  const itemWidth = W / Math.max(1, items.length);
  items.forEach((item, index) => {
    const active = item.id === activeId;
    const center = index * itemWidth + itemWidth / 2;
    if (active) {
      addRect(parent, center - 17, H - 70, 34, 34, { fill: C.accent, opacity: 0.1, radius: 12 });
    }
    drawIcon(parent, item.id, center - 9, H - 62, active ? C.accent : C.ink3);
    addText(parent, item.label, index * itemWidth, H - 29, itemWidth, {
      size: 8.4,
      weight: active ? 'semibold' : 'regular',
      color: active ? C.accent : C.ink3,
      align: 'CENTER'
    });
  });
  return bar;
}

function drawScreen(parent, screen, x, y) {
  const ui = screen.ui;
  const dark = ui.variant === 'wine' || ui.variant === 'dark';
  const background = ui.variant === 'wine'
    ? [C.program, C.programEnd]
    : ui.variant === 'dark'
      ? [C.pageDark, C.pageDarkEnd]
      : [C.pageLight, C.pageLightEnd];
  const frame = addFrame(parent, `Écran · ${screen.title}`, x, y, W, H, {
    gradient: background,
    radius: 36,
    clip: true
  });
  addDecor(frame, dark, ui.variant === 'wine');
  addStatusBar(frame, dark);
  let bodyY = ui.variant === 'auth' ? drawAuthHeader(frame, ui) : drawHeader(frame, ui, dark);
  if (ui.visual) {
    bodyY = drawVisual(frame, ui.visual, 22, bodyY + 6, 346, screen, dark) + 16;
  }
  const navHeight = ui.nav ? 78 : 0;
  const footerLimit = H - navHeight - 22;
  const ctaHeight = 46;
  const ctaY = ui.cta ? footerLimit - ctaHeight : footerLimit - 8;
  const noteY = ui.note ? ctaY - 34 : null;
  const maxY = noteY != null ? noteY - 8 : ctaY - 8;
  if (ui.fields) bodyY = drawFields(frame, ui.fields, 22, bodyY + 4, 346, dark) + 10;
  if (ui.cards) drawCards(frame, ui.cards, 22, bodyY, 346, maxY, dark, screen);
  if (ui.cta) drawButton(frame, ui.cta, 22, ctaY, 346, ctaHeight, ui.ctaTone || 'dark', dark);
  if (ui.note) {
    addText(frame, ui.note, 22, noteY, 346, {
      size: 9,
      lineHeight: 13,
      color: dark ? '#FFFFFF' : C.ink3,
      opacity: dark ? 0.58 : 0.9,
      align: 'CENTER'
    });
  }
  if (ui.nav) drawNav(frame, ui.nav, ui.navActive, dark);
  return frame;
}

function drawPageHeader(page, title, subtitle, badge, width) {
  const header = addFrame(page, 'En-tête', 64, 64, width, 110, { fill: null });
  addText(header, title, 0, 0, width - 260, {
    size: 40,
    lineHeight: 46,
    weight: 'semibold',
    color: C.ink
  });
  addText(header, subtitle, 0, 56, width - 260, {
    size: 12,
    lineHeight: 17,
    color: C.ink2
  });
  if (badge) {
    addFrame(header, 'Badge', width - 220, 10, 220, 34, {
      fill: C.accent,
      opacity: 0.08,
      radius: 17
    });
    addText(header, badge, width - 220, 19, 220, {
      size: 9.5,
      weight: 'semibold',
      color: C.accent,
      align: 'CENTER',
      letterSpacing: 0.7
    });
  }
  return header;
}

function drawJourneyPage(page) {
  drawPageHeader(page, 'EVOL · Parcours utilisateur', 'Inventaire des étapes, statuts et enchaînements. Les écrans sont sur la page 02, les transitions sur la page 03.', null, 1760);
  const legendY = 186;
  addText(page, `Lecture de gauche à droite · ${JOURNEY.screens.length} écrans · ${JOURNEY.stages.length} étapes · ${JOURNEY.flows.length} transitions`, 64, legendY, 760, {
    size: 10,
    weight: 'medium',
    color: C.ink3
  });
  const legend = [
    ['live', 'EN PLACE'], ['variant', 'VARIANTE'], ['unwired', 'NON BRANCHÉ'], ['overlay', 'OVERLAY'], ['program', 'PROGRAMME'], ['role', 'RÔLE COACH']
  ];
  let legendX = 830;
  legend.forEach(([status, label]) => {
    addEllipse(page, legendX, legendY + 3, 7, 7, { fill: STATUS_COLOR[status] });
    addText(page, label, legendX + 12, legendY, 72, { size: 8, weight: 'medium', color: C.ink3 });
    legendX += 82;
  });
  const startX = 64;
  const startY = 226;
  const colWidth = 300;
  const gap = 40;
  const headerHeight = 92;
  JOURNEY.stages.forEach((stage, stageIndex) => {
    const colX = startX + stageIndex * (colWidth + gap);
    const stageBox = addFrame(page, `Étape · ${stage.label}`, colX, startY, colWidth, headerHeight, {
      fill: '#FFFFFF',
      stroke: C.border,
      radius: 20,
      shadow: true
    });
    addRect(stageBox, 0, 0, 4, headerHeight, { fill: C.accent, radius: 2 });
    addText(stageBox, stage.label, 18, 16, colWidth - 36, {
      size: 13,
      weight: 'semibold',
      color: C.ink
    });
    addText(stageBox, stage.description, 18, 42, colWidth - 36, {
      size: 9,
      lineHeight: 13,
      color: C.ink3
    });
    if (stageIndex < JOURNEY.stages.length - 1) {
      addText(page, '→', colX + colWidth + 8, startY + 36, 24, {
        size: 20,
        weight: 'medium',
        color: C.ink3,
        opacity: 0.55
      });
    }
    let cardY = startY + headerHeight + 18;
    stage.screens.forEach(screenId => {
      const screen = JOURNEY.screens.find(item => item.id === screenId);
      if (!screen) return;
      const card = addFrame(page, `Étape · ${screen.title}`, colX, cardY, colWidth, 106, {
        fill: '#FFFFFF',
        stroke: C.border,
        radius: 16,
        shadow: true
      });
      addText(card, screen.title, 14, 13, colWidth - 120, {
        size: 13,
        weight: 'semibold',
        color: C.ink
      });
      addEllipse(card, colWidth - 20, 17, 7, 7, { fill: STATUS_COLOR[screen.status] });
      addText(card, screen.summary, 14, 35, colWidth - 28, {
        size: 9,
        lineHeight: 13,
        color: C.ink2
      });
      addText(card, screen.route, 14, 86, colWidth - 28, {
        size: 8,
        color: C.ink3
      });
      cardY += 116;
    });
  });
  const noteY = startY + headerHeight + 18 + 5 * 116 + 18;
  addFrame(page, 'Note de lecture', 64, noteY, 900, 66, {
    fill: '#FFFFFF',
    stroke: C.border,
    radius: 16
  });
  addText(page, 'Les statuts rouges (Quiz, Résultats, Invité, Player) existent dans le code mais ne sont pas déclenchés par le Shell actuel. Le mode programme remplace Explorer par Carnet.', 80, noteY + 15, 868, {
    size: 9.5,
    lineHeight: 14,
    color: C.ink2
  });
}

function drawScreensPage(page) {
  drawPageHeader(page, 'EVOL · Écrans', 'Un frame natif 390 × 844 par écran, déplaçable et éditable. Les cadres sont regroupés par étape du parcours.', null, 1760);
  const ordered = [];
  JOURNEY.stages.forEach(stage => {
    stage.screens.forEach(id => {
      const screen = JOURNEY.screens.find(item => item.id === id);
      if (screen) ordered.push(screen);
    });
  });
  const columns = 4;
  const left = 64;
  const top = 178;
  const xGap = 70;
  const yGap = 70;
  ordered.forEach((screen, index) => {
    const col = index % columns;
    const row = Math.floor(index / columns);
    const x = left + col * (W + xGap);
    const y = top + row * (H + 116 + yGap);
    const wrapper = addFrame(page, `Bloc · ${screen.title}`, x, y, W, H + 86, { fill: null });
    const stage = JOURNEY.stages.find(item => item.id === screen.stage);
    addText(wrapper, stage ? stage.label.toUpperCase() : '', 0, 0, 210, {
      size: 8.5,
      weight: 'medium',
      color: C.ink3,
      letterSpacing: 0.9
    });
    statusBadge(wrapper, screen.status, W - 84, -3, false);
    drawScreen(wrapper, screen, 0, 28);
    addText(wrapper, screen.title, 0, H + 42, 230, {
      size: 14,
      weight: 'semibold',
      color: C.ink
    });
    addText(wrapper, screen.route, 0, H + 63, W, {
      size: 8.5,
      color: C.ink3
    });
  });
}

function drawFlowsPage(page) {
  drawPageHeader(page, 'EVOL · Flux de navigation', 'Transitions observées dans le Shell, y compris les chemins existants mais non branchés.', `${JOURNEY.flows.length} transitions`, 1500);
  addText(page, 'Les lignes rouges documentent un écran ou un handler présent dans le code, sans déclencheur actuel.', 64, 184, 900, {
    size: 10,
    color: C.ink3
  });
  let y = 218;
  JOURNEY.flows.forEach(flow => {
    const from = JOURNEY.screens.find(item => item.id === flow.from);
    const to = JOURNEY.screens.find(item => item.id === flow.to);
    const row = addFrame(page, `Flux · ${flow.from} → ${flow.to}`, 64, y, 1420, 50, {
      fill: '#FFFFFF',
      stroke: C.border,
      radius: 13
    });
    addText(row, from ? from.title : flow.from, 16, 17, 240, {
      size: 10.5,
      weight: 'medium',
      color: C.ink
    });
    addText(row, '→', 270, 13, 30, { size: 16, color: C.ink3, align: 'CENTER' });
    addText(row, flow.label, 316, 18, 390, {
      size: 10,
      color: C.ink2
    });
    addText(row, '→', 720, 13, 30, { size: 16, color: C.ink3, align: 'CENTER' });
    addText(row, to ? to.title : flow.to, 766, 17, 250, {
      size: 10.5,
      weight: 'medium',
      color: C.ink
    });
    const kind = flow.kind || 'principal';
    const badgeWidth = kind === 'unwired' ? 92 : 76;
    addFrame(row, `Type · ${kind}`, 1370 - badgeWidth - 16, 15, badgeWidth, 20, {
      fill: KIND_COLOR[kind] || C.accent,
      opacity: 0.09,
      radius: 10
    });
    addText(row, KIND_LABEL[kind] || kind, 1370 - badgeWidth - 16, 20, badgeWidth, {
      size: 8,
      weight: 'semibold',
      color: KIND_COLOR[kind] || C.accent,
      align: 'CENTER'
    });
    y += 58;
  });
}

function drawTokensPage(page) {
  drawPageHeader(page, 'EVOL · Design tokens', 'Palette, gradients, typographie et styles de boutons utilisés dans les frames.', null, 1500);
  const swatches = [
    ['Page clair', C.pageLight], ['Page clair fin', C.pageLightEnd], ['Surface', C.surface], ['Bordure', C.border],
    ['Encre', C.ink], ['Encre secondaire', C.ink2], ['Accent', C.accent], ['Accent fin', C.accentEnd],
    ['Programme', C.program], ['Programme fin', C.programEnd], ['Signature 1', C.signature[0]], ['Signature 2', C.signature[1]],
    ['Signature 3', C.signature[2]], ['Noir CTA', '#09090B'], ['Fond sombre', C.pageDark], ['Fond sombre fin', C.pageDarkEnd]
  ];
  let y = 190;
  swatches.forEach(([name, color], index) => {
    const col = index % 4;
    const row = Math.floor(index / 4);
    const x = 64 + col * 250;
    const sy = y + row * 94;
    addRect(page, x, sy, 220, 54, {
      fill: color,
      stroke: C.border,
      strokeOpacity: color === C.surface || color === C.pageLight ? 1 : 0,
      radius: 12
    });
    addText(page, name, x, sy + 62, 150, { size: 9.5, weight: 'medium', color: C.ink });
    addText(page, color.toUpperCase(), x + 150, sy + 62, 70, { size: 8.5, color: C.ink3, align: 'RIGHT' });
  });
  y += 4 * 94 + 12;
  addText(page, 'Gradients signature', 64, y, 300, { size: 12, weight: 'semibold', color: C.ink });
  const gradients = [
    ['Tagline + saluts', C.signature],
    ['Programme EVOLIA', [C.program, C.programEnd]],
    ['Fond clair', [C.pageLight, C.pageLightEnd]]
  ];
  gradients.forEach(([label, stops], index) => {
    const gx = 64 + index * 470;
    addRect(page, gx, y + 26, 420, 58, { gradient: stops, radius: 14 });
    addText(page, label, gx, y + 92, 300, { size: 9, color: C.ink3 });
  });
  y += 140;
  addText(page, 'Typographie Inter', 64, y, 300, { size: 12, weight: 'semibold', color: C.ink });
  const type = [
    ['Titre 36', 36, 'semibold', 'votre évolution'],
    ['Titre 30', 30, 'semibold', 'Une équipe pour vous.'],
    ['Sous-titre 20', 20, 'medium', 'Votre espace du jour.'],
    ['Corps 13', 13, 'regular', 'Un accompagnement clair, humain et mesuré.'],
    ['Légende 10', 10, 'medium', 'CHECK-IN DU JOUR']
  ];
  let ty = y + 30;
  type.forEach(([label, size, weight, sample]) => {
    addText(page, label, 64, ty, 120, { size: 8.5, color: C.ink3 });
    addText(page, sample, 200, ty - 4, 620, { size, weight, color: C.ink });
    ty += Math.max(38, size + 18);
  });
  addText(page, 'Boutons', 64, ty + 20, 300, { size: 12, weight: 'semibold', color: C.ink });
  const btnY = ty + 52;
  drawButton(page, 'Réserver une séance', 64, btnY, 300, 46, 'dark', false);
  drawButton(page, 'Accès au programme', 384, btnY, 300, 46, 'outline', false);
  const darkCard = addFrame(page, 'Bouton sur programme', 704, btnY - 16, 340, 78, {
    gradient: [C.program, C.programEnd],
    radius: 18
  });
  drawButton(darkCard, 'Ouvrir mon programme', 20, 16, 300, 46, 'white', true);
  addText(page, 'Règle · CTA principaux noirs (#09090B) sur les surfaces claires. Les gradients signature sont réservés à la tagline et aux saluts.', 64, btnY + 82, 980, {
    size: 10,
    lineHeight: 15,
    color: C.ink2
  });
}

async function loadFonts() {
  const loaded = {};
  const styles = ['Regular', 'Medium', 'Semi Bold', 'Bold'];
  for (const style of styles) {
    try {
      await figma.loadFontAsync({ family: 'Inter', style });
      loaded[style] = true;
    } catch (error) {
      loaded[style] = false;
    }
  }
  let fallback = { family: 'Inter', style: 'Regular' };
  if (!loaded.Regular) {
    const available = await figma.listAvailableFontsAsync();
    const regular = available.find(font => font.fontName.style === 'Regular') || available[0];
    if (regular) fallback = regular.fontName;
  }
  FONT.regular = loaded.Regular ? { family: 'Inter', style: 'Regular' } : fallback;
  FONT.medium = loaded.Medium ? { family: 'Inter', style: 'Medium' } : FONT.regular;
  FONT.semibold = loaded['Semi Bold'] ? { family: 'Inter', style: 'Semi Bold' } : (loaded.Bold ? { family: 'Inter', style: 'Bold' } : FONT.regular);
  FONT.bold = loaded.Bold ? { family: 'Inter', style: 'Bold' } : FONT.semibold;
}

async function main() {
  await loadFonts();
  try {
    await figma.loadAllPagesAsync();
  } catch (error) {
    // Older manifests expose all pages without the async guard.
  }

  const oldNames = new Set(Object.values(PAGE_NAMES));
  const oldPages = figma.root.children.filter(page => oldNames.has(page.name));
  const journeyPage = figma.createPage();
  journeyPage.name = PAGE_NAMES.journey;
  const screensPage = figma.createPage();
  screensPage.name = PAGE_NAMES.screens;
  const flowsPage = figma.createPage();
  flowsPage.name = PAGE_NAMES.flows;
  const tokensPage = figma.createPage();
  tokensPage.name = PAGE_NAMES.tokens;
  const newPages = new Set([journeyPage, screensPage, flowsPage, tokensPage]);
  await setPage(journeyPage);
  oldPages.forEach(page => {
    if (!newPages.has(page)) page.remove();
  });

  drawJourneyPage(journeyPage);
  await setPage(screensPage);
  drawScreensPage(screensPage);
  await setPage(flowsPage);
  drawFlowsPage(flowsPage);
  await setPage(tokensPage);
  drawTokensPage(tokensPage);

  await setPage(journeyPage);
  if (journeyPage.children.length > 0) {
    figma.viewport.scrollAndZoomIntoView(journeyPage.children);
  }
  figma.closePlugin(`${JOURNEY.screens.length} écrans · ${JOURNEY.flows.length} transitions générées`);
}

async function setPage(page) {
  if (typeof figma.setCurrentPageAsync === 'function') {
    await figma.setCurrentPageAsync(page);
  } else {
    figma.currentPage = page;
  }
}

main().catch(error => {
  console.error(error);
  figma.notify(`EVOL kit : ${error.message || error}`, { error: true, timeout: 12000 });
  figma.closePlugin();
});