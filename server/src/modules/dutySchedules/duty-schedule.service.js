
const mongoose = require("mongoose");

const DutyType = require("../dutyTypes/duty-type.model");
const DutySchedule = require("./duty-schedule.model");
const DutyAssignment = require("../dutyAssignments/duty-assignment.model");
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
// Validate officer IDs and active accounts
// --------------------------------------------------

const validateOfficers = async (officerIds) => {
    if (!Array.isArray(officerIds) || officerIds.length === 0) {
        throw createError("يجب تحديد ضابط واحد على الأقل");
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
// Validate monthly schedule data
// --------------------------------------------------

const validateScheduleData = async ({
    dutyTypeId,
    year,
    month,
    participatingOfficerIds
}) => {
    if (!mongoose.isValidObjectId(dutyTypeId)) {
        throw createError("نوع النوبتجية غير صحيح");
    }

    if (!Number.isInteger(year) || year < 2020) {
        throw createError("السنة غير صحيحة");
    }

    if (!Number.isInteger(month) || month < 1 || month > 12) {
        throw createError("الشهر غير صحيح");
    }

    const dutyType = await DutyType.findOne({
        _id: dutyTypeId,
        isActive: true
    });

    if (!dutyType) {
        throw createError("نوع النوبتجية غير موجود أو غير نشط", 404);
    }

    const existingSchedule = await DutySchedule.findOne({
        dutyType: dutyTypeId,
        year,
        month
    });

    if (existingSchedule) {
        throw createError(
            "يوجد جدول بالفعل لهذا النوع في هذا الشهر",
            409
        );
    }

    const officersToUse =
        participatingOfficerIds || dutyType.defaultOfficers;

    const participatingOfficers = await validateOfficers(
        officersToUse
    );

    return {
        dutyType,
        participatingOfficers
    };
};

// --------------------------------------------------
// Get operating dates for a specific month
// --------------------------------------------------

const getOperatingDates = (year, month, operatingDays) => {
    const operatingWeekdays = {
        EXCEPT_FRIDAY_MONDAY: [0, 2, 3, 4, 6],
        SUNDAY_WEDNESDAY: [0, 3],
        DAILY: [0, 1, 2, 3, 4, 5, 6]
    };

    const allowedDays = operatingWeekdays[operatingDays];

    if (!allowedDays) {
        throw createError("نمط أيام التشغيل غير صحيح");
    }

    const dates = [];
    const daysInMonth = new Date(year, month, 0).getDate();

    for (let day = 1; day <= daysInMonth; day++) {
        const date = new Date(Date.UTC(year, month - 1, day));

        if (allowedDays.includes(date.getUTCDay())) {
            dates.push(date);
        }
    }

    return dates;
};

// --------------------------------------------------
// Distribute operating dates fairly
// Avoid consecutive days for the same officer
// --------------------------------------------------

const distributeOfficers = (
    dates,
    participatingOfficers,
    year,
    month
) => {
    if (!participatingOfficers.length) {
        throw createError("لا يوجد ضباط لتوزيع النوبتجيات عليهم");
    }

    const officerIds = participatingOfficers.map(String);

    const assignmentsCount = new Map(
        officerIds.map((id) => [id, 0])
    );

    // Rotate the starting priority between months.
    const startingIndex =
        ((year * 12 + month) % officerIds.length);

    const rotatedOfficers = [
        ...officerIds.slice(startingIndex),
        ...officerIds.slice(0, startingIndex)
    ];

    const priority = new Map(
        rotatedOfficers.map((id, index) => [id, index])
    );

    const assignments = [];
    let previousOfficer = null;

    for (const date of dates) {
        // Prefer officers who did not receive the previous day.
        let candidates = officerIds.filter(
            (id) => id !== previousOfficer
        );

        // If there is only one officer, consecutive days
        // cannot be avoided.
        if (!candidates.length) {
            candidates = [...officerIds];
        }

        candidates.sort((a, b) => {
            const countDifference =
                assignmentsCount.get(a) -
                assignmentsCount.get(b);

            if (countDifference !== 0) {
                return countDifference;
            }

            return priority.get(a) - priority.get(b);
        });

        const selectedOfficer = candidates[0];

        assignments.push({
            date,
            officer: new mongoose.Types.ObjectId(selectedOfficer)
        });

        assignmentsCount.set(
            selectedOfficer,
            assignmentsCount.get(selectedOfficer) + 1
        );

        previousOfficer = selectedOfficer;
    }

    return assignments;
};

// --------------------------------------------------
// Find participation conflicts with other duty types
// --------------------------------------------------

const findParticipationConflicts = async ({
    dutyTypeId,
    year,
    month,
    officerIds
}) => {
    const otherSchedules = await DutySchedule.find({
        dutyType: { $ne: dutyTypeId },
        year,
        month
    }).populate("dutyType", "name code");

    if (!otherSchedules.length) {
        return [];
    }

    const scheduleIds = otherSchedules.map(
        (schedule) => schedule._id
    );

    const conflictingAssignments = await DutyAssignment.find({
        dutySchedule: { $in: scheduleIds },
        officer: { $in: officerIds }
    }).populate("officer", "fullName personnelId");

    const scheduleMap = new Map(
        otherSchedules.map((schedule) => [
            String(schedule._id),
            schedule
        ])
    );

    return conflictingAssignments.map((assignment) => {
        const schedule = scheduleMap.get(
            String(assignment.dutySchedule)
        );

        return {
            officer: assignment.officer,
            dutyType: schedule?.dutyType,
            date: assignment.date
        };
    });
};

// --------------------------------------------------
// Create monthly schedule and generate assignments
// --------------------------------------------------

const createMonthlySchedule = async ({
    dutyTypeId,
    year,
    month,
    createdBy,
    participatingOfficerIds
}) => {
    if (!mongoose.isValidObjectId(createdBy)) {
        throw createError("منشئ الجدول غير صحيح");
    }

    const { dutyType, participatingOfficers } =
        await validateScheduleData({
            dutyTypeId,
            year,
            month,
            participatingOfficerIds
        });

    const dates = getOperatingDates(
        year,
        month,
        dutyType.operatingDays
    );

    const distributedAssignments = distributeOfficers(
        dates,
        participatingOfficers,
        year,
        month
    );

    let schedule;

    try {
        schedule = await DutySchedule.create({
            dutyType: dutyType._id,
            year,
            month,
            participatingOfficers,
            operatingDays: dutyType.operatingDays,
            status: "draft",
            createdBy
        });

        const assignmentDocuments = distributedAssignments.map(
            (assignment) => ({
                dutySchedule: schedule._id,
                date: assignment.date,
                officer: assignment.officer,
                assignedBy: createdBy
            })
        );

        await DutyAssignment.insertMany(assignmentDocuments);

    } catch (error) {
        // Remove the partially created schedule if assignment
        // generation fails.
        if (schedule) {
            await DutyAssignment.deleteMany({
                dutySchedule: schedule._id
            });

            await DutySchedule.deleteOne({
                _id: schedule._id
            });
        }

        if (error.code === 11000) {
            throw createError(
                "يوجد جدول بالفعل لهذا النوع في هذا الشهر",
                409
            );
        }

        throw error;
    }

    const conflicts = await findParticipationConflicts({
        dutyTypeId: dutyType._id,
        year,
        month,
        officerIds: participatingOfficers
    });

    return {
        schedule,
        assignments: distributedAssignments.length,
        participationConflicts: conflicts
    };
};

// --------------------------------------------------
// Get monthly schedule with assignments
// --------------------------------------------------

const getMonthlySchedule = async (scheduleId) => {
    if (!mongoose.isValidObjectId(scheduleId)) {
        throw createError("رقم الجدول غير صحيح");
    }

    const schedule = await DutySchedule.findById(scheduleId)
        .populate("dutyType", "name code")
        .populate(
            "participatingOfficers",
            "fullName personnelId"
        )
        .populate("createdBy", "fullName personnelId")
        .populate("approvedBy", "fullName personnelId")
        .populate("publishedBy", "fullName personnelId");

    if (!schedule) {
        throw createError("الجدول غير موجود", 404);
    }

    const assignments = await DutyAssignment.find({
        dutySchedule: schedule._id
    })
        .populate("officer", "fullName personnelId")
        .populate("assignedBy", "fullName personnelId")
        .populate("updatedBy", "fullName personnelId")
        .sort({ date: 1 });

    return {
        schedule,
        assignments
    };
};

// --------------------------------------------------
// Replace participating officers in a draft schedule
// This regenerates all assignments
// --------------------------------------------------

const updateParticipatingOfficers = async ({
    scheduleId,
    officerIds,
    updatedBy
}) => {
    if (
        !mongoose.isValidObjectId(scheduleId) ||
        !mongoose.isValidObjectId(updatedBy)
    ) {
        throw createError("بيانات الطلب غير صحيحة");
    }

    const schedule = await DutySchedule.findById(scheduleId);

    if (!schedule) {
        throw createError("الجدول غير موجود", 404);
    }

    if (schedule.status !== "draft") {
        throw createError(
            "لا يمكن تغيير المشاركين بعد اعتماد الجدول"
        );
    }

    const participatingOfficers = await validateOfficers(
        officerIds
    );

    const dates = getOperatingDates(
        schedule.year,
        schedule.month,
        schedule.operatingDays
    );

    const distributedAssignments = distributeOfficers(
        dates,
        participatingOfficers,
        schedule.year,
        schedule.month
    );

    const oldAssignments = await DutyAssignment.find({
        dutySchedule: schedule._id
    }).lean();

    await DutyAssignment.deleteMany({
        dutySchedule: schedule._id
    });

    try {
        await DutyAssignment.insertMany(
            distributedAssignments.map((assignment) => ({
                dutySchedule: schedule._id,
                date: assignment.date,
                officer: assignment.officer,
                assignedBy: updatedBy
            }))
        );

        schedule.participatingOfficers = participatingOfficers;
        await schedule.save();

    } catch (error) {
        // Restore previous assignments if regeneration fails.
        await DutyAssignment.deleteMany({
            dutySchedule: schedule._id
        });

        if (oldAssignments.length) {
            await DutyAssignment.insertMany(oldAssignments);
        }

        throw error;
    }

    const conflicts = await findParticipationConflicts({
        dutyTypeId: schedule.dutyType,
        year: schedule.year,
        month: schedule.month,
        officerIds: participatingOfficers
    });

    return {
        schedule,
        assignments: distributedAssignments.length,
        participationConflicts: conflicts
    };
};

// --------------------------------------------------
// Change officer assigned to a specific day
// Draft schedules only
// --------------------------------------------------

const updateAssignment = async ({
    scheduleId,
    date,
    officerId,
    updatedBy
}) => {
    if (
        !mongoose.isValidObjectId(scheduleId) ||
        !mongoose.isValidObjectId(officerId) ||
        !mongoose.isValidObjectId(updatedBy)
    ) {
        throw createError("بيانات الطلب غير صحيحة");
    }

    const selectedDate = new Date(date);

    if (Number.isNaN(selectedDate.getTime())) {
        throw createError("تاريخ النوبتجية غير صحيح");
    }

    const normalizedDate = new Date(
        Date.UTC(
            selectedDate.getUTCFullYear(),
            selectedDate.getUTCMonth(),
            selectedDate.getUTCDate()
        )
    );

    const schedule = await DutySchedule.findById(scheduleId);

    if (!schedule) {
        throw createError("الجدول غير موجود", 404);
    }

    if (schedule.status !== "draft") {
        throw createError(
            "لا يمكن تعديل التكليفات بعد اعتماد الجدول"
        );
    }

    if (
        normalizedDate.getUTCFullYear() !== schedule.year ||
        normalizedDate.getUTCMonth() + 1 !== schedule.month
    ) {
        throw createError("التاريخ لا يتبع الشهر المحدد في الجدول");
    }

    const operatingDates = getOperatingDates(
        schedule.year,
        schedule.month,
        schedule.operatingDays
    );

    const isOperatingDay = operatingDates.some(
        (operatingDate) =>
            operatingDate.getTime() === normalizedDate.getTime()
    );

    if (!isOperatingDay) {
        throw createError("هذا اليوم ليس من أيام تشغيل النوبتجية");
    }

    const isParticipant = schedule.participatingOfficers.some(
        (id) => String(id) === String(officerId)
    );

    if (!isParticipant) {
        throw createError(
            "الضابط المحدد ليس من المشاركين في هذه النوبتجية"
        );
    }

    const officer = await User.findOne({
        _id: officerId,
        accountStatus: "active",
        isActive: true
    });

    if (!officer) {
        throw createError("الضابط غير موجود أو غير نشط");
    }

    const assignment = await DutyAssignment.findOne({
        dutySchedule: schedule._id,
        date: normalizedDate
    });

    if (!assignment) {
        throw createError("تكليف هذا اليوم غير موجود", 404);
    }

    const existingAssignment = await DutyAssignment.findOne({
        officer: officerId,
        date: normalizedDate,
        dutySchedule: { $ne: schedule._id }
    });

    if (existingAssignment) {
        throw createError(
            "هذا الضابط لديه نوبتجية أخرى في نفس اليوم"
        );
    }

    // Avoid assigning the same officer on consecutive days.
    const previousDate = new Date(normalizedDate);
    previousDate.setUTCDate(previousDate.getUTCDate() - 1);

    const nextDate = new Date(normalizedDate);
    nextDate.setUTCDate(nextDate.getUTCDate() + 1);

    const adjacentAssignment = await DutyAssignment.findOne({
        dutySchedule: schedule._id,
        officer: officerId,
        date: { $in: [previousDate, nextDate] }
    });

    if (adjacentAssignment) {
        throw createError(
            "لا يمكن تكليف نفس الضابط في يومين متتاليين"
        );
    }

    assignment.officer = officerId;
    assignment.updatedBy = updatedBy;
    assignment.isManuallyUpdated = true;

    await assignment.save();

    return assignment;
};

// --------------------------------------------------
// Approve monthly schedule
// --------------------------------------------------

const approveSchedule = async ({
    scheduleId,
    approvedBy
}) => {
    if (
        !mongoose.isValidObjectId(scheduleId) ||
        !mongoose.isValidObjectId(approvedBy)
    ) {
        throw createError("بيانات الاعتماد غير صحيحة");
    }

    const schedule = await DutySchedule.findById(scheduleId);

    if (!schedule) {
        throw createError("الجدول غير موجود", 404);
    }

    if (schedule.status !== "draft") {
        throw createError(
            "لا يمكن اعتماد الجدول في حالته الحالية"
        );
    }

    const assignmentsCount = await DutyAssignment.countDocuments({
        dutySchedule: schedule._id
    });

    const expectedDates = getOperatingDates(
        schedule.year,
        schedule.month,
        schedule.operatingDays
    );

    if (assignmentsCount !== expectedDates.length) {
        throw createError(
            "لا يمكن اعتماد الجدول؛ عدد التكليفات غير مكتمل"
        );
    }

    const assignments = await DutyAssignment.find({
        dutySchedule: schedule._id
    }).sort({ date: 1 });

    // Verify that every operating date has exactly one assignment.
    for (const date of expectedDates) {
        const exists = assignments.some(
            (assignment) =>
                assignment.date.getTime() === date.getTime()
        );

        if (!exists) {
            throw createError(
                "لا يمكن اعتماد الجدول؛ يوجد يوم تشغيل دون تكليف"
            );
        }
    }

    // Verify that there are no consecutive assignments
    // for the same officer.
    for (let index = 1; index < assignments.length; index++) {
        const previous = assignments[index - 1];
        const current = assignments[index];

        const differenceInDays =
            (current.date - previous.date) /
            (1000 * 60 * 60 * 24);

        if (
            differenceInDays === 1 &&
            String(previous.officer) === String(current.officer)
        ) {
            throw createError(
                "لا يمكن اعتماد الجدول؛ يوجد ضابط مكلف في يومين متتاليين"
            );
        }
    }

    schedule.status = "approved";
    schedule.approvedBy = approvedBy;
    schedule.approvedAt = new Date();

    await schedule.save();

    return schedule;
};

// --------------------------------------------------
// Publish approved schedule
// --------------------------------------------------

const publishSchedule = async ({
    scheduleId,
    publishedBy
}) => {
    if (
        !mongoose.isValidObjectId(scheduleId) ||
        !mongoose.isValidObjectId(publishedBy)
    ) {
        throw createError("بيانات النشر غير صحيحة");
    }

    const schedule = await DutySchedule.findById(scheduleId);

    if (!schedule) {
        throw createError("الجدول غير موجود", 404);
    }

    if (schedule.status !== "approved") {
        throw createError(
            "يجب اعتماد الجدول أولاً قبل نشره"
        );
    }

    schedule.status = "published";
    schedule.publishedBy = publishedBy;
    schedule.publishedAt = new Date();

    await schedule.save();

    return schedule;
};

// --------------------------------------------------
// Exports
// --------------------------------------------------

module.exports = {
    validateScheduleData,
    getOperatingDates,
    distributeOfficers,
    findParticipationConflicts,
    createMonthlySchedule,
    getMonthlySchedule,
    updateParticipatingOfficers,
    updateAssignment,
    approveSchedule,
    publishSchedule
};
