import express from "express";
import { registerTable, getAllAvailableTables, deleteTable } from "../../controllers/tableController/table.js";
import { authenticateToken } from '../../middleware/authenticate.js'
const router = express.Router();

router.post("/register",authenticateToken, registerTable); 
router.get("/all", authenticateToken,getAllAvailableTables); 
router.delete("/delete/:id", deleteTable); 

export default router;
