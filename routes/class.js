const express = require("express");
const router = express.Router();
const { createClass, addStudentToClass,deleteClass } = require("../controller/class");

// Teacher creates a class
router.get("/",(req,res)=>{
    console.log(req)
    return res.json("null")
})
router.post("/create-class", createClass);
router.post("/delete-class", deleteClass);

// Teacher adds a student to class by roll number
router.post("/add-student", addStudentToClass);


module.exports = router;
