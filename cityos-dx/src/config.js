// All settings come from environment variables so the same build runs in test, staging and a pilot.
import path from 'node:path';
import os from 'node:os';

const env = (k, d) => (process.env[k] === undefined || process.env[k] === '' ? d : process.env[k]);
const num = (k, d) => Number(env(k, d));
const bool = (k, d) => ['1', 'true', 'yes'].includes(String(env(k, d)).toLowerCase());

export function loadConfig(overrides = {}) {
  const dataDir = path.resolve(overrides.dataDir ?? env('DX_DATA_DIR', './data'));
  const kanpur = (overrides.cityProfile ?? env('DX_CITY_PROFILE', 'demo')) === 'kanpur';
  const cfg = {
    dataDir,
    dbFile: path.join(dataDir, 'dx.sqlite'),
    pkiDir: path.resolve(overrides.pkiDir ?? env('DX_PKI_DIR', './pki')),
    backupDir: path.resolve(env('DX_BACKUP_DIR', './backups')),
    host: env('DX_HOST', '0.0.0.0'),
    port: num('DX_PORT', 8443),
    mqttPort: num('DX_MQTT_PORT', 8883), // MQTT 5.0 over TLS for streams (BIS 6.5 AsyncAPI access); -1 switches it off
    amqpPort: num('DX_AMQP_PORT', 5671), // AMQP 1.0 over TLS for streams (BIS 6.5; ISO/IEC 19464); -1 switches it off
    publicName: env('DX_PUBLIC_NAME', 'dx.demo-city.example'),
    authHost: env('DX_AUTH_HOST', kanpur ? 'auth.kanpur-demo.example' : 'auth.demo-city.example'),
    uacUrl: env('DX_UAC_URL', 'https://uac.demo-city.example'),
    // 'demo' (made-up Demo City, the default) or 'kanpur' (Kanpur departments with synthetic demo data; see src/seed-kanpur.js).
    cityProfile: env('DX_CITY_PROFILE', 'demo'),
    cityName: env('DX_CITY_NAME', kanpur ? 'Kanpur (demo data)' : 'Demo City'),
    tokenTtlSec: num('DX_TOKEN_TTL', 3600),
    sessionTtlSec: num('DX_SESSION_TTL', 8 * 3600),
    // BIS 5.1: client TLS certificates are requested; API calls without a session need one.
    requestClientCert: bool('DX_REQUEST_CLIENT_CERT', 'true'),
    // API calls per minute from one address. 3000 lets about 20 people behind one office network use the portal together.
    rateLimitPerMin: num('DX_RATE_LIMIT', 3000),
    loginMaxFailures: num('DX_LOGIN_MAX_FAILURES', 5),
    schedulerMinuteMs: num('DX_SCHEDULER_MINUTE_MS', 60000),
    schedulerEnabled: bool('DX_SCHEDULER', 'true'),
    heartbeatMs: num('DX_HEARTBEAT_MS', 60000),
    // City OS Section 1: 'city' (one city), 'state' (peers are cities) or 'national' (peers are state nodes).
    tier: env('DX_TIER', 'city'),
    regionName: env('DX_REGION_NAME', 'Demo State'),
    centralPolicyUrl: env('DX_CENTRAL_POLICY_URL', ''), // state or national node whose central access rules this city applies
    federationPeers: env('DX_FEDERATION_PEERS', '').split(',').map(s => s.trim()).filter(Boolean),
    cilServiceEmail: env('DX_CIL_SERVICE_EMAIL', kanpur ? 'cil@iccc.kanpur-demo.example' : 'cil@mc.demo-city.example'),
    // CIL source layer (City OS Figure 11): folder for CSV/JSON file sources, and object store hosts (host:port) it may fetch from.
    cilSourceDir: env('DX_CIL_SOURCE_DIR', ''),
    cilObjectHosts: env('DX_CIL_OBJECT_HOSTS', '').split(',').map(s => s.trim()).filter(Boolean),
    federationCaFile: env('DX_FEDERATION_CA_FILE', ''),
    oidcIssuersFile: env('DX_OIDC_ISSUERS_FILE', ''),
    // BIS 5.4.2: certificates from licensed CAs in India (certified by the CCA). PEM bundle of their CA certificates,
    // and optionally their CRLs, so that TLS connections with those certificates are accepted and revocation is checked.
    trustedCaFile: env('DX_TRUSTED_CA_FILE', ''),
    trustedCrlFile: env('DX_TRUSTED_CRL_FILE', ''),
    // Optional web certificate from a public CA (for example Let's Encrypt) so browsers open the console without a warning.
    // Client certificates are still checked against the DX CA and the licensed CAs above.
    publicTlsCert: env('DX_PUBLIC_TLS_CERT', ''),
    publicTlsKey: env('DX_PUBLIC_TLS_KEY', ''),
    staticDir: path.resolve(env('DX_STATIC_DIR', new URL('../public', import.meta.url).pathname)),
    simulator: bool('DX_SIMULATOR', 'true'),
    simulatorMs: num('DX_SIMULATOR_MS', 60000),
    demoData: bool('DX_DEMO_DATA', 'true'),
    // Street map under the portal maps (our addition): OpenStreetMap tiles fetched and cached by this server.
    // Default on for the Kanpur profile only (the made-up Demo City has no real place). 'off' switches it off;
    // a city can point it at its own tile server. Only tiles inside mapBbox (west, south, east, north) are served.
    mapTileUrl: ['off', 'false', 'no'].includes(String(env('DX_MAP_TILES', kanpur ? 'https://tile.openstreetmap.org/{z}/{x}/{y}.png' : 'off')).toLowerCase()) ? '' : env('DX_MAP_TILES', 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'),
    mapBbox: env('DX_MAP_BBOX', '80.15,26.33,80.50,26.60').split(',').map(Number),
    mapMinZoom: num('DX_MAP_MIN_ZOOM', 11),
    mapMaxZoom: num('DX_MAP_MAX_ZOOM', 16),
    // Street map file (PMTiles) made by scripts/get-street-map.js; when it is there the portal's city map is drawn from it.
    streetMapFile: path.resolve(env('DX_STREET_MAP', path.join(dataDir, 'map', 'city.pmtiles'))),
    logRequests: bool('DX_LOG_REQUESTS', 'false'),
    rsDnsCheck: bool('DX_RS_DNS_CHECK', 'false'), // Figure 2 step 8: resource server host must resolve to the caller's address
    // BIS 5.6 reliability: several worker processes on one machine (src/cluster.js) and a standby server (src/ha/standby.js).
    workers: num('DX_WORKERS', 1),
    leader: bool('DX_LEADER', 'true'), // only the leader runs timers, the simulator, MQTT and AMQP
    instance: env('DX_INSTANCE', `${os.hostname()}-${process.pid}`),
    haRole: env('DX_HA_ROLE', 'primary'), // 'primary', or 'standby (promoted)' after a failover
    replicationKey: env('DX_REPLICATION_KEY', ''), // shared secret a standby uses to pull database snapshots; empty = off
  };
  return { ...cfg, ...overrides, dbFile: overrides.dbFile ?? cfg.dbFile };
}
