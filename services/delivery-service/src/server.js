require('dotenv').config({path:require('node:path').resolve(__dirname,'../.env')});
const express=require('express');const mongoose=require('mongoose');
const {security,errors,authenticate,roles,fail}=require('@zaika/platform');
const Location=mongoose.model('DeliveryLocation',new mongoose.Schema({
 orderId:{type:Number,unique:true},riderId:Number,latitude:Number,longitude:Number,accuracy:Number,updatedAt:Date,
 expiresAt:{type:Date,expires:0}
}));
const app=express();security(app);app.use(express.json({limit:'16kb'}));
app.get('/health',(req,res)=>res.status(mongoose.connection.readyState===1?200:503).json({service:'zaika-delivery',status:mongoose.connection.readyState===1?'OK':'unavailable'}));
app.use('/api/riders',authenticate,roles('admin'),require('./routes/riderRoutes'));
app.use('/api/tracking',authenticate,roles('customer','restaurant','rider','admin'));
async function orderFor(req){
 if(!/^\d+$/.test(req.params.id))throw fail(400,'Invalid order ID');
 const response=await fetch(`${process.env.USER_ORDER_SERVICE_URL||'http://localhost:5001'}/api/orders/${req.params.id}`,{headers:{authorization:req.headers.authorization},signal:AbortSignal.timeout(5000)});
 if(!response.ok)throw fail(response.status===404?404:403,'Order is not accessible');
 return (await response.json()).order;
}
app.get('/api/tracking/:id',async(req,res)=>{
 const order=await orderFor(req);
 if(!['READY','PICKED_UP'].includes(order.status))return res.json({location:null,status:order.status});
 const location=await Location.findOne({orderId:order.id,riderId:order.rider_id}).select('-_id -__v -expiresAt');
 res.set('Cache-Control','no-store').json({location,status:order.status});
});
app.put('/api/tracking/:id',roles('rider'),async(req,res)=>{
 const order=await orderFor(req);
 if(order.rider_id!==req.user.id||!['READY','PICKED_UP'].includes(order.status))throw fail(403,'Only the assigned rider can share an active delivery location');
 const {latitude,longitude,accuracy}=req.body;
 if(!Number.isFinite(latitude)||Math.abs(latitude)>90||!Number.isFinite(longitude)||Math.abs(longitude)>180||!Number.isFinite(accuracy)||accuracy<0||accuracy>100000)throw fail(400,'Invalid coordinates');
 const location=await Location.findOneAndUpdate({orderId:order.id},{riderId:req.user.id,latitude,longitude,accuracy,updatedAt:new Date(),expiresAt:new Date(Date.now()+86400000)},{upsert:true,new:true,runValidators:true});
 res.json({location});
});
errors(app);
async function start(){
 await mongoose.connect(process.env.MONGO_URI,{dbName:process.env.DELIVERY_DB_NAME||'zaika_delivery'});
 const server=app.listen(process.env.PORT||5003,()=>console.log('Zaika delivery service ready'));
 const shutdown=()=>server.close(()=>mongoose.disconnect().then(()=>process.exit(0)));
 process.on('SIGTERM',shutdown);process.on('SIGINT',shutdown);
}
if(require.main===module)start().catch(err=>{console.error(err.message);process.exit(1);});
module.exports=app;