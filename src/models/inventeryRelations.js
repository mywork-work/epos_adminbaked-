import InventoryItem from "./inventoryItem.js";
import InventoryCatagory from "./inventoryCatagory.js";
import Supplier from "./Supplier.js";
import StockIn from "./stockIn.js";
import User from "./userModel.js";
import Units from "./units.js"; // Assuming you have a Unit model defined
import Sections from "./sections.js"; 
import StoreWastage from "./storeWastage.js";
// Associations
// Associations
// associations.js (a separate file for model relationships)
import Outlet from "./outlet.js";
import TransferStock from "./TransferStock.js";
import returnStock from "./stockReturn.js";
import OutletWastage from "./outletwastage.js";
import stockReturnToSupplier from "./ReturnTosupplier.js";
import OrderItem from "./oderItem.js";
import Recipe from "./recipeModel.js";
import RecipeItem from "./recipeitem.js";
import MenuItem from "./menuItemModel.js";
import Order from "./order.js";
import MenuItemVariation from "./menuItemVariation.js";
import Role from "./role.js";

Sections.hasMany(TransferStock, {
  foreignKey: 'sectionId',
  as: 'transfers',
});

TransferStock.belongsTo(Sections, {
  foreignKey: 'sectionId',
  as: 'section', // Matches your original query
});
// return stocks relations ..................................




InventoryItem.hasMany(TransferStock, {
  foreignKey: 'inventoryItemId',
  as: 'stockTransfers', // Different alias to avoid conflict with other relations
});

TransferStock.belongsTo(InventoryItem, {
  foreignKey: 'inventoryItemId',
  as: 'InventoryItem', // Matches your original query include
});
User.hasMany(TransferStock, {
  foreignKey: 'createdBy',
  as: 'createdTransfers',
});

TransferStock.belongsTo(User, {
  foreignKey: 'createdBy',
  as: 'CreatedBy', // Matches your original query
});



Outlet.hasMany(TransferStock, {
    foreignKey: 'outletId',
    as: 'transfers'
});

TransferStock.belongsTo(Outlet, {
    foreignKey: 'outletId',
    as: 'outlet'
});
InventoryItem.hasMany(TransferStock, {
  foreignKey: 'inventoryItemId',
  as: 'transfers'
});

TransferStock.belongsTo(InventoryItem, {
  foreignKey: 'inventoryItemId',
  as: 'inventoryItem'  // Singular form for belongsTo
});



InventoryItem.belongsTo(InventoryCatagory, { foreignKey: "categoryId", as: "category" });
InventoryCatagory.hasMany(InventoryItem, { foreignKey: "categoryId" });
InventoryItem.belongsTo(Sections, { foreignKey: "sectionId", as: "section" });
Sections.hasMany(InventoryItem, { foreignKey: "sectionId" });

InventoryItem.belongsTo(Units, { foreignKey: "purchaseUnitId", as: "purchaseUnit" });
InventoryItem.belongsTo(Units, { foreignKey: "saleUnitId", as: "saleUnit" });
Units.hasMany(InventoryItem, { foreignKey: 'purchaseUnitId', as: 'inventoryItems' });

Supplier.hasMany(StockIn, { foreignKey: 'supplierId' });
StockIn.belongsTo(Supplier, { foreignKey: 'supplierId' });

StockIn.belongsTo(User, { 
  foreignKey: 'createdBy',
  as: 'CreatedBy'
});
User.hasMany(StockIn, { 
  foreignKey: 'createdBy',
  as: 'StockIns'
});

InventoryItem.hasMany(StockIn, { foreignKey: 'inventoryItemId' });
StockIn.belongsTo(InventoryItem, { foreignKey: 'inventoryItemId', as: 'InventoryItem' });

//..................................................................return stocks relations
returnStock.belongsTo(Outlet, {
  foreignKey: 'outletId',
  as: 'outlet',
});
Outlet.hasMany(returnStock, {
  foreignKey: 'outletId',
  as: 'returnStocks',
});

// ReturnStock belongsTo InventoryItem
returnStock.belongsTo(InventoryItem, {
  foreignKey: 'inventoryItemId',
  as: 'inventoryItem',
});
InventoryItem.hasMany(returnStock, {
  foreignKey: 'inventoryItemId',
  as: 'returnStocks',
});

// ReturnStock belongsTo Sections
returnStock.belongsTo(Sections, {
  foreignKey: 'sectionId',
  as: 'section',
});
Sections.hasMany(returnStock, {
  foreignKey: 'sectionId',
  as: 'returnStocks',
});

// ReturnStock belongsTo User (createdBy)
returnStock.belongsTo(User, {
  foreignKey: 'createdBy',
  as: 'createdByUser',
});
User.hasMany(returnStock, {
  foreignKey: 'createdBy',
  as: 'createdReturnStocks',
});
//...................stock wastage relations..................
OutletWastage.belongsTo(Outlet, {
  foreignKey: 'outletId',
  as: 'outlet',
});
Outlet.hasMany(OutletWastage, {
  foreignKey: 'outletId',
  as: 'wastages',
});
OutletWastage.belongsTo(InventoryItem, {
  foreignKey: 'inventoryItemId',
  as: 'inventoryItem',
});
InventoryItem.hasMany(OutletWastage, {
  foreignKey: 'inventoryItemId',
  as: 'wastages',
});
OutletWastage.belongsTo(Sections, {
  foreignKey: 'sectionId',
  as: 'wastageSection',
});
Sections.hasMany(OutletWastage, {
  foreignKey: 'sectionId',
  as: 'wastages',
});
OutletWastage.belongsTo(User, {
  foreignKey: 'createdBy',
  as: 'createdByUser',
});
User.hasMany(OutletWastage, {
  foreignKey: 'createdBy',
  as: 'wastages',
});

//.....................................storewastege relations

StoreWastage.belongsTo(InventoryItem, {
  foreignKey: 'inventoryItemId',
  as: 'inventoryItem',
});
InventoryItem.hasMany(StoreWastage, {
  foreignKey: 'inventoryItemId',
  as: 'storeWastages',
});
StoreWastage.belongsTo(User, {
  foreignKey: 'createdBy',
  as: 'createdByUser',
});
User.hasMany(StoreWastage, {
  foreignKey: 'createdBy',
  as: 'storeWastages',
});
// retturn to supplier relations 
stockReturnToSupplier.belongsTo(InventoryItem, {
  foreignKey: 'inventoryItemId',
  as: 'inventoryItem',
});
InventoryItem.hasMany(stockReturnToSupplier, {
  foreignKey: 'inventoryItemId',
  as: 'returnToSuppliers',
});
stockReturnToSupplier.belongsTo(Supplier, {
  foreignKey: 'SupplierId',
  as: 'Supplier',
});
Supplier.hasMany(stockReturnToSupplier, {
  foreignKey: 'SupplierId',
  as: 'returnToSuppliers',
});

stockReturnToSupplier.belongsTo(User, {
  foreignKey: 'createdBy',
  as: 'createdByUser',
});
User.hasMany(stockReturnToSupplier, {
  foreignKey: 'createdBy',
  as: 'returnToSuppliers',
});
//oderitems /\
// OrderItem → InventoryItem
// OrderItem.belongsTo(InventoryItem, { as: 'inventoryItem', foreignKey: 'inventoryItemId' });
// InventoryItem.hasMany(OrderItem, { as: 'orderItems', foreignKey: 'inventoryItemId' });

// OrderItem → Outlet
// OrderItem.belongsTo(Outlet, { as: 'outlet', foreignKey: 'outletId' });

// OrderItem → Sections
// OrderItem.belongsTo(Sections, { as: 'section', foreignKey: 'sectionId' });

// // OrderItem → User
// OrderItem.belongsTo(User, { as: 'createdByUser', foreignKey: 'createdBy' });

// InventoryItem → InventoryCategory


// InventoryItem → Units (Sale Unit)

// Recipe → RecipeItem
// MenuItem → Recipe
// 📦 Order → OrderItem
Order.hasMany(OrderItem, { foreignKey: "order_id", as: "orderItems" });
  OrderItem.belongsTo(Order, { foreignKey: "order_id" });
  
  OrderItem.belongsTo(MenuItem, { foreignKey: "menuItemId", as: "menuItem" });
  MenuItem.hasMany(OrderItem, { foreignKey: "menuItemId" });
  
  MenuItem.hasMany(MenuItemVariation, { foreignKey: "menuItemId", as: "variations" });
  MenuItemVariation.belongsTo(MenuItem, { foreignKey: "menuItemId" });
  
  MenuItemVariation.belongsTo(Recipe, { foreignKey: "recipeId", as: "recipe" });
  Recipe.hasMany(MenuItemVariation, { foreignKey: "recipeId" });
  
  Recipe.hasMany(RecipeItem, { foreignKey: "recipeId", as: "recipeItems" });
  RecipeItem.belongsTo(Recipe, { foreignKey: "recipeId" });
  
  RecipeItem.belongsTo(InventoryItem, { foreignKey: "inventoryItemId", as: "inventoryItem" });
  InventoryItem.hasMany(RecipeItem, { foreignKey: "inventoryItemId" });
  
  Order.belongsTo(User, { foreignKey: "userId", as: "cashier" });
// In your Order model file (order.js), add this association:
Order.belongsTo(Outlet, {
  foreignKey: 'outletId',
  as: 'outlet'
});

// And in your Outlet model file (if you have one), add the inverse:
Outlet.hasMany(Order, {
  foreignKey: 'outletId',
  as: 'orders'
});

//............
User.belongsTo(Role, { foreignKey: 'roleId', as: 'Role' }); // 👈 Important
Role.hasMany(User, { foreignKey: 'roleId', as: 'users' });




export {
  InventoryItem,
  InventoryCatagory,
  Units,
  Supplier,
  Role,
  MenuItem,
  StockIn,
  User,
  Outlet,
  TransferStock,
  Sections,
  returnStock,
  OutletWastage,
  StoreWastage,
  OrderItem,
  stockReturnToSupplier,
  RecipeItem,
  Recipe
};
