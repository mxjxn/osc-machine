/*
	SuperCollider Live Coding with Hydra

	This example demonstrates sending OSC to Hydra for real-time visuals

	Setup:
	1. Start the OSC bridge: cd hydra/bridge && npm start
	2. Open Hydra and load osc-machine.js library
	3. Paste one of the Hydra examples
	4. Run this SuperCollider code
	5. Live code and watch the visuals react!

	Note: This sends to port 57121 (bridge server)
	      NOT 57120 (SuperCollider's default)
*/

(
// Create NetAddr for Hydra bridge
~hydra = NetAddr("127.0.0.1", 57121);

"✓ Hydra OSC ready on port 57121".postln;
)

// ============================================================================
// Example 1: Simple LFOs
// ============================================================================

(
// Send continuous LFO values
~lfoTask = Task({
	loop {
		var t = Main.elapsedTime;

		// Send various LFOs
		~hydra.sendMsg('/lfo1', sin(t * 2));
		~hydra.sendMsg('/lfo2', cos(t * 3));
		~hydra.sendMsg('/lfo3', sin(t * 0.5));

		// Send color values
		~hydra.sendMsg('/color/r', sin(t) * 0.5 + 0.5);
		~hydra.sendMsg('/color/g', cos(t * 1.5) * 0.5 + 0.5);
		~hydra.sendMsg('/color/b', sin(t * 0.8) * 0.5 + 0.5);

		// Send rotation and scale
		~hydra.sendMsg('/rotation', sin(t * 0.3));
		~hydra.sendMsg('/scale', cos(t * 0.7) * 0.3 + 1);

		(1/30).wait; // 30 FPS
	};
}).play;
)

// Stop LFOs
~lfoTask.stop;

// ============================================================================
// Example 2: Musical patterns
// ============================================================================

(
// Boot server if needed
s.waitForBoot {

	// Simple synth
	SynthDef(\vis, {
		arg freq = 440, amp = 0.5, pan = 0;
		var sig, env;
		env = EnvGen.kr(Envelope.perc(0.01, 0.3), doneAction: 2);
		sig = SinOsc.ar([freq, freq * 1.01]) * env * amp;
		Out.ar(0, Pan2.ar(sig.sum, pan));
	}).add;

	s.sync;

	// Pattern with OSC
	Pbind(
		\instrument, \vis,
		\midinote, Pseq([60, 64, 67, 72], inf),
		\dur, 0.25,
		\amp, Pwhite(0.3, 0.8),
		\callback, Pfunc({ |event|
			var note = event[\midinote];
			var vel = event[\amp] * 127;

			// Send note and velocity
			~hydra.sendMsg('/note', note);
			~hydra.sendMsg('/velocity', vel);

			// Send normalized values
			~hydra.sendMsg('/pitch/norm', (note - 60) / 24); // 0-1 range

			// Send color based on pitch
			~hydra.sendMsg('/color/r', (note - 60) / 24);
			~hydra.sendMsg('/color/g', 1 - ((note - 60) / 24));
			~hydra.sendMsg('/color/b', vel / 127);
		})
	).play;
}
)

// ============================================================================
// Example 3: Multiple instruments (bass + melody)
// ============================================================================

(
s.waitForBoot {

	// Bass synth
	SynthDef(\bass, {
		arg freq = 100, amp = 0.5;
		var sig, env;
		env = EnvGen.kr(Envelope.perc(0.01, 0.5), doneAction: 2);
		sig = LFTri.ar(freq) + LFSaw.ar(freq * 0.5);
		sig = LPF.ar(sig, freq * 2 + 200);
		Out.ar(0, (sig * env * amp).dup);
	}).add;

	s.sync;

	// Bass pattern
	Pbind(
		\instrument, \bass,
		\midinote, Pseq([36, 36, 43, 41], inf),
		\dur, 1,
		\amp, 0.7,
		\callback, Pfunc({ |e|
			~hydra.sendMsg('/bass/note', e[\midinote]);
			~hydra.sendMsg('/bass/amp', e[\amp]);
		})
	).play;

	// Melody pattern
	Pbind(
		\instrument, \vis,
		\midinote, Pseq([60, 64, 67, 72, 71, 67, 64, 60], inf),
		\dur, Pseq([0.25, 0.25, 0.5], inf),
		\amp, Pwhite(0.4, 0.7),
		\callback, Pfunc({ |e|
			~hydra.sendMsg('/melody/note', e[\midinote]);
			~hydra.sendMsg('/melody/amp', e[\amp]);
		})
	).play;
}
)

// ============================================================================
// Example 4: Drum triggers
// ============================================================================

(
s.waitForBoot {

	SynthDef(\kick, {
		var sig, env;
		env = EnvGen.kr(Envelope.perc(0.001, 0.3), doneAction: 2);
		sig = SinOsc.ar(60 + (env * 40)) * env;
		Out.ar(0, sig.dup * 0.8);
	}).add;

	SynthDef(\snare, {
		var sig, env;
		env = EnvGen.kr(Envelope.perc(0.001, 0.15), doneAction: 2);
		sig = WhiteNoise.ar() * env;
		Out.ar(0, sig.dup * 0.6);
	}).add;

	s.sync;

	// Kick pattern
	Pbind(
		\instrument, \kick,
		\dur, 1,
		\callback, Pfunc({
			~hydra.sendMsg('/kick', 1);  // Trigger
		})
	).play;

	// Snare pattern
	Pbind(
		\instrument, \snare,
		\dur, Pseq([0.5, 0.5, 0.5, 0.5], inf),
		\callback, Pfunc({
			~hydra.sendMsg('/snare', 1);  // Trigger
		})
	).play;
}
)

// ============================================================================
// Example 5: Live coding with effects
// ============================================================================

(
// Send filter cutoff and resonance
~effectTask = Task({
	loop {
		var t = Main.elapsedTime;

		// Modulating filter parameters
		~hydra.sendMsg('/filter/cutoff', sin(t * 0.5) * 0.5 + 0.5);
		~hydra.sendMsg('/filter/resonance', cos(t * 0.3) * 0.5 + 0.5);

		// Modulation amount
		~hydra.sendMsg('/modulation', sin(t * 0.2).abs);

		(1/60).wait; // 60 FPS for smooth visuals
	};
}).play;
)

~effectTask.stop;

// ============================================================================
// Example 6: Section changes
// ============================================================================

(
// Manually trigger different visual sections
~section = 0;

~nextSection = {
	~section = (~section + 1) % 4;
	~hydra.sendMsg('/section', ~section);
	("Section: " ++ ~section).postln;
};

~prevSection = {
	~section = (~section - 1) % 4;
	~hydra.sendMsg('/section', ~section);
	("Section: " ++ ~section).postln;
};
)

// Call these to change sections:
~nextSection.value;
~prevSection.value;

// Or automate section changes:
(
~sectionTask = Task({
	loop {
		~nextSection.value;
		8.wait; // Change every 8 beats
	};
}).play;
)

~sectionTask.stop;

// ============================================================================
// Example 7: Spectrum / Frequency analysis
// ============================================================================

(
s.waitForBoot {

	// Analysis synth (silent, just analyzes)
	~analysisBus = Bus.audio(s, 2);

	~analysisGroup = Group.new;

	// FFT analysis
	SynthDef(\analyzer, {
		var in, chain, amplitudes;

		in = SoundIn.ar([0, 1]);

		// Send to analysis bus
		Out.ar(~analysisBus, in);

		// FFT
		chain = FFT(LocalBuf(2048), Mix.ar(in));

		// Get amplitude in 8 frequency bands
		8.do { |i|
			var freq = 50 * (2 ** i); // Exponential frequency bands
			var amp = Amplitude.kr(
				BPF.ar(in.sum, freq, 0.5)
			);

			SendReply.kr(
				Impulse.kr(30), // 30 Hz update rate
				'/spectrum/' ++ i,
				amp
			);
		};
	}).play(~analysisGroup);

	// Receive and forward to Hydra
	8.do { |i|
		OSCdef(('/spectrum/' ++ i).asSymbol, { |msg|
			~hydra.sendMsg('/spectrum/' ++ i, msg[3]);
		}, '/spectrum/' ++ i);
	};
}
)

// ============================================================================
// Cleanup
// ============================================================================

(
// Stop everything
~lfoTask.stop;
~effectTask.stop;
~sectionTask.stop;
~analysisGroup.free;
)
