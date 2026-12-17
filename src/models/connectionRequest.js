import mongoose from "mongoose";

const connectionRequestSchema = new mongoose.Schema({
    fromUserId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    toUserId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    status: {
        type: String,
        required: true,
        enum: {
            values: ["interested", "ignored", "accepted", "rejected"],
            message: "{VALUE} is not a valid status"
        }
    }

},{timestamps: true})

//Only 1 pair we can send from A->B thats it
connectionRequestSchema.index({ fromUserId: 1, toUserId: 1 }, { unique: true });

export default mongoose.model("ConnectionRequest", connectionRequestSchema);
