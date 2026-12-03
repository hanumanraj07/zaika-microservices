const {spawn}=require('node:child_process');const path=require('node:path');
const services=['services/user-order-service','services/restaurant-service','services/delivery-service','apps/api-gateway'];
const children=services.map(dir=>spawn(process.execPath,['--watch','src/server.js'],{cwd:path.resolve(__dirname,'..',dir),stdio:'inherit'}));
const webRequire=require('node:module').createRequire(path.resolve(__dirname,'../apps/web/package.json'));
children.push(spawn(process.execPath,[path.join(path.dirname(webRequire.resolve('vite/package.json')),'bin/vite.js')],{cwd:path.resolve(__dirname,'../apps/web'),stdio:'inherit'}));
function stop(){for(const child of children)child.kill();}
process.on('SIGINT',stop);process.on('SIGTERM',stop);
for(const child of children)child.on('exit',code=>{if(code)stop();});
