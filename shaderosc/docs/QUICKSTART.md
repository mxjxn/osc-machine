# ShaderOSC Quick Start

Get up and running with GLSL shaders + OSC in 5 minutes!

## Step 1: Start the OSC Bridge

```bash
cd hydra/bridge
npm install  # First time only
npm start
```

You should see:
```
✓ OSC listening on port 57121
✓ WebSocket listening on port 8080
```

## Step 2: Open ShaderOSC

```bash
open shaderosc/shaderosc.html
```

Or just double-click the file!

You should see:
- Shader editor on the left
- Canvas on the right
- "OSC Bridge: Connected ✓" at bottom

## Step 3: Try an Example

In ShaderOSC:
1. Select "OSC Simple" from the Examples dropdown
2. Click "▶ Compile & Run"
3. You should see a colorful pattern

## Step 4: Send OSC

Open SuperCollider and run:

```supercollider
// Connect to OSC bridge
~shader = NetAddr("127.0.0.1", 57121);

// Send a note value
~shader.sendMsg('/note', 72);  // Higher note = faster animation
```

Watch the visual change in real-time!

## Step 5: Make It Musical

```supercollider
(
// Boot server
s.boot;
)

(
// Play pattern and send OSC
Pbind(
    \midinote, Pseq([60, 64, 67, 72], inf),
    \dur, 0.25,
    \callback, Pfunc({ |event|
        ~shader.sendMsg('/note', event[\midinote]);
    })
).play;
)
```

Now your visuals react to music! 🎵🎨

## Understanding the Shader

The "OSC Simple" example shader:

```glsl
precision mediump float;
uniform vec2 iResolution;
uniform float iTime;

// This uniform receives OSC from /note
uniform float osc_note;

void main() {
  vec2 uv = gl_FragCoord.xy / iResolution.xy;

  // Use the OSC value
  float freq = osc_note / 60.0;

  vec3 col = 0.5 + 0.5 * cos(iTime * freq + uv.xyx + vec3(0, 2, 4));
  gl_FragColor = vec4(col, 1.0);
}
```

**Key points:**
- `uniform float osc_note;` - Receives OSC from `/note`
- OSC path `/note` → uniform name `osc_note`
- Replace `/` with `_` in path name

## Try More Examples

### Example: Color Control

1. Select "OSC Color" from examples
2. In SuperCollider:

```supercollider
~shader.sendMsg('/color', 1.0, 0.5, 0.3);  // RGB values
```

### Example: Multiple Inputs

```supercollider
// Send multiple values
~shader.sendMsg('/lfo1', sin(Main.elapsedTime * 2));
~shader.sendMsg('/lfo2', cos(Main.elapsedTime * 3));
```

Then use in shader:
```glsl
uniform float osc_lfo1;
uniform float osc_lfo2;
```

## Common Patterns

### Pattern 1: MIDI-Reactive

```supercollider
Pbind(
    \midinote, Pwhite(60, 84),
    \dur, 0.25,
    \amp, Pwhite(0.5, 1.0),
    \callback, Pfunc({ |e|
        ~shader.sendMsg('/note', e[\midinote]);
        ~shader.sendMsg('/velocity', e[\amp] * 127);
    })
).play;
```

### Pattern 2: Continuous LFOs

```supercollider
(
~lfoTask = Task({
    loop {
        var t = Main.elapsedTime;
        ~shader.sendMsg('/lfo1', sin(t * 2) * 0.5 + 0.5);
        ~shader.sendMsg('/lfo2', cos(t * 3) * 0.5 + 0.5);
        (1/30).wait;  // 30 FPS
    }
}).play;
)

// Stop with:
~lfoTask.stop;
```

### Pattern 3: Mouse Control

In the browser console:

```javascript
canvas.addEventListener('mousemove', (e) => {
  const x = e.clientX / window.innerWidth;
  const y = e.clientY / window.innerHeight;

  // Send via bridge (if connected)
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({
      type: 'osc',
      path: '/mouse',
      args: [x, y]
    }));
  }
});
```

## Workflow Tips

1. **Write shader first** - Get the visual right
2. **Test with static values** - Use numbers in shader
3. **Replace with OSC** - Change numbers to uniforms
4. **Map in SC** - Connect your music

## Troubleshooting

### Bridge won't start
```bash
# Make sure you're in the right directory
cd osc-machine/hydra/bridge
npm install
npm start
```

### Can't connect to bridge
- Check bridge is running
- Check "OSC Bridge: Connected" status
- Try refreshing the page

### Shader errors
- Check the error message (red box at bottom)
- Missing semicolons?
- Typos in uniform names?
- GLSL syntax (not JavaScript!)

### No visual changes
- Check OSC values panel (sidebar)
- Are messages being received?
- Uniform names match OSC paths?
  - `/note` → `osc_note` ✓
  - `/note` → `oscNote` ✗

## Next Steps

1. **Try all examples** - See what's possible
2. **Modify shaders** - Change colors, patterns
3. **Learn GLSL** - [The Book of Shaders](https://thebookofshaders.com/)
4. **Create something!** - Music video, live performance, installation

## Resources

- [ShaderOSC README](../README.md) - Full documentation
- [The Book of Shaders](https://thebookofshaders.com/) - Learn GLSL
- [Shadertoy](https://www.shadertoy.com/) - Inspiration
- [OSC Machine Docs](../../README.md) - Main project

## Example: Complete Setup

```supercollider
// SuperCollider
(
~shader = NetAddr("127.0.0.1", 57121);

SynthDef(\vis, { |freq = 440, amp = 0.5|
    var sig, env;
    env = EnvGen.kr(Envelope.perc(0.01, 0.3), doneAction: 2);
    sig = SinOsc.ar(freq) * env * amp;
    Out.ar(0, sig!2);
}).add;

s.sync;

Pbind(
    \instrument, \vis,
    \midinote, Pseq([60, 64, 67, 72, 67, 64], inf),
    \dur, 0.25,
    \amp, Pwhite(0.5, 1.0),
    \callback, Pfunc({ |e|
        ~shader.sendMsg('/note', e[\midinote]);
        ~shader.sendMsg('/velocity', e[\amp] * 127);
        ~shader.sendMsg('/color',
            e[\midinote] / 84,
            1 - (e[\midinote] / 84),
            e[\amp]
        );
    })
).play;
)
```

```glsl
// ShaderOSC
precision mediump float;
uniform vec2 iResolution;
uniform float iTime;
uniform float osc_note;
uniform float osc_velocity;
uniform vec3 osc_color;

void main() {
    vec2 uv = gl_FragCoord.xy / iResolution.xy;

    float freq = osc_note / 60.0;
    float amp = osc_velocity / 127.0;

    vec3 col = osc_color;
    col *= 0.5 + 0.5 * cos(iTime * freq * 5.0 + uv.xyx * 10.0);
    col *= amp;

    gl_FragColor = vec4(col, 1.0);
}
```

**Result**: Music-reactive visuals in <5 minutes! 🎵✨

Happy shader coding! 🎨
