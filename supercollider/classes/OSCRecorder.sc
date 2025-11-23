/*
	OSCRecorder - Record OSC messages with timestamps for later playback/visualization

	Usage:
		r = OSCRecorder.new;
		r.start;
		// ... send your OSC messages using r.send(path, args) ...
		r.stop;
		r.save("~/my_score.json");
*/

OSCRecorder {
	var <messages, <isRecording, <startTime, <netAddr;
	var <outputPath, <targetHost, <targetPort;

	*new { |host = "127.0.0.1", port = 57120|
		^super.new.init(host, port);
	}

	init { |host, port|
		targetHost = host;
		targetPort = port;
		netAddr = NetAddr(host, port);
		messages = List.new;
		isRecording = false;
		startTime = nil;
	}

	start {
		if(isRecording, {
			"OSCRecorder: Already recording".warn;
			^this;
		});

		messages.clear;
		startTime = Main.elapsedTime;
		isRecording = true;
		("OSCRecorder: Started recording at" + startTime).postln;
		^this;
	}

	stop {
		if(isRecording.not, {
			"OSCRecorder: Not currently recording".warn;
			^this;
		});

		isRecording = false;
		("OSCRecorder: Stopped recording. Captured" + messages.size + "messages").postln;
		^this;
	}

	send { |path, args|
		var timestamp, message;

		// Send the actual OSC message
		netAddr.sendMsg(path, *args);

		// Record it if we're recording
		if(isRecording, {
			timestamp = Main.elapsedTime - startTime;
			message = (
				timestamp: timestamp,
				path: path.asString,
				args: args
			);
			messages.add(message);
		});

		^this;
	}

	sendBundle { |time, messages|
		// Send OSC bundle
		netAddr.sendBundle(time, *messages);

		// Record if we're recording
		if(isRecording, {
			var timestamp = Main.elapsedTime - startTime;
			messages.do { |msg|
				var message = (
					timestamp: timestamp,
					path: msg[0].asString,
					args: msg[1..]
				);
				this.messages.add(message);
			};
		});

		^this;
	}

	save { |path|
		var file, jsonData, metadata;
		var duration;

		if(messages.isEmpty, {
			"OSCRecorder: No messages to save".warn;
			^this;
		});

		path = path.standardizePath;

		// Calculate duration
		duration = messages.last[\timestamp];

		// Create metadata
		metadata = (
			version: "1.0",
			created: Date.getDate.stamp,
			duration: duration,
			messageCount: messages.size,
			targetHost: targetHost,
			targetPort: targetPort
		);

		// Create full JSON structure
		jsonData = (
			metadata: metadata,
			messages: messages.array
		);

		// Write to file
		file = File(path, "w");
		file.write(jsonData.asJSON);
		file.close;

		("OSCRecorder: Saved" + messages.size + "messages to" + path).postln;
		^this;
	}

	load { |path|
		var file, content, data;

		path = path.standardizePath;

		if(File.exists(path).not, {
			("OSCRecorder: File not found:" + path).error;
			^this;
		});

		file = File(path, "r");
		content = file.readAllString;
		file.close;

		data = content.parseJSON;

		if(data.isNil, {
			"OSCRecorder: Failed to parse JSON".error;
			^this;
		});

		messages = List.newFrom(data[\messages]);

		("OSCRecorder: Loaded" + messages.size + "messages from" + path).postln;
		^this;
	}

	playback { |timeScale = 1.0, onComplete|
		var routine;

		if(messages.isEmpty, {
			"OSCRecorder: No messages to playback".warn;
			^this;
		});

		routine = Routine {
			var lastTime = 0;

			("OSCRecorder: Starting playback of" + messages.size + "messages").postln;

			messages.do { |msg, i|
				var waitTime = (msg[\timestamp] - lastTime) / timeScale;

				waitTime.wait;

				// Send the message
				netAddr.sendMsg(msg[\path], *msg[\args]);

				lastTime = msg[\timestamp];
			};

			"OSCRecorder: Playback complete".postln;

			if(onComplete.notNil, {
				onComplete.value;
			});
		};

		routine.play;
		^this;
	}

	clear {
		messages.clear;
		startTime = nil;
		isRecording = false;
		"OSCRecorder: Cleared all messages".postln;
		^this;
	}

	printMessages {
		if(messages.isEmpty, {
			"OSCRecorder: No messages recorded".postln;
			^this;
		});

		("OSCRecorder:" + messages.size + "messages:").postln;
		messages.do { |msg, i|
			(i.asString.padLeft(4) + ":" +
			 msg[\timestamp].asString.padLeft(8, " ") + "s" +
			 msg[\path] +
			 msg[\args].asString).postln;
		};
		^this;
	}
}
