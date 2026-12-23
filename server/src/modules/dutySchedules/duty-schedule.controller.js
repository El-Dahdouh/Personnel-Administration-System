
const dutyScheduleService = require("./duty-schedule.service");

// --------------------------------------------------
// Create monthly schedule
// --------------------------------------------------

const createMonthlySchedule = async (req, res) => {
    try {
        const schedule = await dutyScheduleService.createMonthlySchedule({
            dutyTypeId: req.body.dutyTypeId,
            year: req.body.year,
            month: req.body.month,
            createdBy: req.user._id,
            participatingOfficerIds: req.body.participatingOfficerIds
        });

        return res.status(201).json({
            success: true,
            message: "تم إنشاء جدول النوبتجية وتوزيع الضباط بنجاح",
            data: schedule
        });

    } catch (error) {
        console.error("Create monthly schedule error:", error);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : "حدث خطأ أثناء إنشاء جدول النوبتجية"
        });
    }
};

// --------------------------------------------------
// Get monthly schedule
// --------------------------------------------------

const getMonthlySchedule = async (req, res) => {
    try {
        const schedule = await dutyScheduleService.getMonthlySchedule(
            req.params.id
        );

        return res.status(200).json({
            success: true,
            data: schedule
        });

    } catch (error) {
        console.error("Get monthly schedule error:", error);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : "حدث خطأ أثناء جلب جدول النوبتجية"
        });
    }
};

// --------------------------------------------------
// Update participating officers
// --------------------------------------------------

const updateParticipatingOfficers = async (req, res) => {
    try {
        const schedule = await dutyScheduleService.updateParticipatingOfficers({
            scheduleId: req.params.id,
            officerIds: req.body.officerIds,
            updatedBy: req.user._id
        });

        return res.status(200).json({
            success: true,
            message: "تم تحديث الضباط المشاركين وإعادة توزيع النوبتجية",
            data: schedule
        });

    } catch (error) {
        console.error("Update participating officers error:", error);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : "حدث خطأ أثناء تحديث الضباط المشاركين"
        });
    }
};

// --------------------------------------------------
// Update individual assignment
// --------------------------------------------------

const updateAssignment = async (req, res) => {
    try {
        const assignment = await dutyScheduleService.updateAssignment({
            scheduleId: req.params.id,
            date: req.body.date,
            officerId: req.body.officerId,
            updatedBy: req.user._id
        });

        return res.status(200).json({
            success: true,
            message: "تم تعديل تكليف النوبتجية بنجاح",
            data: assignment
        });

    } catch (error) {
        console.error("Update assignment error:", error);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : "حدث خطأ أثناء تعديل تكليف النوبتجية"
        });
    }
};

// --------------------------------------------------
// Approve monthly schedule
// --------------------------------------------------

const approveSchedule = async (req, res) => {
    try {
        const schedule = await dutyScheduleService.approveSchedule({
            scheduleId: req.params.id,
            approvedBy: req.user._id
        });

        return res.status(200).json({
            success: true,
            message: "تم اعتماد جدول النوبتجية بنجاح",
            data: schedule
        });

    } catch (error) {
        console.error("Approve schedule error:", error);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : "حدث خطأ أثناء اعتماد جدول النوبتجية"
        });
    }
};

// --------------------------------------------------
// Publish monthly schedule
// --------------------------------------------------

const publishSchedule = async (req, res) => {
    try {
        const schedule = await dutyScheduleService.publishSchedule({
            scheduleId: req.params.id,
            publishedBy: req.user._id
        });

        return res.status(200).json({
            success: true,
            message: "تم نشر جدول النوبتجية بنجاح",
            data: schedule
        });

    } catch (error) {
        console.error("Publish schedule error:", error);

        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.statusCode
                ? error.message
                : "حدث خطأ أثناء نشر جدول النوبتجية"
        });
    }
};

// --------------------------------------------------
// Exports
// --------------------------------------------------

module.exports = {
    createMonthlySchedule,
    getMonthlySchedule,
    updateParticipatingOfficers,
    updateAssignment,
    approveSchedule,
    publishSchedule
};
