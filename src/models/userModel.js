import { DataTypes } from 'sequelize'
import { sequelize } from '../config/db.js'
import Role from './role.js'
import plan from './Plan.js'

const User = sequelize.define(
  'User',
  {
    userName: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    password: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    email: {
      type: DataTypes.STRING,
      allowNull: true,
      validate: {
        isEmail: true,
      },
    },
    roleId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    addedBy: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    businessName: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    businessAddress: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    planId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    expireDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },

    status: {
      type: DataTypes.ENUM('active', 'expired', 'blocked', 'expiring'),
      defaultValue: 'active',
      allowNull: false,
    },
    planStatus: {
      type: DataTypes.ENUM('active', 'expiring', 'expired'),
      defaultValue: 'active',
      allowNull: false,
    },
  },
  {
    timestamps: true,
  },
)

// Relationships
User.belongsTo(Role, { foreignKey: 'roleId' })
User.belongsTo(plan, { foreignKey: 'planId' })

export default User
