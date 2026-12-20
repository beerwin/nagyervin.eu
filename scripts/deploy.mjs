// Uploads dist/ to the web host over SFTP, or FTP when DEPLOY_PROTOCOL=ftp.
//
//   npm run deploy -- --dry-run     show what would change, touch nothing
//   npm run deploy                  upload
//   npm run deploy -- --delete      also delete remote files that are not in dist/: top-level files, and files in
//                                   folders the build uploads into; other folders are never looked at
//   npm run deploy -- --local DIR   deploy into a local folder instead (for testing)
//   npm run deploy -- --overwrite-htaccess   replace an .htaccess that already exists on the server
//
// Settings come from .env (see .env.example). Over SFTP the host key must match SFTP_HOST_FINGERPRINT.
// Over FTP the connection is upgraded to TLS before logging in; a certificate that does not verify is accepted
// only when its SHA-256 fingerprint matches FTP_CERT_FINGERPRINT. FTP_TLS=off (plain FTP) must be set explicitly.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { cp, mkdir, readdir, rm, stat } from 'node:fs/promises';
import { dirname, join, posix, relative, resolve, sep } from 'node:path';
import { Client as FtpClient } from 'basic-ftp';
import SftpClient from 'ssh2-sftp-client';

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const deleteStale = args.includes('--delete');
const overwriteHtaccess = args.includes('--overwrite-htaccess');
const localIdx = args.indexOf('--local');
const localTarget = localIdx >= 0 ? args[localIdx + 1] : undefined;
if (localIdx >= 0 && !localTarget) fail('--local needs a folder');

const dist = resolve('dist');
if (!existsSync(join(dist, 'index.html'))) fail('dist/index.html is missing; run npm run build first');

/** Remote paths that --delete never touches, at any depth. */
const KEEP = new Set(['.well-known', 'cgi-bin', '.htpasswd', '.user.ini', 'php.ini', 'error_log']);
for (const name of (process.env.DEPLOY_KEEP ?? '').split(',').map((s) => s.trim()).filter(Boolean)) KEEP.add(name);

function fail(message) {
  console.error(`deploy: ${message}`);
  process.exit(1);
}

/** Relative POSIX paths of all files under dir. */
async function listLocal(dir, base = dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await listLocal(full, base)));
    else out.push(relative(base, full).split(sep).join('/'));
  }
  return out;
}

/** HTML last, so a page never goes live before the hashed assets it references. */
const uploadOrder = (a, b) => Number(a.endsWith('.html')) - Number(b.endsWith('.html')) || a.localeCompare(b);

// ---- Targets ----

function localFolderTarget(root) {
  root = resolve(root);
  return {
    describe: `local folder ${root}`,
    async connect() {
      await mkdir(root, { recursive: true });
    },
    async list(dirs) {
      if (!existsSync(root)) return [];
      return (await listLocal(root)).filter((f) => !f.includes('/') || dirs.has(f.split('/')[0]));
    },
    async put(rel) {
      const to = join(root, rel);
      await mkdir(dirname(to), { recursive: true });
      await cp(join(dist, rel), to);
    },
    async remove(rel) {
      await rm(join(root, rel));
    },
    async close() {},
  };
}

function sftpTarget() {
  const env = process.env;
  for (const key of ['SFTP_HOST', 'SFTP_USER', 'SFTP_REMOTE_DIR']) if (!env[key]) fail(`${key} is not set (see .env.example)`);
  if (!env.SFTP_PASSWORD && !env.SFTP_KEY) fail('set SFTP_PASSWORD or SFTP_KEY');
  const root = posix.normalize(env.SFTP_REMOTE_DIR).replace(/\/+$/, '');
  if (!root || root === '/' || root === '.') fail('SFTP_REMOTE_DIR must be the site folder, not the server root');

  const sftp = new SftpClient();
  let seenFingerprint;
  const mkdirs = new Set();

  return {
    describe: `${env.SFTP_USER}@${env.SFTP_HOST}:${root}`,
    async connect() {
      await sftp
        .connect({
          host: env.SFTP_HOST,
          port: Number(env.SFTP_PORT || 22),
          username: env.SFTP_USER,
          password: env.SFTP_PASSWORD || undefined,
          privateKey: env.SFTP_KEY ? readFileSync(env.SFTP_KEY) : undefined,
          passphrase: env.SFTP_PASSPHRASE || undefined,
          readyTimeout: 20000,
          hostVerifier: (key) => {
            seenFingerprint = 'SHA256:' + createHash('sha256').update(key).digest('base64').replace(/=+$/, '');
            return seenFingerprint === env.SFTP_HOST_FINGERPRINT;
          },
        })
        .catch((err) => {
          if (seenFingerprint && seenFingerprint !== env.SFTP_HOST_FINGERPRINT) {
            fail(
              `the server's host key is ${seenFingerprint}, but SFTP_HOST_FINGERPRINT is ${env.SFTP_HOST_FINGERPRINT || 'not set'}.\n` +
                `Check it against the fingerprint your host publishes (or ssh-keyscan + ssh-keygen -lf), then put it in .env.`,
            );
          }
          fail(`could not connect: ${err.message}`);
        });
      if (!(await sftp.exists(root))) fail(`${root} does not exist on the server`);
    },
    async list(dirs) {
      const out = [];
      const walk = async (dir) => {
        for (const entry of await sftp.list(dir)) {
          if (KEEP.has(entry.name)) continue;
          const full = `${dir}/${entry.name}`;
          if (entry.type === 'd') {
            if (dir !== root || dirs.has(entry.name)) await walk(full);
          }
          else out.push(full.slice(root.length + 1));
        }
      };
      await walk(root);
      return out;
    },
    async put(rel) {
      const dir = posix.dirname(`${root}/${rel}`);
      if (!mkdirs.has(dir)) {
        await sftp.mkdir(dir, true);
        mkdirs.add(dir);
      }
      await sftp.fastPut(join(dist, rel), `${root}/${rel}`);
    },
    async remove(rel) {
      await sftp.delete(`${root}/${rel}`);
    },
    async close() {
      await sftp.end();
    },
  };
}

function ftpTarget() {
  const env = process.env;
  for (const key of ['SFTP_HOST', 'SFTP_USER', 'SFTP_PASSWORD', 'SFTP_REMOTE_DIR']) {
    if (!env[key]) fail(`${key} is not set (see .env.example)`);
  }
  const root = posix.normalize(env.SFTP_REMOTE_DIR).replace(/\/+$/, '');
  if (!root || root === '/' || root === '.') fail('SFTP_REMOTE_DIR must be the site folder, not the server root');
  const tlsMode = (env.FTP_TLS || 'explicit').toLowerCase();
  if (!['explicit', 'implicit', 'off'].includes(tlsMode)) fail('FTP_TLS must be explicit, implicit or off');
  const host = env.SFTP_HOST;
  const port = Number(env.FTP_PORT || (tlsMode === 'implicit' ? 990 : 21));
  const pinned = (env.FTP_CERT_FINGERPRINT || '').trim().toUpperCase();
  // Shared hosts often present the server's own certificate; verify it against that name instead.
  const certName = (env.FTP_TLS_HOSTNAME || '').trim() || host;

  const client = new FtpClient(30000);
  client.ftp.verbose = Boolean(process.env.DEPLOY_DEBUG); // the library masks the password as ###
  // Verification happens below, before the password is sent, so a pinned certificate can be accepted.
  const tlsOptions = { host, servername: certName, rejectUnauthorized: false };

  return {
    describe: `ftp://${env.SFTP_USER}@${host}:${port}${root} (${tlsMode === 'off' ? 'plain FTP, not encrypted' : `TLS ${tlsMode}`})`,
    async connect() {
      try {
        if (tlsMode === 'implicit') await client.connectImplicitTLS(host, port, tlsOptions);
        else await client.connect(host, port);
        if (tlsMode === 'explicit') await client.useTLS(tlsOptions);
      } catch (err) {
        client.close();
        const hint =
          tlsMode === 'explicit' && /AUTH|TLS|SSL|534|500|502|504/i.test(String(err.message))
            ? '\nThe server may not offer FTP over TLS. Ask the host, or set FTP_TLS=off to send everything unencrypted.'
            : '';
        fail(`could not connect: ${err.message}${hint}`);
      }

      if (tlsMode !== 'off') {
        const socket = client.ftp.socket;
        const cert = socket.getPeerCertificate();
        const fingerprint = (cert.fingerprint256 || '').toUpperCase();
        if (!socket.authorized && fingerprint !== pinned) {
          client.close();
          fail(
            `the server's TLS certificate does not verify (${socket.authorizationError}).\n` +
              `  subject: ${cert.subject?.CN ?? '?'}   issuer: ${cert.issuer?.O ?? cert.issuer?.CN ?? '?'}\n` +
              `  valid:   ${cert.valid_from} to ${cert.valid_to}\n` +
              `  SHA-256: ${fingerprint}\n` +
              `If this is your host's certificate (check with the host), either set FTP_TLS_HOSTNAME to a name it is\n` +
              `issued for (it keeps working when the certificate is renewed), or put the SHA-256 line in FTP_CERT_FINGERPRINT.`,
          );
        }
        console.log(`TLS: ${socket.authorized ? `certificate verified for ${certName}` : 'certificate matches FTP_CERT_FINGERPRINT'}`);
      } else {
        console.log('Plain FTP: the password and files travel unencrypted.');
      }

      try {
        await client.login(env.SFTP_USER, env.SFTP_PASSWORD);
        await client.useDefaultSettings();
        await client.cd(root);
      } catch (err) {
        client.close();
        fail(`${/530|login/i.test(String(err.message)) ? 'login failed' : `cannot open ${root}`}: ${err.message}`);
      }
    },
    async list(dirs) {
      const out = [];
      const walk = async (dir) => {
        for (const entry of await client.list(dir)) {
          if (entry.name === '.' || entry.name === '..' || KEEP.has(entry.name)) continue;
          const full = `${dir}/${entry.name}`;
          if (entry.isDirectory) {
            if (dir !== root || dirs.has(entry.name)) await walk(full);
          }
          else if (entry.isFile) out.push(full.slice(root.length + 1));
        }
      };
      await walk(root);
      return out;
    },
    async put(rel) {
      await client.ensureDir(posix.dirname(`${root}/${rel}`));
      await client.uploadFrom(join(dist, rel), `${root}/${rel}`);
    },
    async remove(rel) {
      await client.remove(`${root}/${rel}`);
    },
    async close() {
      client.close();
    },
  };
}

// ---- Run ----

if (!localTarget && existsSync('.env')) process.loadEnvFile('.env');
const protocol = (process.env.DEPLOY_PROTOCOL || 'sftp').toLowerCase();
if (!localTarget && !['sftp', 'ftp'].includes(protocol)) fail('DEPLOY_PROTOCOL must be sftp or ftp');
const target = localTarget ? localFolderTarget(localTarget) : protocol === 'ftp' ? ftpTarget() : sftpTarget();

const files = (await listLocal(dist)).sort(uploadOrder);
console.log(`${dryRun ? '[dry run] ' : ''}Deploying ${files.length} files to ${target.describe}`);

await target.connect();
try {
  // Only folders this build writes into are looked at, so other sites, subdomains and stats in the same
  // web root are never listed, and never touched by --delete.
  const buildDirs = new Set(files.filter((f) => f.includes('/')).map((f) => f.split('/')[0]));
  const remote = new Set(await target.list(buildDirs));
  const stale = [...remote].filter((f) => !files.includes(f) && !f.split('/').some((part) => KEEP.has(part)));

  // The host's own .htaccess may hold rules this build knows nothing about (HTTPS redirects, subdomains).
  const skipped = remote.has('.htaccess') && !overwriteHtaccess ? ['.htaccess'] : [];

  let bytes = 0;
  for (const rel of files) {
    if (skipped.includes(rel)) {
      console.log(`  skip   ${rel} (exists on the server; merge it by hand or pass --overwrite-htaccess)`);
      continue;
    }
    bytes += (await stat(join(dist, rel))).size;
    console.log(`  ${remote.has(rel) ? 'update' : 'add   '} ${rel}`);
    if (!dryRun) await target.put(rel);
  }

  if (stale.length) {
    console.log(`\n${stale.length} remote file(s) not in this build:`);
    for (const rel of stale) {
      console.log(`  ${deleteStale ? 'delete' : 'keep  '} ${rel}`);
      if (deleteStale && !dryRun) await target.remove(rel);
    }
    if (!deleteStale) console.log('Left in place. Run with --delete to remove them.');
  }

  console.log(`\n${dryRun ? 'Would upload' : 'Uploaded'} ${files.length - skipped.length} files (${(bytes / 1024).toFixed(0)} KiB).`);
} finally {
  await target.close();
}
