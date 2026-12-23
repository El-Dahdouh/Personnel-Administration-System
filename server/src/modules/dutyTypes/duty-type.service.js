
const mongoose = require("mongoose");

const DutyType = require("./duty-type.model");
const User = require("../users/user.model");

// --------------------------------------------------
// Application error
// --------------------------------------------------

const createError = (message, statusCode = 400) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
};

// --------------------------------------------------
// Validate duty type name and code
// --------------------------------------------------

const validateDutyTypeData = ({ name, code, operatingDays }) => {
    if (typeof name !== "string" || !name.trim()) {
        throw createError("اسم النوبتجية مطلوب");
    }

    if (typeof code !== "string" || !code.trim()) {
        throw createError("كود النوبتجية مطلوب");
    }

    if (
        ![
            "EXCEPT_FRIDAY_MONDAY",
            "SUNDAY_WEDNESDAY",
            "DAILY"
        ].includes(operatingDays)
    ) {
        throw createError("نمط أيام التشغيل غير صحيح");
    }

    const normalizedCode = code.trim().toUpperCase();

    if (!/^[A-Z0-9_]+$/.test(normalizedCode)) {
        throw createError(
            "كود النوبتجية يجب أن يحتوي على حروف إنجليزية وأرقام وشرطة سفلية فقط"
        );
    }

    return {
        name: name.trim(),
        code: normalizedCode,
        operatingDays
    };
};

// --------------------------------------------------
// Validate default participating officers
// --------------------------------------------------

const validateDefaultOfficers = async (officerIds) => {
    if (!Array.isArray(officerIds)) {
        throw createError("قائمة الضباط غير صحيحة");
    }

    if (officerIds.length === 0) {
        return [];
    }

    const uniqueIds = [...new Set(officerIds.map(String))];

    if (uniqueIds.length !== officerIds.length) {
        throw createError("لا يمكن إضافة نفس الضابط أكثر من مرة");
    }

    if (!uniqueIds.every((id) => mongoose.isValidObjectId(id))) {
        throw createError("يوجد رقم ضابط غير صحيح");
    }

    const activeOfficers = await User.find({
        _id: { $in: uniqueIds },
        accountStatus: "active",
        isActive: true
    }).select("_id");

    if (activeOfficers.length !== uniqueIds.length) {
        throw createError(
            "بعض الضباط غير موجودين أو حساباتهم غير نشطة"
        );
    }

    return uniqueIds.map(
        (id) => new mongoose.Types.ObjectId(id)
    );
};

// --------------------------------------------------
// Create duty type
// --------------------------------------------------

const createDutyType = async ({
    name,
    code,
    operatingDays,
    defaultOfficers = []
}) => {
    const validatedData = validateDutyTypeData({
        name,
        code,
        operatingDays
    });

    const existingDutyType = await DutyType.findOne({
        code: validatedData.code
    });

    if (existingDutyType) {
        throw createError(
            "كود النوبتجية مستخدم بالفعل",
            409
        );
    }

    const validatedOfficers = await validateDefaultOfficers(
        defaultOfficers
    );

    try {
        const dutyType = await DutyType.create({
            ...validatedData,
            defaultOfficers: validatedOfficers,
            isActive: true
        });

        return dutyType.populate(
            "defaultOfficers",
            "fullName personnelId"
        );

    } catch (error) {
        if (error.code === 11000) {
            throw createError(
                "كود النوبتجية مستخدم بالفعل",
                409
            );
        }

        throw error;
    }
};

// --------------------------------------------------
// Get all duty types
// --------------------------------------------------

const getAllDutyTypes = async ({
    includeInactive = false
} = {}) => {
    const filter = {};

    if (!includeInactive) {
        filter.isActive = true;
    }

    return DutyType.find(filter)
        .populate("defaultOfficers", "fullName personnelId")
        .sort({ createdAt: -1 });
};

// --------------------------------------------------
// Get duty type by ID
// --------------------------------------------------

const getDutyTypeById = async (dutyTypeId) => {
    if (!mongoose.isValidObjectId(dutyTypeId)) {
        throw createError("رقم نوع النوبتجية غير صحيح");
    }

    const dutyType = await DutyType.findById(dutyTypeId)
        .populate("defaultOfficers", "fullName personnelId");

    if (!dutyType) {
        throw createError("نوع النوبتجية غير موجود", 404);
    }

    return dutyType;
};

// --------------------------------------------------
// Update duty type
// --------------------------------------------------

const updateDutyType = async ({
    dutyTypeId,
    name,
    code,
    operatingDays,
    defaultOfficers
}) => {
    if (!mongoose.isValidObjectId(dutyTypeId)) {
        throw createError("رقم نوع النوبتجية غير صحيح");
    }

    const dutyType = await DutyType.findById(dutyTypeId);

    if (!dutyType) {
        throw createError("نوع النوبتجية غير موجود", 404);
    }

    const updates = {};

    if (name !== undefined) {
        if (typeof name !== "string" || !name.trim()) {
            throw createError("اسم النوبتجية مطلوب");
        }

        updates.name = name.trim();
    }

    if (code !== undefined) {
        if (typeof code !== "string" || !code.trim()) {
            throw createError("كود النوبتجية مطلوب");
        }

        const normalizedCode = code.trim().toUpperCase();

        if (!/^[A-Z0-9_]+$/.test(normalizedCode)) {
            throw createError(
                "كود النوبتجية يجب أن يحتوي على حروف إنجليزية وأرقام وشرطة سفلية فقط"
            );
        }

        const existingCode = await DutyType.findOne({
            code: normalizedCode,
            _id: { $ne: dutyTypeId }
        });

        if (existingCode) {
            throw createError(
                "كود النوبتجية مستخدم بالفعل",
                409
            );
        }

        updates.code = normalizedCode;
    }

    if (operatingDays !== undefined) {
        if (
            ![
                "EXCEPT_FRIDAY_MONDAY",
                "SUNDAY_WEDNESDAY",
                "DAILY"
            ].includes(operatingDays)
        ) {
            throw createError("نمط أيام التشغيل غير صحيح");
        }

        updates.operatingDays = operatingDays;
    }

    if (defaultOfficers !== undefined) {
        updates.defaultOfficers =
            await validateDefaultOfficers(defaultOfficers);
    }

    Object.assign(dutyType, updates);

    try {
        await dutyType.save();

    } catch (error) {
        if (error.code === 11000) {
            throw createError(
                "كود النوبتجية مستخدم بالفعل",
                409
            );
        }

        throw error;
    }

    return dutyType.populate(
        "defaultOfficers",
        "fullName personnelId"
    );
};

// --------------------------------------------------
// Activate duty type
// --------------------------------------------------

const activateDutyType = async (dutyTypeId) => {
    if (!mongoose.isValidObjectId(dutyTypeId)) {
        throw createError("رقم نوع النوبتجية غير صحيح");
    }

    const dutyType = await DutyType.findById(dutyTypeId);

    if (!dutyType) {
        throw createError("نوع النوبتجية غير موجود", 404);
    }

    if (dutyType.isActive) {
        throw createError("نوع النوبتجية نشط بالفعل");
    }

    dutyType.isActive = true;
    await dutyType.save();

    return dutyType;
};

// --------------------------------------------------
// Deactivate duty type
// --------------------------------------------------

const deactivateDutyType = async (dutyTypeId) => {
    if (!mongoose.isValidObjectId(dutyTypeId)) {
        throw createError("رقم نوع النوبتجية غير صحيح");
    }

    const dutyType = await DutyType.findById(dutyTypeId);

    if (!dutyType) {
        throw createError("نوع النوبتجية غير موجود", 404);
    }

    if (!dutyType.isActive) {
        throw createError("نوع النوبتجية غير نشط بالفعل");
    }

    dutyType.isActive = false;
    await dutyType.save();

    return dutyType;
};

// --------------------------------------------------
// Exports
// --------------------------------------------------

module.exports = {
    validateDutyTypeData,
    validateDefaultOfficers,
    createDutyType,
    getAllDutyTypes,
    getDutyTypeById,
    updateDutyType,
    activateDutyType,
    deactivateDutyType
};
