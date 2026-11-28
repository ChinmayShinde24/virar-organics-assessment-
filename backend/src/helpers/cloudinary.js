import { v2 as cloudinary } from "cloudinary";

const configureCloudinary = () => {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
};

export const uploadToCloudinary = async (file, options = {}) => {
  configureCloudinary();

  const uploadOptions = {
    folder: "virar_organics",
    resource_type: "image",
    ...options,
  };

  if (Buffer.isBuffer(file)) {
    const result = await new Promise((resolve, reject) => {
      cloudinary.uploader
        .upload_stream(uploadOptions, (error, uploaded) => {
          if (error) return reject(error);
          resolve(uploaded);
        })
        .end(file);
    });

    return {
      url: result.secure_url,
      publicId: result.public_id,
    };
  }

  const result = await cloudinary.uploader.upload(file, uploadOptions);

  return {
    url: result.secure_url,
    publicId: result.public_id,
  };
};

export default cloudinary;
