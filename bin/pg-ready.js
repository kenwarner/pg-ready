#!/usr/bin/env node

const { checkConnection } = require("../index.js");

const host = process.env.POSTGRES_HOST || process.env.PGHOST || "127.0.0.1";
const port = Number(process.env.POSTGRES_PORT || process.env.PGPORT) || 5432;
const ssl = process.env.POSTGRES_USESSL || process.env.PGSSLMODE;

const useTls =
	ssl === "true" ||
	ssl === "no-verify" ||
	ssl === "require" ||
	ssl === "prefer";

console.log(
	`Connecting to Postgres at ${host}:${port} (SSL: ${useTls ? "enabled" : "disabled"})...`,
);

checkConnection()
	.then((result) => {
		console.log(
			`Successfully established connection via ${result.protocol.toUpperCase()}.`,
		);
		process.exit(0);
	})
	.catch((err) => {
		console.error(`Connection failed: ${err.message}`);
		process.exit(1);
	});
