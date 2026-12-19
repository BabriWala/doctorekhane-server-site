const router = require("express").Router();
const { protect, adminOnly } = require("../middleware/auth");
const controller = require("../controllers/blogController");

const upload = require('multer')({ limits: { fileSize: 8 * 1024 * 1024, files: 1 } });
router.post('/cover', protect, adminOnly, upload.single('cover'), async (req,res) => {
  const fs = require('node:fs/promises');
  const path = require('node:path');
  const sharp = require('sharp');
  if (!req.file) return res.sendStatus(400);
  let image;
  try {
    const input = sharp(req.file.buffer, { limitInputPixels: 40000000 });
    if (!['jpeg','png','webp'].includes((await input.metadata()).format)) return res.sendStatus(400);
    image = await input.rotate().resize({width:1440,height:1440,fit:'inside',withoutEnlargement:true}).webp({quality:85}).toBuffer();
  } catch { return res.sendStatus(400); }
  const dir = path.join(__dirname,'../uploads/blogs');
  await fs.mkdir(dir,{recursive:true});
  const file = require('node:crypto').randomUUID()+'.webp';
  await fs.writeFile(path.join(dir,file),image);
  res.status(201).json({thumbnail:'/uploads/blogs/'+file});
});
router.get("/", controller.listBlogs);
router.get("/admin", protect, adminOnly, controller.listAdminBlogs);
router.get("/:slug", controller.getBlog);
router.post("/", protect, adminOnly, controller.createBlog);
router.put("/:id", protect, adminOnly, controller.updateBlog);
router.delete("/:id", protect, adminOnly, controller.deleteBlog);

module.exports = router;
