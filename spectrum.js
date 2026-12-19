// Adapted from my spectral study. Visual reference: https://x.com/heniyiqisidiao/status/2127302766960009491
"use strict";

// Spline knots along the width of the screen. Heights are in thousandths
// of the stage, powers in percent. Each row starts with time in seconds.
const chatTracks = [
  [
    [0,224,182,178,193,213,210,236,229,222,  2,4,4,3,1,1,2,5,1],
    [2,131,144,167,202,243,242,242,236,215,  1,4,14,11,13,4,0,3,8],
    [3.5,129,118,145,204,236,235,231,212,185,  1,5,11,29,32,18,17,9,21],
    [4.4,99,119,149,196,231,232,229,236,201,  1,4,14,49,46,37,30,27,36],
    [5,78,107,136,163,219,223,233,227,250,  0,6,27,46,42,30,23,31,55],
    [6,84,94,131,161,198,220,226,235,254,  0,3,14,35,61,30,21,16,28],
    [7,90,103,105,118,156,235,317,383,410,  0,0,4,10,13,11,4,3,0],
    [8,245,238,237,242,278,336,368,396,407,  5,11,13,22,10,12,19,8,3],
    [8.85,260,247,233,215,218,335,403,415,422,  11,22,33,17,8,6,12,9,8]
  ],
  [
    [0,430,437,443,492,504,443,453,479,563,  6,8,12,16,9,7,4,10,36],
    [1.5,393,425,433,487,515,492,456,544,598,  13,12,14,13,10,4,3,9,57],
    [2.5,407,457,454,494,547,556,544,588,610,  61,32,19,14,12,6,2,3,32],
    [3.6,420,456,474,516,558,588,600,634,604,  88,85,49,28,9,2,0,2,7],
    [4.35,397,427,449,509,545,568,587,594,621, 57,119,108,65,26,16,11,5,11],
    [5,394,423,431,470,529,548,581,599,601, 38,62,94,112,81,50,21,28,29],
    [5.6,414,429,435,465,502,537,547,558,579, 44,73,54,28,48,18,10,9,13],
    [6.4,435,449,441,458,497,520,537,556,568, 41,56,36,22,13,9,7,10,9],
    [7.2,439,443,433,444,471,483,513,534,548, 29,32,35,44,35,18,9,11,14],
    [8,441,443,424,399,412,456,508,548,571, 88,63,37,45,40,20,12,21,14],
    [8.85,454,444,411,363,380,409,493,570,580, 34,41,30,37,47,12,6,8,3]
  ],
  [
    [0,706,732,790,811,773,754,789,811,824,  13,8,8,13,2,3,4,1,2],
    [2,696,737,790,814,795,805,797,772,775,  34,47,25,12,6,3,2,0,0],
    [3.2,688,717,742,808,801,797,754,720,700,  24,26,42,30,10,4,3,0,0],
    [4.4,683,690,734,783,779,802,783,706,661,  58,46,34,32,14,2,1,0,0],
    [5.5,660,672,702,734,744,720,711,664,625,  12,22,31,22,7,2,5,6,4],
    [6.5,672,662,683,692,701,686,661,642,625,  1,6,12,6,5,4,9,16,7],
    [7.5,666,644,641,653,650,642,634,608,607,  0,4,2,4,2,7,21,32,8],
    [8.85,635,623,612,626,642,646,633,607,582,  0,0,1,3,2,7,14,16,4]
  ]
];

function sampleTracks(tracks, t, result) {
  tracks.forEach((keys, band) => {
    let i = 0;
    while (i < keys.length - 2 && keys[i + 1][0] < t) i++;
    const a = keys[Math.max(0, i - 1)], b = keys[i];
    const c = keys[i + 1], d = keys[Math.min(keys.length - 1, i + 2)];
    const span = c[0] - b[0];
    const u = Math.max(0, Math.min(1, (t - b[0]) / span));
    for (let j = 1; j <= 18; j++) {
      const v = (c[j] - a[j]) * span / (c[0] - a[0]);
      const w = (d[j] - b[j]) * span / (d[0] - b[0]);
      const value = b[j] + u*u*(3-2*u)*(c[j]-b[j]) + u*(1-u)*((1-u)*v-u*w);
      result[band * 18 + ((j-1)%9)*2 + (j>9 ? 1 : 0)] = Math.max(0,value) / (j>9 ? 100 : 1000);
    }
  });
}
const spectrumVertex = `#version 300 es
void main() {
  vec2 corner = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}
`;

const spectrumFragment = `#version 300 es
precision highp float;

uniform vec2 uSize;
uniform vec2 uPointer;
uniform float uTime;
uniform float uChat;
uniform float uLight;
uniform float uDirection;
uniform float uPulse;
out vec4 outColor;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1099, .1013));
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 s = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), s.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), s.x), s.y);
}

float clouds(vec2 p) {
  mat2 turn = mat2(.88, .47, -.47, .88);
  return .61 * noise(p) + .27 * noise(turn * p * 2.1 + 6.0)
       + .12 * noise(turn * p * 4.2 - 9.0);
}

float bell(float distance, float spread) {
  float v = distance / spread;
  return exp(-v * v);
}

uniform vec2 uKnots[27];
uniform float uWipe;

vec2 bandAt(int band, float x) {
  float phase = clamp(x*8.,0.,7.999);
  float f = fract(phase);
  int i = int(phase);
  int o = band*9;
  vec2 b = uKnots[o+i], c = uKnots[o+i+1];
  vec2 a = uKnots[o+max(0,i-1)], d = uKnots[o+min(i+2,8)];
  return max(vec2(0.), b + .5*f*(c-a + f*(2.*a-5.*b+4.*c-d + f*(3.*(b-c)+d-a))));
}

vec3 ribbon(float d, float width, float power) {
  float s = d/width;
  vec3 rainbow = vec3(bell(s+.76,.86),bell(s+.02,.78),bell(s-.79,1.01));
  vec3 glow = vec3(bell(s+.91,1.98),bell(s,1.74),bell(s-1.,2.21));
  return power * (.485 * rainbow + .314 * glow + .156 * bell(s,3.5))
       + .26 * power * power * bell(s,.88);
}

vec3 opticalField(vec2 uv, float light) {
  float t = uTime;
  vec2 p = uv + (uPointer - .5)*vec2(.023,.012);
  float y = p.y, x = p.x;
  float mist = clouds(vec2(x*3.6,y*6.2) + vec2(t*.135,-t*.076))-.5;
  float wisps = clouds(vec2(x*6.7+12.,y*10.4) + vec2(-t*.16,t*.14))-.5;
  float fine = noise(vec2(x*17.+t*.29,y*28.-t*.17))-.5;
  float ripple = .071*mist + .041*wisps + .006*fine;
  float atmosphere = .152 - y*.065 + mist*.174 + wisps*.055;
  vec3 dark = vec3(.975,.98,1.05)*atmosphere;
  vec3 silver = vec3(.769,.772,.794) + .142*mist + .066*wisps + .045*y
              - uChat*(.062 + .051*bell(x-.32,.16)*bell(y-.42,.19));

  // Parallel phase contours. Their pitch and arc stay independent of the light.
  float crest = mix(.346,.301,uChat) + mix(.052,.020,uChat)*bell(x+.04,.19)
              + mix(.165,.199,uChat)*smoothstep(.238,1.065,x)
              - .013*bell(x-.29,.17) + .004*sin(t*.82+x*2.);
  float h = y-crest;
  float pitch = .0116 + .0007*sin(x*5.) + max(h,0.)*.004;
  float line = 1.-smoothstep(.018,.155,abs(fract(h/pitch+.5)-.5));
  float wires = line*smoothstep(.005,.011,h)*exp(-max(h,0.)*10.3);
  float ridge = .155*bell(h,.0028) + .099*bell(h,.011) + wires*.128;
  vec3 tint = mix(vec3(.78,.98,1.),vec3(1.,.81,.73),smoothstep(.36,.92,x));
  float horizon = y - (.159 + .081*x*x + .008*sin(x*4.3-t*.51));
  float haze = (.108*bell(horizon,.004)+.04*bell(horizon,.019))*(1.-uChat);
  dark += tint*ridge + vec3(1.,.96,.84)*haze;
  silver += tint*ridge*.45 + haze*.35;

  vec2 upper = bandAt(0,x), mid = bandAt(1,x), lower = bandAt(2,x);
  float bend = mix(.22,1.,uChat) + (1.-uChat)*.6*(1.-smoothstep(4.,7.,t));
  float spread = .018 + .011*wisps + .004*mist;
  float shoulder = bell(t-4.45,.57)*bell(x-.28,.24);
  mid.x += uChat*(.014*shoulder-.016*bell(x-.24,.2)*bell(t-2.7,1.));
  vec3 rays = ribbon(y-upper.x+ripple,spread*1.08,upper.y);
  rays += ribbon(y-mid.x+ripple*bend,spread*mix(.85,1.29+.49*shoulder,uChat),mid.y);
  rays += ribbon(y-lower.x+ripple*1.17,spread*1.08,lower.y);
  if (uChat < 1.) {
    // Lateral refraction sweeps up the left side and folds into the crest.
    float spine = -.19 + .105*min(t,4.7) + .062*sin((y-.39)*24.-t*.58+2.)
                + .085*sin(t*.95+y*9.) + .53*(y-.47);
    float focus = .494-.12*smoothstep(4.3,5.9,t);
    float arc = bell(y-focus,.124) * (.38 + .28*bell(t-4.15,1.45)) * (1.-smoothstep(4.9,6.15,t));
    rays += (1.-uChat)*ribbon(spine-x+ripple*2.,.054,arc);
    float column = .62 - .081*(t-8.7) + .49*(y-.19) + ripple*1.2;
    rays += (1.-uChat)*ribbon(column-x,.047,.46*bell(t-9.6,1.08)*bell(y-.20,.18));
    dark += (1.-uChat)*.354*bell(y-.562,.136)*bell(x-.19,.39)*bell(t-5.,.87);
  }
  if (uChat > 0.) {
    float echo = y - .19 - .15*x - .023*sin(8.*x-t) + ripple;
    rays += uChat*ribbon(echo,.01,.18*bell(t-4.88,1.74)*bell(x-.22,.39));
    float arch = .045+.203*x+.035*sin(x*4.2+t*.83);
    rays += uChat*ribbon(y-arch+ripple,.018,.61*bell(t-6.5,.96)*bell(x-.84,.34));
    dark += uChat*.16*bell(x-.31,.18)*bell(y-.752,.09)*bell(t-8.66,.68);
    rays += uChat*ribbon(h-.075,.032,.22*bell(t-8.6,1.)*bell(x-.44,.28));
  }
  // Faint, wider fringes surrounding the primary spectral bands.
  vec2 q = p-vec2(.34+.15*sin(.82*t),.473+.042*cos(.87*t));
  float ring = length(q*vec2(.64,1.))-.235+.103*mist+.069*wisps;
  float veil = bell(y-.48,.38)*(.36+.64*uChat);
  rays += ribbon(ring,.027,.105*veil);
  rays += ribbon(ring+.049,.016,.071*veil);
  rays += ribbon(.45*q.x+.56*q.y+.057*sin(8.*q.y+t)+ripple,.031,.117*veil);
  float focus = bell(y-mid.x,.106);
  rays += uChat*ribbon(y-mid.x+.042+1.8*ripple,.034,.154*focus*bell(x-.37,.44));
  rays += uChat*ribbon(y-upper.x+.058-ripple*1.17,.011,.135*bell(t-5.5,1.45));
  rays += uChat*ribbon(y-.011-.43*x+1.6*ripple,.02,.45*bell(t-6.,.65)*bell(x-.54,.17));
  rays *= 1.+.42*wisps+.14*mist;
  rays *= mix(.85-.074*smoothstep(5.6,7.,t),.89,uChat);
  float luma = dot(rays,vec3(.3,.55,.15));
  dark += mix(rays,vec3(luma),.075+.15*uChat) + .088*focus*mid.y;
  silver += (.358+.114*uChat)*rays - .094*luma + (.055+.048*uChat)*focus*mid.y;
  vec3 color = mix(dark,silver,light);

  vec2 grid = uv*vec2(44.*uSize.x/uSize.y,44.);
  vec2 cell = floor(grid);
  vec2 point = vec2(hash(cell+11.),hash(cell+73.))*.77+.115;
  vec2 delta = fract(grid)-point;
  float seed = hash(cell+19.);
  float twinkle = .52+.48*pow(.5+.5*sin(t*(.65+seed)+seed*38.),2.);
  vec3 star = vec3(bell(length(delta-vec2(.031,.013)),.055),
                   bell(length(delta),.060),bell(length(delta+vec2(.032,.011)),.064));
  float sparkle = step(.855,hash(cell+22.))*twinkle;
  color += star*sparkle*mix(.64,mix(.49,-.37,step(.48,seed)),light);
  return color;
}

// Long horizontal tears keep their rows while the front advances and retreats.
float edgeAt(float y, float t) {
  float edge = .473 + .212*smoothstep(.0,.234,y) - .163*smoothstep(.399,.63,y);
  edge += .045*cos(t*.62+.46) + .021*sin(12.*y+.42*t);
  edge += .077*smoothstep(4.5,7.5,t) - .165*smoothstep(.42,.64,y)*smoothstep(4.,9.5,t);
  float row = floor(y*391.);
  edge += .075*(hash(vec2(row,1.))-.5) + .087*(hash(vec2(floor(row/3.),4.))-.5);
  edge -= .113*pow(hash(vec2(floor(row*.54),5.)),8.);
  edge -= .174*float(row>=16. && row<18. || row>=40. && row<43. || row>=82. && row<89. || row>=118. && row<124.);
  return edge - uWipe;
}

vec3 erosion(vec2 uv, vec3 color, float light) {
  float time = uTime;
  vec2 grid = uv*vec2(60.,118.);
  vec2 cell = floor(grid);
  float seed = hash(cell+18.4);
  float dots = (1.-smoothstep(.07,.263,length(fract(grid)-.5)))*step(.24,seed);
  float tile = hash(floor(uv*vec2(168.,331.))+44.1);
  float dust = (1.-smoothstep(.10,.39,length(fract(uv*vec2(210.,412.))-.5)));
  if (uChat < 1.) {
    float gap = uv.x-edgeAt(uv.y,time);
    float mask = smoothstep(-.003,.003,gap+(tile-.5)*.012);
    float streak = pow(hash(vec2(floor(uv.y*353.),8.)),23.)*bell(gap+.18,.17);
    color += vec3(.108,.104,.121)*streak*(.5+.5*sin(4.*time+floor(uv.y*353.)));
    mask += (1.-mask)*(dots*.71+step(.79,tile)*.67*dust)*bell(gap+.022,.077);
    float block = step(.94,hash(floor(uv*vec2(18.,38.))+3.))*step(.5,hash(vec2(floor(uv.y*38.),6.)));
    vec3 ink = vec3(.009,.010,.014) + block*(.042+tile*.10);
    ink += dots*(.055+.24*seed)*vec3(.89,.98,1.14)*(1.-.56*uv.y);
    ink += vec3(.43,.154,.01)*bell(gap+.004,.004)*step(.55,tile);
    ink += vec3(.01,.17,.36)*bell(gap-.006,.004)*step(.43,seed);
    ink += light*(.029 + .57*pow(smoothstep(.21,.735,uv.y),1.85));
    color = mix(color,ink,clamp(mask,0.,1.)*(1.-uChat));
  }
  float floorY = mix(.642,.852,uChat);
  float columns = hash(vec2(floor(uv.x*71.),61.))-.5;
  float stairs = noise(vec2(floor(uv.x*37.)*.34,1.9))-.5;
  float fracture = (.042*columns+.065*stairs+.011*sin(uv.x*11.+time*.51))*(1.-.54*uChat);
  float height = uv.y-floorY;
  float gap = height-fracture - .018*floor(hash(floor(uv*vec2(36.,63.)))*2.9) + .015;
  float screen = 1.-smoothstep(.22,.48,length(fract(uv*vec2(188.,370.))-.5));
  float gate = smoothstep(-.003,.003,gap+.009*(tile-.5)+.034*(screen-.46));
  float fade = smoothstep(-.118,.054,height)*.35;
  vec3 bottom = mix(vec3(.009),vec3(.932,.932,.941),light);
  bottom += (dots*.052 + screen*tile*.225)*bell(gap,.024)*mix(1.,-.81,light);
  return mix(color,bottom,mix(fade,1.,gate));
}

void main() {
  vec2 uv = vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y) / uSize;
  float wave = (uv.y - .5) * .34 + (noise(uv * vec2(11, 22)) - .5) * .20
      + .04 * sin(uv.x * 13.0 + uv.y * 7.0);
  float transitioning = 4.0 * uLight * (1.0 - uLight);
  float light = clamp(uLight + wave * transitioning * uDirection, 0.0, 1.0);
  light = smoothstep(0.0, 1.0, light);
  uv.x = 1.-uv.x;
  vec3 color = erosion(uv, opticalField(uv, light), light);

  float scan = 1.0 - mod(floor(gl_FragCoord.y),2.) * .009;
  float grain = hash(floor(gl_FragCoord.xy) + vec2(floor(uTime * 21.0), 25.0)) - .5;
  color = color * scan + .019 * grain;
  color *= 1.0 - .037 * pow(abs(uv.x - .46) * 1.8, 2.0);

  float sweep = .13 + (1.0 - uPulse) * .89;
  float shock = bell(uv.y - sweep + .085 * sin(uv.x * 7.2), .031) * uPulse;
  float staticLine = bell(uv.y - sweep, .0015) * uPulse;
  color += vec3(.21, .39, .89) * (shock * .46 + staticLine * .66);
  outColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}
`;

function createSpectrum(canvas) {
  const gl = canvas.getContext("webgl2", {
    alpha: false, antialias: false, depth: false, stencil: false,
    powerPreference: "low-power",
  });
  if (!gl) return null;

  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const error = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(error);
    }
    return shader;
  }

  function setup() {
    const program = gl.createProgram();
    const vertex = compile(gl.VERTEX_SHADER, spectrumVertex);
    const fragment = compile(gl.FRAGMENT_SHADER, spectrumFragment);
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const error = gl.getProgramInfoLog(program);
      gl.deleteProgram(program);
      throw new Error(error);
    }
    gl.useProgram(program);
    const locations = {};
    for (const name of ["Size", "Pointer", "Time", "Chat", "Light", "Direction", "Pulse", "Knots", "Wipe"]) {
      locations[name] = gl.getUniformLocation(program, "u" + name);
    }
    return locations;
  }

  const knots = new Float32Array(54);
  let uniforms = setup();
  canvas.dataset.renderer = "webgl2";
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    canvas.hidden = true;
    uniforms = null;
    canvas.dataset.renderer = "fallback";
  });
  canvas.addEventListener("webglcontextrestored", () => {
    uniforms = setup();
    canvas.hidden = false;
    canvas.dataset.renderer = "webgl2";
    canvas.dispatchEvent(new Event("spectrumrestored"));
  });

  return function draw(state) {
    if (!uniforms) return;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uniforms.Size, canvas.width, canvas.height);
    gl.uniform2f(uniforms.Pointer, state.x, state.y);
    sampleTracks(chatTracks, state.time, knots);
    gl.uniform2fv(uniforms.Knots, knots);
    gl.uniform1f(uniforms.Wipe, state.wipe);
    gl.uniform1f(uniforms.Time, state.time);
    gl.uniform1f(uniforms.Chat, state.chat);
    gl.uniform1f(uniforms.Light, state.light);
    gl.uniform1f(uniforms.Direction, state.direction);
    gl.uniform1f(uniforms.Pulse, state.pulse);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}
