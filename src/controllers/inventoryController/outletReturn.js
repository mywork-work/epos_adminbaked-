import {
  Outlet,
  StockIn,
  Recipe,
  RecipeItem,
  StoreWastage,
  OutletWastage,
  InventoryItem,
  InventoryCatagory,
  TransferStock,
  User,
  Sections,
  returnStock,
  Supplier,
  Role,
  Units,
  MenuItem,
  OrderItem,
} from '../../models/inventeryRelations.js'
import MenuItemVariation from '../../models/menuItemVariation.js'
import Order from '../../models/order.js'

import OutletCount from '../../models/outletCount.js'

import StoreStock from '../../models/storeStock.js'

export const returnStocks = async (req, res) => {
  try {
    const { outletId, inventoryItemId, quantity, remarks, sectionId, returnDate } = req.body

    if (!outletId || !inventoryItemId || !quantity || !returnDate) {
      return res.status(400).json({ message: 'Missing required fields.' })
    }

    const parsedQuantity = parseFloat(quantity)
    if (isNaN(parsedQuantity) || parsedQuantity <= 0) {
      return res.status(400).json({ message: 'Quantity must be a positive number.' })
    }

    const outletStock = await OutletCount.findOne({
      where: { outletId, inventoryItemId },
    })

    if (!outletStock || parseFloat(outletStock.quantity) < parsedQuantity) {
      return res.status(400).json({ message: 'Not enough stock in outlet to return.' })
    }

    const inventoryItem = await InventoryItem.findOne({
      where: { id: inventoryItemId },
    })

    if (!inventoryItem) {
      return res.status(404).json({ message: 'Inventory item not found.' })
    }

    const purchaseRate = parseFloat(inventoryItem.lastPurchasePrice || 0)
    const itemCode = inventoryItem.code
    const totalReturn = (parsedQuantity * purchaseRate).toFixed(2)
    // Get the unit name from purchaseUnitId
    const unitRecord = await Units.findByPk(inventoryItem.purchaseUnitId)
    const unitName = unitRecord?.name || ''

    const createdBy = req.user?.id
    if (!createdBy) {
      return res.status(401).json({ message: 'Unauthorized: Missing user info.' })
    }

    // Update outlet stock
    outletStock.quantity = parseFloat(outletStock.quantity || 0) - parsedQuantity
    outletStock.totalPurchase = parseFloat(outletStock.totalPurchase || 0) - parseFloat(totalReturn)
    await outletStock.save()

    // Update or create store stock
    const storeStock = await StoreStock.findOne({
      where: { inventoryItemId },
    })

    if (storeStock) {
      storeStock.quantity = parseFloat(storeStock.quantity || 0) + parsedQuantity
      await storeStock.save()
    } else {
      await StoreStock.create({
        inventoryItemId,
        quantity: parsedQuantity,
      })
    }

    // Create return record
    const returnRecord = await returnStock.create({
      outletId,
      sectionId,
      returnDate,
      remarks,
      createdBy,
      inventoryItemId,
      quantity: parsedQuantity,
      purchaseRate,
      code: itemCode,
      totalReturn,
      unit: unitName,
    })

    return res.status(201).json({
      message: 'Stock successfully returned from outlet to store.',
      data: returnRecord,
    })
  } catch (error) {
    console.error('Error in returnStock:', error)
    return res.status(500).json({ message: 'Server error', error: error.message })
  }
}

export const getAllReturnStocks = async (req, res) => {
  try {
    const userId = req.user.id;

    // 🔁 Recursive function to get all child user IDs
    const fetchAllChildUserIds = async (parentIds) => {
      const directChildren = await User.findAll({
        where: { addedBy: { [Op.in]: parentIds } },
        attributes: ['id'],
      });

      const childIds = directChildren.map(user => user.id);
      if (childIds.length === 0) return [];

      const deeper = await fetchAllChildUserIds(childIds);
      return [...childIds, ...deeper];
    };

    // 👥 Get current user and all child user IDs
    const childIds = await fetchAllChildUserIds([userId]);
    const allUserIds = [userId, ...childIds];

    // 📦 Fetch return stock data created by these users
    const returnStocks = await returnStock.findAll({
      where: {
        createdBy: { [Op.in]: allUserIds },
      },
      include: [
        {
          model: Outlet,
          as: 'outlet',
          attributes: ['name'],
        },
        {
          model: InventoryItem,
          as: 'inventoryItem',
          attributes: ['name'],
        },
        {
          model: Sections,
          as: 'section',
          attributes: ['name'],
        },
        {
          model: User,
          as: 'createdByUser',
          attributes: ['userName'],
        },
      ],
      order: [['returnDate', 'DESC']],
    });

    // 🧾 Format data
    const formattedData = returnStocks.map((stock) => ({
      user: stock.createdByUser?.userName || '',
      section: stock.section?.name || '',
      item: stock.inventoryItem?.name || '',
      purchaseRate: stock.purchaseRate,
      quantity: stock.quantity,
      totalReturn: stock.totalReturn,
      returnDate: stock.returnDate,
      remarks: stock.remarks,
      outlet: stock.outlet?.name || '',
    }));

    return res.status(200).json({
      message: 'Return stock data fetched successfully.',
      data: formattedData,
    });

  } catch (error) {
    console.error('❌ Error fetching return stocks:', error);
    return res.status(500).json({
      message: 'Server error',
      error: error.message,
    });
  }
};


export const getAllReturnStocksReports = async (req, res) => {
  try {
    const { sectionId, inventoryItemId, categoryId, fromDate, toDate } = req.query
    const createdBy = req.user.id

    const whereClause = { createdBy }

    if (sectionId) {
      whereClause.sectionId = sectionId
    }

    if (inventoryItemId) {
      whereClause.inventoryItemId = inventoryItemId
    }

    if (categoryId) {
      whereClause['$inventoryItem.categoryId$'] = categoryId
    }

    if (fromDate && toDate) {
      whereClause.returnDate = {
        [Sequelize.Op.between]: [new Date(fromDate), new Date(toDate)],
      }
    }

    const returnStocks = await returnStock.findAll({
      where: whereClause,
      include: [
        {
          model: Outlet,
          as: 'outlet',
          attributes: ['name'],
        },
        {
          model: InventoryItem,
          as: 'inventoryItem',
          attributes: ['name'],
          include: [
            {
              model: InventoryCatagory,
              as: 'category',
              attributes: ['name'],
            },
          ],
        },
        {
          model: Sections,
          as: 'section',
          attributes: ['name'],
        },
        {
          model: User,
          as: 'createdByUser',
          attributes: ['userName'],
        },
      ],
      order: [['returnDate', 'DESC']],
    })

    const formattedData = returnStocks.map((stock) => ({
      user: stock.createdByUser?.userName || '',
      section: stock.section?.name || '',
      item: stock.inventoryItem?.name || '',
      category: stock.inventoryItem?.category?.name || '',
      purchaseRate: stock.purchaseRate,
      quantity: stock.quantity,
      totalReturn: stock.totalReturn,
      returnDate: stock.returnDate,
      remarks: stock.remarks,
      outlet: stock.outlet?.name || '',
    }))

    return res.status(200).json({
      message: 'Return stock data fetched successfully.',
      data: formattedData,
    })
  } catch (error) {
    console.error('Error fetching return stocks:', error)
    return res.status(500).json({ message: 'Server error', error: error.message })
  }
}
//...............all in one reports .................................
// controller/universalReportController
import { Op } from 'sequelize'

export const formatToUniversalStructure = (entry) => ({
  date: entry.date || '',
  grnNo: entry.grnNo || '',
  outlet: entry.outlet || '',
  section: entry.section || '',
  item: entry.item || '',
  itemCode: entry.itemCode || '',
  category: entry.category || '',
  supplier: entry.supplier || '',
  unit: entry.unit || '',
  quantity: entry.quantity || 0,
  rate: entry.rate || '0.00',
  total: entry.total || '0.00',
  createdBy: entry.createdBy || '',
  remarks: entry.remarks || '',
})

// controllers/reportController.js

export const getUniversalReport = async (req, res) => {
  try {
    const { type, fromDate, toDate } = req.query
    const userId = req.user.id
    let where = {}

    if (type === 'outletOut') {
      where.userId = userId // specific to OrderItem table
    } else {
      where.createdBy = userId // for all others
    }

    if (fromDate && toDate) {
      const dateField =
        type === 'storeWastage'
          ? 'createdDate'
          : type === 'outletSales' || type === 'outletOut'
            ? 'saleDate'
            : type === 'returnStock'
              ? 'returnDate'
              : 'grnDate'

      where[dateField] = {
        [Op.between]: [new Date(fromDate), new Date(toDate)],
      }
    }

    let data = [],
      message = '',
      reportType = type

    switch (type) {
      case 'stockIn': {
        const records = await StockIn.findAll({
          where,
          include: [
            { model: Supplier, as: 'Supplier', attributes: ['name'] },
            {
              model: InventoryItem,
              as: 'InventoryItem',
              attributes: ['name', 'code'],
              include: [
                { model: InventoryCatagory, as: 'category', attributes: ['name'] },
                { model: Units, as: 'purchaseUnit', attributes: ['name'] },
              ],
            },
            { model: User, as: 'CreatedBy', attributes: ['userName'] },
          ],
          order: [['grnDate', 'DESC']],
        })

        data = records.map((r) =>
          formatToUniversalStructure({
            date: r.grnDate,
            grnNo: r.grnNo,
            item: r.InventoryItem?.name,
            itemCode: r.InventoryItem?.code,
            category: r.InventoryItem?.category?.name,
            unit: r.InventoryItem?.purchaseUnit?.name,
            supplier: r.Supplier?.name,
            quantity: r.quantity,
            rate: parseFloat(r.purchaseRate).toFixed(2),
            total: parseFloat(r.totalPurchase).toFixed(2),
            createdBy: r.CreatedBy?.userName,
          }),
        )
        message = 'Stock-in report generated successfully'
        break
      }

      case 'transferStock': {
        const records = await TransferStock.findAll({
          where,
          include: [
            { model: Outlet, as: 'outlet', attributes: ['name'] },
            { model: Sections, as: 'section', attributes: ['name'] },
            {
              model: InventoryItem,
              as: 'InventoryItem',
              attributes: ['name', 'code'],
              include: [
                { model: InventoryCatagory, as: 'category', attributes: ['name'] },
                { model: Units, as: 'purchaseUnit', attributes: ['name'] },
              ],
            },
            { model: User, as: 'CreatedBy', attributes: ['userName'] },
          ],
          order: [['createdAt', 'DESC']],
        })

        data = records.map((r) =>
          formatToUniversalStructure({
            date: r.creditDate,
            outlet: r.outlet?.name,
            unit: r.InventoryItem?.purchaseUnit?.name,
            section: r.section?.name,
            item: r.InventoryItem?.name,
            itemCode: r.InventoryItem?.code,
            category: r.InventoryItem?.category?.name,
            quantity: r.quantity,
            rate: parseFloat(r.purchaseRate).toFixed(2),
            total: parseFloat(r.totalPurchase).toFixed(2),
            createdBy: r.CreatedBy?.userName,
          }),
        )
        message = 'Stock transfer report generated successfully'
        break
      }

      case 'storeWastage': {
        const records = await StoreWastage.findAll({
          where,
          include: [
            {
              model: InventoryItem,
              as: 'inventoryItem',
              attributes: ['name'],
              include: [
                { model: InventoryCatagory, as: 'category', attributes: ['name'] },
                { model: Units, as: 'purchaseUnit', attributes: ['name'] },
              ],
            },
            { model: User, as: 'createdByUser', attributes: ['userName'] },
          ],
          order: [['createdAt', 'DESC']],
        })

        data = records.map((r) =>
          formatToUniversalStructure({
            date: r.createdDate,
            unit: r.saleUnit,
            item: r.inventoryItem?.name,
            category: r.inventoryItem?.category?.name,
            quantity: r.rawWastage,
            total: r.totalCostWastage,
            rate: r.unitCost,
            createdBy: r.createdByUser?.userName,
            remarks: r.remarks,
          }),
        )
        message = 'Store wastage report generated successfully'
        break
      }

      case 'outletWastage': {
        const records = await OutletWastage.findAll({
          where,
          include: [
            { model: Outlet, as: 'outlet', attributes: ['name'] },
            { model: Sections, as: 'wastageSection', attributes: ['name'] },
            {
              model: InventoryItem,
              as: 'inventoryItem',
              attributes: ['name'],
              include: [{ model: InventoryCatagory, as: 'category', attributes: ['name'] }],
            },
            { model: User, as: 'createdByUser', attributes: ['userName'] },
          ],
          order: [['createdAt', 'DESC']],
        })

        data = records.map((r) =>
          formatToUniversalStructure({
            date: r.createdAt,
            outlet: r.outlet?.name,
            rate: r.unitCost,
            unit: r.saleUnit,
            section: r.wastageSection?.name,
            item: r.inventoryItem?.name,
            category: r.inventoryItem?.category?.name,
            quantity: r.rawWastage,
            total: r.totalCostWastage,
            createdBy: r.createdByUser?.userName,
            remarks: r.remarks,
          }),
        )
        message = 'Outlet wastage report generated successfully'
        break
      }

      case 'returnStock': {
        const records = await returnStock.findAll({
          where,
          include: [
            { model: Outlet, as: 'outlet', attributes: ['name'] },
            {
              model: InventoryItem,
              as: 'inventoryItem',
              attributes: ['name'],
              include: [
                { model: InventoryCatagory, as: 'category', attributes: ['name'] },
                { model: Units, as: 'purchaseUnit', attributes: ['name'] },
              ],
            },
            { model: Sections, as: 'section', attributes: ['name'] },
            { model: User, as: 'createdByUser', attributes: ['userName'] },
          ],
          order: [['returnDate', 'DESC']],
        })

        data = records.map((r) =>
          formatToUniversalStructure({
            date: r.returnDate,
            item: r.inventoryItem?.name,
            category: r.inventoryItem?.category?.name,
            outlet: r.outlet?.name,
            section: r.section?.name,
            quantity: r.quantity,
            total: r.totalReturn,
            rate: r.purchaseRate,
            unit: r.InventoryItem?.purchaseUnit?.name,
            purchaseRate: r.purchaseRate,
            remarks: r.remarks,
            createdBy: r.createdByUser?.userName,
          }),
        )
        message = 'Return stock report generated successfully'
        break
      }

case 'outletOut': {
  console.log('📘 Report type: outletOut');
  const userID = req.user.id;

  // Step 1: Get User and Role
  const user = await User.findOne({
    where: { id: userID },
    include: [{ model: Role, as: 'Role', attributes: ['name'] }],
  });

  if (!user || !user.Role?.name) {
    return res.status(403).json({
      success: false,
      message: 'User role not assigned or role not found',
    });
  }

  const userRole = user.Role.name.toLowerCase();
  console.log('🔐 Logged-in role:', userRole);

  let createdByIds = [];

  // Step 2: Role-based hierarchy
  if (userRole === 'admin' || userRole === 'superadmin') {
    console.log('🧑‍💼 Admin access → fetching all related data');

    const managers = await User.findAll({
      where: { addedBy: userID },
      include: { model: Role, where: { name: 'manager' }, attributes: [] },
      attributes: ['id'],
    });
    const managerIds = managers.map((m) => m.id);
    console.log('📋 Manager IDs:', managerIds);

    const cashiers = await User.findAll({
      where: { addedBy: managerIds },
      include: { model: Role, where: { name: 'cashier' }, attributes: [] },
      attributes: ['id'],
    });
    const cashierIds = cashiers.map((c) => c.id);
    console.log('📋 Cashier IDs:', cashierIds);

    createdByIds = [userID, ...managerIds, ...cashierIds];
  } else if (userRole === 'manager') {
    console.log('👨‍💼 Manager access → fetching self & own cashiers');

    const cashiers = await User.findAll({
      where: { addedBy: userID },
      include: { model: Role, where: { name: 'cashier' }, attributes: [] },
      attributes: ['id'],
    });
    const cashierIds = cashiers.map((c) => c.id);
    console.log('📋 Cashier IDs:', cashierIds);

    createdByIds = [userID, ...cashierIds]; // include self
  } else if (userRole === 'cashier') {
    console.log('👤 Cashier access → only own data');
    createdByIds = [userID];
  } else {
    return res.status(403).json({ message: 'Unauthorized role' });
  }

  // Step 3: Apply filters
  const orderWhere = {
    userId: { [Op.in]: createdByIds },
  };

  if (fromDate && toDate) {
    orderWhere.createdAt = {
      [Op.between]: [new Date(fromDate), new Date(toDate)],
    };
    console.log('📅 Date filter applied:', orderWhere.createdAt);
  }

  // Step 4: Unit conversion map
  const unitConversionMap = {
    gram: { to: 'kg', factor: 0.001 },
    kg: { to: 'gram', factor: 1000 },
    ml: { to: 'liter', factor: 0.001 },
    liter: { to: 'ml', factor: 1000 },
    piece: { to: 'piece', factor: 1 },
  };

  // Step 5: Fetch Orders
  const orders = await Order.findAll({
    where: orderWhere,
    include: [
      { model: Outlet, as: 'outlet', attributes: ['name'] },
      { model: User, as: 'cashier', attributes: ['userName'] },
      {
        model: OrderItem,
        as: 'orderItems',
        include: [
          {
            model: MenuItem,
            as: 'menuItem',
            attributes: ['name'],
            include: [
              {
                model: MenuItemVariation,
                as: 'variations',
                attributes: ['size'],
                include: [
                  {
                    model: Recipe,
                    as: 'recipe',
                    attributes: ['id', 'name', 'cost'],
                    include: [
                      {
                        model: RecipeItem,
                        as: 'recipeItems',
                        include: [
                          {
                            model: InventoryItem,
                            as: 'inventoryItem',
                            attributes: ['name', 'lastPurchasePrice'],
                            include: [
                              { model: InventoryCatagory, as: 'category', attributes: ['name'] },
                              { model: Units, as: 'saleUnit', attributes: ['name'] },
                              { model: Units, as: 'purchaseUnit', attributes: ['name'] },
                            ],
                          },
                        ],
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
    order: [['createdAt', 'DESC']],
  });

  console.log('📦 Orders found:', orders.length);

  // Step 6: Process Orders
  const reportRows = [];

  for (const order of orders) {
    const outletName = order.outlet?.name || '';
    const orderDate = order.createdAt;
    const createdBy = order.cashier?.userName || 'Unknown';

    for (const item of order.orderItems || []) {
      const common = { date: orderDate, outlet: outletName, createdBy };

      if (item.dealName) {
        reportRows.push(
          formatToUniversalStructure({
            ...common,
            item: item.dealName,
            quantity: item.quantity,
            total: parseFloat(item.totalPrice || item.price || 0).toFixed(2),
            remarks: 'Deal',
          })
        );
        continue;
      }

      const menuItem = item.menuItem;
      if (!menuItem) continue;

      for (const variation of menuItem.variations || []) {
        const recipe = variation.recipe;
        if (!recipe) continue;

        for (const ri of recipe.recipeItems || []) {
          const inv = ri.inventoryItem;
          if (!inv) continue;

          const usedQty = ri.quantity * item.quantity;
          let adjustedQty = usedQty;

          const saleUnit = inv.saleUnit?.name?.toLowerCase() || '';
          const purchaseUnit = inv.purchaseUnit?.name?.toLowerCase() || '';

          if (saleUnit !== purchaseUnit && unitConversionMap[saleUnit]?.to === purchaseUnit) {
            adjustedQty = usedQty * unitConversionMap[saleUnit].factor;
          }

          const rate = parseFloat(inv.lastPurchasePrice || 0);
          const total = (adjustedQty * rate).toFixed(2);

          reportRows.push(
            formatToUniversalStructure({
              ...common,
              item: inv.name,
              category: inv.category?.name,
              unit: saleUnit,
              quantity: usedQty,
              rate,
              total,
              remarks: `Used for ${menuItem.name}`,
            })
          );
        }
      }
    }
  }

  console.log('✅ Final report rows:', reportRows.length);

  data = reportRows;
  message = 'Outlet out report generated successfully';
  break;
}
             


      default:
        return res.status(400).json({
          success: false,
          message: `Invalid report type: ${type}`,
        })
    }

    return res.status(200).json({
      success: true,
      reportType,
      message,
      totalRecords: data.length,
      data,
    })
  } catch (error) {
    console.error('Error in getUniversalReport:', error)
    return res.status(500).json({
      success: false,
      message: 'Error generating report',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    })
  }
}
