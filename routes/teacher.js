const express = require("express");
const router = express.Router();
const { getTeacherDashboard } = require("../controller/teacher");
const { isAuthenticated, isTeacher } = require("../middlewares/auth");

router.get("/dashboard", isAuthenticated, isTeacher, getTeacherDashboard);

module.exports = router;
