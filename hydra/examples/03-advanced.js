/**
 * OSC Machine - Advanced Hydra Techniques
 *
 * Advanced patterns and techniques for OSC-controlled Hydra visuals
 */

osc = new OSCMachine()
osc.connect()

// === Example 1: Multi-layer composition ===

// Background layer - slow movement
gradient(0)
  .rotate(() => osc.smooth('/lfo1', 0, 0.95) * 0.5)
  .color(0.2, 0.1, 0.4)
  .out(o0)

// Mid layer - geometric shapes
shape(() => Math.floor(osc.get('/note', 0, 60) / 12))
  .repeat(3, 3)
  .rotate(() => osc.get('/rotation') * 6.28)
  .scale(() => 0.5 + osc.get('/velocity', 0, 64) / 127)
  .color(
    () => osc.norm('/note', 0, 60, 84),
    0.5,
    1
  )
  .out(o1)

// Foreground - oscillators
osc4(
    () => osc.get('/note', 0, 60),
    0.1,
    () => osc.get('/lfo2')
  )
  .color(1, 0.8, 0.2)
  .out(o2)

// Composite all layers
src(o0)
  .blend(src(o1), () => osc.get('/blend1', 0, 0.5))
  .blend(src(o2), () => osc.get('/blend2', 0, 0.3))
  .out()

// === Example 2: Feedback loop with OSC control ===

src(o0)
  .scale(() => 1.01 + osc.get('/feedback/scale', 0, 0) * 0.05)
  .rotate(() => osc.get('/feedback/rotation', 0, 0) * 0.1)
  .modulateHue(src(o0), () => osc.get('/feedback/hue', 0, 0))
  .blend(
    osc4(40, 0.1)
      .color(
        () => osc.get('/color/r', 0, 1),
        () => osc.get('/color/g', 0, 0.5),
        () => osc.get('/color/b', 0, 0.8)
      ),
    () => osc.get('/feedback/blend', 0, 0.05)
  )
  .out(o0)

// === Example 3: Conditional visuals based on OSC ===

// Different visuals based on velocity
function visualForVelocity(vel) {
  if (vel < 40) {
    // Quiet - subtle
    osc4(60, 0.01).color(0.2, 0.2, 0.4).out()
  } else if (vel < 80) {
    // Medium - moderate
    shape(4).repeat(2, 2).color(0.5, 0.4, 0.6).out()
  } else {
    // Loud - intense!
    noise(5).color(1, 0.8, 0.2).out()
  }
}

osc.on('/velocity', (args) => {
  visualForVelocity(args[0])
})

// === Example 4: OSC-controlled video effects ===

// Apply different effects based on OSC messages
src(o0)
  // Pixelate based on OSC
  .pixelate(
    () => Math.floor(osc.map('/pixelate', 0, 0, 1, 10, 200)),
    () => Math.floor(osc.map('/pixelate', 0, 0, 1, 10, 200))
  )
  // Kaleidoscope
  .kaleid(() => Math.floor(osc.get('/kaleid', 0, 0) * 8))
  // Posterize
  .posterize(
    () => osc.get('/posterize/r', 0, 3),
    () => osc.get('/posterize/g', 0, 3),
    () => osc.get('/posterize/b', 0, 3)
  )
  // Invert conditionally
  .invert(() => osc.get('/invert', 0, 0))
  .out()

// === Example 5: Generative pattern sequencer ===

// Store pattern states
let patterns = [
  () => osc4(40, 0.1).color(1, 0, 0),
  () => shape(3).repeat(3, 3).color(0, 1, 0),
  () => voronoi(5, 0.3).color(0, 0, 1),
  () => noise(3).color(1, 1, 0),
  () => gradient(0).color(0, 1, 1)
]

let currentPattern = 0

// Listen for pattern changes
osc.on('/pattern', (args) => {
  currentPattern = Math.floor(args[0]) % patterns.length
  console.log('Switching to pattern', currentPattern)
})

// Update pattern every frame
update = () => {
  patterns[currentPattern]().out()
}

// === Example 6: Modulation matrix ===

// Create complex modulation chains controlled by OSC

// Source A
osc4(
    () => osc.get('/sourceA/freq', 0, 60),
    () => osc.get('/sourceA/sync', 0, 0.1),
    () => osc.get('/sourceA/offset', 0, 0)
  )
  .out(o0)

// Source B
shape(
    () => Math.floor(osc.get('/sourceB/sides', 0, 4)),
    () => osc.get('/sourceB/radius', 0, 0.3),
    () => osc.get('/sourceB/smoothing', 0, 0.01)
  )
  .out(o1)

// Modulation
src(o0)
  .modulateRotate(
    src(o1),
    () => osc.get('/mod/rotate', 0, 0)
  )
  .modulateScale(
    osc4(8, 0.1),
    () => osc.get('/mod/scale', 0, 0)
  )
  .modulatePixelate(
    noise(3),
    () => osc.get('/mod/pixelate', 0, 10),
    () => osc.get('/mod/pixelate', 0, 10)
  )
  .modulateHue(
    src(o1),
    () => osc.get('/mod/hue', 0, 0)
  )
  .out()

// === Example 7: Beat-synchronized effects ===

// Track beats and bars
let beat = 0
let bar = 0
let beatFlash = 0
let barFlash = 0

osc.on('/beat', (args) => {
  beat = args[0]
  beatFlash = 1.0

  if (beat % 4 === 0) {
    bar++
    barFlash = 1.0
  }
})

// Decay flashes
setInterval(() => {
  beatFlash *= 0.8
  barFlash *= 0.85
}, 30)

// Use in visuals
osc4(60, 0.1)
  .rotate(() => beat * 0.785) // Rotate on beats (45° per beat)
  .scale(() => 1 + beatFlash * 0.2)
  .color(
    () => 0.5 + beatFlash * 0.5,
    () => 0.5 + barFlash * 0.5,
    0.8
  )
  .blend(
    solid(1, 1, 1),
    () => barFlash * 0.3  // Flash white on bar
  )
  .out()

// === Example 8: Camera control ===

// Use OSC to control Hydra's "camera"
src(o0)
  .scrollX(() => osc.smooth('/camera/x', 0, 0.9))
  .scrollY(() => osc.smooth('/camera/y', 0, 0.9))
  .scale(() => 1 + osc.smooth('/camera/zoom', 0, 0.9))
  .out(o0)

// Initial content
noise(3).out(o0)

// === Example 9: Dynamic blend between multiple sources ===

// Create 4 different visuals
osc4(60, 0.1).color(1, 0, 0).out(o0)
shape(4).color(0, 1, 0).out(o1)
voronoi(5, 0.3).color(0, 0, 1).out(o2)
noise(3).color(1, 1, 0).out(o3)

// Crossfade between them using OSC
src(o0)
  .blend(src(o1), () => osc.get('/blend/0-1', 0, 0))
  .blend(src(o2), () => osc.get('/blend/2', 0, 0))
  .blend(src(o3), () => osc.get('/blend/3', 0, 0))
  .out()

// === Example 10: Performance mode switcher ===

// Define performance "scenes"
let scenes = {
  intro: () => {
    gradient(0)
      .rotate(() => osc.smooth('/lfo1', 0, 0.95))
      .color(0.2, 0.2, 0.4)
      .out()
  },

  verse: () => {
    osc4(() => osc.get('/note', 0, 60), 0.1)
      .color(
        () => osc.norm('/note', 0, 60, 84),
        0.5,
        0.8
      )
      .out()
  },

  chorus: () => {
    shape(4)
      .repeat(4, 4)
      .rotate(() => osc.get('/rotation') * 6.28)
      .color(1, 0.8, 0.2)
      .out()
  },

  breakdown: () => {
    noise(5)
      .modulateScale(osc4(8, 0), () => osc.get('/modulation', 0, 0.5))
      .color(0.8, 0.2, 1)
      .out()
  },

  outro: () => {
    solid(0, 0, 0)
      .blend(
        src(o0),
        () => 0.95  // Fade to black
      )
      .out()
  }
}

let currentScene = 'intro'

osc.on('/scene', (args) => {
  const sceneName = ['intro', 'verse', 'chorus', 'breakdown', 'outro'][Math.floor(args[0])]
  if (scenes[sceneName]) {
    currentScene = sceneName
    console.log('Scene:', sceneName)
    scenes[sceneName]()
  }
})

// === Utility: Debug view ===

// Show all current OSC values on screen (requires text support)
function debugView() {
  console.log('=== OSC Values ===')
  osc.paths().forEach(path => {
    console.log(path, osc.getAll(path))
  })
}

// Call every 2 seconds
setInterval(debugView, 2000)
