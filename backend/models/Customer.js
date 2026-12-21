const bcrypt = require("bcrypt");
const mongoose = require("mongoose")

const customerSchema = new mongoose.Schema({

    mobile: {
        type: String,
        required: true,
        unique: true,
        match: /^[6-9]\d{9}$/
    },
    name: {
        type: String,
        required: true,
        trim: true
    },
    department: {
        type: String,
        required: true,
        trim: true,
        enum: [
            "Artificial Intelligence & Data Science Engineering", "Automobile Engineering",
            "Civil Engineering",
            "Electrical and Electronics Engineering",
            "Electronics and Communication Engineering",
            "Information Technology",
            "Computer Science and Engineering (Cyber Security)",
            "Computer Science and Engineering",
            "Mechanical Engineering",
            "Electronics and Instrumentation Engineering",
            "Master of Business Administration"
        ]

    },
    year: {
        type: Number,
        required: true,
        min: 1, max: 4,
        validate: {
            validator: function (value) {
                if (!Number.isInteger(value)) return false;

                if (this.department === "Master of Business Administration") {
                    return [1, 2].includes(value);
                }

                return value >= 1 && value <= 4;
            },
            message: "Invalid year for the selected department"
        }

    },
    section: {
        type: String,
        required: true,
        uppercase: true,
        enum: ['A', 'B', 'C', 'D']

    },
    // registerNumber: {
    //     type: String,
    //     required: false,
    //     unique: true,
    //     trim: true    //it removes the extra space at start and end only  " 12348 " - "1234"
    // },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    password: {
        type: String,
        required: true,
        select: false,
        minlength: 6,
        maxlength: 12,
    },

    // ================================
// FORGOT PASSWORD - OTP
// ================================

resetOtpHash: {
    type: String,
    select: false
},

resetOtpExpiresAt: {
    type: Date,
    select: false
},

resetOtpResendCount: {
    type: Number,
    default: 0,
    select: false
},

resetOtpBlockedUntil: {
    type: Date,
    select: false
},

resetOtpAttempts: {
    type: Number,
    default: 0,
    select: false
},

resetOtpVerifiedAt: {
    type: Date,
    select: false
},

// Temporary authorization after OTP verification
resetPasswordTokenHash: {
    type: String,
    select: false
},

resetPasswordTokenExpiresAt: {
    type: Date,
    select: false
}
},
    {
        collection: "customers",
        versionKey: false,  // collection name in db
        timestamps: true

    });
customerSchema.pre("save", async function () {
    if (!this.isModified("password")) return;

    this.password = await bcrypt.hash(this.password, 12);
});

module.exports = mongoose.model("Customer", customerSchema);
