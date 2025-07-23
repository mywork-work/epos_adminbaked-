import { getIO } from '../../config/socket.js';
import Kds from '../../models/Kds.js';

// Create and emit new order to kitchen
import { emitToOutlet } from '../../config/socket.js';

// Submit order to kitchen
export const submitOrderToKitchen = async (req, res) => {
  try {
    const { orderId, tableNo, items, orderType, outletId } = req.body;

    if (!orderId || !tableNo || !Array.isArray(items) ) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    const structuredItems = items.map(item => ({
      name: item.title,
      size: item.variation,
      quantity: item.quantity,
      isDeal: item.isdeal,
      flavor: item.flavor,
    }));

    const kdsRecord = await Kds.create({
      orderId,
      tableNo,
      orderType,
      outletId, 
      items: structuredItems,
    });

    emitToOutlet(outletId, 'newOrder', {
      orderNo: orderId,
      tableNo,
      orderType,
      status: kdsRecord.status,
      items: structuredItems,
    });

    return res.status(201).json({
      message: 'Order saved and sent to kitchen',
      order: kdsRecord,
    });

  } catch (error) {
    console.error('❌ KDS Error:', error);
    return res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Update order status
export const updateKdsStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const { orderId } = req.params;

    if (!orderId || !status) {
      return res.status(400).json({ message: 'orderId and status are required' });
    }

    const kdsOrder = await Kds.findOne({ where: { orderId } });

    if (!kdsOrder) {
      return res.status(404).json({ message: 'Order not found in KDS' });
    }

    kdsOrder.status = status;
    await kdsOrder.save();

    emitToOutlet(kdsOrder.outletId, 'orderStatusUpdated', {
      orderNo: kdsOrder.orderId,
      tableNo: kdsOrder.tableNo,
      orderType: kdsOrder.orderType,
      status: kdsOrder.status,
      items: kdsOrder.items,
    });

    return res.status(200).json({
      message: 'Order status updated successfully',
      updatedOrder: kdsOrder,
    });

  } catch (error) {
    console.error('❌ Status Update Error:', error);
    return res.status(500).json({ message: 'Server error', error: error.message });
  }
};
