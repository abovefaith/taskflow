import { loadConfig } from '../config.js';
import { connectFromConfig } from './connect-from-config.js';

// Run migrations as a separate step (e.g. a release job) instead of on app startup.
const config = loadConfig();
const database = await connectFromConfig(config);
await database.migrate();
await database.close();
console.log('Migrations applied');
