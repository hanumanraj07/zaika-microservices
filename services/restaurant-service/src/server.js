require('dotenv').config({path:require('node:path').resolve(__dirname,'../.env')});
const express=require('express');
const mongoose=require('mongoose');
const {security,errors}=require('@zaika/platform');
const app=express(); security(app); app.use(express.json({limit:'100kb'}));
app.get('/health',(req,res)=>res.status(mongoose.connection.readyState===1?200:503).json({service:'zaika-restaurants',status:mongoose.connection.readyState===1?'OK':'unavailable'}));
app.use('/api/restaurants',require('./routes/restaurantRoutes')); errors(app);
async function start(){
 await mongoose.connect(process.env.MONGO_URI);
 const stopInbox=require('./rabbitmq/inbox').start();
 const server=app.listen(process.env.PORT||5002,()=>console.log('Zaika restaurant service ready'));
 const shutdown=()=>{stopInbox();server.close(()=>mongoose.disconnect().then(()=>process.exit(0)));};
 process.on('SIGTERM',shutdown); process.on('SIGINT',shutdown);
}
if(require.main===module) start().catch(err=>{console.error(err.message);process.exit(1);});
module.exports=app;
