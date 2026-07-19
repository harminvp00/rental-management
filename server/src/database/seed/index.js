import { execSync } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function run() {
  try {
    console.log('🔄 Executing database seeds...');
    
    console.log('\n1. Applying stored functions...');
    execSync(`node "${path.join(__dirname, 'apply_stored_functions.js')}"`, { stdio: 'inherit' });
    
    console.log('\n2. Applying triggers...');
    execSync(`node "${path.join(__dirname, 'apply_triggers.js')}"`, { stdio: 'inherit' });
    
    console.log('\n3. Running seed script...');
    execSync(`node "${path.join(__dirname, 'seed.js')}"`, { stdio: 'inherit' });
    
    console.log('\n🎉 All database seeds and procedures applied successfully!');
  } catch (error) {
    console.error('❌ Database seeding failed:', error.message);
    process.exit(1);
  }
}

run();
