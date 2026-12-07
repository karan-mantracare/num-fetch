require('../config/env');
const { closePool } = require('../db/pool');
const { generateCompanyApiKey } = require('../services/apiKeys');

function parseCompanyIdArg(argv) {
  const args = argv.slice(2);
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === '--company-id' && args[i + 1] !== undefined) {
      return args[i + 1];
    }
    if (args[i].startsWith('--company-id=')) {
      return args[i].slice('--company-id='.length);
    }
  }
  return '';
}

async function main() {
  const companyId = parseCompanyIdArg(process.argv);
  if (!companyId) {
    console.error('Usage: npm run api-key:generate -- --company-id <id>');
    process.exitCode = 1;
    return;
  }

  const created = await generateCompanyApiKey({ companyId });
  console.log('API key generated:');
  console.log(`  Company ID: ${created.company_id}`);
  console.log(`  Key ID:     ${created.id}`);
  console.log(`  API Key:    ${created.key}`);
  console.log('\nSave this API key now. It will not be shown again.');
}

main()
  .catch((err) => {
    console.error('Failed to generate API key:', err.message);
    process.exitCode = 1;
  })
  .finally(() => closePool());
