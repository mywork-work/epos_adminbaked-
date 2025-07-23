import { DataTypes } from 'sequelize';
import { sequelize } from '../config/db.js';

const Kds = sequelize.define('Kds', {
  orderId: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  tableNo: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  items: {
    type: DataTypes.JSON, 
    allowNull: false,
  },
   outletId: {
    type: DataTypes.STRING,
    allowNull: true,
  },
   orderType: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  status: {
    type: DataTypes.ENUM('Pending', 'Preparing', 'Ready', 'Completed'),
    defaultValue: 'Pending',
    allowNull: false,
  },
}, {
  timestamps: true,
});

export default Kds;
