
const mongoose = require("mongoose");

const DutyExchange = require("./duty-exchange.model");
const DutySchedule = require("../dutySchedules/duty-schedule.model");
const DutyAssignment = require("../dutyAssignments/duty-assignment.model");
const ApprovalAssignment = require("../approvalAssignments/approval-assignment.model");
const User = require("../users/user.model");

// --------------------------------------------------
// Helpers
// --------------------------------------------------

const createError = (message, statusCode = 400) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
};

const validateObjectId = (id, fieldName = "المعرف") => {
    if (!mongoose.Types.ObjectId.isValid(id)) {
        throw createError(`${fieldName} غير صالح`);
    }
};

const sameId = (first, second) => {
    return first?.toString() === second?.toString();
};

const isSameDate = (first, second) => {
    return new Date(first).getTime() === new Date(second).getTime();
};

// --------------------------------------------------
// Validate level 4 reviewer assignment
// --------------------------------------------------

const validateLevel4Reviewer = async (reviewerId, session = null) => {
    let query = ApprovalAssignment.findOne({
        level: 4,
        user: reviewerId,
        isActive: true
    });

    if (session) {
        query = query.session(session);
    }

    const assignment = await query;

    if (!assignment) {
        throw createError(
            "ليس لديك تكليف نشط بمراجعة تبادل النوبتجيات",
            403
        );
    }

    return assignment;
};

// --------------------------------------------------
// Check pending exchange conflicts
// --------------------------------------------------

const checkPendingExchangeConflicts = async ({
    requesterAssignmentId,
    requestedAssignmentId
}) => {
    const existingExchange = await DutyExchange.findOne({
        status: "pending",
        $or: [
            {
                requesterAssignment: {
                    $in: [
                        requesterAssignmentId,
                        requestedAssignmentId
                    ]
                }
            },
            {
                requestedAssignment: {
                    $in: [
                        requesterAssignmentId,
                        requestedAssignmentId
                    ]
                }
            }
        ]
    });

    if (existingExchange) {
        throw createError(
            "يوجد طلب تبادل معلّق مرتبط بأحد التكليفين"
        );
    }
};

// --------------------------------------------------
// Validate assignments and participants
// --------------------------------------------------

const validateExchangeAssignments = async ({
    scheduleId,
    requesterId,
    requesterAssignmentId,
    requestedAssignmentId
}) => {
    const schedule = await DutySchedule.findById(scheduleId);

    if (!schedule) {
        throw createError("جدول النوبتجية غير موجود", 404);
    }

    if (schedule.status !== "published") {
        throw createError(
            "يمكن طلب تبادل النوبتجية بعد نشر الجدول فقط"
        );
    }

    if (sameId(requesterAssignmentId, requestedAssignmentId)) {
        throw createError("يجب اختيار تكليفين مختلفين");
    }

    const requesterAssignment = await DutyAssignment.findOne({
        _id: requesterAssignmentId,
        dutySchedule: scheduleId
    });

    if (!requesterAssignment) {
        throw createError("تكليف الضابط مقدم الطلب غير موجود", 404);
    }

    const requestedAssignment = await DutyAssignment.findOne({
        _id: requestedAssignmentId,
        dutySchedule: scheduleId
    });

    if (!requestedAssignment) {
        throw createError("التكليف المطلوب التبديل معه غير موجود", 404);
    }

    if (!sameId(requesterAssignment.officer, requesterId)) {
        throw createError(
            "لا يمكنك طلب تبديل تكليف خاص بضابط آخر",
            403
        );
    }

    if (
        sameId(
            requesterAssignment.officer,
            requestedAssignment.officer
        )
    ) {
        throw createError(
            "لا يمكن طلب التبديل مع نفس الضابط"
        );
    }

    const participatingOfficers = schedule.participatingOfficers.map(
        officerId => officerId.toString()
    );

    if (
        !participatingOfficers.includes(
            requesterAssignment.officer.toString()
        ) ||
        !participatingOfficers.includes(
            requestedAssignment.officer.toString()
        )
    ) {
        throw createError(
            "يجب أن يكون الضابطان من المشاركين في نفس نوع النوبتجية"
        );
    }

    if (
        isSameDate(
            requesterAssignment.date,
            requestedAssignment.date
        )
    ) {
        throw createError(
            "لا يمكن تبديل تكليفين في نفس التاريخ"
        );
    }

    return {
        schedule,
        requesterAssignment,
        requestedAssignment
    };
};

// --------------------------------------------------
// Create exchange request
// --------------------------------------------------

const createDutyExchange = async ({
    scheduleId,
    requesterId,
    requesterAssignmentId,
    requestedAssignmentId,
    reason
}) => {
    validateObjectId(scheduleId, "معرف الجدول");
    validateObjectId(requesterId, "معرف مقدم الطلب");
    validateObjectId(
        requesterAssignmentId,
        "معرف تكليف مقدم الطلب"
    );
    validateObjectId(
        requestedAssignmentId,
        "معرف التكليف المطلوب"
    );

    if (!reason || !reason.trim()) {
        throw createError("يجب كتابة سبب طلب التبادل");
    }

    const requester = await User.findOne({
        _id: requesterId,
        accountStatus: "active",
        isActive: true
    });

    if (!requester) {
        throw createError("حساب مقدم الطلب غير نشط", 403);
    }

    const {
        requesterAssignment,
        requestedAssignment
    } = await validateExchangeAssignments({
        scheduleId,
        requesterId,
        requesterAssignmentId,
        requestedAssignmentId
    });

    await checkPendingExchangeConflicts({
        requesterAssignmentId,
        requestedAssignmentId
    });

    const requestedOfficer = await User.findOne({
        _id: requestedAssignment.officer,
        accountStatus: "active",
        isActive: true
    });

    if (!requestedOfficer) {
        throw createError(
            "الضابط المطلوب التبديل معه غير نشط"
        );
    }

    const exchange = await DutyExchange.create({
        dutySchedule: scheduleId,
        requester: requesterId,
        requestedOfficer: requestedAssignment.officer,
        requesterAssignment: requesterAssignment._id,
        requestedAssignment: requestedAssignment._id,

        requesterOriginalDate: requesterAssignment.date,
        requestedOriginalDate: requestedAssignment.date,

        reason: reason.trim()
    });

    return DutyExchange.findById(exchange._id)
        .populate("requester", "personnelId fullName")
        .populate("requestedOfficer", "personnelId fullName")
        .populate("requesterAssignment")
        .populate("requestedAssignment");
};

// --------------------------------------------------
// Get exchange requests for an officer
// --------------------------------------------------

const getMyDutyExchanges = async (userId) => {
    validateObjectId(userId, "معرف الضابط");

    return DutyExchange.find({
        $or: [
            { requester: userId },
            { requestedOfficer: userId }
        ]
    })
        .populate("requester", "personnelId fullName")
        .populate("requestedOfficer", "personnelId fullName")
        .populate("reviewedBy", "personnelId fullName")
        .populate("dutySchedule")
        .sort({ createdAt: -1 });
};

// --------------------------------------------------
// Get pending exchange requests for level 4
// --------------------------------------------------

const getPendingDutyExchanges = async (reviewerId) => {
    validateObjectId(reviewerId, "معرف المراجع");

    await validateLevel4Reviewer(reviewerId);

    return DutyExchange.find({
        status: "pending"
    })
        .populate("requester", "personnelId fullName")
        .populate("requestedOfficer", "personnelId fullName")
        .populate("requesterAssignment")
        .populate("requestedAssignment")
        .populate("dutySchedule")
        .sort({ createdAt: 1 });
};

// --------------------------------------------------
// Validate consecutive assignments after exchange
// --------------------------------------------------

const validateNoConsecutiveAssignments = async ({
    scheduleId,
    requesterAssignmentId,
    requestedAssignmentId,
    requesterId,
    requestedOfficerId,
    session = null
}) => {
    let query = DutyAssignment.find({
        dutySchedule: scheduleId
    }).sort({ date: 1 });

    if (session) {
        query = query.session(session);
    }

    const assignments = await query;

    const simulatedAssignments = assignments.map(assignment => {
        let officerId = assignment.officer;

        if (sameId(assignment._id, requesterAssignmentId)) {
            officerId = requestedOfficerId;
        } else if (sameId(assignment._id, requestedAssignmentId)) {
            officerId = requesterId;
        }

        return {
            date: new Date(assignment.date),
            officer: officerId
        };
    });

    for (let i = 1; i < simulatedAssignments.length; i++) {
        const previous = simulatedAssignments[i - 1];
        const current = simulatedAssignments[i];

        const daysDifference = Math.round(
            (current.date.getTime() - previous.date.getTime()) /
            (1000 * 60 * 60 * 24)
        );

        if (
            daysDifference === 1 &&
            sameId(previous.officer, current.officer)
        ) {
            throw createError(
                "هذا التبديل سيؤدي إلى تكليف الضابط بنوبتجيتين في يومين متتاليين"
            );
        }
    }
};

// --------------------------------------------------
// Review exchange request using MongoDB Transaction
// --------------------------------------------------

const reviewDutyExchange = async ({
    exchangeId,
    reviewerId,
    decision,
    reviewNote = ""
}) => {
    validateObjectId(exchangeId, "معرف طلب التبادل");
    validateObjectId(reviewerId, "معرف المراجع");

    if (!["approved", "rejected"].includes(decision)) {
        throw createError("قرار المراجعة غير صالح");
    }

    if (reviewNote && reviewNote.length > 1000) {
        throw createError("ملاحظات المراجعة تجاوزت الحد المسموح");
    }

    const session = await mongoose.startSession();

    try {
        await session.withTransaction(async () => {
            await validateLevel4Reviewer(reviewerId, session);

            const exchange = await DutyExchange.findById(
                exchangeId
            ).session(session);

            if (!exchange) {
                throw createError("طلب التبادل غير موجود", 404);
            }

            if (exchange.status !== "pending") {
                throw createError(
                    "تمت مراجعة طلب التبادل من قبل"
                );
            }

            // Reject request
            if (decision === "rejected") {
                exchange.status = "rejected";
                exchange.reviewedBy = reviewerId;
                exchange.reviewedAt = new Date();
                exchange.reviewNote = reviewNote.trim();

                await exchange.save({ session });

                return;
            }

            // ------------------------------------------
            // Approve request
            // ------------------------------------------

            const schedule = await DutySchedule.findById(
                exchange.dutySchedule
            ).session(session);

            if (!schedule || schedule.status !== "published") {
                throw createError(
                    "الجدول غير موجود أو لم يعد منشورًا"
                );
            }

            const requesterAssignment = await DutyAssignment.findOne({
                _id: exchange.requesterAssignment,
                dutySchedule: exchange.dutySchedule
            }).session(session);

            const requestedAssignment = await DutyAssignment.findOne({
                _id: exchange.requestedAssignment,
                dutySchedule: exchange.dutySchedule
            }).session(session);

            if (!requesterAssignment || !requestedAssignment) {
                throw createError(
                    "أحد التكليفين لم يعد موجودًا"
                );
            }

            // Ensure assignments have not changed
            if (
                !sameId(requesterAssignment.officer, exchange.requester) ||
                !sameId(requestedAssignment.officer, exchange.requestedOfficer) ||
                !isSameDate(
                    requesterAssignment.date,
                    exchange.requesterOriginalDate
                ) ||
                !isSameDate(
                    requestedAssignment.date,
                    exchange.requestedOriginalDate
                )
            ) {
                throw createError(
                    "تغيرت بيانات أحد التكليفين منذ تقديم الطلب"
                );
            }

            // Ensure both officers are still active
            const activeOfficers = await User.find({
                _id: {
                    $in: [
                        exchange.requester,
                        exchange.requestedOfficer
                    ]
                },
                accountStatus: "active",
                isActive: true
            })
                .select("_id")
                .session(session);

            if (activeOfficers.length !== 2) {
                throw createError(
                    "أحد الضابطين لم يعد حسابه نشطًا"
                );
            }

            // Validate no consecutive duty days
            await validateNoConsecutiveAssignments({
                scheduleId: exchange.dutySchedule,
                requesterAssignmentId: exchange.requesterAssignment,
                requestedAssignmentId: exchange.requestedAssignment,
                requesterId: exchange.requester,
                requestedOfficerId: exchange.requestedOfficer,
                session
            });

            // Update first assignment
            const firstResult = await DutyAssignment.updateOne(
                {
                    _id: requesterAssignment._id,
                    officer: exchange.requester,
                    date: exchange.requesterOriginalDate
                },
                {
                    $set: {
                        officer: exchange.requestedOfficer,
                        updatedBy: reviewerId,
                        isManuallyUpdated: true
                    }
                },
                { session }
            );

            if (firstResult.modifiedCount !== 1) {
                throw createError(
                    "تعذر تحديث التكليف الأول، ربما تم تعديله بالفعل"
                );
            }

            // Update second assignment
            const secondResult = await DutyAssignment.updateOne(
                {
                    _id: requestedAssignment._id,
                    officer: exchange.requestedOfficer,
                    date: exchange.requestedOriginalDate
                },
                {
                    $set: {
                        officer: exchange.requester,
                        updatedBy: reviewerId,
                        isManuallyUpdated: true
                    }
                },
                { session }
            );

            if (secondResult.modifiedCount !== 1) {
                throw createError(
                    "تعذر تحديث التكليف الثاني"
                );
            }

            // Approve exchange request
            exchange.status = "approved";
            exchange.reviewedBy = reviewerId;
            exchange.reviewedAt = new Date();
            exchange.reviewNote = reviewNote.trim();

            await exchange.save({ session });
        });

        // Return populated exchange after successful commit
        return DutyExchange.findById(exchangeId)
            .populate("requester", "personnelId fullName")
            .populate("requestedOfficer", "personnelId fullName")
            .populate("reviewedBy", "personnelId fullName")
            .populate("requesterAssignment")
            .populate("requestedAssignment")
            .populate("dutySchedule");

    } finally {
        await session.endSession();
    }
};

// --------------------------------------------------
// Exports
// --------------------------------------------------

module.exports = {
    createDutyExchange,
    getMyDutyExchanges,
    getPendingDutyExchanges,
    reviewDutyExchange
};
