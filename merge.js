const fs = require('fs');
const vfs = JSON.parse(fs.readFileSync('src/lib/fibonacci_vfs.json', 'utf8'));
const identity = JSON.parse(fs.readFileSync('src/lib/sage_identity.json', 'utf8'));

identity.identity.fibonacci_vfs = vfs.fibonacci_vfs;
// Maybe update the top-level name to reflect v8.4?
identity.identity.name = "SAGE_v8.4_LINEAGE_HARDENED";

fs.writeFileSync('src/lib/sage_identity.json', JSON.stringify(identity, null, 2));
