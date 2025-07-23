
import * as jwt from '../config/jwt.js';
import Invoice from '../models/invice.js';
import Outlet from '../models/outlet.js';
import User from '../models/userModel.js';

export const register = async (req, res) => {
  const { userName, password } = req.body;
  try {
    if (!userName || !password) {
      return res
        .status(400)
        .json({ success: false, message: 'provide userName and password' });
    }
    const findUser = await User.findOne({ where: { userName } });
    if (findUser) {
      return res
        .status(409)
        .json({ success: false, message: 'user alreaday exits' });
    }
    // const hashPassword = await bcrypt.hash(password, 12);
    const newUser = await User.create({ userName:"superAdmin", password:"testing@",roleId:1 });
    res.status(201).json({
      success: true,
      message: 'user registered',
      user: {
        id: newUser.id,
        userName: newUser.userName,
        role: newUser.role,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'error registering',
      error: error.message,
    });
  }
};




export const login = async (req, res) => {
  const { userName, password } = req.body;

  try {
    if (!userName || !password) {
      return res.status(400).json({
        success: false,
        message: 'Provide userName and password',
      });
    }

    const findUser = await User.findOne({ where: { userName } });

    if (!findUser) {
      return res.status(404).json({
        success: false,
        message: 'Invalid userName',
      });
    }

    if (findUser.status === 'blocked' || findUser.planStatus === 'expired') {
      return res.status(403).json({
        success: false,
        message: 'You cannot access. Your plan is expired. Please contact support team.',
      });
    }

    if (password.trim() !== findUser.password.trim()) {
      return res.status(401).json({
        success: false,
        message: 'Invalid userName or password',
      });
    }

    // 👇 Determine correct outletId
    let outletId = null;

    if (!findUser.parentId) {
      // This is a manager — check if assigned to an outlet
      const outlet = await Outlet.findOne({ where: { managerId: findUser.id } });
      if (outlet) {
        outletId = outlet.id;
      }
    } else {
      // This is a child user — get their parent's outlet
      const parent = await User.findOne({ where: { id: findUser.parentId } });
      if (parent) {
        const outlet = await Outlet.findOne({ where: { managerId: parent.id } });
        if (outlet) {
          outletId = outlet.id;
        }
      }
    }

    const accessToken = jwt.generateAccessToken(findUser);

    res.status(200).json({
      success: true,
      message: 'Logged in',
      accessToken,
      user: {
        id: findUser.id,
        userName: findUser.userName,
        roleId: findUser.roleId,
        outletId: outletId, // ✅ return outletId
      },
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Error logging in',
      error: error.message,
    });
  }
};



export const resetPassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'provied both current and new Password',
      });
    }
    const user = await User.findByPk(req.user.id);
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: 'user not logged in' });
    }
    const validPassword = bcrypt.compare(currentPassword, user.password);
    if (!validPassword) {
      return res.status(401);
    }
    const hashPassword = await bcrypt.hash(newPassword, 12);
    user.password = hashPassword;
    await user.save();
    res.status(200).json({ success: true, message: 'password updated' });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'error resetting password',
      error: error.message,
    });
  }
};



