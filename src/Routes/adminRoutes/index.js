import express from 'express'
const router = express.Router()
import { createPlan, getAllPlans ,deletePlans } from '../../controllers/superAdmin/plan.js'

router.post('/', createPlan);      
router.get('/',getAllPlans);    
router.delete('/:id', deletePlans);


export default router;
