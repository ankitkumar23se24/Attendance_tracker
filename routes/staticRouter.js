const express = require("express");
 const router =express.Router()
router.get("/", async (req, res) => {
    return res.render("home",{user:null})
});

router.get("/login", (req, res) => {
  return res.render("login");
});

router.get("/signup", (req, res) => {
  return res.render("signup");
});

router.post("/logout", (req, res) => {
  return res.render("home");
});


module.exports =router;