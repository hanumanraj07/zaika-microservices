const mongoose = require("mongoose");
const createRiderSchema = require("./createRiderSchema");

module.exports = mongoose.model("Rider", createRiderSchema(mongoose));
