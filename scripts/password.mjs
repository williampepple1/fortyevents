import { randomBytes, scryptSync } from 'node:crypto';
import { createInterface } from 'node:readline';
// Never accept passwords in command arguments or print the password.
process.stdout.write('New admin password (12+ characters; input hidden): ');
const input = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
input._writeToOutput = () => {};
input.question('', password => {
  input.close(); process.stdout.write('\n');
  if (password.length < 12) { console.error('Use at least 12 characters.'); process.exitCode = 1; return; }
  const salt = randomBytes(16).toString('hex');
  console.log(`ADMIN_PASSWORD_HASH=${salt}:${scryptSync(password, salt, 64).toString('hex')}`);
});
