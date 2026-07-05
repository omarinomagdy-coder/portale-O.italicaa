// Genera un hash bcrypt da incollare nel campo "Password" del database Teachers.
// Uso:  node scripts/hash-password.mjs "laPasswordInChiaro"
import bcrypt from "bcryptjs";

const password = process.argv[2];
if (!password) {
  console.error('Uso: node scripts/hash-password.mjs "laPassword"');
  process.exit(1);
}
console.log(bcrypt.hashSync(password, 10));
