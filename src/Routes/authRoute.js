import { Router } from 'express';
import * as auth from '../controllers/authController.js';
import createCashier from '../controllers/cashierRegister.js';
import { authenticateToken } from '../middleware/authenticate.js';

import {createManager,getAllUsersWithRoles} from '../controllers/managerCreate.js';
import { checkPermission } from '../middleware/checkDynamicPermission.js';
import { createAdmin,getBusinessOverview ,blockUser, getAdminOverview,unblockUser, getBusinessSubscription,getAllInvoicesWithSummary, updateInvoiceStatus, generateInvoicePDF} from '../controllers/Admincreated.js';


const router = Router();

router.post('/register', auth.register);
router.post('/login', auth.login);
router.post('/reset-password', auth.resetPassword);
router.post("/addCashier",authenticateToken,createCashier)

//admin
router.post("/adminRegister",authenticateToken,createAdmin)
router.get('/overview', authenticateToken,getBusinessOverview)
router.get('/subscription', authenticateToken,getBusinessSubscription)
router.get('/deshbord', getAdminOverview)
router.get('/invice', getAllInvoicesWithSummary)

router.patch('/updateInvoiceStatus', updateInvoiceStatus);
router.get('/invoice/:invoiceId/pdf', generateInvoicePDF)
router.patch('/block-user/:id', blockUser)
router.patch('/unblock-user/:id', unblockUser)
router.post("/managerRegister",authenticateToken,createManager)
router.get("/listUser",authenticateToken,getAllUsersWithRoles)
export default router;
