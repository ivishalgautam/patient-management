import { useState } from "react";
import http from "@/utils/http";
import { toast } from "@/lib/toast";
import { endpoints } from "@/utils/endpoints";

const useFileHandler = () => {
  const [image, setImage] = useState(null);

  const uploadFile = async (file, url) => {
    try {
      const formData = new FormData();
      formData.append("file", file);

      const data = await http("multipart").post(url, formData, true);
      const response = { data };

      return response.data[0];
    } catch (error) {
      console.error("Error uploading file:", error);
      throw new Error(error?.response?.data?.message || "File upload failed");
    }
  };

  const deleteFile = async (filePath, setValue, name) => {
    try {
      const deleteUrl = `${endpoints.files.getFiles}?file_path=${encodeURIComponent(filePath)}`;
      await http().delete(deleteUrl);

      setImage(null);
      typeof setValue === "function" && setValue(name, "");
      return true;
    } catch (error) {
      console.error("Error deleting file:", error);
      toast.error(error?.message || "Error deleting image");
      throw error;
    }
  };

  const handleFileChange = async (
    event,
    name, //name is the form name key
    setValue,
    handleUpdate,
    type = "create",
  ) => {
    try {
      const selectedFile = event.target.files[0];
      const uploadUrl = endpoints.files.upload;
      const file = await uploadFile(selectedFile, uploadUrl);

      if (image) {
        const deleteUrl = endpoints.files.getFiles;
        await deleteFile(image, deleteUrl);
      }
      setImage(file);
      setValue(name, file);

      if (type === "edit") {
        handleUpdate({ [name]: file });
      }
    } catch (error) {
      console.error("Error handling file change:", error);
    }
  };

  return { handleFileChange, deleteFile, image, setImage };
};

export default useFileHandler;
