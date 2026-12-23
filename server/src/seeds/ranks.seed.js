
const Rank = require("../modules/ranks/rank.model");

const RANKS = [
    { name: "لواء", code: "MAJOR_GENERAL", level: 1 },
    { name: "لواء أح", code: "MAJOR_GENERAL_STAFF", level: 2 },

    { name: "عميد", code: "BRIGADIER_GENERAL", level: 3 },
    { name: "عميد أح", code: "BRIGADIER_GENERAL_STAFF", level: 4 },

    { name: "عقيد", code: "COLONEL", level: 5 },
    { name: "عقيد أح", code: "COLONEL_STAFF", level: 6 },

    { name: "مقدم", code: "LIEUTENANT_COLONEL", level: 7 },
    { name: "مقدم أح", code: "LIEUTENANT_COLONEL_STAFF", level: 8 },

    { name: "رائد", code: "MAJOR", level: 9 },
    { name: "رائد أح", code: "MAJOR_STAFF", level: 10 },

    { name: "نقيب", code: "CAPTAIN", level: 11 },
    { name: "نقيب أح", code: "CAPTAIN_STAFF", level: 12 },

    { name: "ملازم أول", code: "FIRST_LIEUTENANT", level: 13 },
    { name: "ملازم", code: "SECOND_LIEUTENANT", level: 14 }
];

const seedRanks = async () => {
    try {
        for (const rankData of RANKS) {
            await Rank.updateOne(
                { code: rankData.code },
                {
                    $set: {
                        name: rankData.name,
                        level: rankData.level,
                        isActive: true
                    }
                },
                { upsert: true }
            );
        }

        console.log("Ranks seeded successfully");
    } catch (error) {
        console.error("Ranks seeding failed:", error.message);
        throw error;
    }
};

module.exports = seedRanks;
