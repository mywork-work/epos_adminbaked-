import express from 'express'
import {
  createOrder,
  getAllOrders,
  getOrderLogs,
  createOrderLogs,
  getOrderLogsById,
  getInvoiceHistory
} from '../../controllers/orderController/order.js'
import { authenticateToken } from '../../middleware/authenticate.js'
import { submitOrderToKitchen ,updateKdsStatus} from '../../controllers/orderController/kdsController.js'

const router = express.Router()

router.post('/confirm', authenticateToken, createOrder)
router.post('/submit', submitOrderToKitchen);
router.put('/status/:orderId', updateKdsStatus);

router.get('/', getAllOrders)
router.route('/logs').post(createOrderLogs).get(getOrderLogs)
router.get('/logs/:id', getOrderLogsById)
router.get('/invoice-history', authenticateToken, getInvoiceHistory)
export default router
