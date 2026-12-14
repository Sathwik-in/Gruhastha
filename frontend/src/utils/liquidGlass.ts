export interface LiquidGlassOptions {
  rimWidth?: number;
  bend?: number;
  dispersion?: number;
  zoom?: number;
  highlight?: number;
  backgroundImage?: string | null;
  isDark?: boolean;
  isExtraDark?: boolean;
  showGrid?: boolean;
  /** Optional dark pill track drawn inside the shader behind [data-glass] lenses */
  pillTrackSelector?: string | null;
}

export interface LiquidGlassController {
  set: (options: Partial<LiquidGlassOptions>) => void;
  refresh: () => void;
  destroy: () => void;
}

const MAX_SHAPES = 20;

const VERTEX_SHADER = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 outColor;

uniform vec2 u_resolution;
uniform float u_dpr;
uniform float u_time;
uniform vec2 u_pointer;
uniform int u_isDark;
uniform int u_isExtraDark;
uniform int u_showGrid;

uniform int u_hasPill;
uniform vec4 u_pillRect; // cx, cy, halfW, halfH

uniform int u_hasImage;
uniform sampler2D u_image;
uniform vec2 u_imageSize;

uniform float u_rimWidth;
uniform float u_bend;
uniform float u_dispersion;
uniform float u_zoom;
uniform float u_highlight;

uniform int u_count;
uniform vec4 u_rects[${MAX_SHAPES}]; // cx, cy, halfW, halfH (in CSS px, top-left origin)
uniform float u_radii[${MAX_SHAPES}];
uniform float u_hovers[${MAX_SHAPES}]; // 0.0 (idle) -> 1.0 (active/hovered)

// Rounded-rectangle signed distance function
float sdRoundedBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
}

// Background sampler: pitch black (or light neutral) + optional subtle grid + optional pill track
vec3 sampleBg(vec2 cssPos, int activeIdx, float activeHover) {
  vec2 uv = cssPos / u_resolution;

  vec3 col;
  if (u_hasImage == 1) {
    float areaAspect = u_resolution.x / max(u_resolution.y, 1.0);
    float imgAspect = u_imageSize.x / max(u_imageSize.y, 1.0);
    vec2 coverUv = uv;
    if (areaAspect > imgAspect) {
      float scale = imgAspect / areaAspect;
      coverUv.y = (uv.y - 0.5) * scale + 0.5;
    } else {
      float scale = areaAspect / imgAspect;
      coverUv.x = (uv.x - 0.5) * scale + 0.5;
    }
    col = texture(u_image, clamp(coverUv, 0.0, 1.0)).rgb;
  } else {
    // Dark mode (#0D0F14) vs Extra Dark mode (#000000) vs Light mode (#F5F5F7)
    col = (u_isDark == 1)
      ? ((u_isExtraDark == 1) ? vec3(0.0) : vec3(0.0510, 0.0588, 0.0784))
      : vec3(0.96, 0.962, 0.97);

    // Subtle architectural grid lines so optical refraction & bending are clearly visible
    if (u_showGrid == 1) {
      float gridSize = 48.0;
      vec2 g = abs(fract(cssPos / gridSize - 0.5) - 0.5) * gridSize;
      float line = 1.0 - smoothstep(0.0, 1.2, min(g.x, g.y));
      if (u_isDark == 1) {
        col += vec3(0.045) * line;
      } else {
        col -= vec3(0.055) * line;
      }
    }

    // Subtle localized chromatic glow when hovering a card
    if (activeHover > 0.001 && activeIdx >= 0 && activeIdx < u_count && u_hasPill == 0) {
      vec4 hRect = u_rects[activeIdx];
      vec2 blockSize = max(hRect.zw * 2.0, vec2(1.0));
      vec2 rel = (cssPos - u_pointer) / max(length(blockSize) * 0.45, 90.0);
      float distSq = dot(rel, rel);

      float t = u_time * 0.4;
      vec2 offset1 = vec2(cos(t), sin(t)) * 0.25;
      vec2 offset2 = vec2(-sin(t * 0.8), cos(t * 0.8)) * 0.28;
      float g1 = exp(-dot(rel - offset1, rel - offset1) * 1.4);
      float g2 = exp(-dot(rel - offset2, rel - offset2) * 1.5);
      float gCenter = exp(-distSq * 1.6);

      if (u_isDark == 1) {
        vec3 glow = vec3(0.39, 0.40, 0.95) * g1 * 0.28
                  + vec3(0.22, 0.74, 0.97) * gCenter * 0.26
                  + vec3(0.66, 0.33, 0.97) * g2 * 0.24;
        col += glow * activeHover;
      } else {
        vec3 tint = vec3(0.08, 0.06, 0.01) * g1 * 0.24
                  + vec3(0.02, 0.07, 0.05) * gCenter * 0.20;
        col -= tint * activeHover;
      }
    }
  }

  // Optional opaque pill track (for FloatingDock) drawn inside background so lens refracts its edges
  if (u_hasPill == 1) {
    vec2 p = cssPos - u_pillRect.xy;
    vec2 b = u_pillRect.zw;
    float dPill = sdRoundedBox(p, b, min(b.x, b.y));
    float pillShadow = smoothstep(22.0, 0.0, sdRoundedBox(p - vec2(0.0, 8.0), b, min(b.x, b.y))) * smoothstep(-1.0, 3.0, dPill);
    col *= (1.0 - pillShadow * ((u_isDark == 1) ? 0.65 : 0.22));

    float pillAlpha = smoothstep(0.7, -0.7, dPill);
    vec3 pillColor = (u_isDark == 1) ? vec3(0.0) : vec3(1.0);
    float pillBorder = smoothstep(1.5, 0.0, abs(dPill)) * ((u_isDark == 1) ? 0.16 : 0.10);
    vec3 pillFinal = (u_isDark == 1) ? (pillColor + vec3(pillBorder)) : (pillColor - vec3(pillBorder));
    col = mix(col, pillFinal, pillAlpha);
  }

  return col;
}

void main() {
  vec2 cssPos = vec2(gl_FragCoord.x, u_resolution.y * u_dpr - gl_FragCoord.y) / u_dpr;

  int topHoverIdx = -1;
  float topHoverVal = 0.0;
  for (int i = 0; i < ${MAX_SHAPES}; i++) {
    if (i >= u_count) break;
    if (u_hovers[i] > topHoverVal) {
      topHoverVal = u_hovers[i];
      topHoverIdx = i;
    }
  }

  vec3 bgCol = sampleBg(cssPos, topHoverIdx, topHoverVal * 0.25);

  if (u_count <= 0 || u_isDark == 0) {
    outColor = vec4(bgCol, 1.0);
    return;
  }

  float minD = 1e9;
  int minIdx = 0;
  float shadowMask = 0.0;

  for (int i = 0; i < ${MAX_SHAPES}; i++) {
    if (i >= u_count) break;
    vec4 rect = u_rects[i];
    vec2 centre = rect.xy;
    vec2 halfSize = rect.zw;
    float r = min(u_radii[i], min(halfSize.x, halfSize.y));

    float d = sdRoundedBox(cssPos - centre, halfSize, r);
    if (d < minD) {
      minD = d;
      minIdx = i;
    }

    float dShadow = sdRoundedBox(cssPos - (centre + vec2(0.0, 10.0)), halfSize, r);
    float s = smoothstep(24.0, -2.0, dShadow) * smoothstep(-1.0, 4.0, d);
    shadowMask = max(shadowMask, s);
  }

  float shadowStrength = (u_isDark == 1) ? 0.55 : 0.18;
  bgCol *= (1.0 - shadowMask * shadowStrength);

  float shapeAlpha = smoothstep(0.6, -0.6, minD);
  if (shapeAlpha <= 0.001) {
    outColor = vec4(bgCol, 1.0);
    return;
  }

  vec4 rect = u_rects[minIdx];
  vec2 centre = rect.xy;
  vec2 halfSize = rect.zw;
  float r = min(u_radii[minIdx], min(halfSize.x, halfSize.y));
  float hoverAmt = u_hovers[minIdx];
  vec2 localPos = cssPos - centre;
  float distInside = max(-minD, 0.0);

  // Idle glass appearance when cursor is NOT on this block
  vec3 idleGlass = (u_isDark == 1) ? vec3(0.065, 0.068, 0.085) : vec3(0.99, 0.99, 1.0);
  float idleBorder = smoothstep(1.5, 0.0, distInside) * ((u_isDark == 1) ? 0.14 : 0.08);
  if (u_isDark == 1) {
    idleGlass += vec3(1.0) * idleBorder;
  } else {
    idleGlass -= vec3(1.0) * idleBorder;
  }

  vec3 glassCol = idleGlass;
  if (hoverAmt > 0.001 && u_isDark == 1) {
    float localRim = min(max(u_rimWidth, 1.0), max(min(halfSize.x, halfSize.y) * 0.78, 8.0));
    float t = clamp(distInside / localRim, 0.0, 1.0);
    float oneMinusT = 1.0 - t;
    float m = 1.0 - sqrt(max(0.0, 1.0 - oneMinusT * oneMinusT));

    // Edge direction n via finite differences on a slightly rounder copy of the shape
    float rRound = min(min(halfSize.x, halfSize.y), r + u_rimWidth * 0.35);
    float eps = 1.5;
    float dx = sdRoundedBox(localPos + vec2(eps, 0.0), halfSize, rRound)
             - sdRoundedBox(localPos - vec2(eps, 0.0), halfSize, rRound);
    float dy = sdRoundedBox(localPos + vec2(0.0, eps), halfSize, rRound)
             - sdRoundedBox(localPos - vec2(0.0, eps), halfSize, rRound);
    vec2 n = normalize(vec2(dx, dy) + vec2(1e-5, 0.0));

    // THE BEND + Rainbow fringe (dispersion)
    float activeZoom = mix(1.0, max(u_zoom, 0.01), hoverAmt);
    vec2 baseSample = centre + localPos / activeZoom;
    vec2 bendOffset = -n * m * u_rimWidth * u_bend * hoverAmt;

    vec2 posR = baseSample + bendOffset * (1.0 - u_dispersion);
    vec2 posG = baseSample + bendOffset;
    vec2 posB = baseSample + bendOffset * (1.0 + u_dispersion);

    vec3 refracted;
    refracted.r = sampleBg(posR, minIdx, hoverAmt).r;
    refracted.g = sampleBg(posG, minIdx, hoverAmt).g;
    refracted.b = sampleBg(posB, minIdx, hoverAmt).b;

    // Tame bright spots inside the glass so text stays readable in both dark & light modes
    if (u_hasPill == 1) {
      float centerDarken = smoothstep(0.0, u_rimWidth * 0.65, distInside);
      vec3 lensCenter = (u_isDark == 1) ? vec3(0.015, 0.015, 0.025) : vec3(0.985, 0.988, 0.995);
      refracted = mix(refracted, lensCenter, centerDarken * 0.84);
    } else if (u_isDark == 1) {
      refracted -= max(refracted - 0.58, 0.0) * 0.7;
      refracted = mix(refracted, vec3(0.055, 0.058, 0.065), 0.45);
    } else {
      refracted = mix(refracted, vec3(1.0), 0.52);
    }

    // Highlight: thin bright line on the edge facing the light (pointer position)
    vec2 lightDir = normalize(u_pointer - cssPos + vec2(1e-4));
    float rimMask = smoothstep(5.0, 0.0, distInside);
    float primarySpec = pow(max(dot(n, lightDir), 0.0), 5.0);
    float oppositeSpec = pow(max(dot(-n, lightDir), 0.0), 5.0) * 0.4;
    float spec = (primarySpec + oppositeSpec) * rimMask * u_highlight * hoverAmt;

    float meniscus = pow(m, 1.8) * (0.28 + 0.32 * abs(n.y));
    float activeBorder = smoothstep(1.6, 0.0, distInside) * ((u_hasPill == 1 || u_isDark == 1) ? 0.38 : 0.25);

    if (u_isDark == 1) {
      refracted += vec3(1.0) * (spec * 0.55 + meniscus * ((u_hasPill == 1) ? 0.75 : 0.18) + activeBorder * 0.85);
    } else {
      // Light mode: crisp white specular rim + subtle dark outer edge definition
      refracted += vec3(1.0) * (spec * 0.65 + meniscus * 0.25);
      refracted -= vec3(0.12) * smoothstep(1.3, 0.0, distInside);
    }

    glassCol = mix(idleGlass, refracted, hoverAmt);
  }

  vec3 finalCol = mix(bgCol, glassCol, shapeAlpha);
  outColor = vec4(finalCol, 1.0);
}
`;

function compileShader(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, src);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.warn('LiquidGlass shader error:', gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function resolveBorderRadius(el: HTMLElement, width: number, height: number): number {
  const style = window.getComputedStyle(el);
  const raw = style.borderTopLeftRadius || '16px';
  if (raw.endsWith('%')) {
    const pct = parseFloat(raw) / 100;
    return Math.min(width, height) * pct;
  }
  return parseFloat(raw) || 16;
}

export function createLiquidGlass(
  area: HTMLElement,
  initialOptions: LiquidGlassOptions = {}
): LiquidGlassController {
  const options: Required<LiquidGlassOptions> = {
    rimWidth: 38,
    bend: 1.4,
    dispersion: 0.22,
    zoom: 1.06,
    highlight: 0.9,
    backgroundImage: null,
    isDark: true,
    isExtraDark: false,
    showGrid: false,
    pillTrackSelector: null,
    ...initialOptions,
  };

  const prevPos = area.style.position;
  const prevIso = area.style.isolation;
  if (!prevPos || prevPos === 'static') area.style.position = 'relative';
  area.style.isolation = 'isolate';

  const canvas = document.createElement('canvas');
  canvas.style.position = 'absolute';
  canvas.style.inset = '0';
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.zIndex = '-1';
  canvas.style.pointerEvents = 'none';

  const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' });
  if (!gl) {
    return {
      set: (opts) => Object.assign(options, opts),
      refresh: () => {},
      destroy: () => {
        area.style.position = prevPos;
        area.style.isolation = prevIso;
      },
    };
  }

  const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
  const program = gl.createProgram();
  if (!vs || !fs || !program) {
    return { set: () => {}, refresh: () => {}, destroy: () => {} };
  }

  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn('LiquidGlass link error:', gl.getProgramInfoLog(program));
    return { set: () => {}, refresh: () => {}, destroy: () => {} };
  }

  area.classList.add('webgl-glass-active');
  area.prepend(canvas);

  const vao = gl.createVertexArray();
  const vbo = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const posLoc = gl.getAttribLocation(program, 'a_pos');
  gl.enableVertexAttribArray(posLoc);
  gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

  const uLoc = {
    resolution: gl.getUniformLocation(program, 'u_resolution'),
    dpr: gl.getUniformLocation(program, 'u_dpr'),
    time: gl.getUniformLocation(program, 'u_time'),
    pointer: gl.getUniformLocation(program, 'u_pointer'),
    isDark: gl.getUniformLocation(program, 'u_isDark'),
    isExtraDark: gl.getUniformLocation(program, 'u_isExtraDark'),
    showGrid: gl.getUniformLocation(program, 'u_showGrid'),
    hasPill: gl.getUniformLocation(program, 'u_hasPill'),
    pillRect: gl.getUniformLocation(program, 'u_pillRect'),
    hasImage: gl.getUniformLocation(program, 'u_hasImage'),
    image: gl.getUniformLocation(program, 'u_image'),
    imageSize: gl.getUniformLocation(program, 'u_imageSize'),
    rimWidth: gl.getUniformLocation(program, 'u_rimWidth'),
    bend: gl.getUniformLocation(program, 'u_bend'),
    dispersion: gl.getUniformLocation(program, 'u_dispersion'),
    zoom: gl.getUniformLocation(program, 'u_zoom'),
    highlight: gl.getUniformLocation(program, 'u_highlight'),
    count: gl.getUniformLocation(program, 'u_count'),
    rects: gl.getUniformLocation(program, 'u_rects'),
    radii: gl.getUniformLocation(program, 'u_radii'),
    hovers: gl.getUniformLocation(program, 'u_hovers'),
  };

  let imageTexture: WebGLTexture | null = null;
  let imageWidth = 1;
  let imageHeight = 1;
  let hasImage = false;

  const loadImage = (src: string | null) => {
    if (!src) {
      hasImage = false;
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!imageTexture) imageTexture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, imageTexture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      imageWidth = img.naturalWidth || 1;
      imageHeight = img.naturalHeight || 1;
      hasImage = true;
      needsRender = true;
    };
    img.src = src;
  };
  if (options.backgroundImage) loadImage(options.backgroundImage);

  let rafId = 0;
  let destroyed = false;
  let isIntersecting = true;
  let isTabVisible = document.visibilityState === 'visible';
  let needsRender = true;
  let pointerX = -9999;
  let pointerY = -9999;
  let pointerInsideArea = false;
  let lastRectsHash = '';
  let lastResHash = '';
  const startTime = performance.now();

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reducedMotion = reducedMotionQuery.matches;

  const rectData = new Float32Array(MAX_SHAPES * 4);
  const radiiData = new Float32Array(MAX_SHAPES);
  const hoverData = new Float32Array(MAX_SHAPES);

  const onPointerMove = (e: PointerEvent) => {
    const areaRect = area.getBoundingClientRect();
    pointerX = e.clientX - areaRect.left;
    pointerY = e.clientY - areaRect.top;
    pointerInsideArea =
      e.clientX >= areaRect.left &&
      e.clientX <= areaRect.right &&
      e.clientY >= areaRect.top &&
      e.clientY <= areaRect.bottom;
    needsRender = true;
  };

  const onPointerLeave = () => {
    pointerInsideArea = false;
    pointerX = -9999;
    pointerY = -9999;
    needsRender = true;
  };

  const onReducedMotionChange = (e: MediaQueryListEvent) => {
    reducedMotion = e.matches;
    needsRender = true;
  };

  const onVisibilityChange = () => {
    isTabVisible = document.visibilityState === 'visible';
    if (isTabVisible) {
      needsRender = true;
      scheduleLoop();
    }
  };

  const io = new IntersectionObserver(
    (entries) => {
      isIntersecting = entries.some((e) => e.isIntersecting);
      if (isIntersecting) {
        needsRender = true;
        scheduleLoop();
      }
    },
    { threshold: 0.01 }
  );
  io.observe(area);

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  document.addEventListener('mouseleave', onPointerLeave);
  document.addEventListener('visibilitychange', onVisibilityChange);
  reducedMotionQuery.addEventListener('change', onReducedMotionChange);

  const onResizeOrScroll = () => {
    needsRender = true;
  };
  window.addEventListener('resize', onResizeOrScroll, { passive: true });
  window.addEventListener('scroll', onResizeOrScroll, { passive: true });

  const renderFrame = (now: number) => {
    if (destroyed || !isIntersecting || !isTabVisible) {
      rafId = 0;
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const areaRect = area.getBoundingClientRect();
    const width = Math.max(1, Math.round(areaRect.width));
    const height = Math.max(1, Math.round(areaRect.height));

    const targetW = Math.round(width * dpr);
    const targetH = Math.round(height * dpr);
    const resHash = `${targetW}x${targetH}`;

    if (canvas.width !== targetW || canvas.height !== targetH || lastResHash !== resHash) {
      canvas.width = targetW;
      canvas.height = targetH;
      lastResHash = resHash;
      needsRender = true;
    }

    let count = 0;
    let anyHoverActive = false;
    let anyHoverAnimating = false;
    let rectsHash = `${pointerX.toFixed(1)},${pointerY.toFixed(1)}`;

    if (options.isDark) {
      const nodes = area.querySelectorAll<HTMLElement>('[data-glass]');
      for (let i = 0; i < nodes.length && count < MAX_SHAPES; i++) {
      const el = nodes[i];
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) continue;
      if (r.bottom < 0 || r.top > window.innerHeight) continue;

      const left = r.left - areaRect.left;
      const top = r.top - areaRect.top;
      const cx = left + r.width * 0.5;
      const cy = top + r.height * 0.5;
      const hw = r.width * 0.5;
      const hh = r.height * 0.5;
      const rad = resolveBorderRadius(el, r.width, r.height);

      // Check if cursor is placed on this block, OR if element forces active glass (data-glass="active")
      const forceActive = el.getAttribute('data-glass') === 'active';
      const isHovered =
        forceActive ||
        (pointerInsideArea &&
          pointerX >= left &&
          pointerX <= left + r.width &&
          pointerY >= top &&
          pointerY <= top + r.height);

      const targetHover = isHovered ? 1.0 : 0.0;
      const prevHover = hoverData[count];
      const nextHover = reducedMotion
        ? targetHover
        : prevHover + (targetHover - prevHover) * 0.18;

      if (Math.abs(nextHover - prevHover) > 0.002) {
        hoverData[count] = nextHover;
        anyHoverAnimating = true;
      } else {
        hoverData[count] = targetHover;
      }

      if (hoverData[count] > 0.002) anyHoverActive = true;

      rectData[count * 4 + 0] = cx;
      rectData[count * 4 + 1] = cy;
      rectData[count * 4 + 2] = hw;
      rectData[count * 4 + 3] = hh;
      radiiData[count] = rad;

      rectsHash += `|${cx.toFixed(1)},${cy.toFixed(1)},${hw.toFixed(1)},${hh.toFixed(1)},${rad.toFixed(1)},${forceActive}`;
      count++;
      }
    }

    // Optional pill track rect
    let hasPill = 0;
    let pillCx = 0, pillCy = 0, pillHw = 0, pillHh = 0;
    if (options.pillTrackSelector) {
      const pillEl = area.querySelector<HTMLElement>(options.pillTrackSelector);
      if (pillEl) {
        const pr = pillEl.getBoundingClientRect();
        hasPill = 1;
        pillCx = pr.left - areaRect.left + pr.width * 0.5;
        pillCy = pr.top - areaRect.top + pr.height * 0.5;
        pillHw = pr.width * 0.5;
        pillHh = pr.height * 0.5;
        rectsHash += `|pill:${pillCx.toFixed(1)},${pillCy.toFixed(1)},${pillHw.toFixed(1)},${pillHh.toFixed(1)}`;
      }
    }

    if (rectsHash !== lastRectsHash) {
      lastRectsHash = rectsHash;
      needsRender = true;
    }

    if (anyHoverActive || anyHoverAnimating || needsRender) {
      needsRender = false;
      const elapsed = reducedMotion ? 0 : (now - startTime) * 0.001;

      gl.viewport(0, 0, targetW, targetH);
      gl.useProgram(program);
      gl.bindVertexArray(vao);

      gl.uniform2f(uLoc.resolution, width, height);
      gl.uniform1f(uLoc.dpr, dpr);
      gl.uniform1f(uLoc.time, elapsed);
      gl.uniform2f(uLoc.pointer, pointerX, pointerY);
      gl.uniform1i(uLoc.isDark, options.isDark ? 1 : 0);
      gl.uniform1i(uLoc.isExtraDark, options.isExtraDark ? 1 : 0);
      gl.uniform1i(uLoc.showGrid, options.showGrid ? 1 : 0);

      gl.uniform1i(uLoc.hasPill, hasPill);
      if (hasPill) {
        gl.uniform4f(uLoc.pillRect, pillCx, pillCy, pillHw, pillHh);
      }

      gl.uniform1i(uLoc.hasImage, hasImage ? 1 : 0);
      if (hasImage && imageTexture) {
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, imageTexture);
        gl.uniform1i(uLoc.image, 0);
        gl.uniform2f(uLoc.imageSize, imageWidth, imageHeight);
      }

      gl.uniform1f(uLoc.rimWidth, options.rimWidth);
      gl.uniform1f(uLoc.bend, options.bend);
      gl.uniform1f(uLoc.dispersion, options.dispersion);
      gl.uniform1f(uLoc.zoom, options.zoom);
      gl.uniform1f(uLoc.highlight, options.highlight);

      gl.uniform1i(uLoc.count, count);
      gl.uniform4fv(uLoc.rects, rectData);
      gl.uniform1fv(uLoc.radii, radiiData);
      gl.uniform1fv(uLoc.hovers, hoverData);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    rafId = requestAnimationFrame(renderFrame);
  };

  const scheduleLoop = () => {
    if (!destroyed && !rafId && isIntersecting && isTabVisible) {
      rafId = requestAnimationFrame(renderFrame);
    }
  };

  scheduleLoop();

  return {
    set: (newOpts) => {
      if (newOpts.backgroundImage !== undefined && newOpts.backgroundImage !== options.backgroundImage) {
        loadImage(newOpts.backgroundImage ?? null);
      }
      if (newOpts.isDark !== undefined && newOpts.isDark !== options.isDark) {
        lastRectsHash = '';
        hoverData.fill(0);
      }
      Object.assign(options, newOpts);
      needsRender = true;
      scheduleLoop();
    },
    refresh: () => {
      lastRectsHash = '';
      needsRender = true;
      scheduleLoop();
    },
    destroy: () => {
      destroyed = true;
      if (rafId) cancelAnimationFrame(rafId);
      io.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('mouseleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      reducedMotionQuery.removeEventListener('change', onReducedMotionChange);
      window.removeEventListener('resize', onResizeOrScroll);
      window.removeEventListener('scroll', onResizeOrScroll);
      area.classList.remove('webgl-glass-active');
      canvas.remove();
      if (imageTexture) gl.deleteTexture(imageTexture);
      gl.deleteBuffer(vbo);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      area.style.position = prevPos;
      area.style.isolation = prevIso;
    },
  };
}
