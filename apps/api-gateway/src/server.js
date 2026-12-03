require('dotenv').config({path:require('node:path').resolve(__dirname,'../.env')});
const express=require('express');const path=require('node:path');
const {createProxyMiddleware}=require('http-proxy-middleware');
const {security,errors,authLimiter}=require('@zaika/platform');
const {rateLimit}=require('express-rate-limit');
const app=express();security(app);
app.use('/api',rateLimit({windowMs:60000,limit:300,standardHeaders:'draft-8',legacyHeaders:false}));
app.use(['/api/auth/login','/api/auth/register'],authLimiter());
app.get('/health',(req,res)=>res.json({service:'zaika-gateway',status:'OK'}));
const targets=[
 [['/api/auth','/api/orders','/api/admin'],process.env.USER_ORDER_SERVICE_URL||'http://localhost:5001'],
 [['/api/restaurants'],process.env.RESTAURANT_SERVICE_URL||'http://localhost:5002'],
 [['/api/tracking','/api/riders'],process.env.DELIVERY_SERVICE_URL||'http://localhost:5003']
];
for(const [paths,target] of targets)app.use(createProxyMiddleware({
 pathFilter:pathname=>paths.some(prefix=>pathname===prefix||pathname.startsWith(prefix+'/')),target,changeOrigin:true,
 proxyTimeout:10000,timeout:15000,
 on:{error:(err,req,res)=>{if(!res.headersSent)res.writeHead(502,{'Content-Type':'application/json'});res.end(JSON.stringify({message:'A service is temporarily unavailable. Please try again.'}));}}
}));
const web=path.resolve(__dirname,'../../web/dist');
app.use(express.static(web));
app.get('/{*path}',(req,res,next)=>{if(req.path.startsWith('/api/'))return next();res.sendFile(path.join(web,'index.html'));});
errors(app);
const server=app.listen(process.env.PORT||4000,()=>console.log('Zaika is available at http://localhost:'+(process.env.PORT||4000)));
process.on('SIGTERM',()=>server.close());
