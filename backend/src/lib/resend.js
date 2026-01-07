import { Resend } from "resend";
import dotenv from "dotenv";

dotenv.config();

const { RESEND_KEY } = process.env;
if (!RESEND_KEY) throw new Error("RESEND API KEY is not configured");

export const resendClient = new Resend(RESEND_KEY);

export const emailSender = {
  email: process.env.EMAIL_FROM,
  name: process.env.EMAIL_FROM_NAME,
};
