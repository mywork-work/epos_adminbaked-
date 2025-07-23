import plan from '../../models/Plan.js';


export const createPlan = async (req, res) => {
  try {
    const {
      planName,
      maxBranches,
      monthlyPrice,
      gracePeriod,
      features,
      addons,
      active,
    } = req.body;

    const newPlan = await plan.create({
      planName,
      maxBranches,
      monthlyPrice,
      gracePeriod,
      features,
      addons,
      active,
    });

    res.status(201).json({ success: true, data: newPlan });
  } catch (err) {
    console.error('Create plan error:', err);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

export const getAllPlans = async (req, res) => {
  try {
    const plans = await plan.findAll();
    res.json(plans);
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error fetching plans' });
  }
};

export const deletePlans = async (req, res) => {
  try {
    const { id } = req.params;

    const existingPlan = await plan.findByPk(id);

    if (!existingPlan) {
      return res.status(404).json({ success: false, message: 'Plan not found' });
    }

    await existingPlan.destroy();

    res.status(200).json({ success: true, message: 'Plan deleted successfully' });
  } catch (error) {
    console.error('Delete plan error:', error);
    res.status(500).json({ success: false, message: 'Error deleting plan' });
  }
}