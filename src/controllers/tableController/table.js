import Table from "../../models/table.js";
import { Op } from "sequelize";

export const registerTable = async (req, res) => {
  try {
    const { table_number, total_seats } = req.body;
    const createdBy = req.user?.id;
    const existingTable = await Table.findOne({ where: { table_number } });
    if (existingTable) {
      return res.status(400).json({ message: "Table number already exists!" });
    }
    const newTable = await Table.create({ table_number, total_seats, createdBy });
    return res.status(201).json({ message: "Table registered successfully!", table: newTable });
  } catch (error) {
    console.error("Error registering table:", error);
    return res.status(500).json({ message: "Internal Server Error", error: error.message });
  }
};

export const getAllAvailableTables = async (req, res) => {
  try {
    const userId = req.user?.id;
    const parentTables = await Table.findAll({ where: { createdBy: userId } });
    const parentTableIds = parentTables.map(table => table.id);
    const childUserIds = []; 
    const childTables = await Table.findAll({
      where: {
        createdBy: { [Op.in]: childUserIds }
      }
    });
    const tables = [...parentTables, ...childTables];
    return res.status(200).json({ tables });
  } catch (error) {
    console.error("Error fetching tables:", error);
    return res.status(500).json({ message: "Internal Server Error", error: error.message });
  }
};

export const deleteTable = async (req, res) => {
  try {
    const { id } = req.params;
    const table = await Table.findByPk(id);
    if (!table) {
      return res.status(404).json({ message: "Table not found!" });
    }
    await table.destroy();
    return res.status(200).json({ message: "Table deleted successfully!" });
  } catch (error) {
    console.error("Error deleting table:", error);
    return res.status(500).json({ message: "Internal Server Error", error: error.message });
  }
};
