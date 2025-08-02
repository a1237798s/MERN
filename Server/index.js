const express = require("express");
const app = express();
const dotenv = require("dotenv");
const mongoose = require("mongoose");
dotenv.config();
const passport = require("passport");
require("./config/passport")(passport);
const authRoute = require("./routes").auth;
const courseRoute = require("./routes").course;
const cors = require("cors");

//連結mongoDB
mongoose
  .connect("mongodb://localhost:27017/GoogleDB")
  .then(() => {
    console.log("連線到MongoDB");
  })
  .catch((e) => {
    console.log(e);
  });

// middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors());

app.use("/api/user", authRoute);
//course route 應該被JWT保護
//如果req header 內部沒有JWT，則req就會被視為是unauthorized
app.use(
  "/api/courses",
  passport.authenticate("jwt", { session: false }),
  courseRoute
);

app.listen(8080, () => {
  console.log("伺服器正運行在 8080 port");
});
