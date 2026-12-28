const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const envPath = path.join(root, '.env');
const outPath = path.join(root, 'src', 'config', 'secrets.generated.js');

const values = {
  STRIPE_PUBLISHABLE_KEY: '',
  STRIPE_TEST_SECRET_KEY: '',
  MSG91_AUTH_KEY: '',
  MSG91_TEMPLATE_ID: '',
  MSG91_SENDER_ID: '',
  GOOGLE_PLACES_API_KEY: '',
};

if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      continue;
    }
    const eq = trimmed.indexOf('=');
    if (eq === -1) {
      continue;
    }
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    if (key in values) {
      values[key] = val;
    }
  }
}

fs.mkdirSync(path.dirname(outPath), {recursive: true});
const output = `// Auto-generated from .env (gitignored). Do not commit.\nexport const SECRETS = ${JSON.stringify(
  values,
  null,
  2,
)};\n`;
fs.writeFileSync(outPath, output, 'utf8');
console.log('Synced secrets from .env -> src/config/secrets.generated.js');
