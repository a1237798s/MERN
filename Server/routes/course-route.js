const router = require("express").Router();
const Course = require("../models").course;

const courseValidation = require("../validation").courseValidation;

router.use((req, res, next) => {
  console.log("course router正在接受一個req...");
  next();
});

//獲得系統中所有課程
router.get("/", async (req, res) => {
  try {
    let courseFound = await Course.find({})
      //這邊可以用populate抓到user資料是因為在Course的Schema中的instructor欄位有加入ref的關聯
      .populate("instructor", ["username", "email"])
      .exec();
    return res.send(courseFound);
  } catch (error) {
    return res.status(500).send(error);
  }
});

//用講師ID尋找課程
router.get("/instructor/:_instructor_id", async (req, res) => {
  let { _instructor_id } = req.params;
  try {
    let courseFound = await Course.find({
      instructor: _instructor_id,
    })
      .populate("instructor", ["uername", "email"])
      .exec();

    return res.send(courseFound);
  } catch (error) {
    console.log(error);
  }
});

//用課程名稱找課程
router.get("/findByName/:name", async (req, res) => {
  let { name } = req.params;
  try {
    let courseFound = await Course.find({
      title: { $regex: name, $options: "i" }, // i 表示不分大小寫
    })
      .populate("instructor", ["email", "username"])
      .exec();
    return res.send(courseFound);
  } catch (error) {
    return res.status(500).send(error);
  }
});

//用學生ID註冊過的課程
router.get("/student/:_student_id", async (req, res) => {
  let { _student_id } = req.params;
  try {
    let courseFound = await Course.find({
      student: _student_id,
    })
      .populate("instructor", ["uername", "email"])
      .exec();

    return res.send(courseFound);
  } catch (error) {
    console.log(error);
  }
});

//用ID尋找課程
router.get("/:_id", async (req, res) => {
  let { _id } = req.params;
  try {
    let courseFound = await Course.findOne({ _id })
      .populate("instructor", ["email"])
      .exec();
    return res.send(courseFound);
  } catch (error) {
    return res.status(500).send(error);
  }
});

//學生註冊課程
router.post("/enroll/:_id", async (req, res) => {
  let { _id } = req.params;
  try {
    let course = await Course.findOne({ _id }).exec();
    course.student.push(req.user._id);
    await course.save();
    return res.send("註冊完成");
  } catch (error) {
    return res.status(500).send(error);
  }
});

router.post("/", async (req, res) => {
  //驗證數據符合規範
  let { error } = courseValidation(req.body);
  if (error) return res.status(400).send(error.details[0].message);
  if (req.user.isStudent()) {
    return res.status(400).send("只有講師才能發布新課程，若你已經是講師");
  }

  let { title, description, price } = req.body;
  try {
    let newCourse = new Course({
      title,
      description,
      price,
      instructor: req.user._id,
    });

    let saveCourse = await newCourse.save();

    return res.send({
      message: "新課程已經保存",
      saveCourse,
    });
  } catch (error) {
    return res.status(500).send("無法創建課程" + error);
  }
});

//更改課程
router.patch("/:_id", async (req, res) => {
  let { error } = courseValidation(req.body);
  if (error) return res.status(400).send(error.details[0].message);

  let { _id } = req.params;
  //確認課程存在
  try {
    let courseFound = await Course.findOne({ _id });
    if (!courseFound) {
      return res.status(400).send("找不到課程內容，無法更新課程內容");
    }

    //使用者必須是此課程講師才能編輯課程
    if (courseFound.instructor.equals(req.user._id)) {
      let updatedCourse = await Course.findOneAndUpdate({ _id }, req.body, {
        new: true,
        runValidators: true,
      });

      return res.send({ message: "課程已經被更新成功", updatedCourse });
    } else {
      return res.status(403).send("只有此課程講師才能編輯課程");
    }
  } catch (error) {
    return res.status(500).send(e);
  }
});

//刪除課程
router.delete("/:_id", async (req, res) => {
  let { _id } = req.params;
  //確認課程存在
  try {
    let courseFound = await Course.findOne({ _id });
    if (!courseFound) {
      return res.status(400).send("找不到課程，無法刪除課程");
    }

    //使用者必須是此課程講師才能刪除課程
    if (courseFound.instructor.equals(req.user._id)) {
      let deleteCourse = await Course.findOneAndDelete({ _id }, req.body, {
        new: true,
        runValidators: true,
      });

      return res.send({ message: "課程已經被刪除成功", deleteCourse });
    } else {
      return res.status(403).send("只有此課程講師才能刪除課程");
    }
  } catch (error) {
    return res.status(500).send(e);
  }
});

module.exports = router;
