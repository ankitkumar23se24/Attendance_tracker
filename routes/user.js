const express = require("express");
const router = express.Router();

const {
  handleUserSignup,
  handleUserLogin,
} = require("../controller/user");

const { isAuthenticated } = require("../middlewares/auth");

// Signup
router.post("/signup", handleUserSignup);

// Login
router.post("/login", handleUserLogin);

// Logout
router.get("/logout", isAuthenticated, (req, res) => {
  req.session.destroy(() => {
    res.redirect("/login");
  });
});

module.exports = router;
