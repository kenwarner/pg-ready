const test = require("node:test");
const assert = require("node:assert");
const net = require("net");
const tls = require("tls");
const { checkConnection } = require("./index.js");

function getFreePort() {
	return new Promise((resolve) => {
		const server = net.createServer();
		server.listen(0, () => {
			const port = server.address().port;
			server.close(() => resolve(port));
		});
	});
}

test("pg-ready connection checks", async (t) => {
	await t.test("Scenario A: succeeds for active TCP connection", async () => {
		const port = await getFreePort();
		const server = net.createServer((socket) => {
			socket.end();
		});

		await new Promise((resolve) => server.listen(port, "127.0.0.1", resolve));

		try {
			const result = await checkConnection({
				host: "127.0.0.1",
				port,
				ssl: false,
				timeout: 1000,
			});

			assert.strictEqual(result.protocol, "tcp");
			assert.strictEqual(result.port, port);
			assert.strictEqual(result.host, "127.0.0.1");
		} finally {
			await new Promise((resolve) => server.close(resolve));
		}
	});

	await t.test(
		"Scenario B: fails with connection refused for closed port",
		async () => {
			const port = await getFreePort();
			await assert.rejects(
				checkConnection({
					host: "127.0.0.1",
					port,
					ssl: false,
					timeout: 1000,
				}),
				(err) => {
					return err.code === "ECONNREFUSED";
				},
			);
		},
	);

	await t.test("Scenario C: fails on timeout if connection hangs", async () => {
		const originalNetConnect = net.connect;
		try {
			net.connect = (options, callback) => {
				// Return a mock Socket that never connects or errors to simulate a hang
				return new net.Socket();
			};

			await assert.rejects(
				checkConnection({
					host: "127.0.0.1",
					port: 12345,
					ssl: false,
					timeout: 50, // Short timeout to run test quickly
				}),
				(err) => {
					return err.message.includes("Connection timed out");
				},
			);
		} finally {
			net.connect = originalNetConnect;
		}
	});

	await t.test(
		"Scenario D: routes correctly to tls.connect and applies SNI options",
		async () => {
			const originalTlsConnect = tls.connect;
			let tlsCalled = false;
			let passedOptions = null;

			// Temporary mock of tls.connect
			tls.connect = (options, callback) => {
				tlsCalled = true;
				passedOptions = options;

				// Simulate successful connect event loop turn
				const mockSocket = new net.Socket();
				process.nextTick(() => {
					callback();
				});
				return mockSocket;
			};

			try {
				const result = await checkConnection({
					host: "database.lvh.me",
					port: 5432,
					ssl: "true",
					timeout: 1000,
				});

				assert.strictEqual(tlsCalled, true);
				assert.strictEqual(passedOptions.host, "database.lvh.me");
				assert.strictEqual(passedOptions.servername, "database.lvh.me");
				assert.strictEqual(passedOptions.rejectUnauthorized, false);
				assert.strictEqual(result.protocol, "tls");
			} finally {
				tls.connect = originalTlsConnect;
			}
		},
	);

	await t.test(
		"Scenario E: skips servername for raw IP addresses in TLS connections",
		async () => {
			const originalTlsConnect = tls.connect;
			let passedOptions = null;

			tls.connect = (options, callback) => {
				passedOptions = options;
				const mockSocket = new net.Socket();
				process.nextTick(() => callback());
				return mockSocket;
			};

			try {
				await checkConnection({
					host: "127.0.0.1",
					port: 5432,
					ssl: "true",
					timeout: 1000,
				});

				assert.strictEqual(passedOptions.host, "127.0.0.1");
				assert.strictEqual(passedOptions.servername, undefined);
			} finally {
				tls.connect = originalTlsConnect;
			}
		},
	);
});
