import cron from 'node-cron';
import { Op } from 'sequelize';
import User from '../../models/userModel.js';
import plan from '../../models/Plan.js';
import Invoice from '../../models/invice.js';
import { sendInvoiceEmail } from '../../config/sendEmail.js';
import { v4 as uuidv4 } from 'uuid';
import { generateInvoiceReminderHTML } from '../../config/templates.js';

// 🔒 Helper: Recursively block user + their child users
const blockUserAndChildren = async (userId) => {
  const stack = [userId];
  const visited = new Set();

  while (stack.length) {
    const currentId = stack.pop();
    if (visited.has(currentId)) continue;
    visited.add(currentId);

    await User.update({ status: 'blocked' }, { where: { id: currentId } });

    const children = await User.findAll({ where: { addedBy: currentId } });
    children.forEach(child => stack.push(child.id));
  }
};

// 🕒 CRON Job - Daily at 17:23
cron.schedule('14 12 * * *', async () => {
  try {
  
    // Only 7 days from today
const today = new Date();
today.setHours(0, 0, 0, 0);

const targetDate = new Date(today);
targetDate.setDate(today.getDate() + 7);

const startOfTarget = new Date(targetDate);
startOfTarget.setHours(0, 0, 0, 0);

const endOfTarget = new Date(targetDate);
endOfTarget.setHours(23, 59, 59, 999);

// Only users expiring *exactly 7 days* from today
const expiringUsers = await User.findAll({
  where: {
    expireDate: {
      [Op.between]: [startOfTarget, endOfTarget],
    },
    planStatus: { [Op.not]: 'expired' },
  },
  include: [plan],
});
    console.log(`🔄 Running CRON at ${new Date().toLocaleString()}`);

    // 1️⃣ Generate invoices for users with expiring plans
    
    for (const user of expiringUsers) {
      try {
        const invoiceNumber = `INV-${uuidv4().slice(0, 8).toUpperCase()}`;
        const expireDate = new Date(user.expireDate);

        await Invoice.create({
          invoiceNumber,
          organizationName: user.businessName,
          amount: user.plan.monthlyPrice,
          invoiceStatus: 'pending',
          issueDate: today,
          dueDate: expireDate,
          planDetails: {
            planName: user.plan.planName,
            totalBranches: user.plan.maxBranches,
          },
        });

        const html = generateInvoiceReminderHTML({
          userName: user.userName,
          planName: user.plan.planName,
          expireDate,
          invoiceNumber,
          monthlyPrice: user.plan.monthlyPrice,
        });

        await sendInvoiceEmail(user.email, 'Your Subscription Invoice - eManager', html);

        user.planStatus = 'expiring';
        await user.save();

        console.log(`✅ Invoice sent to ${user.email} (${invoiceNumber})`);
      } catch (err) {
        console.error(`❌ Invoice error for ${user.email}: ${err.message}`);
      }
    }

    // 2️⃣ Mark overdue invoices
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const pendingInvoices = await Invoice.findAll({
      where: {
        dueDate: { [Op.lte]: yesterday },
        invoiceStatus: 'pending',
      },
    });

    for (const invoice of pendingInvoices) {
      invoice.invoiceStatus = 'overdue';
      await invoice.save();
      console.log(`⚠️ Marked OVERDUE: ${invoice.invoiceNumber}`);
    }

    // 3️⃣ Block users where invoice.organizationName === user.businessName and status = overdue
    const overdueInvoices = await Invoice.findAll({
      where: { invoiceStatus: 'overdue' },
    });

    for (const invoice of overdueInvoices) {
      const user = await User.findOne({
        where: { businessName: invoice.organizationName },
      });

      if (user) {
        await blockUserAndChildren(user.id);
        console.log(`🚫 Blocked ${user.email} due to overdue invoice: ${invoice.invoiceNumber}`);
      } else {
        console.warn(`⚠️ No user matched for organization: ${invoice.organizationName}`);
      }
    }

    console.log('✅ CRON job completed.');
  } catch (error) {
    console.error('❌ CRON job failed:', error.message);
  }
});
