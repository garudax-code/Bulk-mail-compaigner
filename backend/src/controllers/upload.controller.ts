import { Request, Response } from "express";
import { cloudinary } from "../config/cloudinary";
import type { Multer } from "multer";
import { Readable } from "stream";

interface MulterRequest extends Request {
  file?: Express.Multer.File;
}

export async function uploadImage(
  req: MulterRequest,
  res: Response
) 
{
  try {
    console.log("BODY:", req.body);
    console.log("FILE:", req.file);

    if (!req.file) {
      return res.status(400).json({
        message: "Image missing"
      });
    }
    const result =
      await new Promise<any>((resolve, reject) => {
        const stream =
          cloudinary.uploader.upload_stream(
            {
              folder: "spectent-mailer"
            },
            (error, result) => {
              if (error) {
                reject(error);
              } else {
                resolve(result);
              }
            }
          );
        stream.end(req.file!.buffer);
      });
    return res.json({
      url: result.secure_url,
      publicId: result.public_id
    });
  }catch (error: any) {
  console.dir(error, { depth: null });

  return res.status(500).json({
    message: error?.message ?? "Cloudinary upload failed"
  });
}

}