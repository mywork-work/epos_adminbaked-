import plan from '../models/Plan.js';
import User from '../models/userModel.js'
import path from 'path'

export const createAdmin = async (req, res) => {
  try {
    const {
      userName,
      password,
      email,
      businessName,
      businessAddress,
      planId,
    } = req.body;

    const currentUserId = req.user?.id;

    // 🔍 Check if username already exists
    const existingUser = await User.findOne({ where: { userName } });
    if (existingUser) {
      return res.status(400).json({ message: 'Username already exists.' });
    }

    // 🔍 Validate Plan
    const selectedPlan = await plan.findByPk(planId);
    if (!selectedPlan) {
      return res.status(400).json({ message: 'Invalid Plan ID.' });
    }

    // 📆 Calculate expireDate: 30 days + gracePeriod from today
    const now = new Date();
    const totalDays = 30 + selectedPlan.gracePeriod;
    const expireDate = new Date(now);
    expireDate.setDate(expireDate.getDate() + totalDays);

    // 🧠 Set planStatus
    const daysRemaining = Math.floor((expireDate - now) / (1000 * 60 * 60 * 24));
    let planStatus = 'active';
    if (daysRemaining <= 0) {
      planStatus = 'expired';
    } else if (daysRemaining <= 7) {
      planStatus = 'expiring';
    }

    // 👤 Create Admin User
    const newUser = await User.create({
      userName,
      password,
      email,
      roleId: 2, // admin role
      businessName,
      businessAddress,
      addedBy: currentUserId,
      planId,
      expireDate,
      planStatus,
      status: 'active',
    });

    res.status(201).json({
      message: 'Admin created successfully with plan.',
      user: {
        id: newUser.id,
        userName: newUser.userName,
        email: newUser.email,
        planId: newUser.planId,
        expireDate: newUser.expireDate,
        planStatus: newUser.planStatus,
        status: newUser.status,
      },
    });
  } catch (error) {
    console.error('Create Admin Error:', error);
    res.status(500).json({ message: 'Error creating admin.', error: error.message });
  }
};



import Outlet from '../models/Outlet.js';

export const getBusinessOverview = async (req, res) => {
  try {
    const currentUserId = req.user?.id; // Assuming authentication middleware sets this

    if (!currentUserId) {
      return res.status(401).json({ message: 'Unauthorized: No user info' });
    }

    const users = await User.findAll({
      where: { addedBy: currentUserId },
      include: [
        {
          model: plan,
          attributes: ['planName', 'monthlyPrice'],
        },
      ],
    });

    const data = await Promise.all(
      users.map(async (user) => {
        const branchCount = await Outlet.count({
          where: { createdBy: user.id },
        });

        return {
          organizationName: user.businessName,
          organization:user.id,
          email: user.email,
          address: user.businessAddress,
          plan: user.plan?.planName || 'N/A',
          branches: branchCount,
          revenue: user.plan?.monthlyPrice || 0,
          status: user.status || 'active',
        };
      })
    );

    res.status(200).json(data);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch business data.', error: error.message });
  }
};


// stautus chnage ..................


export const blockUser = async (req, res) => {
  try {
    const { id } = req.params;
console.log(req.params)
    // Check if user exists
    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    // Update status to 'blocked'
    user.status = 'blocked';
    await user.save();

    res.status(200).json({ message: 'User status updated to blocked.', user });
  } catch (error) {
    res.status(500).json({ message: 'Error blocking user.', error: error.message });
  }
};

export const unblockUser = async (req, res) => {
  try {
    const { id } = req.params;
console.log(req.params)
    // Check if user exists
    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    // Update status to 'blocked'
    user.status = 'active';
    await user.save();

    res.status(200).json({ message: 'User status updated to active.', user });
  } catch (error) {
    res.status(500).json({ message: 'Error active user.', error: error.message });
  }
};

// see deials .........................
export const getBusinessSubscription = async (req, res) => {
  try {
    const currentUserId = req.user?.id;

    if (!currentUserId) {
      return res.status(401).json({ message: 'Unauthorized: No user info' });
    }

    const users = await User.findAll({
      where: { addedBy: currentUserId },
      include: [
        {
          model: plan,
          attributes: ['planName', 'monthlyPrice'],
        },
      ],
    });

    // Prepare detailed subscription info per user
    const data = await Promise.all(
      users.map(async (user) => {
        const branchCount = await Outlet.count({
          where: { createdBy: user.id },
        });

        return {
          organization: user.businessName,
          organizationId: user.id,
          email: user.email,
          address: user.businessAddress,
          plan: user.plan?.planName || 'N/A',
          branches: branchCount,
          revenue: user.plan?.monthlyPrice || 0,
          planStatus: user.planStatus || 'N/A',
          expireDate: user.expireDate || 'N/A',
          status: user.status || 'active',
        };
      })
    );

    // Totals
    const totalUsers = users.length;
    const usersWithPlan = users.filter((u) => u.planId !== null).length;
    const activePlans = users.filter((u) => u.planStatus === 'active').length;
    const expiredPlans = users.filter((u) => u.planStatus === 'expired').length;
    const expiringPlans = users.filter((u) => u.planStatus === 'expiring').length;

    res.status(200).json({
      summary: {
        totalUsers,
        usersWithPlan,
        activePlans,
        expiredPlans,
        expiringPlans,
      },
      subscriptions: data,
    });
  } catch (error) {
    console.error('Business Subscription Error:', error);
    res.status(500).json({ message: 'Failed to fetch business data.', error: error.message });
  }
};
import { Op } from 'sequelize';
import Invoice from '../models/invice.js';

export const getAllInvoicesWithSummary = async (req, res) => {
  try {
    const invoices = await Invoice.findAll();

    let totalRevenue = 0;
    let pendingRevenue = 0;
    let paidRevenue = 0;
    let overdueCount = 0;

    invoices.forEach((invoice) => {
      const amount = parseFloat(invoice.amount) || 0; // Ensure numeric value

      totalRevenue += amount;

      switch (invoice.invoiceStatus) {
        case 'pending':
          pendingRevenue += amount;
          break;
        case 'paid':
          paidRevenue += amount;
          break;
        case 'overdue':
          overdueCount += 1;
          break;
      }
    });

    res.status(200).json({
      invoices,
      summary: {
        totalRevenue: totalRevenue.toFixed(2),
        pendingRevenue: pendingRevenue.toFixed(2),
        paidRevenue: paidRevenue.toFixed(2),
        totalOverdue: overdueCount,
      },
    });
  } catch (error) {
    console.error('❌ Error fetching invoices:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};


import { addMonths } from 'date-fns'; // optional helper if using date-fns

export const updateInvoiceStatus = async (req, res) => {
  const { invoiceId, status } = req.body;

  if (!invoiceId || !status) {
    return res.status(400).json({ message: 'Missing invoiceId or status' });
  }

  try {
    const invoice = await Invoice.findByPk(invoiceId);

    if (!invoice) {
      return res.status(404).json({ message: 'Invoice not found' });
    }

    invoice.invoiceStatus = status.toLowerCase();
    await invoice.save();

    // ✅ If invoice is paid, activate user and their hierarchy
    if (status.toLowerCase() === 'paid') {
      const orgName = invoice.organizationName;

      const user = await User.findOne({
        where: { businessName: orgName },
      });

      if (user) {
        const nextMonth = new Date();
        nextMonth.setMonth(nextMonth.getMonth() + 1);

        await activateUserAndChildren(user.id, nextMonth);
      }
    }

    res.status(200).json({
      message: `Invoice status updated to ${status}`,
      invoice,
    });
  } catch (error) {
    console.error('❌ Error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};



import PDFDocument from 'pdfkit';

export const generateInvoicePDF = async (req, res) => {
  const { invoiceId } = req.params;

  try {
    const invoice = await Invoice.findByPk(invoiceId);

    if (!invoice) {
      return res.status(404).json({ message: 'Invoice not found' });
    }

    // 🧾 PDF Headers
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=invoice-${invoiceId}.pdf`);

    const doc = new PDFDocument({ 
      margin: 50,
      size: 'A4',
      bufferPages: true
    });
    doc.pipe(res);
    const logoPath = path.resolve('src/public/images/maalik_logo-1.png');

    // 🏢 Company Header with Logo
    // Note: You'll need to replace the logo path with your actual logo file
    // or implement a dynamic logo loading mechanism
    doc
      .image(logoPath, 50, 45, { width: 100 })
      .fillColor('#444444')
      .fontSize(20)
      .text('Your Company Name', 160, 57)
      .fontSize(10)
      .text('123 Business Street', 160, 80)
      .text('City, State, 10001', 160, 95)
      .text('Phone: (123) 456-7890', 160, 110)
      .text('Email: info@yourcompany.com', 160, 125)
      .moveDown();

    // 💎 Invoice Title with Styling
    doc
      .fillColor('#2c3e50')
      .fontSize(26)
      .font('Helvetica-Bold')
      .text('INVOICE', { align: 'right' })
      .moveDown(0.5);

    // 📄 Invoice Details Section
    const invoiceDetailsTop = 180;
    
    // Left column (Invoice Info)
    doc
      .fontSize(10)
      .fillColor('#7f8c8d')
      .text('INVOICE NUMBER', 50, invoiceDetailsTop)
      .fillColor('#34495e')
      .font('Helvetica-Bold')
      .text(invoice.invoiceNumber, 50, invoiceDetailsTop + 15)
      
      .fillColor('#7f8c8d')
      .font('Helvetica')
      .text('DATE ISSUED', 50, invoiceDetailsTop + 35)
      .fillColor('#34495e')
      .font('Helvetica-Bold')
      .text(new Date(invoice.createdAt).toLocaleDateString(), 50, invoiceDetailsTop + 50)
      
      .fillColor('#7f8c8d')
      .font('Helvetica')
      .text('DUE DATE', 50, invoiceDetailsTop + 70)
      .fillColor('#34495e')
      .font('Helvetica-Bold')
      .text(new Date(invoice.dueDate).toLocaleDateString(), 50, invoiceDetailsTop + 85);

    // Right column (Client Info)
    doc
      .fillColor('#7f8c8d')
      .font('Helvetica')
      .text('BILL TO', 300, invoiceDetailsTop)
      .fillColor('#34495e')
      .font('Helvetica-Bold')
      .text(invoice.customerName || 'N/A', 300, invoiceDetailsTop + 15)
      
      .fillColor('#7f8c8d')
      .font('Helvetica')
      .text('STATUS', 300, invoiceDetailsTop + 35)
      .fillColor(invoice.invoiceStatus === 'paid' ? '#27ae60' : '#e74c3c')
      .font('Helvetica-Bold')
      .text(invoice.invoiceStatus.toUpperCase(), 300, invoiceDetailsTop + 50)
      
      .fillColor('#7f8c8d')
      .font('Helvetica')
      .text('AMOUNT DUE', 300, invoiceDetailsTop + 70)
      .fillColor('#27ae60')
      .font('Helvetica-Bold')
      .text(`PKR ${invoice.amount.toLocaleString()}`, 300, invoiceDetailsTop + 85);

    // Divider line
    doc
      .moveTo(50, 270)
      .lineTo(550, 270)
      .lineWidth(2)
      .strokeColor('#ecf0f1')
      .stroke();

    // 📋 Items Table Header
    const itemsTableTop = 290;
    
    doc
      .fontSize(12)
      .fillColor('#ffffff')
      .rect(50, itemsTableTop, 500, 25)
      .fill('#2c3e50')
      .text('DESCRIPTION', 60, itemsTableTop + 5)
      .text('AMOUNT', 450, itemsTableTop + 5, { width: 90, align: 'right' });

    // 📝 Invoice Items (example - you'll need to adjust based on your data structure)
    // This assumes invoice.items is an array of items, you may need to modify
    const itemHeight = 30;
    let position = itemsTableTop + 25;
    
    // If you have line items in your invoice, you would loop through them here
    // For now, we'll just show the total amount
    doc
      .fontSize(10)
      .fillColor('#444')
      .text('Invoice Total', 60, position + 5)
      .fillColor('#000')
      .font('Helvetica-Bold')
      .text(`PKR ${invoice.amount.toLocaleString()}`, 450, position + 5, { width: 90, align: 'right' })
      .strokeColor('#ecf0f1')
      .lineWidth(1)
      .moveTo(50, position + itemHeight)
      .lineTo(550, position + itemHeight)
      .stroke();

    position += itemHeight;

    // Total Amount
    doc
      .fontSize(12)
      .fillColor('#2c3e50')
      .text('Total Due:', 350, position + 10)
      .font('Helvetica-Bold')
      .fillColor('#e74c3c')
      .text(`PKR ${invoice.amount.toLocaleString()}`, 450, position + 10, { width: 90, align: 'right' });

    // Footer
    doc
      .fontSize(10)
      .fillColor('#7f8c8d')
      .text('Thank you for your business!', 50, 750, { align: 'center' })
      .text('If you have any questions about this invoice, please contact', 50, 765, { align: 'center' })
      .text('support@yourcompany.com or call (123) 456-7890', 50, 780, { align: 'center' })
      .text('Your Company Name • 123 Business Street • City, State 10001', 50, 810, { align: 'center' });

    // Finalize the PDF
    doc.end();
  } catch (error) {
    console.error('PDF generation error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};
import { fn, col, literal } from "sequelize";


export const getAdminOverview = async (req, res) => {
  try {
    // Total organizations
    const totalOrganizations = await User.count();

    // Total paid invoices
    const totalPaidInvoices = await Invoice.count({
      where: { invoiceStatus: "paid" },
    });

    // Total revenue (sum of paid invoices)
    const totalRevenue = await Invoice.sum("amount", {
      where: { invoiceStatus: "paid" },
    });

    // Total overdue invoices
    const totalOverdueInvoices = await Invoice.count({
      where: { invoiceStatus: "overdue" },
    });

    // Monthly revenue (graph data)
    const monthlyRevenue = await Invoice.findAll({
      attributes: [
        [fn("DATE_FORMAT", col("createdAt"), "%Y-%m"), "month"],
        [fn("SUM", col("amount")), "totalRevenue"],
      ],
      where: { invoiceStatus: "paid" },
      group: [literal("month")],
      order: [[literal("month"), "ASC"]],
    });

    // Subscription status
    const today = new Date();
    const sevenDaysFromNow = new Date();
    sevenDaysFromNow.setDate(today.getDate() + 7);

    const totalActive = await User.count({
      where: {
        expireDate: {
          [Op.gt]: today,
        },
      },
    });

    const totalExpiringSoon = await User.count({
      where: {
        expireDate: {
          [Op.between]: [today, sevenDaysFromNow],
        },
      },
    });

    const totalExpired = await User.count({
      where: {
        expireDate: {
          [Op.lt]: today,
        },
      },
    });

    // Recent activities
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

    const recentPaidInvoices = await Invoice.findAll({
      where: {
        invoiceStatus: "paid",
        updatedAt: {
          [Op.gt]: oneHourAgo,
        },
      },
      order: [["updatedAt", "DESC"]],
      limit: 5,
    });

    const recentOverdueInvoices = await Invoice.findAll({
      where: {
        invoiceStatus: "overdue",
        updatedAt: {
          [Op.gt]: oneHourAgo,
        },
      },
      order: [["updatedAt", "DESC"]],
      limit: 5,
    });

    const recentExpiringUsers = await User.findAll({
      where: {
        expireDate: {
          [Op.between]: [today, sevenDaysFromNow],
        },
      },
      order: [["expireDate", "ASC"]],
      limit: 5,
    });

    res.status(200).json({
      totals: {
        totalOrganizations,
        totalPaidInvoices,
        totalRevenue,
        totalOverdueInvoices,
      },
      subscriptionStatus: {
        totalActive,
        totalExpiringSoon,
        totalExpired,
      },
      monthlyRevenue,
      recentActivity: {
        recentPaidInvoices,
        recentOverdueInvoices,
        recentExpiringUsers,
      },
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch admin overview data",
      error: error.message,
    });
  }
};
