const fs=require('node:fs');const crypto=require('node:crypto');const {spawnSync}=require('node:child_process');const path=require('node:path');
const root=path.resolve(__dirname,'..');const env=path.join(root,'.env.compose');
if(!fs.existsSync(env))fs.writeFileSync(env,['ZAIKA_JWT_SECRET','ZAIKA_DB_PASSWORD','ZAIKA_BROKER_PASSWORD'].map(k=>k+'='+crypto.randomBytes(32).toString('hex')).join('\n'));
const action=process.argv[2]||'up';
if(action==='seed'){
 const demo=path.join(root,'.env.demo');
 if(!fs.existsSync(demo))fs.writeFileSync(demo,'DEMO_PASSWORD='+crypto.randomBytes(18).toString('base64url')+'\n');
 process.loadEnvFile(demo);
}
const args={up:['up','--build','-d','--wait','--wait-timeout','120'],down:['down'],seed:['exec','-T','-e','ALLOW_DEMO_SEED=true','-e','DEMO_PASSWORD','orders','node','scripts/seed-local.cjs']}[action];
if(!args)throw new Error('Use up, down or seed');
const result=spawnSync('docker',['compose','--env-file',env,'-f',path.join(root,'infra/compose.yaml'),...args],{stdio:'inherit',cwd:root});if(result.error)console.error(result.error.message);process.exit(result.status??1);
