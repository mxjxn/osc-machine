/**
 * OSC Machine - Music Reactive Visuals
 *
 * This example creates visuals that react to musical parameters
 * like note pitch, velocity, and effects
 *
 * Best used with the SuperCollider live coding example
 */

osc = new OSCMachine()
osc.connect()

// === Example 1: Note-triggered kaleidoscope ===

shape(4, () => osc.get('/note', 0, 60) / 12, 0.1)
  .repeat(
    () => Math.floor(osc.get('/note', 0, 60) / 12),  // More repeats for higher notes
    () => Math.floor(osc.get('/note', 0, 60) / 12)
  )
  .rotate(() => osc.get('/velocity', 0, 64) / 127 * 6.28)
  .color(
    () => osc.norm('/note', 0, 60, 84),      // Red based on pitch
    () => 1 - osc.norm('/note', 0, 60, 84),  // Green inverse
    () => osc.norm('/velocity', 0, 0, 127)   // Blue based on velocity
  )
  .out()

// === Example 2: Bass & Melody split screen ===

// Left side: Bass (low frequencies)
src(o0)
  .scale(() => 1 + osc.get('/bass/amp', 0, 0) * 0.5)  // Pulse with bass
  .color(0.2, 0.5, 1)
  .out(o0)

gradient(0)
  .modulateScale(osc4(8, 0), () => osc.get('/bass/note', 0, 36) / 36)
  .out(o0)

// Right side: Melody (high frequencies)
osc4(() => osc.get('/melody/note', 0, 60), 0.1, 0)
  .color(
    () => osc.get('/melody/note', 0, 60) / 84,
    0.5,
    1
  )
  .out(o1)

// Combine
src(o0).blend(src(o1), 0.5).out()

// === Example 3: Frequency spectrum visualization ===

// Create bars that respond to different frequency bands
// Assuming OSC sends /spectrum/0 through /spectrum/7

shape(4)
  .repeat(8, 1)
  .scale(() => 1 + osc.get('/spectrum/0', 0, 0))  // Each bar different frequency
  .color(
    () => osc.get('/spectrum/0', 0, 0),
    () => osc.get('/spectrum/3', 0, 0),
    () => osc.get('/spectrum/7', 0, 0)
  )
  .out()

// === Example 4: Drum-triggered effects ===

// Use .on() to trigger effects on specific events
let flashIntensity = 0

osc.on('/kick', () => {
  flashIntensity = 1.0  // Flash on kick
})

osc.on('/snare', () => {
  // Could trigger other effects
})

// Decay the flash over time
setInterval(() => {
  flashIntensity *= 0.9
}, 50)

osc4(40, 0.1, 1)
  .rotate(() => osc.get('/rotation') * 6.28)
  .color(
    () => 0.5 + flashIntensity * 0.5,  // Flash white on kick
    () => 0.3 + flashIntensity * 0.3,
    () => 0.8 + flashIntensity * 0.2
  )
  .modulate(
    noise(3),
    () => flashIntensity * 0.5  // Noise modulation on kick
  )
  .out()

// === Example 5: Smooth LFO-driven animation ===

// Use smooth() for less jittery visuals
osc4(60, 0.1)
  .rotate(() => osc.smooth('/lfo1', 0, 0.95) * 6.28)
  .modulateRotate(
    osc4(20, 0),
    () => osc.smooth('/lfo2', 0, 0.9)
  )
  .color(
    () => osc.smooth('/color/r', 0, 0.8),
    () => osc.smooth('/color/g', 0, 0.8),
    () => osc.smooth('/color/b', 0, 0.8)
  )
  .out()

// === Example 6: Pattern changes based on section ===

// Use OSC to switch between different visual patterns
// Send /section with values 0-3 to switch

function pattern0() {
  osc4(60, 0.1).color(1, 0, 0).out()
}

function pattern1() {
  shape(4).repeat(3, 3).color(0, 1, 0).out()
}

function pattern2() {
  gradient(0).color(0, 0, 1).out()
}

function pattern3() {
  noise(3).color(1, 1, 0).out()
}

// Check which pattern to run
osc.on('/section', (args) => {
  const section = args[0]
  console.log('Switching to section', section)

  switch(Math.floor(section)) {
    case 0: pattern0(); break
    case 1: pattern1(); break
    case 2: pattern2(); break
    case 3: pattern3(); break
  }
})
