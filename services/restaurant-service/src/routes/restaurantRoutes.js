const router=require('express').Router();
const mongoose=require('mongoose');
const {authenticate,roles,fail}=require('@zaika/platform');
const Restaurant=require('../models/Restaurant');
const Food=require('../models/Food');
async function owner(req,res,next){
 const restaurant=await Restaurant.findById(req.params.id);
 if(!restaurant) throw fail(404,'Restaurant not found');
 if(restaurant.ownerId!==req.user.id) throw fail(403,'You do not own this restaurant');
 req.restaurant=restaurant; next();
}
function restaurantInput(body){
 const {name,address,cuisine='Indian',description='',image='',isPureVeg=false}=body;
 if(typeof name!=='string'||!name.trim()||name.length>100||typeof address!=='string'||address.length<5||address.length>300||typeof cuisine!=='string'||cuisine.length>100||typeof description!=='string'||description.length>1000||typeof image!=='string'||(image&&!/^https:\/\//.test(image))||typeof isPureVeg!=='boolean') throw fail(400,'Enter valid restaurant details');
 return {name:name.trim(),address:address.trim(),cuisine,description,image,isPureVeg};
}
function foodInput(body){
 const {name,price,category='Menu',description='',image='',isVeg=true,available=true}=body;
 if(typeof name!=='string'||!name.trim()||name.length>100||typeof price!=='number'||!Number.isFinite(price)||price<=0||price>10000||typeof category!=='string'||category.length>80||typeof description!=='string'||description.length>1000||typeof image!=='string'||(image&&!/^https:\/\//.test(image))||typeof isVeg!=='boolean'||typeof available!=='boolean') throw fail(400,'Enter a valid item name and price');
 return {name:name.trim(),price:Math.round(price*100)/100,category,description,image,isVeg,available};
}
router.get('/',async(req,res)=>{
 const restaurants=await Restaurant.find().sort({createdAt:-1}).limit(250);
 res.json({restaurants});
});
router.get('/mine',authenticate,roles('restaurant'),async(req,res)=>res.json({restaurants:await Restaurant.find({ownerId:req.user.id})}));
router.post('/',authenticate,roles('restaurant'),async(req,res)=>{
 const restaurant=await Restaurant.create({...restaurantInput(req.body),ownerId:req.user.id});
 res.status(201).json({restaurant});
});
router.param('id',(req,res,next,id)=>{if(!mongoose.isValidObjectId(id)) throw fail(400,'Invalid restaurant ID');next();});
router.get('/:id',async(req,res)=>{const restaurant=await Restaurant.findById(req.params.id);if(!restaurant)throw fail(404,'Restaurant not found');res.json({restaurant});});
router.patch('/:id',authenticate,roles('restaurant'),owner,async(req,res)=>{
 if(typeof req.body.isOpen!=='boolean')throw fail(400,'isOpen must be a boolean');
 req.restaurant.isOpen=req.body.isOpen;await req.restaurant.save();res.json({restaurant:req.restaurant});
});
router.get('/:id/foods',async(req,res)=>res.json({foods:await Food.find({restaurantId:req.params.id}).sort({category:1,name:1}).limit(500)}));
router.post('/:id/foods',authenticate,roles('restaurant'),owner,async(req,res)=>{
 const food=await Food.create({...foodInput(req.body),restaurantId:req.params.id});res.status(201).json({food});
});
router.patch('/:id/foods/:foodId',authenticate,roles('restaurant'),owner,async(req,res)=>{
 if(!mongoose.isValidObjectId(req.params.foodId))throw fail(400,'Invalid food ID');
 const food=await Food.findOneAndUpdate({_id:req.params.foodId,restaurantId:req.params.id},foodInput(req.body),{new:true,runValidators:true});
 if(!food)throw fail(404,'Food not found');res.json({food});
});
module.exports=router;