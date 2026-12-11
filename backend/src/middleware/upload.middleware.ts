import multer from "multer";
import path from "path";
import fs from "fs";

const uploadDir = path.join(process.cwd(), "temp/csv");

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, {
    recursive: true,
  });
}

const storage = multer.diskStorage({

  destination: (_req,file,cb)=>{
    cb(null, uploadDir);
  },


  filename: (_req,file,cb)=>{
    const unique =
      Date.now() + "-" + file.originalname;

    cb(null,unique);
  }

});


export const csvUpload = multer({

 storage,

 limits:{
   fileSize:40 * 1024 * 1024
 },

 fileFilter:(_req,file,cb)=>{

   if(
    file.mimetype === "text/csv" ||
    file.originalname.endsWith(".csv")
   ){
     cb(null,true);
   }
   else{
     cb(new Error("Only CSV allowed"));
   }

 }

});



export const imageUpload = multer({

 storage: multer.memoryStorage(),

 limits:{
   fileSize:10 * 1024 * 1024
 },

 fileFilter:(_req,file,cb)=>{

   if(file.mimetype.startsWith("image/")){
     cb(null,true);
   }
   else{
     cb(new Error("Only images allowed"));
   }

 }
});
