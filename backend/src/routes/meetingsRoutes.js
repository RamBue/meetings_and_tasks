import express from "express";

import {
  getMeetings,
  getMeetingById,
  createMeeting,
  updateMeeting,
  deleteMeeting,
  uploadMeetingProtocol,
  downloadMeetingProtocol,
  deleteMeetingProtocol,
} from "../controllers/meetingsController.js";
import { validateObjectId } from "../middleware/validateObjectId.js";
import { uploadProtocolPdf } from "../middleware/upload.js";


const router = express.Router();

// GET all meetings
router.get("/", getMeetings);

// GET single meeting
router.get("/:id", validateObjectId, getMeetingById);

// CREATE meeting
router.post("/", createMeeting);

// UPDATE meeting
router.put("/:id", validateObjectId, updateMeeting);

// DELETE meeting
router.delete("/:id", validateObjectId, deleteMeeting);

// UPLOAD meeting protocol PDF
router.post(
  "/:id/protocol",
  validateObjectId,
  (req, res, next) => {
    uploadProtocolPdf.single("pdf")(req, res, (err) => {
      if (err) {
        if (err.code === "LIMIT_FILE_SIZE") {
          return res
            .status(413)
            .json({ message: "File too large", code: "file_too_large" });
        }
        if (err.code === "NOT_PDF") {
          return res
            .status(400)
            .json({ message: "Only PDF files are allowed", code: "not_pdf" });
        }
        return res.status(400).json({ message: "Invalid upload" });
      }
      next();
    });
  },
  uploadMeetingProtocol,
);

// DOWNLOAD meeting protocol PDF
router.get(
  "/:id/protocol/download",
  validateObjectId,
  downloadMeetingProtocol,
);

// DELETE meeting protocol PDF
router.delete("/:id/protocol", validateObjectId, deleteMeetingProtocol);

export default router;
