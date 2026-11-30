const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const userModel = require('../models/userModel');

const createToken = (user) => jwt.sign(
  {},
  process.env.JWT_SECRET,
  {
    algorithm: 'HS256',
    subject:String(user.id),
    expiresIn:'1h',
  }
);

const register = async(req , res, next)=>{
  try{
    const {name,email , password}= req.body || {};
  }
}