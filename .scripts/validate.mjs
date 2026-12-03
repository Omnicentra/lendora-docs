import {readFile,readdir,access} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {compile} from '@mdx-js/mdx';
import Ajv from 'ajv/dist/2020.js';
import formats from 'ajv-formats';
const read=p=>readFile(p,'utf8');
const json=async p=>JSON.parse(await read(p));
const spec=await json('openapi.json'), config=await json('docs.json'), manifest=await json('release.json');
assert.equal(spec.openapi,'3.1.0');
assert.ok(spec.servers.every(s=>s.url.startsWith('https://')&&s.url.includes('sandbox')));
assert.equal(manifest.source_dirty,false);
assert.match(manifest.product_sha,/^[a-f0-9]{40}$/);
const digest=v=>createHash('sha256').update(v).digest('hex');
assert.equal(digest(await readFile('openapi.json')),manifest.contract_sha256);
for(const [file,hash]of Object.entries(manifest.files))assert.equal(digest(await readFile(file)),hash,file+' differs from product-generated release');
const ajv=new Ajv({strict:false,allErrors:true});formats(ajv);ajv.addSchema({...spec,$id:'urn:lendora:docs'});
const qualify=s=>JSON.parse(JSON.stringify(s).replaceAll('"#/components/','"urn:lendora:docs#/components/'));
const operations=new Map();for(const[path,methods]of Object.entries(spec.paths))for(const[method,op]of Object.entries(methods)){
 assert.ok(op['x-scope']); assert.ok(!path.includes('internal')); assert.ok(!operations.has(op.operationId));
 const schema=op.requestBody?.content?.['application/json']?.schema;
 operations.set(op.operationId,schema?ajv.compile(qualify(schema)):null);
 for(const response of Object.values(op.responses))for(const media of Object.values(response.content||{}))if(media.schema)ajv.compile(qualify(media.schema));
}
for(const[op,example]of Object.entries(await json('examples/requests.json'))){const validate=operations.get(op);assert.ok(validate,'Unknown example operation '+op);assert.ok(validate(example),JSON.stringify({op,errors:validate.errors}));}
let pages=0;
for(const file of Object.keys(manifest.files).filter(f=>f.endsWith('.mdx'))){const source=await read(file);assert.match(source,/^---\ntitle: /);await compile(source.replace(/^---\n[\s\S]*?\n---\n/,''));pages++;
 assert.ok(!/ld_live_|LENDORA_DATABASE_URL|INTEGRATION_SIGNING_KEY|x-vercel-protection-bypass|prj_[A-Za-z0-9]+/.test(source),'Internal value in public guide '+file);
 for(const match of source.matchAll(/\]\(\/(?!\/)([^)#]+)(?:#[^)]*)?\)/g))await access(match[1]+'.mdx');
 for(const match of source.matchAll(/-d '([^']+)'/g))JSON.parse(match[1]);
}
async function navigation(node){if(typeof node==='string'){await access(node+'.mdx');return;}if(Array.isArray(node)){for(const v of node)await navigation(v);return;}if(node&&typeof node==='object'){if(node.pages)await navigation(node.pages);for(const key of ['tabs','groups','dropdowns'])if(node[key])await navigation(node[key]);if(node.openapi)assert.equal(node.openapi,'openapi.json');}}
await navigation(config.navigation);
assert.equal(config.api.playground.proxy,true);
console.log(JSON.stringify({status:'passed',pages,operations:operations.size,examples:Object.keys(await json('examples/requests.json')).length,product_sha:manifest.product_sha,contract_sha256:manifest.contract_sha256}));
