const net = require("net");
const tls = require("tls");

function checkConnection(options = {}) {
	const host =
		options.host ||
		process.env.POSTGRES_HOST ||
		process.env.PGHOST ||
		"127.0.0.1";
	const port =
		Number(options.port || process.env.POSTGRES_PORT || process.env.PGPORT) ||
		5432;
	const ssl =
		options.ssl !== undefined
			? options.ssl
			: process.env.POSTGRES_USESSL || process.env.PGSSLMODE;
	const timeout = Number(options.timeout) || 3000;

	const useTls =
		ssl === true ||
		ssl === "true" ||
		ssl === "no-verify" ||
		ssl === "require" ||
		ssl === "prefer";

	const connectOptions = {
		host,
		port,
		timeout,
	};

	if (useTls) {
		if (net.isIP(host) === 0) {
			connectOptions.servername = host;
		}
		connectOptions.rejectUnauthorized = false;
	}

	return new Promise((resolve, reject) => {
		let client;
		let finished = false;

		const done = (err, success) => {
			if (finished) return;
			finished = true;
			if (client) {
				client.destroy();
			}
			if (err) {
				reject(err);
			} else {
				resolve(success);
			}
		};

		if (useTls) {
			client = tls.connect(connectOptions, () => {
				setTimeout(() => done(null, { host, port, protocol: "tls" }), 500);
			});
		} else {
			client = net.connect(connectOptions, () => {
				setTimeout(() => done(null, { host, port, protocol: "tcp" }), 500);
			});
		}

		client.on("error", (err) => {
			done(err);
		});

		client.on("end", () => {
			done(new Error("Connection closed by remote host"));
		});

		client.on("close", () => {
			done(new Error("Connection closed"));
		});

		client.setTimeout(timeout, () => {
			done(new Error(`Connection timed out after ${timeout}ms`));
		});
	});
}

module.exports = {
	checkConnection,
};
