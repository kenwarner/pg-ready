# @kenwarner/pg-ready

A lightweight, zero-dependency database health check probe that verifies TCP/TLS connectivity from the host.

This tool is especially useful for verifying database readiness when using TLS HostSNI routing (e.g., Traefik reverse proxies), where standard container-local health checks (like `pg_isready`) succeed too early before routing layers are established.

## Installation

You can run this tool on-the-fly using your package manager's `dlx` command:

```bash
pnpm dlx @kenwarner/pg-ready
npx @kenwarner/pg-ready
bunx @kenwarner/pg-ready
```

Or install it globally/locally:

```bash
npm install -g @kenwarner/pg-ready
```

## Environment Variables

The command automatically checks connectivity using the following environment variables:

- `POSTGRES_HOST` or `PGHOST` - Database host address (default: `127.0.0.1`)
- `POSTGRES_PORT` or `PGPORT` - Database port (default: `5432`)
- `POSTGRES_USESSL` or `PGSSLMODE` - Determines whether to use TLS connection. Set to `true`, `no-verify`, `require`, or `prefer` to enable secure check.

## Programmatic Usage

You can also import and use the probe programmatically in Node.js:

```javascript
const { checkConnection } = require('@kenwarner/pg-ready');

checkConnection({
  host: 'localhost',
  port: 5432,
  ssl: 'no-verify',
  timeout: 3000
})
  .then((result) => {
    console.log(`Connected successfully via ${result.protocol}`);
  })
  .catch((err) => {
    console.error(`Database not ready: ${err.message}`);
  });
```
