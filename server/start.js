// The mounted directory is root-owned. Give only the score directory to node.
import {mkdirSync,chownSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const directory='/data/rooftops';
mkdirSync(directory,{recursive:true});
chownSync(directory,1000,1000);
process.setgroups([]);
process.setgid(1000);
process.setuid(1000);
process.env.ROOF_DB=directory+'/scores.sqlite';
process.argv[1]=fileURLToPath(new URL('./index.js',import.meta.url));
await import('./index.js');
