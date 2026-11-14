import mongoose, { Schema, Document } from "mongoose";

export interface INotification extends Document{
  senderUserId:  mongoose.Types.ObjectId;
  receiverUserId: mongoose.Types.ObjectId;
  title:string;
  message: string;
  deliveredAt:Date | null;
  isRead: boolean;
  createdAt: Date;
}

const notificationSchema = new mongoose.Schema<INotification>({
    senderUserId: {
      type: Schema.Types.ObjectId,
      ref:"User",
      required:true
    },
    receiverUserId: {
      type: Schema.Types.ObjectId,
      ref:"User",
      required:true
    },
    title:{
      type:String,
      required:true
    },
    message:{
      type:String,
      required:true
    },
    deliveredAt:{
       type:Date ,
       default:null
    } ,
    isRead:{
      type:Boolean,
      default:false
    },
},{
  timestamps: true
});

export const Notification = mongoose.model<INotification>("Notification", notificationSchema)