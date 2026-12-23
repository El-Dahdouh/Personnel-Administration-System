
const dutyTypeService = require("./duty-type.service");

// --------------------------------------------------
// Create duty type
// --------------------------------------------------

const createDutyType = async (req, res) => {
    try {
        const dutyType = await dutyTypeService.createDutyType({
            name: req.body.name,
            code: req.body.code,
            operatingDays: req.body.operatingDays,
            defaultOfficers: req.body.defaultOfficers
        });

        return res.status(201).json({
            success: true,
            message: "تم إنشاء نوع النوبتجية بنجاح",
            data: dutyType
        });

    } catch (error) {
        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || "حدث خطأ أثناء إنشاء نوع النوبتجية"
        });
    }
};

// --------------------------------------------------
// Get all duty types
// --------------------------------------------------

const getAllDutyTypes = async (req, res) => {
    try {
        const includeInactive =
            req.query.includeInactive === "true";

        const dutyTypes = await dutyTypeService.getAllDutyTypes({
            includeInactive
        });

        return res.status(200).json({
            success: true,
            count: dutyTypes.length,
            data: dutyTypes
        });

    } catch (error) {
        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || "حدث خطأ أثناء جلب أنواع النوبتجيات"
        });
    }
};

// --------------------------------------------------
// Get duty type by ID
// --------------------------------------------------

const getDutyTypeById = async (req, res) => {
    try {
        const dutyType = await dutyTypeService.getDutyTypeById(
            req.params.id
        );

        return res.status(200).json({
            success: true,
            data: dutyType
        });

    } catch (error) {
        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || "حدث خطأ أثناء جلب نوع النوبتجية"
        });
    }
};

// --------------------------------------------------
// Update duty type
// --------------------------------------------------

const updateDutyType = async (req, res) => {
    try {
        const dutyType = await dutyTypeService.updateDutyType({
            dutyTypeId: req.params.id,
            name: req.body.name,
            code: req.body.code,
            operatingDays: req.body.operatingDays,
            defaultOfficers: req.body.defaultOfficers
        });

        return res.status(200).json({
            success: true,
            message: "تم تحديث نوع النوبتجية بنجاح",
            data: dutyType
        });

    } catch (error) {
        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || "حدث خطأ أثناء تحديث نوع النوبتجية"
        });
    }
};

// --------------------------------------------------
// Activate duty type
// --------------------------------------------------

const activateDutyType = async (req, res) => {
    try {
        const dutyType = await dutyTypeService.activateDutyType(
            req.params.id
        );

        return res.status(200).json({
            success: true,
            message: "تم تفعيل نوع النوبتجية بنجاح",
            data: dutyType
        });

    } catch (error) {
        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || "حدث خطأ أثناء تفعيل نوع النوبتجية"
        });
    }
};

// --------------------------------------------------
// Deactivate duty type
// --------------------------------------------------

const deactivateDutyType = async (req, res) => {
    try {
        const dutyType = await dutyTypeService.deactivateDutyType(
            req.params.id
        );

        return res.status(200).json({
            success: true,
            message: "تم تعطيل نوع النوبتجية بنجاح",
            data: dutyType
        });

    } catch (error) {
        return res.status(error.statusCode || 500).json({
            success: false,
            message: error.message || "حدث خطأ أثناء تعطيل نوع النوبتجية"
        });
    }
};

// --------------------------------------------------
// Exports
// --------------------------------------------------

module.exports = {
    createDutyType,
    getAllDutyTypes,
    getDutyTypeById,
    updateDutyType,
    activateDutyType,
    deactivateDutyType
};
