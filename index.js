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
				done(null, { host, port, protocol: "tls" });
			});
		} else {
			client = net.connect(connectOptions, () => {
				done(null, { host, port, protocol: "tcp" });
			});
		}

		client.on("error", (err) => {
			done(err);
		});

		client.setTimeout(timeout, () => {
			done(new Error(`Connection timed out after ${timeout}ms`));
		});
	});
}

module.exports = {
	checkConnection,
};
