import { DataTypes } from 'sequelize';
import { sequelize } from '../config/db.js';

const plan = sequelize.define('plan', {
  planName: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  maxBranches: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  monthlyPrice: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
  },
  durationInDays: { // ✅ Add this field
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  gracePeriod: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  features: {
    type: DataTypes.JSON,
    allowNull: true,
  },
  addons: {
    type: DataTypes.JSON,
    allowNull: true,
  },
  active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
});

export default plan;
