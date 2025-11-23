# ShaderOSC - GLSL Shaders with OSC Input

**Shadertoy-style shader programming meets real-time OSC control.**

## What is ShaderOSC?

ShaderOSC is a browser-based GLSL shader editor that accepts OSC input for real-time control. It combines:
- **Shadertoy's power** - Write raw GLSL shaders
- **OSC Machine's connectivity** - Real-time OSC/MIDI control
- **Live coding workflow** - Immediate visual feedback

**The best of both worlds**: Shader programming precision + live performance control!

## Quick Start

### 1. Start OSC Machine Bridge

```bash
cd hydra/bridge
npm start
```

### 2. Open ShaderOSC

```bash
open shaderosc/shaderosc.html
```

Or just double-click `shaderosc.html` in your file browser!

### 3. Send OSC from SuperCollider

```supercollider
~shader = NetAddr("127.0.0.1", 57121);

// Send values
~shader.sendMsg('/note', 60);
~shader.sendMsg('/lfo1', sin(Main.elapsedTime * 2));
~shader.sendMsg('/color', 1.0, 0.5, 0.8);
```

### 4. Write Your Shader

```glsl
precision mediump float;
uniform vec2 iResolution;
uniform float iTime;

// OSC inputs automatically become uniforms!
uniform float osc_note;      // /note
uniform float osc_lfo1;      // /lfo1
uniform vec3 osc_color;      // /color

void main() {
  vec2 uv = gl_FragCoord.xy / iResolution.xy;

  // Use OSC values in your shader
  float freq = osc_note / 60.0;
  vec3 col = osc_color * (0.5 + 0.5 * cos(iTime * freq + uv.xyx));

  gl_FragColor = vec4(col, 1.0);
}
```

## How It Works

### OSC Path → Uniform Mapping

OSC messages automatically map to GLSL uniforms:

| OSC Path | GLSL Uniform | Type |
|----------|--------------|------|
| `/note` | `uniform float osc_note;` | float |
| `/lfo1` | `uniform float osc_lfo1;` | float |
| `/color` (3 args) | `uniform vec3 osc_color;` | vec3 |
| `/position` (3 args) | `uniform vec3 osc_position;` | vec3 |
| `/matrix` (4 args) | `uniform vec4 osc_matrix;` | vec4 |

**Rule**: Replace `/` with `_` and prefix with `osc_`

### Standard Uniforms

Always available (Shadertoy-compatible):

```glsl
uniform vec2 iResolution;  // Canvas size
uniform float iTime;       // Time in seconds
```

## Example Shaders

### 1. Basic OSC Color

```glsl
precision mediump float;
uniform vec2 iResolution;
uniform vec3 osc_color;

void main() {
  vec2 uv = gl_FragCoord.xy / iResolution.xy;
  gl_FragColor = vec4(osc_color * uv.x, 1.0);
}
```

**SuperCollider:**
```supercollider
~shader.sendMsg('/color', 1.0, 0.5, 0.3);
```

### 2. Music-Reactive Oscillator

```glsl
precision mediump float;
uniform vec2 iResolution;
uniform float iTime;
uniform float osc_note;
uniform float osc_velocity;

void main() {
  vec2 uv = gl_FragCoord.xy / iResolution.xy;

  float freq = osc_note / 60.0;
  float amp = osc_velocity;

  vec3 col = vec3(0.5) + vec3(0.5) * cos(
    iTime * freq * 10.0 + uv.xyx * 20.0
  ) * amp;

  gl_FragColor = vec4(col, 1.0);
}
```

**SuperCollider:**
```supercollider
Pbind(
  \midinote, Pseq([60, 64, 67, 72], inf),
  \dur, 0.25,
  \callback, Pfunc({ |e|
    ~shader.sendMsg('/note', e[\midinote]);
    ~shader.sendMsg('/velocity', e[\amp]);
  })
).play;
```

### 3. Raymarching with OSC

```glsl
precision mediump float;
uniform vec2 iResolution;
uniform float iTime;
uniform float osc_morph;    // Shape morphing
uniform float osc_rotation; // Camera rotation

float sdSphere(vec3 p, float r) {
  return length(p) - r;
}

float sdBox(vec3 p, vec3 b) {
  vec3 q = abs(p) - b;
  return length(max(q, 0.0));
}

float map(vec3 p) {
  float sphere = sdSphere(p, 0.5);
  float box = sdBox(p, vec3(0.4));

  // Morph between shapes using OSC
  return mix(sphere, box, osc_morph);
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * iResolution.xy) / iResolution.y;

  // Camera rotation from OSC
  float angle = osc_rotation * 6.28318;
  vec3 ro = vec3(sin(angle), 0, cos(angle)) * 2.0;
  vec3 rd = normalize(vec3(uv, -1));

  // Raymarching
  float t = 0.0;
  for (int i = 0; i < 100; i++) {
    vec3 p = ro + rd * t;
    float d = map(p);
    if (d < 0.001) break;
    t += d;
  }

  vec3 col = vec3(1.0 - t * 0.2);
  gl_FragColor = vec4(col, 1.0);
}
```

**SuperCollider:**
```supercollider
// Animate morphing
~morphTask = Task({
  loop {
    var t = Main.elapsedTime;
    ~shader.sendMsg('/morph', sin(t * 0.5) * 0.5 + 0.5);
    ~shader.sendMsg('/rotation', t * 0.1);
    (1/30).wait;
  }
}).play;
```

## Comparison: ShaderOSC vs Others

| Feature | ShaderOSC | Hydra | Shadertoy |
|---------|-----------|-------|-----------|
| Language | GLSL | JavaScript DSL | GLSL |
| OSC Input | ✅ Built-in | ✅ Via library | ❌ No |
| Learning Curve | Steep | Gentle | Steep |
| Power | Full GPU | Abstracted | Full GPU |
| Live Coding | ✅ Yes | ✅ Yes | ❌ Not designed for it |
| Best For | Technical + Live | Quick + Live | Technical + Static |

**When to use ShaderOSC:**
- You know GLSL or want to learn it
- Need precise shader control
- Want live OSC/MIDI input
- Raymarching, distance fields, complex math
- Maximum performance/quality

**When to use Hydra instead:**
- Beginner to visuals
- Want quick results
- Prefer modular/functional approach
- Don't need full shader control

## Tips & Tricks

### 1. Normalizing MIDI Values

```glsl
// MIDI note (0-127) to frequency multiplier
float freq = osc_note / 60.0;

// MIDI velocity (0-127) to 0-1
float amp = osc_velocity / 127.0;

// Map to custom range
float value = mix(minVal, maxVal, osc_input);
```

### 2. Smooth OSC Values

```glsl
// In your shader, create smoothed version
float smoothNote = osc_note; // Will be smoothed by bridge

// Or smooth manually
float smoothed = mix(previousValue, osc_note, 0.1);
```

### 3. Multiple Outputs

Use different channels for different visuals:

```glsl
// Output different variations
if (gl_FragCoord.x < iResolution.x * 0.5) {
  // Left half - one interpretation
  gl_FragColor = vec4(col1, 1.0);
} else {
  // Right half - another interpretation
  gl_FragColor = vec4(col2, 1.0);
}
```

### 4. Debug OSC Values

```glsl
// Visualize OSC value as color
vec3 debugColor = vec3(osc_note / 127.0, osc_velocity / 127.0, 0.0);
gl_FragColor = vec4(debugColor, 1.0);
```

## Advanced Techniques

### Audio-Reactive Fractals

```glsl
// Mandelbrot with audio-reactive zoom
uniform float osc_zoom;
uniform vec2 osc_center;

void main() {
  vec2 uv = gl_FragCoord.xy / iResolution.xy;
  vec2 c = (uv - 0.5) * 4.0 / osc_zoom + osc_center;

  vec2 z = vec2(0.0);
  float iter = 0.0;

  for (int i = 0; i < 100; i++) {
    z = vec2(z.x*z.x - z.y*z.y, 2.0*z.x*z.y) + c;
    if (length(z) > 2.0) break;
    iter += 1.0;
  }

  vec3 col = vec3(iter / 100.0);
  gl_FragColor = vec4(col, 1.0);
}
```

### Multi-Channel Patterns

```glsl
// Different patterns for bass/melody/drums
uniform float osc_bass;
uniform float osc_melody;
uniform float osc_drums;

void main() {
  vec2 uv = gl_FragCoord.xy / iResolution.xy;

  // Layer different patterns
  float pattern1 = sin(uv.x * 20.0 * osc_bass);
  float pattern2 = sin(uv.y * 30.0 * osc_melody);
  float pattern3 = osc_drums; // Flash on hits

  vec3 col = vec3(pattern1, pattern2, pattern3);
  gl_FragColor = vec4(col, 1.0);
}
```

## Workflow Examples

### Live Performance

```
SuperCollider (Audio) → OSC → Bridge → ShaderOSC (Fullscreen)
                                     → Projector/Screen
```

1. Write shader beforehand
2. Map OSC inputs to parameters
3. Test with SC patterns
4. Go fullscreen (F11)
5. Perform!

### Shader Development

```
1. Write shader in ShaderOSC
2. Test with manual OSC values
3. Refine based on visual output
4. Save shader code
5. Share or perform
```

### Multi-Screen Setup

```
SC → Bridge → [ShaderOSC Instance 1] → Screen 1
           → [ShaderOSC Instance 2] → Screen 2
           → [Hydra Instance]       → Screen 3
```

Each can have different shaders interpreting same OSC!

## Troubleshooting

### Shader Won't Compile

**Check:**
- Syntax errors (missing semicolons, etc.)
- Uniform declarations match OSC paths
- Precision qualifiers (`precision mediump float;`)
- GLSL ES 1.0 compatibility (no GLSL 3.0 features)

### No OSC Values

**Check:**
- Bridge is running (`npm start` in `hydra/bridge`)
- Connection status (bottom of sidebar)
- OSC messages being sent (check bridge console)
- Path names match (case-sensitive, `/` → `_`)

### Poor Performance

**Solutions:**
- Reduce raymarching iterations
- Simplify distance functions
- Use lower resolution (resize window)
- Optimize shader (less branching, simpler math)

## Keyboard Shortcuts

- **Ctrl/Cmd + Enter**: Compile shader
- **Ctrl/Cmd + R**: Reset to default
- **F11**: Fullscreen

## Saving & Loading

**Save shader:**
```javascript
// Copy shader code from editor
// Paste into .glsl file
```

**Load shader:**
```javascript
// Copy from .glsl file
// Paste into editor
// Click "Compile & Run"
```

## Resources

### Learning GLSL
- [The Book of Shaders](https://thebookofshaders.com/)
- [Shadertoy](https://www.shadertoy.com/) (for inspiration)
- [WebGL Fundamentals](https://webglfundamentals.org/)

### Shader Techniques
- [Raymarching Tutorial](https://iquilezles.org/articles/distfunctions/)
- [Distance Functions](https://iquilezles.org/articles/distfunctions/)
- [Noise Functions](https://thebookofshaders.com/11/)

### OSC Machine
- [Main README](../README.md)
- [Hydra Integration](../hydra/README.md)
- [SuperCollider Examples](../supercollider/README.md)

## Future Features

Planned additions:
- [ ] Multiple shader passes
- [ ] Texture inputs
- [ ] Webcam/video input
- [ ] Save/load presets
- [ ] Shader gallery/sharing
- [ ] MIDI learn for uniforms
- [ ] Export to video

## Credits

**Inspired by:**
- [Shadertoy](https://www.shadertoy.com/) by Íñigo Quílez
- [Hydra](https://hydra.ojack.xyz/) by Olivia Jack
- [The Book of Shaders](https://thebookofshaders.com/) by Patricio Gonzalez Vivo

**Built for OSC Machine** - bridging GLSL shader programming with live audiovisual performance.

---

**Write shaders. Send OSC. Make art.** 🎨✨🔺

