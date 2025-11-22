/*
	Simple Composition Example with OSCRecorder

	This example creates a musical pattern and records all OSC messages
	for later import into Blender.

	Messages recorded:
		/note - [pitch, velocity, duration]
		/position - [x, y, z] - spatial position based on pitch
		/color - [r, g, b] - color based on velocity
		/effect - [amount] - effect parameter

	To use:
	1. Make sure OSCRecorder.sc is in your SuperCollider class path
	2. Recompile class library (Ctrl+Shift+L or Cmd+Shift+L)
	3. Boot the server
	4. Run this script
*/

(
// Boot server if not already running
s.waitForBoot {
	var recorder, pattern, outputPath;

	// Create recorder (sends to localhost:57120 by default)
	recorder = OSCRecorder.new;

	// Define output path
	outputPath = "~/osc_score.json".standardizePath;

	// Create a synth for playing notes
	SynthDef(\simpleSynth, {
		arg freq = 440, amp = 0.5, gate = 1, pan = 0;
		var sig, env;
		env = EnvGen.kr(Envelope.asr(0.01, 1, 0.1), gate, doneAction: 2);
		sig = SinOsc.ar([freq, freq * 1.01], 0, amp) * env;
		Out.ar(0, Pan2.ar(sig.sum, pan));
	}).add;

	s.sync;

	// Start recording
	recorder.start;

	// Create a musical pattern
	pattern = Pbind(
		\instrument, \simpleSynth,
		\dur, Pseq([0.25, 0.25, 0.5, 0.25, 0.75], inf),
		\midinote, Pseq([
			60, 64, 67, 72, 67, 64,
			62, 65, 69, 74, 69, 65,
			60, 63, 67, 70, 75, 70, 67, 63,
		], 2),
		\amp, Pwhite(0.3, 0.8),
		\pan, Pwhite(-0.5, 0.5),
		\callback, Pfunc({ |event|
			var note = event[\midinote];
			var vel = event[\amp] * 127;
			var dur = event[\dur];

			// Record note event
			recorder.send('/note', [note, vel, dur]);

			// Record position (map pitch to 3D space)
			recorder.send('/position', [
				(note - 60) / 12 * 2 - 1,  // x: -1 to 1 based on pitch
				sin(note / 5) * 2,          // y: oscillating
				cos(note / 3) * 2           // z: oscillating
			]);

			// Record color (map velocity to RGB)
			recorder.send('/color', [
				vel / 127,                  // r: velocity
				(127 - vel) / 127,          // g: inverse velocity
				sin(note / 10) * 0.5 + 0.5  // b: pitch-based
			]);

			// Record effect amount (varies with time)
			recorder.send('/effect', [
				sin(Main.elapsedTime * 2) * 0.5 + 0.5
			]);
		})
	);

	// Play the pattern for 12 seconds
	pattern.play;

	// Schedule stop and save
	SystemClock.sched(12, {
		recorder.stop;
		recorder.save(outputPath);
		recorder.printMessages;
		"Done! Import" + outputPath + "into Blender.";
	});
}
)

/*
	Example 2: More Complex Pattern with Multiple Instruments

	This creates a richer composition with bass, melody, and percussion.
*/

(
s.waitForBoot {
	var recorder, outputPath;

	recorder = OSCRecorder.new;
	outputPath = "~/osc_score_complex.json".standardizePath;

	// Bass synth
	SynthDef(\bass, {
		arg freq = 100, amp = 0.5, gate = 1;
		var sig, env, filt;
		env = EnvGen.kr(Envelope.asr(0.01, 1, 0.2), gate, doneAction: 2);
		sig = LFTri.ar(freq) + LFSaw.ar(freq * 0.5);
		filt = LPF.ar(sig, freq * 2 + 200);
		Out.ar(0, (filt * env * amp).dup);
	}).add;

	// Percussion synth
	SynthDef(\perc, {
		arg freq = 200, amp = 0.5;
		var sig, env;
		env = EnvGen.kr(Envelope.perc(0.001, 0.1), doneAction: 2);
		sig = SinOsc.ar(freq * [1, 1.5]) + WhiteNoise.ar(0.2);
		Out.ar(0, (sig * env * amp).dup);
	}).add;

	s.sync;

	recorder.start;

	// Bass pattern
	Pbind(
		\instrument, \bass,
		\dur, 1,
		\midinote, Pseq([36, 36, 43, 41], inf),
		\amp, 0.6,
		\callback, Pfunc({ |e|
			recorder.send('/bass/note', [e[\midinote]]);
			recorder.send('/bass/position', [0, -2, 0]);
		})
	).play;

	// Melody pattern
	Pbind(
		\instrument, \simpleSynth,
		\dur, Pseq([0.25, 0.25, 0.5], inf),
		\midinote, Pseq([60, 64, 67, 72, 71, 67, 64, 60] + [0, 0, 0, 0, 2, 2, 2, 2], inf),
		\amp, Pwhite(0.3, 0.6),
		\callback, Pfunc({ |e|
			recorder.send('/melody/note', [e[\midinote], e[\amp] * 127]);
			recorder.send('/melody/position', [
				sin(e[\midinote] / 10) * 3,
				e[\midinote] / 12 - 3,
				2
			]);
		})
	).play;

	// Percussion pattern
	Pbind(
		\instrument, \perc,
		\dur, Pseq([0.25, 0.25, 0.25, 0.25], inf),
		\midinote, Pseq([72, 0, 84, 0], inf),
		\amp, Pseq([0.8, 0, 0.6, 0], inf),
		\callback, Pfunc({ |e|
			if(e[\amp] > 0, {
				recorder.send('/perc/hit', [e[\midinote], e[\amp] * 127]);
				recorder.send('/perc/trigger', [1]);
			});
		})
	).play;

	// Stop and save after 16 seconds
	SystemClock.sched(16, {
		recorder.stop;
		recorder.save(outputPath);
		"Saved to:" + outputPath;
	});
}
)
